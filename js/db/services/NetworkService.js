/**
 * @file NetworkService.js
 * @description Motor de rede P2P para o Agenda Residência.
 * Usa o pacote base do Trystero (via unpkg) com uma única conexão estável.
 * 
 * Interface pública consumida pelo VotacaoService:
 *   - setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes })
 *   - init()
 *   - broadcastProposal(data)
 *   - broadcastVote(data)
 *   - sendSyncData(data, peerId)
 * 
 * Exports consumidos por main.js:
 *   - peersMap
 */

// ── Estado global ──────────────────────────────────────────────────────────

/** @type {Object|null} Sala ativa do Trystero */
export let room = null;

/** @type {Object} Mapa de peers conectados: { [peerId]: { nick, usuarioId } } */
export let peersMap = {};

/** @type {number} Quantidade de peers conectados */
export let peerCount = 0;

/** @type {string|null} selfId extraído do Trystero */
export let selfId = null;
/** @type {Object|null} Sala P2P via Torrent */
export let roomTorrent = null;
/** @type {number|null} ID do timer de fallback Torrent */
let fallbackTimer = null;
/** @type {number|null} ID do timer de resgate Cloud (Porto Seguro) */
let cloudFallbackTimer = null;
/** @type {number} Timestamp da última inicialização bem-sucedida */
let lastInitTime = 0;

/** @type {Function} joinRoom do Trystero (carregado dinamicamente) */
let joinRoom = null;
let joinRoomTorrent = null;

/** @type {Object|null} Cache do módulo carregado */
let trysteroModule = null;

// Callbacks configurados pelo VotacaoService
let onProposalReceived = () => { };
let onVoteReceived = () => { };
let onSyncRequest = () => { };
let onSyncResponse = () => { };

// Identificadores de sala — fixos e consistentes
const APP_ID = 'agenda-residencia';
const ROOM_NAME = 'main-room';

// ── NetworkService ─────────────────────────────────────────────────────────

export const NetworkService = {

    /**
     * Registra os callbacks de rede usados pelo VotacaoService.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes }) {
        onProposalReceived = onProposal;
        onVoteReceived = onVote;
        onSyncRequest = onSyncReq;
        onSyncResponse = onSyncRes;
    },

    /**
     * Carrega o Trystero e conecta na sala principal.
     */
    async init() {
        console.log('[NetworkService] 🌐 Inicializando v2...');
        lastInitTime = Date.now();
        NetworkService.updateTimeline('nostr', 'searching', 'Iniciando rede...');

        // 1. Carrega Trystero (idempotente via cache)
        try {
            if (!trysteroModule) {
                trysteroModule = await this._loadTrystero();
                joinRoom = trysteroModule.joinRoom;
                const maybeSelf = trysteroModule.selfId;
                selfId = typeof maybeSelf === 'function' ? maybeSelf() : maybeSelf;
                console.log('[NetworkService] ✅ Trystero carregado. selfId:', selfId);
            }
        } catch (e) {
            console.error('[NetworkService] ❌ Falha ao carregar Trystero:', e);
            NetworkService.updateTimeline('nostr', 'error', 'Erro ao carregar lib P2P', e.message);
            return;
        }

        // 2. Entra na sala (Se já estiver em uma sala, ignoramos)
        if (room) return;

        try {
            const r = joinRoom({
                appId: APP_ID,
                relayRedundancy: 2,
                relayUrls: [
                    'wss://relay.primal.net',
                    'wss://relay.snort.social',
                    'wss://nos.lol'
                ].filter(url => url !== 'wss://nos.lol')
            }, ROOM_NAME);

            NetworkService._setupRoom(r, 'primary');
            NetworkService.updateTimeline('nostr', 'searching', 'Conectando aos relays Nostr...');
            console.log(`[NetworkService] 📡 Conectado na sala "${ROOM_NAME}"`);

            // 3. Inicia timer de fallback progressivo
            NetworkService.startFallbackTimer();

            // 4. Listeners para Mobile Wake-Up e Reconexão
            if (!this._reconnectListenersAdded) {
                this._reconnectListenersAdded = true;

                // Visibility Change: Trata o retorno ao foco de forma diferente por plataforma
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        const isMobile = this.isMobile();
                        console.log(`[NetworkService] 👁️ Foco detectado (${isMobile ? 'Mobile' : 'Desktop'}). Verificando rede...`);

                        if (peerCount === 0) {
                            if (isMobile) {
                                // Mobile: Se está sozinho ao voltar, reconecta (provável suspensão do sistema)
                                this.reconnect();
                            } else {
                                // Desktop: Não faz nada, a conexão pode estar apenas em idle ou aguardando
                                console.log('[NetworkService] 🖥️ Desktop em idle. Conexão mantida.');
                            }
                        } else {
                            // Se tem gente, apenas pede sincronia
                            this.requestSync();
                        }
                    }
                });

                // Reconexão automática em caso de detecção de internet
                window.addEventListener('online', () => {
                    console.warn(`[NetworkService] 🌐 Internet detectada. Forçando reconexão...`);
                    this.reconnect();
                });
            }


        } catch (e) {
            console.error('[NetworkService] ❌ Falha ao entrar na sala:', e);
            NetworkService.updateTimeline('nostr', 'error', 'Falha na conexão Nostr', e.message);
        }
    },

    /**
     * Inicia o cronômetro para fallback progressivo:
     * 1. 30s -> Tenta via Bittorrent (Rede alternativa)
     * 2. 2min -> Tenta via Supabase SIGNALING (Rede privada estável)
     * 3. 4min -> Tenta via Supabase DATA (Resgate global de backup)
     */
    startFallbackTimer() {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        if (cloudFallbackTimer) clearTimeout(cloudFallbackTimer);

        let timeLeft = 60;
        const updateCountdown = () => {
            const el = document.getElementById('p2p-timer-badge');
            if (el) el.textContent = peerCount > 0 ? 'Conectado' : `Next fallback em ${timeLeft}s`;
            if (peerCount === 0 && timeLeft > 0) {
                timeLeft--;
                setTimeout(updateCountdown, 1000);
            }
        };
        updateCountdown();

        fallbackTimer = setTimeout(async () => {
            if (peerCount === 0) {
                console.log('[NetworkService] ⏳ 1 min sem pares. Acionando camada de resiliência híbrida...');
                NetworkService.updateTimeline('torrent', 'searching', 'Buscando peers via BitTorrent DHT...');

                // 1. Fallback via P2P Alternativo (Torrent Tracker)
                NetworkService.initTorrentFallback();

                // 2º Nível: Supabase Signaling
                let signalingTimeLeft = 60;
                const updateSignalingCountdown = () => {
                    const el = document.getElementById('p2p-timer-badge');
                    if (el) el.textContent = peerCount > 0 ? 'Conectado' : `Signaling em ${signalingTimeLeft}s`;
                    if (peerCount === 0 && signalingTimeLeft > 0) {
                        signalingTimeLeft--;
                        setTimeout(updateSignalingCountdown, 1000);
                    }
                };
                updateSignalingCountdown();

                fallbackTimer = setTimeout(async () => {
                    if (peerCount === 0) {
                        const { SupabaseService, SUPABASE_CONFIG } = await import('./SupabaseService.js');
                        if (SupabaseService.initialized || await SupabaseService.init()) {
                            console.log('[NetworkService] 🚨 2min isolado. Ativando Signaling via Supabase...');
                            NetworkService.updateTimeline('supabase', 'searching', 'Ativando sinalização via Supabase...');
                            try {
                                // Usamos Skypack para o adapter do Supabase para evitar bugs de aliasing no ESM.sh
                                const { joinRoom: joinSupabase } = await import('https://cdn.skypack.dev/trystero/supabase');
                                const r = joinSupabase({
                                    // CRITICAL: Trystero Supabase adapter usa appId como a URL do Supabase internamente
                                    appId: SUPABASE_CONFIG.url,
                                    supabaseUrl: SUPABASE_CONFIG.url,
                                    supabaseKey: SUPABASE_CONFIG.key,
                                    url: SUPABASE_CONFIG.url,
                                    key: SUPABASE_CONFIG.key
                                }, ROOM_NAME);
                                NetworkService._setupRoom(r, 'supabase');
                                console.log('[NetworkService] ✅ Signaling via Supabase estabelecido.');
                                NetworkService.updateTimeline('supabase', 'connected', 'Sinalização via Supabase ativa!');
                            } catch (e) {
                                NetworkService.updateTimeline('supabase', 'error', 'Erro no Signaling', e.message);
                            }
                        }
                    }

                    // 3º Nível: Resgate de Dados (Caminho final) - Porto Seguro aos 4min
                    let cloudTimeLeft = 120;
                    const updateCloudCountdown = () => {
                        const el = document.getElementById('p2p-timer-badge');
                        if (el) el.textContent = peerCount > 0 ? 'Conectado' : `Resgate em ${cloudTimeLeft}s`;
                        if (peerCount === 0 && cloudTimeLeft > 0) {
                            cloudTimeLeft--;
                            setTimeout(updateCloudCountdown, 1000);
                        }
                    };
                    updateCloudCountdown();

                    cloudFallbackTimer = setTimeout(async () => {
                        if (peerCount === 0) {
                            console.warn('[NetworkService] 💀 4min isolado. Iniciando resgate de dados emergencial...');
                            this.updateTimeline('cloud', 'searching', 'Baixando snapshot global (Cloud Resurrection)...');

                            const { FireproofService } = await import('./FireproofService.js');
                            await FireproofService.recoverFromCloud();
                            NetworkService.updateTimeline('cloud', 'connected', 'Estado global recuperado com sucesso!');
                        }
                    }, 120000);
                }, 60000);
            }
        }, 60000);
    },

    /**
     * Inicializa a estratégia via Supabase Realtime (Trystero).
     * @deprecated Use o fluxo dentro do startFallbackTimer para melhor clareza.
     */
    async initSupabaseFallback(url, key) {
        // Mantido apenas para compatibilidade se invocado diretamente, mas preferimos o fluxo do timer.
        try {
            const { joinRoom: joinSupabase } = await import('https://esm.sh/trystero@0.22.0/supabase');
            const r = joinSupabase({ appId: APP_ID, supabaseUrl: url, supabaseKey: key }, ROOM_NAME);
            this._setupRoom(r, 'supabase');
        } catch (e) { }
    },

    /**
     * Tenta restabelecer a conexão de rede do zero.
     * Útil para mobile wake-up ou quando a rede parece morta.
     */
    async reconnect() {
        console.warn('[NetworkService] 🔄 Reiniciando motor de rede...');

        // Limpa estado anterior se existir
        if (room && typeof room.leave === 'function') {
            try { room.leave(); } catch (e) { }
        }
        if (roomTorrent && typeof roomTorrent.leave === 'function') {
            try { roomTorrent.leave(); } catch (e) { }
        }

        room = null;
        roomTorrent = null;
        peersMap = {};
        NetworkService.updatePeerCountUI(0);

        if (fallbackTimer) clearTimeout(fallbackTimer);
        if (cloudFallbackTimer) clearTimeout(cloudFallbackTimer);

        return NetworkService.init();
    },

    /**
     * Verifica se a rede pode ser reiniciada (lockout de 1 minuto).
     * @returns {{ can: boolean, remaining: number }}
     */
    canReconnect() {
        const now = Date.now();
        const diff = now - lastInitTime;
        const limit = 1 * 60 * 1000; // 1 minuto (60s)

        return {
            can: diff >= limit,
            remaining: Math.max(0, Math.ceil((limit - diff) / 1000))
        };
    },

    /**
     * Helper para detectar se o app está rodando em dispositivo móvel.
     * @returns {boolean}
     */
    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    },



    /**
     * Inicializa a estratégia concomitante via Torrent.
     */
    async initTorrentFallback() {
        try {
            const { joinRoom: joinRoomTorrent } = await import('https://esm.sh/trystero@0.22.0/torrent');
            const r = joinRoomTorrent({ appId: APP_ID }, ROOM_NAME);
            NetworkService._setupRoom(r, 'torrent');
            console.log('[NetworkService] 🧲 Fallback via Torrent Ativo');
        } catch (e) {
            console.error('[NetworkService] ❌ Falha ao carregar Fallback Torrent:', e);
            NetworkService.updateTimeline('torrent', 'error', 'Erro no Torrent', e.message);
        }
    },

    statusFallback() {
        this.updateTimeline('nostr', 'error', 'Falha na conexão P2P');
    },

    /**
     * Carrega o módulo Trystero com fallback de CDN.
     * @private
     */
    async _loadTrystero() {
        // CRITICAL: NÃO ALTERAR OS LINKS ABAIXO. Outros CDNs (Skypack/Unpkg) falham ao construir dependências WebRTC.
        const sources = [
            'https://esm.sh/trystero@0.22.0',
            'https://esm.sh/trystero@0.22.0/nostr'
        ];
        let lastErr;
        for (const src of sources) {
            try {
                return await import(src);
            } catch (e) {
                console.warn(`[NetworkService] CDN ${src} falhou:`, e.message);
                lastErr = e;
            }
        }
        throw lastErr;
    },

    /**
     * Configura os canais de comunicação e handlers de peer join/leave.
     * @private
     */
    _setupRoom(r, type) {
        if (type === 'primary') room = r;
        else roomTorrent = r;

        // Registra canais (actions)
        const [sendProposal, receiveProposal] = r.makeAction('proposal');
        const [sendVote, receiveVote] = r.makeAction('vote');
        const [sendSyncReq, receiveSyncReq] = r.makeAction('sync_req');
        const [sendSyncRes, receiveSyncRes] = r.makeAction('sync_res');
        const [sendNick, receiveNick] = r.makeAction('nick_sync');

        // Define broadcasts combinados se as duas salas existirem
        const originalProposal = this.broadcastProposal;
        this.broadcastProposal = (data) => {
            if (originalProposal && type === 'torrent') originalProposal(data);
            sendProposal(data);
        };

        const originalVote = this.broadcastVote;
        this.broadcastVote = (data) => {
            if (originalVote && type === 'torrent') originalVote(data);
            sendVote(data);
        };

        const originalSync = this.requestSync;
        this.requestSync = async () => {
            if (originalSync && type === 'torrent') originalSync();
            const root = await import('./FireproofService.js').then(m => m.FireproofService.getRootCID());
            sendSyncReq({ ts: Date.now(), root });
        };

        this.sendSyncData = (data, targetId) => {
            // Tenta enviar para o peer específico na sala onde ele está
            try { sendSyncRes(data, targetId); } catch (e) { }
        };

        // Handlers de recebimento → delegam para o VotacaoService
        receiveProposal((data, peerId) => {
            // Proteção contra payload excessivo (Mitigação de inundação)
            const payloadSize = JSON.stringify(data).length;
            if (payloadSize > 500000) { // 500KB limite para propostas
                console.warn(`[P2P] 🛡️ Payload de proposta recusado de ${peerId} (tamanho: ${payloadSize} bytes)`);
                return;
            }

            console.log(`[P2P] 📥 Proposal de ${peerId}`);
            onProposalReceived(data, peerId);
        });

        receiveVote((data, peerId) => onVoteReceived(data, peerId));
        receiveSyncReq((data, peerId) => onSyncRequest(data, peerId));
        receiveSyncRes((data, peerId) => onSyncResponse(data, peerId));

        // Troca de identidade entre peers (nick + UUID do sistema + tipo de nó)
        receiveNick((payload, peerId) => {
            // Suporta formato antigo (string) e novo (objeto { nick, usuarioId })
            const nick = typeof payload === 'string' ? payload : payload.nick;
            const usuarioId = typeof payload === 'object' ? payload.usuarioId : null;
            const isSupernode = typeof payload === 'object' ? !!payload.isSupernode : false;

            peersMap[peerId] = { ...peersMap[peerId], nick, usuarioId, isSupernode };
            console.log(`[P2P] 🪪 Identidade recebida de ${peerId}: nick=${nick}, usuarioId=${usuarioId}, Supernode=${isSupernode}`);
            this.updatePeerCountUI(Object.keys(peersMap).length);

            // Persistência de peers conhecidos (para Radar Offline e Banning)
            this._salvarPeersRecentes(nick, peerId, usuarioId);
        });

        // Peer entrou
        r.onPeerJoin((peerId) => {
            console.log(`[P2P] 🟢 Peer conectado: ${peerId}`);
            peersMap[peerId] = peersMap[peerId] || { nick: '...', isSupernode: false };
            this.updatePeerCountUI(Object.keys(peersMap).length);

            // Envia nossa identidade completa para o novo peer (nick, UUID e capacidade de Supernode)
            import('../../utils/deviceUtils.js').then(async m => {
                const isSupernode = await m.DeviceUtils.isSupernodeCapable();
                const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
                const meuUsuarioId = localStorage.getItem('usuarioId') || null;
                sendNick({ nick: meuNick, usuarioId: meuUsuarioId, isSupernode }, peerId);
            });

            // Solicita sincronização enviando nosso estado atual (Bootstrapping)
            import('./FireproofService.js').then(async m => {
                const root = await m.FireproofService.getRootCID();
                onSyncRequest({ root }, peerId);
            });
        });

        // Peer saiu
        r.onPeerLeave((peerId) => {
            console.log(`[P2P] 🔴 Peer desconectou: ${peerId}`);
            delete peersMap[peerId];
            this.updatePeerCountUI(Object.keys(peersMap).length);
        });
    },

    // ── Helpers de UI ──────────────────────────────────────────────────────

    /**
     * Resolve a identidade completa de um peer pelo seu selfId Trystero.
     * @param {string} trysteroId - O selfId do peer na sessão atual.
     * @returns {{ nick: string, usuarioId: string|null }}
     */
    resolverUsuario(trysteroId) {
        const peer = peersMap[trysteroId];
        return {
            nick: peer?.nick || trysteroId,
            usuarioId: peer?.usuarioId || null
        };
    },

    /**
     * Retorna o usuarioId do sistema a partir de um trysteroId.
     * Usado por VotacaoService para registrar votos com o UUID correto.
     * @param {string} trysteroId
     * @returns {string} usuarioId ou o trysteroId como fallback
     */
    getUsuarioId(trysteroId) {
        return peersMap[trysteroId]?.usuarioId || trysteroId;
    },

    /**
     * Atualiza a Timeline P2P com feedback visual.
     * @param {string} step - ID do passo (nostr, torrent, supabase, cloud).
     * @param {'searching'|'connected'|'error'|'idle'} status 
     * @param {string} message - Mensagem curta do status atual.
     * @param {string|null} errorMsg - Log de erro opcional.
     */
    updateTimeline(step, status, message, errorMsg = null) {
        const stepEl = document.getElementById(`step-${step}`);
        const barEl = document.getElementById('p2p-timeline-bar');
        const actionEl = document.getElementById('p2p-current-action');
        const errorEl = document.getElementById('p2p-error-log');

        if (!stepEl || !barEl || !actionEl) return;

        // Limpa estados de outros passos (apenas um ativo por vez no progresso visual)
        document.querySelectorAll('.step-item').forEach(el => el.classList.remove('active', 'searching'));

        stepEl.classList.add('step-item', 'active', status);

        // Atualiza Progresso da Barra
        const progressMap = { nostr: '0%', torrent: '33%', supabase: '66%', cloud: '100%' };
        barEl.style.width = progressMap[step] || '0%';

        // Atualiza Mensagem de Ação
        actionEl.textContent = message;

        // Trata Log de Erro
        if (errorMsg && errorEl) {
            errorEl.textContent = `Erro: ${errorMsg}`;
            errorEl.classList.remove('hidden');
        } else if (errorEl) {
            errorEl.classList.add('hidden');
        }
    },

    /**
     * Helper para persistir peers conhecidos em localStorage.
     * @private
     */
    _salvarPeersRecentes(nick, peerId, usuarioId) {
        const recent = JSON.parse(localStorage.getItem('recent_peers') || '[]');
        const idx = recent.findIndex(p => p.usuarioId === usuarioId || p.peerId === peerId);

        const peerData = { nick, peerId, usuarioId, lastSeen: Date.now() };

        if (idx >= 0) recent[idx] = peerData;
        else recent.unshift(peerData);

        // Mantém top 50
        localStorage.setItem('recent_peers', JSON.stringify(recent.slice(0, 50)));
    },

    /**
     * Atualiza contador de peers na UI.
     */
    updatePeerCountUI(count) {
        peerCount = count;

        // Atualiza o pill button na sidebar
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        if (elSidebarCount) elSidebarCount.textContent = count;

        // Atualiza o badge de status (cor)
        const badge = document.getElementById('status-badge');
        if (badge) {
            badge.className = `status-badge ${count > 0 ? 'online' : 'offline'}`;
        }

        if (count > 0) {
            // Se conectou, marca o passo ativo como conectado
            const activeStep = document.querySelector('.step-item.active');
            if (activeStep) {
                activeStep.classList.remove('searching', 'error');
                activeStep.classList.add('connected');
                const actionEl = document.getElementById('p2p-current-action');
                if (actionEl) actionEl.textContent = `Conectado com ${count} par(es).`;
            }
        }
    },

    // Placeholders (sobrescritos em _setupRoom)
    broadcastProposal: () => { },
    broadcastVote: () => { },
    requestSync: () => { },
    sendSyncData: () => { }
};