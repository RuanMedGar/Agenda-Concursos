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

/** @type {Object} Mapa de peers conectados: { [peerId]: { nick } } */
export let peersMap = {};

/** @type {number} Quantidade de peers conectados */
export let peerCount = 0;

/** @type {string|null} selfId extraído do Trystero */
export let selfId = null;
/** @type {Object|null} Sala P2P via Torrent */
export let roomTorrent = null;
/** @type {number|null} ID do timer de fallback */
let fallbackTimer = null;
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
        console.log('[NetworkService] 🌐 Inicializando...');
        lastInitTime = Date.now();
        this.setStatus('st-item-trystero', 'Carregando...', 'warning');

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
            this.setStatus('st-item-trystero', 'Indisponível', 'error');
            this.setStatus('st-item-strategy', 'Erro ao carregar lib', 'error');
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

            this._setupRoom(r, 'primary');
            this.setStatus('st-item-trystero', 'Conectado', 'active');
            this.setStatus('st-item-strategy', 'P2P: Escutando', 'warning');
            console.log(`[NetworkService] 📡 Conectado na sala "${ROOM_NAME}"`);

            // 3. Inicia timer de fallback (30 segundos)
            this.startFallbackTimer();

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
            this.statusFallback();
        }
    },

    /**
     * Inicia o cronômetro para fallback via Bittorrent.
     */
    startFallbackTimer() {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        fallbackTimer = setTimeout(() => {
            if (peerCount === 0) {
                console.log('[NetworkService] ⏳ 30s sem pares. Iniciando fallback Torrent...');
                this.initTorrentFallback();
            }
        }, 30000);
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
        this.updatePeerCountUI(0);

        if (fallbackTimer) clearTimeout(fallbackTimer);

        return this.init();
    },

    /**
     * Verifica se a rede pode ser reiniciada (lockout de 3 minutos).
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
            this.setStatus('st-item-strategy', 'Fallback: Torrent', 'warning');
            // CRITICAL: NÃO ALTERAR. O uso do esm.sh@0.22.0 é necessário para evitar erros de build de polyfills P2P.
            const { joinRoom: joinRoomTorrent } = await import('https://esm.sh/trystero@0.22.0/torrent');

            const r = joinRoomTorrent({ appId: APP_ID }, ROOM_NAME);
            this._setupRoom(r, 'torrent');
            console.log('[NetworkService] 🧲 Fallback via Torrent Ativo');
        } catch (e) {
            console.error('[NetworkService] ❌ Falha ao carregar Fallback Torrent:', e);
            this.setStatus('st-item-strategy', 'Erro no Fallback', 'error');
        }
    },

    statusFallback() {
        this.setStatus('st-item-trystero', 'Erro', 'error');
        this.setStatus('st-item-strategy', 'Falha na conexão', 'error');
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
            console.log(`[P2P] 📥 Proposal de ${peerId}`);
            onProposalReceived(data, peerId);
        });
        receiveVote((data, peerId) => onVoteReceived(data, peerId));
        receiveSyncReq((data, peerId) => onSyncRequest(data, peerId));
        receiveSyncRes((data, peerId) => onSyncResponse(data, peerId));

        // Troca de identidade entre peers (nick + UUID do sistema)
        receiveNick((payload, peerId) => {
            // Suporta formato antigo (string) e novo (objeto { nick, usuarioId })
            const nick = typeof payload === 'string' ? payload : payload.nick;
            const usuarioId = typeof payload === 'object' ? payload.usuarioId : null;
            peersMap[peerId] = { ...peersMap[peerId], nick, usuarioId };
            console.log(`[P2P] 🪪 Identidade recebida de ${peerId}: nick=${nick}, usuarioId=${usuarioId}`);
            this.updatePeerCountUI(Object.keys(peersMap).length);
        });

        // Peer entrou
        r.onPeerJoin((peerId) => {
            console.log(`[P2P] 🟢 Peer conectado: ${peerId}`);
            peersMap[peerId] = peersMap[peerId] || { nick: '...' };
            this.updatePeerCountUI(Object.keys(peersMap).length);

            // Envia nossa identidade completa para o novo peer (nick de exibição + UUID do sistema)
            const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
            const meuUsuarioId = localStorage.getItem('usuarioId') || null;
            sendNick({ nick: meuNick, usuarioId: meuUsuarioId }, peerId);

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
     * Atualiza um item de status na sidebar.
     */
    setStatus(id, text, type) {
        const el = document.getElementById(id);
        if (!el) return;
        el.className = `status-item ${type || ''}`;
        const span = el.querySelector('span:last-child');
        if (span) span.textContent = text;
    },

    /**
     * Atualiza contador de peers na UI.
     */
    updatePeerCountUI(count) {
        peerCount = count;

        // Atualiza o pill button na sidebar
        const elPill = document.getElementById('floating-peers-count');
        if (elPill) elPill.textContent = count;

        // Atualiza o badge de status (cor)
        const badge = document.getElementById('status-badge');
        if (badge) {
            badge.className = `status-badge ${count > 0 ? 'online' : 'offline'}`;
        }

        if (count > 0) {
            this.setStatus('st-item-strategy', 'P2P: Conectado', 'active');
        }
    },

    // Placeholders (sobrescritos em _setupRoom)
    broadcastProposal: () => { },
    broadcastVote: () => { },
    requestSync: () => { },
    sendSyncData: () => { }
};