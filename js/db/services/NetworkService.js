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
import { DeviceUtils } from '../../utils/deviceUtils.js';
import {
    ROOM_NAME,
    P2P_ISOLATION_TIMEOUT_MS,
    P2P_PROPOSAL_LIMIT_BYTES,
    P2P_HEARTBEAT_INTERVAL_MS,
    P2P_WAKEUP_GAP_LIMIT_MS,
    P2P_RECONNECT_LOCKOUT_MS
} from '../../utils/constants.js';

// ── Estado global ──────────────────────────────────────────────────────────
export let isolationTargetTime = 0;
let lastHeartbeat = Date.now();
let heartbeatInterval = null;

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

/** @type {Object} Mapa de raízes conhecidas e quem as possui: { [rootCID]: Set<peerId> } */
export let rootPeersMap = {};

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

// ── NetworkService ─────────────────────────────────────────────────────────

export const NetworkService = {

    /**
     * Retorna o modo de sincronização atual.
     * @returns {'p2p' | 'cloud'}
     */
    getSyncMode() {
        // Se estamos sozinhos, os updates nunca chegariam ao destino via P2P.
        // Forçamos Cloud Mode ativo para que as modificações locais subam pro Storage/Supabase.
        return (isCloudMode || peerCount === 0) ? 'cloud' : 'p2p';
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

        // 2.1 Nostr Room (Primary)
        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const rNostr = TrysteroAdapter.joinRoom('nostr', {
                    relayRedundancy: 2
                });

                this._setupRoom(rNostr, 'primary');
                console.log(`[NetworkService] 📡 Nostr Signaling disparado na sala "${ROOM_NAME}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Nostr Signaling:', e);
                resolve();
            }
        }));

        // 2.2 Torrent Room (Fallback/Secondary)
        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const rTorrent = TrysteroAdapter.joinRoom('torrent');
                this._setupRoom(rTorrent, 'torrent');
                console.log(`[NetworkService] 🧲 Torrent Signaling disparado na sala "${ROOM_NAME}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Torrent Signaling:', e);
                resolve();
            }
        }));

        await Promise.all(promessasSinalizacao);

        // 3. Inicia timer de segurança para Isolamento (60 segundos)
        NetworkService.startIsolationTimer();

        // Notifica o modal sobre o início da busca para ativar a contagem regressiva
        this.updatePeerCountUI(0);

        // 3.5. Invoca a configuração do Fireproof após a sala P2P ser montada
        import('./FireproofService.js').then(m => m.FireproofService.setupTrysteroConnector());

        // 4. Listeners para Mobile Wake-Up e Reconexão
        if (!this._reconnectListenersAdded) {
            this._reconnectListenersAdded = true;

            document.addEventListener('visibilitychange', () => {
                const isMobile = this.isMobile();

                // 📱 Ações de Foco/Background exclusivas para Mobile / Light Nodes
                if (!isMobile) return;

                if (document.visibilityState === 'visible') {
                    console.log(`[NetworkService] 👁️ Foco detectado (Mobile). Verificando rede...`);
                    if (peerCount === 0) {
                        // Se estava isolado, tenta reencontrar a malha P2P
                        this.reconnect();
                    } else {
                        // Se já tem pares, solicita o estado mais recente
                        this.requestSync();
                    }
                } else if (document.visibilityState === 'hidden') {
                    // Derrubada Graciosa no Mobile para economizar bateria e rádio
                    console.warn('[NetworkService] 🛌 Mobile em background. Interrompendo rede...');
                    this.stop();
                }
            });

            window.addEventListener('online', () => {
                console.warn(`[NetworkService] 🌐 Internet detectada. Forçando reconexão...`);
                this.reconnect();
            });
        }

        // 5. Inicia Smart Heartbeat (Fase 6: UX Refinement)
        if (!heartbeatInterval) {
            heartbeatInterval = setInterval(() => {
                const now = Date.now();
                const gap = now - lastHeartbeat;

                // Se o gap for maior que 5 minutos (300.000ms), 
                // assumimos que o dispositivo acordou de suspensão profunda.
                if (gap > P2P_WAKEUP_GAP_LIMIT_MS) {
                    console.warn(`[NetworkService] 💓 Batimento restaurado após gap de ${Math.round(gap / 60000)}m. Forçando reconexão...`);
                    this.reconnect();
                }

                lastHeartbeat = now;
            }, P2P_HEARTBEAT_INTERVAL_MS); // Batida a cada 1 minuto (Leve)
        }
    },

    /**
     * Inicia o cronômetro para Isolamento Total:
     * Disparado quando nenhuma resposta P2P chega em 60 segundos.
     * Marca o nó como isolado, o que futuramente ativará o pull do Supabase.
     */
    startIsolationTimer() {
        if (fallbackTimer) clearTimeout(fallbackTimer);

        isolationTargetTime = Date.now() + P2P_ISOLATION_TIMEOUT_MS;

        fallbackTimer = setTimeout(async () => {
            if (peerCount === 0) {
                console.warn('[NetworkService] ⏳ 60 segundos sem pares. Estado assumido: ISOLAMENTO TOTAL.');
                isCloudMode = true;
                NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');

                // Ativa conector nativo Fireproof e tenta recuperação
                import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());

                // Notifica a UI para mudar para Modo Nuvem
                NetworkService.updatePeerCountUI(0);
            }
        }, P2P_ISOLATION_TIMEOUT_MS); // 60s (Fase de Reconhecimento Rápido)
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
        this._senders = null; // Limpa emissores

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
        const limit = P2P_RECONNECT_LOCKOUT_MS; // 1 minuto (60s)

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
        return DeviceUtils.isMobile();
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

        // 🔥 Fireproof P2P Transport (Fase Delta Sync)
        const [sendAnnounce, receiveAnnounce] = r.makeAction('fp-announce');
        const [sendRequestDelta, receiveRequestDelta] = r.makeAction('fp-req-delta');
        const [sendDeltaChunk, receiveDeltaChunk] = r.makeAction('fp-chunk');

        // Registro de Senders dinâmicos para suportar Single-Channel Survivor
        if (!this._senders) {
            this._senders = {
                proposal: { primary: null, torrent: null },
                vote: { primary: null, torrent: null },
                syncReq: { primary: null, torrent: null },
                syncRes: { primary: null, torrent: null },
                propCancel: { primary: null, torrent: null },
                fpAnnounce: { primary: null, torrent: null },
                fpReqDelta: { primary: null, torrent: null },
                fpChunk: { primary: null, torrent: null }
            };
        }

        const s = this._senders;
        const key = type === 'primary' ? 'primary' : 'torrent';

        s.proposal[key] = sendProposal;
        s.vote[key] = sendVote;
        s.syncReq[key] = sendSyncReq;
        s.syncRes[key] = sendSyncRes;
        s.propCancel[key] = sendProposalCancel;
        s.fpAnnounce[key] = sendAnnounce;
        s.fpReqDelta[key] = sendRequestDelta;
        s.fpChunk[key] = sendDeltaChunk;

        // --- Interface Pública Unificada (Dispatcher) ---

        this.announceRoot = (root) => {
            if (!root) return;
            if (room && s.fpAnnounce.primary) s.fpAnnounce.primary({ root });
            if (roomTorrent && s.fpAnnounce.torrent) s.fpAnnounce.torrent({ root });
        };

        this.requestDelta = (remoteRoot, localRoot, targetId) => {
            let finalTarget = targetId;
            if (!finalTarget && remoteRoot && rootPeersMap[remoteRoot]) {
                const peers = Array.from(rootPeersMap[remoteRoot]);
                if (peers.length > 0) {
                    finalTarget = peers[Math.floor(Math.random() * peers.length)];
                }
            }

            if (!finalTarget) return;

            const payload = { from: localRoot, to: remoteRoot };
            if (room && s.fpReqDelta.primary) s.fpReqDelta.primary(payload, finalTarget);
            if (roomTorrent && s.fpReqDelta.torrent) s.fpReqDelta.torrent(payload, finalTarget);
        };

        this.deliverDelta = (data, targetId, metadata) => {
            if (!peersMap[targetId]) return;
            if (room && s.fpChunk.primary) s.fpChunk.primary(data, targetId, metadata);
            if (roomTorrent && s.fpChunk.torrent) s.fpChunk.torrent(data, targetId, metadata);
        };

        this.broadcastProposal = (data) => {
            if (room && s.proposal.primary) s.proposal.primary(data);
            if (roomTorrent && s.proposal.torrent) s.proposal.torrent(data);
        };

        this.broadcastProposalCancel = (data) => {
            if (room && s.propCancel.primary) s.propCancel.primary(data);
            if (roomTorrent && s.propCancel.torrent) s.propCancel.torrent(data);
        };

        this.broadcastVote = (data) => {
            if (room && s.vote.primary) s.vote.primary(data);
            if (roomTorrent && s.vote.torrent) s.vote.torrent(data);
        };

        this.requestSync = async () => {
            const root = await import('./FireproofService.js').then(m => m.FireproofService.getRootCID());
            const payload = { ts: Date.now(), root };
            if (room && s.syncReq.primary) s.syncReq.primary(payload);
            if (roomTorrent && s.syncReq.torrent) s.syncReq.torrent(payload);
            if (root) this.announceRoot(root);
        };

        this.sendSyncData = (data, targetId) => {
            if (!peersMap[targetId]) return;
            if (room && s.syncRes.primary) try { s.syncRes.primary(data, targetId); } catch (e) { }
            if (roomTorrent && s.syncRes.torrent) try { s.syncRes.torrent(data, targetId); } catch (e) { }
        };

        // Handlers de recebimento
        receiveAnnounce((data, peerId) => {
            if (!data.root) return;
            console.log(`[P2P] 📢 Root anunciado por ${peerId}: ${data.root}`);
            if (!rootPeersMap[data.root]) rootPeersMap[data.root] = new Set();
            rootPeersMap[data.root].add(peerId);
            import('./FireproofService.js').then(m => m.FireproofService.connectRemote(data.root, peerId));
        });

        receiveRequestDelta((data, peerId) => {
            if (this.onDeltaRequested) this.onDeltaRequested(data.from, data.to, peerId);
        });

        receiveDeltaChunk((data, peerId, metadata) => {
            if (this.onDeltaReceived) this.onDeltaReceived(data, metadata, peerId);
        });

        receiveProposal((data, peerId) => {
            const payloadSize = JSON.stringify(data).length;
            if (payloadSize > P2P_PROPOSAL_LIMIT_BYTES) return;
            onProposalReceived(data, peerId);
        });

        receiveVote((data, peerId) => onVoteReceived(data, peerId));
        receiveSyncReq((data, peerId) => onSyncRequest(data, peerId));
        receiveSyncRes((data, peerId) => onSyncResponse(data, peerId));
        receiveProposalCancel((data, peerId) => {
            if (this.onProposalCancelReceived) this.onProposalCancelReceived(data, peerId);
        });

        // Identidade e Single-Channel Survivor
        receiveNick((payload, peerId) => {
            const nick = typeof payload === 'string' ? payload : payload.nick;
            const usuarioId = typeof payload === 'object' ? payload.usuarioId : null;
            const isSupernode = typeof payload === 'object' ? !!payload.isSupernode : false;
            const emoji = typeof payload === 'object' ? payload.emoji : null;

            peersMap[peerId] = { ...peersMap[peerId], peerId, nick, usuarioId, isSupernode, emoji };
            this.updatePeerCountUI(Object.keys(peersMap).length);
            this._salvarPeersRecentes(nick, peerId, usuarioId);

            const isNostrWinning = (type === 'primary');
            this.updateTimeline(type === 'primary' ? 'nostr' : 'torrent', 'connected', `Identidade: ${nick}`);

            if (isSupernode) {
                if (this._teardownLock) return;
                this._teardownLock = true;
                console.warn(`[NetworkService] 🔋 Fase 3 (Ancoragem): Supernode encontrado no ${type}. Desligando redundância...`);
                if (isNostrWinning && roomTorrent) {
                    try { roomTorrent.leave(); } catch (e) { } roomTorrent = null;
                    this.updateTimeline('torrent', 'idle', 'Abatido (Supernode no Nostr)');
                } else if (!isNostrWinning && room) {
                    try { room.leave(); } catch (e) { } room = null;
                    this.updateTimeline('nostr', 'idle', 'Abatido (Supernode no Torrent)');
                }
            } else if (!this._teardownLock && isNostrWinning && roomTorrent) {
                this._teardownLock = true;
                console.log('[NetworkService] 🔋 Fase 3 (Single-Channel Survivor): Nostr vencedor, desligando redundância Torrent.');
                try { roomTorrent.leave(); } catch (e) { } roomTorrent = null;
                this.updateTimeline('torrent', 'idle', 'Tracker desligado');
            }
        });

        r.onPeerJoin((peerId) => {
            console.log(`[P2P] 🟢 Peer conectado: ${peerId}`);
            peersMap[peerId] = peersMap[peerId] || { peerId, nick: '...', isSupernode: false };
            this.updatePeerCountUI(Object.keys(peersMap).length);

            const sendMyIdentity = async () => {
                const isSupernode = await DeviceUtils.isSupernodeCapable();
                const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
                const meuUsuarioId = localStorage.getItem('usuarioId') || null;
                const meuEmoji = localStorage.getItem('userEmoji') || '👤';
                sendNick({ nick: meuNick, usuarioId: meuUsuarioId, isSupernode, emoji: meuEmoji }, peerId);
            };
            sendMyIdentity();

            import('./FireproofService.js').then(async m => {
                const root = await m.FireproofService.getRootCID();
                if (root) this.announceRoot(root);
            });
        });

        r.onPeerLeave((peerId) => {
            console.log(`[P2P] 🔴 Peer desconectou: ${peerId}`);
            delete peersMap[peerId];
            Object.values(rootPeersMap).forEach(peerSet => peerSet.delete(peerId));
            this.updatePeerCountUI(Object.keys(peersMap).length);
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
        if (!window.connectionModal) return; // Ainda não carregado

        // Se já temos pares, o modo global é P2P, independente se um canal específico (nostr/torrent) foi abatido
        let mode = peerCount > 0 ? 'p2p' : 'searching';

        if (status === 'error' || status === 'idle') {
            // Só permitimos mudar para offline/cloud se não houver pares ativos
            if (peerCount === 0) {
                if (!navigator.onLine) {
                    mode = 'offline';
                } else if (isCloudMode) {
                    mode = 'cloud';
                }
            }
        } else if (status === 'connected') {
            mode = step === 'cloud' ? 'cloud' : 'p2p';
            if (step === 'cloud') isCloudMode = true;
            else isCloudMode = false;
        }

        const peers = Object.values(peersMap || {});
        const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');

        window.connectionModal.updateState({ mode, peers, recentPeers, selfId });
    },

    /**
     * Fase 4: Oportunismo de Supernode.
     * Salva o estado atual P2P no Supabase apenas se a rede ficar muito isolada (ex: sobrou apenas você e 1 mobile),
     * removendo totalmente o gargalo do banco de dados na operação normal.
     */
    _checkFragileNetwork() {
        const isMobile = this.isMobile();
        const { peerCount } = this; // Usando o contador atualizado em tempo real

        // Gatilhos diferentes por tipo de nó:
        // Supernode: detecta rede frágil (<= 1 peer) para ancorar o estado do outro par.
        // Light Node: detecta isolamento total (0 peers) conforme solicitado.
        const shouldTrigger = isMobile ? (peerCount === 0) : (peerCount <= 1);

        if (!shouldTrigger) return;

        import('./FireproofService.js').then(async m => {
            const root = await m.FireproofService.getRootCID();
            if (root) {
                try {
                    const { SupabaseService } = await import('./SupabaseService.js');

                    // Definimos a frequência conforme o tipo de nó:
                    // Supernode: 2 minutos (padrão) | Light Node em isolamento: 5 minutos
                    const cooldown = isMobile ? 5 * 60 * 1000 : SupabaseService.WRITE_COOLDOWN;

                    console.log(`[NetworkService] ⚓ Fase 4 (Gatilho Oportunista): ${isMobile ? 'Light Node' : 'Supernode'} detectou isolamento. Gerando backup preventivo...`);

                    const carBlob = await m.FireproofService.exportToCAR();
                    await SupabaseService.saveSnapshot(root, carBlob, cooldown);
                } catch (err) {
                    console.error('[NetworkService] ❌ Erro ao ancorar estado na nuvem:', err);
                }

                if (peerCount === 0) {
                    this.updateTimeline('cloud', 'connected', 'Malha local caiu. Operando em Nuvem.');
                }
            }
        });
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
        const previousPeerCount = peerCount;
        peerCount = count;

        // Atualiza o pill button na sidebar se existir (legado ou util)
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        const elFloat = document.getElementById('floating-peers-count');
        if (elSidebarCount) elSidebarCount.textContent = count;
        if (elFloat) elFloat.textContent = count;

        if (count > 0) {
            isCloudMode = false;
            // Se entramos em P2P, podemos cancelar o timer de busca inicial
            if (fallbackTimer) {
                clearTimeout(fallbackTimer);
                fallbackTimer = null;
            }
        } else if (previousPeerCount > 0) {
            // Se ficamos sozinhos após perder o último par (desconexão):
            // Assuma Isolamento Imediato para reancoragem na Nuvem.
            console.warn('[NetworkService] 🚪 O último par local foi desconectado. Ativando modo Isolamento Total.');
            NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');
            import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
            isCloudMode = true;
        }

        // Repassa a responsabilidade de visualização para o modal
        if (window.connectionModal) {
            const peers = Object.values(peersMap || {});
            const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');
            // O modo é 'cloud' se isCloudMode for true OU se o peerCount for 0 e o tempo expirou
            const mode = isCloudMode ? 'cloud' : (count > 0 ? 'p2p' : 'searching');

            window.connectionModal.updateState({
                mode,
                peers,
                recentPeers,
                selfId,
                isolationTargetTime
            });
        }
    },

    // Placeholders (sobrescritos em _setupRoom)
    broadcastProposal: () => { },
    broadcastVote: () => { },
    broadcastProposalCancel: () => { },
    requestSync: () => { },
    sendSyncData: () => { },

    // Placeholders Fireproof (Fase Delta Sync)
    announceRoot: () => { },
    requestDelta: () => { },
    deliverDelta: () => { },
    onDeltaRequested: null,
    onDeltaReceived: null,

    // Compatibilidade legada
    requestBlock: () => { },
    deliverBlock: () => { },
    onBlockRequested: null,
    onBlockReceived: null
};