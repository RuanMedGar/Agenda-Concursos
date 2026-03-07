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

import { TrysteroAdapter } from './TrysteroAdapter.js';

// ── Estado global ──────────────────────────────────────────────────────────

/** @type {Object|null} Sala ativa do Trystero */
export let room = null;

/** @type {Object} Mapa de peers conectados: { [peerId]: { nick, usuarioId } } */
export let peersMap = {};

/** @type {number} Quantidade de peers conectados */
export let peerCount = 0;

/** @type {boolean} Indica se o nó está operando via resiliência de nuvem (fallback) */
export let isCloudMode = false;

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
     * Retorna o modo de sincronização atual.
     * @returns {'p2p' | 'cloud'}
     */
    getSyncMode() {
        return isCloudMode ? 'cloud' : 'p2p';
    },

    /**
     * Registra os callbacks de rede usados pelo VotacaoService.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes, onProposalCancel }) {
        onProposalReceived = onProposal;
        onVoteReceived = onVote;
        onSyncRequest = onSyncReq;
        onSyncResponse = onSyncRes;
        this.onProposalCancelReceived = onProposalCancel;
    },

    /**
     * Carrega o Trystero e conecta na sala principal.
     */
    async init() {
        console.log('[NetworkService] 🌐 Inicializando v2...');
        isCloudMode = false;
        lastInitTime = Date.now();
        NetworkService.updateTimeline('nostr', 'searching', 'Iniciando Conexão de Rede...');

        // 1. Configura identidades baseadas no Trystero
        try {
            selfId = TrysteroAdapter.getSelfId();
            console.log('[NetworkService] ✅ Trystero pronto. selfId:', selfId);
        } catch (e) {
            console.error('[NetworkService] ❌ Erro ao configurar Trystero (SSOT):', e);
            NetworkService.updateTimeline('nostr', 'error', 'Falha na Conexão', e.message);
            return;
        }

        // 2. Entra na sala (Se já estiver em uma sala, ignoramos)
        if (room || roomTorrent) return;

        NetworkService.updateTimeline('nostr', 'searching', 'Buscando usuários (Nostr + Torrent)...');

        // Corrida Inicial: Disparamos as conexões simultaneamente sem usar 'await' bloqueante
        const promessasSinalizacao = [];

        // 2.1 Nostr Room
        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const rNostr = TrysteroAdapter.joinRoom('nostr', {
                    relayRedundancy: 2
                });

                NetworkService._setupRoom(rNostr, 'primary');
                console.log(`[NetworkService] 📡 Nostr Signaling disparado na sala "${ROOM_NAME}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Nostr Signaling:', e);
                resolve();
            }
        }));

        // 2.2 Torrent Room
        promessasSinalizacao.push(new Promise(async (resolve) => {
            try {
                const rTorrent = TrysteroAdapter.joinRoom('torrent');
                NetworkService._setupRoom(rTorrent, 'torrent');
                console.log(`[NetworkService] 🧲 Torrent Signaling disparado na sala "${ROOM_NAME}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Torrent Signaling:', e);
                resolve();
            }
        }));

        await Promise.all(promessasSinalizacao);

        // 3. Inicia timer de segurança para Isolamento (10 segundos)
        NetworkService.startIsolationTimer();

        // 3.5. Invoca a configuração do Fireproof após a sala P2P ser montada
        import('./FireproofService.js').then(m => m.FireproofService.setupTrysteroConnector());

        // 4. Listeners para Mobile Wake-Up e Reconexão
        if (!this._reconnectListenersAdded) {
            this._reconnectListenersAdded = true;

            document.addEventListener('visibilitychange', () => {
                const isMobile = this.isMobile();

                if (document.visibilityState === 'visible') {
                    console.log(`[NetworkService] 👁️ Foco detectado (${isMobile ? 'Mobile' : 'Desktop'}). Verificando rede...`);

                    if (peerCount === 0) {
                        if (isMobile) {
                            this.reconnect();
                        } else {
                            console.log('[NetworkService] 🖥️ Desktop em idle. Conexão mantida.');
                        }
                    } else {
                        // Se já tem pares, apenas solicita uma sincronização de rotina
                        this.requestSync();
                    }
                } else if (document.visibilityState === 'hidden') {
                    // 1. Derrubada Graciosa no Background (Fase 5)
                    if (isMobile) {
                        console.warn('[NetworkService] 🛌 Mobile em background. Interrompendo rede para economizar bateria...');
                        this.stop();
                    }
                }
            });

            window.addEventListener('online', () => {
                console.warn(`[NetworkService] 🌐 Internet detectada. Forçando reconexão...`);
                this.reconnect();
            });
        }
    },

    /**
     * Inicia o cronômetro para Isolamento Total:
     * Disparado quando nenhuma resposta P2P chega em 3 minutos.
     * Marca o nó como isolado, o que futuramente ativará o pull do Supabase.
     */
    startIsolationTimer() {
        if (fallbackTimer) clearTimeout(fallbackTimer);

        fallbackTimer = setTimeout(async () => {
            if (peerCount === 0) {
                console.warn('[NetworkService] ⏳ 60 segundos sem pares. Estado assumido: ISOLAMENTO TOTAL.');
                NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');

                // Ativa conector nativo Fireproof e tenta recuperação
                import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
            }
        }, 60000); // 60s (Fase de Reconhecimento Rápido)
    },

    /**
     * Inicializa a estratégia via Supabase Realtime (Trystero).
     * @deprecated Use o fluxo dentro do startFallbackTimer para melhor clareza.
     */
    async initSupabaseFallback(url, key) {
        // Mantido apenas para compatibilidade se invocado diretamente, mas preferimos o fluxo do timer.
        try {
            const r = TrysteroAdapter.joinRoom('supabase', { supabaseUrl: url, supabaseKey: key });
            this._setupRoom(r, 'supabase');
        } catch (e) { }
    },

    /**
     * Interrompe o motor de rede e libera recursos.
     * Útil para poupar bateria no background ou resetar o estado.
     */
    stop() {
        console.warn('[NetworkService] 🛑 Parando motor de rede...');

        // 1. Abandona as salas Trystero (Notifica os pares automaticamente)
        if (room && typeof room.leave === 'function') {
            try { room.leave(); } catch (e) { }
        }
        if (roomTorrent && typeof roomTorrent.leave === 'function') {
            try { roomTorrent.leave(); } catch (e) { }
        }

        // 1.5. Notifica o Fireproof para parar comunicações P2P e limpar assinaturas
        import('./FireproofService.js').then(m => m.FireproofService.teardownTrysteroConnector());

        // 2. Limpa referências e estados
        room = null;
        roomTorrent = null;
        peersMap = {};
        this._teardownLock = false;

        // 3. Pausa reconexões automáticas de relays (Battery Saving v0.22.0)
        TrysteroAdapter.pauseReconnection();

        // 4. Notifica UI
        NetworkService.updatePeerCountUI(0);
        this.updateTimeline('nostr', 'idle', 'Rede interrompida (Sleeping)');
    },

    /**
     * Tenta restabelecer a conexão de rede do zero.

     * Útil para mobile wake-up ou quando a rede parece morta.
     */
    async reconnect() {
        console.warn('[NetworkService] 🔄 Reiniciando motor de rede...');
        TrysteroAdapter.resumeReconnection();
        this.stop();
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





    statusFallback() {
        this.updateTimeline('nostr', 'error', 'Falha na Conexão Direta');
    },

    // Carregamento agora é via Import Map / SSOT (deps.js)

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
        const [sendProposalCancel, receiveProposalCancel] = r.makeAction('prop_cancel');

        // 🔥 Fireproof P2P Transport (Fase 6)
        const [sendGetBlock, receiveGetBlock] = r.makeAction('fp-get-block');
        const [sendCarChunk, receiveCarChunk] = r.makeAction('fp-car-chunk');

        // Exposição para o FireproofService
        this.requestBlock = (cid, targetId) => sendGetBlock({ cid }, targetId);
        this.deliverBlock = (data, targetId, metadata) => sendCarChunk(data, targetId, metadata);

        receiveGetBlock((data, peerId) => {
            if (this.onBlockRequested) this.onBlockRequested(data.cid, peerId);
        });

        receiveCarChunk((data, peerId, metadata) => {
            if (this.onBlockReceived) this.onBlockReceived(data, metadata, peerId);
        });

        // Define broadcasts combinados se as duas salas existirem
        const originalProposal = this.broadcastProposal;
        this.broadcastProposal = (data) => {
            if (originalProposal && type === 'torrent') originalProposal(data);
            sendProposal(data);
        };

        const originalCancel = this.broadcastProposalCancel;
        this.broadcastProposalCancel = (data) => {
            if (originalCancel && type === 'torrent') originalCancel(data);
            sendProposalCancel(data);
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
        receiveProposalCancel((data, peerId) => {
            if (this.onProposalCancelReceived) this.onProposalCancelReceived(data, peerId);
        });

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

            // Fase 3: Desmame Dinâmico (Single-Channel Survivor / Teardown)
            if (this.isMobile()) {
                // Previne de executar o teardown várias vezes se vários pares aparecerem num décimo de segundo
                if (this._teardownLock) return;

                // Casos:
                // 1) Encontramos um Supernode? Ótimo, nós podemos dormir tranquilos e ABANDONAR totalmente o Torrent E o Nostr.
                //    O Supernode mantém a ponte aberta e compartilha com a malha quem entrar depois.
                // 2) Não tem Supernode na sala? Então foi uma Corrida de Só Celulares (Light Nodes). 
                //    Precisamos aplicar o SINGLE-CHANNEL SURVIVOR: Fechar a rede que foi mais devagar e preserver a vitoriosa como âncora.

                if (isSupernode) {
                    this._teardownLock = true;
                    console.warn('[NetworkService] 🔋 Fase 3 (Desmame Total): Supernode encontrado. Trancando Tracker e Relay (Operação 100% WebRTC P2P)...');
                    if (roomTorrent) { try { roomTorrent.leave(); } catch (e) { } roomTorrent = null; this.updateTimeline('torrent', 'idle', 'Abatido (Economia Base)'); }
                    if (room) { try { room.leave(); } catch (e) { } room = null; this.updateTimeline('nostr', 'idle', 'Abatido (Economia Base)'); }
                } else {
                    // Nós encerramos APENAS a conexão secundária, elegendo a atual (type) como a principal
                    if (type === 'primary' && roomTorrent) {
                        this._teardownLock = true;
                        console.log('[NetworkService] 🔋 Fase 3 (Single-Channel Survivor): Nostr venceu, trancando Tracker de Torrent...');
                        try { roomTorrent.leave(); } catch (e) { } roomTorrent = null;
                        this.updateTimeline('torrent', 'idle', 'Tracker desligado');
                    } else if (type === 'torrent' && room) {
                        this._teardownLock = true;
                        console.log('[NetworkService] 🔋 Fase 3 (Single-Channel Survivor): Torrent venceu, trancando Relay de Nostr...');
                        try { room.leave(); } catch (e) { } room = null;
                        this.updateTimeline('nostr', 'idle', 'Relay desligado');
                    }
                }
            }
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

            // Fase 4: Gatilho Oportunista (Rede Frágil)
            this._checkFragileNetwork();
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
        const modeBadge = document.getElementById('p2p-connection-mode');

        if (!stepEl || !barEl || !actionEl) return;

        // Limpa estados de outros passos
        document.querySelectorAll('.step-item').forEach(el => {
            el.classList.remove('active', 'searching', 'connected', 'error', 'idle');
        });

        // Adiciona o estado atual
        stepEl.classList.add('step-item', status);
        if (status === 'searching' || status === 'connected') {
            stepEl.classList.add('active');
        }

        // Atualiza Progresso da Barra
        const progressMap = { nostr: '12%', torrent: '38%', supabase: '63%', cloud: '88%' };
        barEl.style.width = progressMap[step] || '0%';

        // Atualiza Mensagem de Ação e Badge de Modo
        actionEl.textContent = message;

        if (modeBadge) {
            const labelMap = {
                searching: '🔍 Buscando Pares...',
                connected: '🤝 Conexão Direta',
                error: '❌ Erro de Rede',
                idle: '🛌 Modo Economia'
            };
            modeBadge.textContent = labelMap[status] || 'Sincronizando...';
            modeBadge.className = `badge badge-${status === 'connected' ? 'success' : (status === 'searching' ? 'warning' : 'danger')} text-[10px]`;
        }

        // Sincroniza o Badge do Header/Sidebar (Pill resumo)
        const mainBadge = document.getElementById('status-badge');
        if (mainBadge) {
            mainBadge.className = 'status-badge ' + status;
        }

        // Caso especial: se o passo for cloud e o status for connected, mudamos o modo para "Nuvem"
        if (step === 'cloud' && status === 'connected' && modeBadge) {
            isCloudMode = true;
            modeBadge.textContent = '☁️ Modo Nuvem (Resiliência)';
            modeBadge.className = 'badge badge-info text-[10px]';
        } else if (status === 'connected') {
            isCloudMode = false;
        }

        // Trata Log de Erro
        if (errorMsg && errorEl) {
            errorEl.textContent = `Erro: ${errorMsg}`;
            errorEl.classList.remove('hidden');
        } else if (errorEl) {
            errorEl.classList.add('hidden');
        }
    },

    /**
     * Fase 4: Oportunismo de Supernode.
     * Salva o estado atual P2P no Supabase apenas se a rede ficar muito isolada (ex: sobrou apenas você e 1 mobile),
     * removendo totalmente o gargalo do banco de dados na operação normal.
     */
    _checkFragileNetwork() {
        // Se for um Mobile (Light Node), não tentamos ancorar a nuvem.
        if (this.isMobile()) return;

        // Se sobrou apenas 1 peer com você na rede (total de 2 na sala) 
        // ou se a rede ficou vazia repentinamente.
        if (peerCount <= 1) {
            console.log('[NetworkService] ⚓ Fase 4 (Gatilho Oportunista): Supernode detectou rede frágil.');
            import('./FireproofService.js').then(async m => {
                const root = await m.FireproofService.getRootCID();
                if (root) {
                    try {
                        const { SupabaseService } = await import('./SupabaseService.js');
                        console.log('[NetworkService] 🛡️ Gerando snapshot de nuvem preventivo...');
                        const carBlob = await m.FireproofService.exportToCAR();
                        await SupabaseService.saveSnapshot(root, carBlob);
                        console.log('[NetworkService] 🛡️ Backup (Root CID + CAR) concluído pelo Supernode.');
                    } catch (err) {
                        console.error('[NetworkService] ❌ Erro ao ancorar estado na nuvem:', err);
                    }

                    if (peerCount === 0) {
                        this.updateTimeline('cloud', 'connected', 'Malha local caiu. Operando em Nuvem.');
                    }
                }
            });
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
     * Atualiza a UI com o número de peers.
     */
    updatePeerCountUI(count) {
        peerCount = count;

        // Atualiza o pill button na sidebar
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        const elFloat = document.getElementById('floating-peers-count');
        const modeBadge = document.getElementById('p2p-connection-mode');

        if (elSidebarCount) elSidebarCount.textContent = count;
        if (elFloat) elFloat.textContent = count;

        // Atualiza Badge do Header/Sidebar
        const mainBadge = document.getElementById('status-badge');
        if (mainBadge) {
            mainBadge.className = 'status-badge ' + (count > 0 ? 'connected' : 'searching');
        }

        // Se encontrou alguém, atualiza o rótulo de modo
        if (count > 0 && modeBadge) {
            isCloudMode = false;
            modeBadge.textContent = `🤝 Usuários Ativos (${count})`;
            modeBadge.className = 'badge badge-success text-[10px]';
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
    broadcastProposalCancel: () => { },
    requestSync: () => { },
    sendSyncData: () => { },

    // Placeholders Fireproof (Fase 6)
    requestBlock: () => { },
    deliverBlock: () => { },
    onBlockRequested: null,
    onBlockReceived: null,

    onBlockReceived: null
};