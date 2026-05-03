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
import { InstanceService } from './InstanceService.js';
import { DeviceUtils } from '../../utils/deviceUtils.js';
import { QuarantineService } from './QuarantineService.js';
import {
    ROOM_NAME,
    P2P_ISOLATION_TIMEOUT_MS,
    P2P_PROPOSAL_LIMIT_BYTES,
    P2P_HEARTBEAT_INTERVAL_MS,
    P2P_WAKEUP_GAP_LIMIT_MS,
    P2P_RECONNECT_LOCKOUT_MS,
    P2P_QUORUM_SIZE,
    P2P_MAX_CONNECTIONS_MOBILE,
    P2P_MAX_CONNECTIONS_DESKTOP,
    P2P_DENSITY_SPLIT,
    P2P_DENSITY_MERGE,
    P2P_SUPERNODE_MIN_SPLIT
} from '../../utils/constants.js';



import * as State from './network/network-state.js';

// Re-exportar para manter compatibilidade com main.js e outros
export { 
    room, 
    peersMap, 
    peerCount, 
    isCloudMode, 
    selfId, 
    activeShard, 
    roomTorrent, 
    roomBridge,
    isolationTargetTime 
} from './network/network-state.js';

// Helpers de acesso local (dentro do NetworkService) para evitar redundância de 'State.'
// Nota: Para atribuição, usaremos State.setX() para garantir mutação no módulo central.

// ── NetworkService ─────────────────────────────────────────────────────────

export const NetworkService = {

    /**
     * Verifica se a mensagem é nova e a adiciona ao cache de deduplicação.
     * @private
     */
    _isMessageNew(data) {
        if (!data || !data.id) return true; // Se não tem ID, deixa passar (legado)
        if (State.seenMessages.has(data.id)) return false;

        State.seenMessages.add(data.id);

        // Mantém o tamanho do cache saudável
        if (State.seenMessages.size > State.GOSSIP_CACHE_MAX_SIZE) {
            const firstIt = State.seenMessages.values().next().value;
            State.seenMessages.delete(firstIt);
        }

        return true;
    },

    /**
    /**
     * Delega verificação de rate limit ao QuarantineService.
     * @private
     */
    _checkRateLimit(peerId) {
        return QuarantineService.checkRateLimit(peerId, this.broadcastAnomaly.bind(this));
    },

    /**
     * Reporta uma anomalia detectada para a rede (Onda 3).
     * @param {string} targetPeerId - Peer problemático.
     * @param {'spam'|'bad_schema'} type - Tipo de erro.
     * @param {string} proof - CID ou evidência do erro.
     */
    broadcastAnomaly(targetPeerId, type, proof) {
        if (!targetPeerId) return;
        const payload = { targetPeerId, type, proof, reporter: State.selfId, id: `abc-${Date.now()}` };
        
        const s = State._senders;
        if (State.room && s.alert.primary) s.alert.primary(payload);
        if (State.roomTorrent && s.alert.torrent) s.alert.torrent(payload);
        if (State.roomBridge && s.alert.bridge) s.alert.bridge(payload);
        
        // console.log(`[NetworkService] 📢 Reportando anomalia via P2P: ${targetPeerId} (${type})`);
    },

    /**
     * Inicia uma consulta de consenso para validar um dado suspeito (Onda 4).
     * @param {string} docId 
     * @param {string} cid 
     */
    broadcastVerificationRequest(docId, cid) {
        const payload = { docId, cid };
        const s = State._senders;
        if (State.room && s.verify.primary) s.verify.primary(payload);
        if (State.roomTorrent && s.verify.torrent) s.verify.torrent(payload);
    },

    /**
     * Responde a uma consulta de validação de outro peer.
     * @param {string} targetPeerId 
     * @param {Object} response 
     */
    sendValidationResult(targetPeerId, response) {
        const s = State._senders;
        if (!State.peersMap[targetPeerId]) return;
        const peer = State.peersMap[targetPeerId];
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        
        if (key === 'primary' && s.verifyRes.primary) s.verifyRes.primary(response, targetPeerId);
        if (key === 'torrent' && s.verifyRes.torrent) s.verifyRes.torrent(response, targetPeerId);
    },

    /**
     * Reencaminha uma mensagem para os pares conectados (Protocolo Gossip).
     * @private
     */
    _forwardGossip(type, data) {
        // Controle de TTL (saltos) para evitar loops infinitos caso a deduplicação falhe
        if (!data._hops) data._hops = 0;
        data._hops++;
        if (data._hops > 10) return;

        const s = State._senders;
        if (!s || !s[type]) return;

        // No Trystero, o envio sem TargetId é um broadcast para todos os conectados na sala.
        // O destinatário original ignorará via deduplicação.
        if (State.room && s[type].primary) s[type].primary(data);
        if (State.roomTorrent && s[type].torrent) s[type].torrent(data);
        if (State.roomBridge && s[type].bridge) s[type].bridge(data);
    },

    /**
     * Algoritmo de Hashing Determinístico para Sharding (Onda 3).
     * @private
     */
    _hash(str) {
        if (!str) return 0;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    },

    /**
     * Orquestrador de Splitting e Merging (Onda 3.1).
     * @private
     */
    async _handleShardingDecision(densityInfo) {
        const { recommendation, supernodeCount } = densityInfo;

        // Caso 1: SPLIT (Fragmentação de Lobby)
        // Regra de Veto: Só fragmenta se houver pelo menos 1 supernode (âncora)
        if (recommendation === 'split' && !State.activeShard && supernodeCount >= P2P_SUPERNODE_MIN_SPLIT) {
            const shardId = (this._hash(State.selfId) % 2) + 1;
            State.setActiveShard(`shard-${shardId}`);


            // console.warn(`[Sharding] 💠 Lobby saturado! Migrando para ${activeShard}`);
            return this.reconnect();
        }

        // Caso 2: MERGE (Fusão ao Lobby Pai)
        // Retorna se a densidade cair ou se perder todos os supernodes no shard
        if (recommendation === 'merge' && State.activeShard) {
            // console.warn(`[Sharding] 🧲 Densidade baixa ou perda de âncora. Retornando ao Lobby.`);
            State.setActiveShard(null);
            return this.reconnect();
        }

        // Regra de Veto (Onda 3.1): Se estivermos num shard mas sem supernode, merge forçado.
        if (State.activeShard && supernodeCount === 0) {
            // console.warn(`[Sharding] ⚠️ Perda de Supernode detectada no shard. Retornando ao Lobby por segurança.`);
            State.setActiveShard(null);
            return this.reconnect();
        }
    },

    /**
     * Calcula o score de saúde da rede (0 a 100) para persistência elástica (Onda 4.1).
     * @private
     */
    _getNetworkHealthScore() {
        const peers = Object.values(State.peersMap || {});
        if (peers.length === 0) return 0;

        const supernodes = peers.filter(p => p.isSupernode).length;
        const total = peers.length;

        // Fatores de Saúde:
        // 1. Quantidade de Supernodes (até 40%)
        const supernodeScore = Math.min(supernodes * 20, 40);
        // 2. Densidade total (até 40%)
        const densityScore = Math.min(total * 4, 40);
        // 3. Diversidade de Shards (até 20%)
        const shardScore = State.activeShard ? 20 : 10;

        return supernodeScore + densityScore + shardScore;
    },

    /**
     * Monitora a densidade da rede para preparar Splitting/Merging (Onda 2.1).
     * @private
     * @returns {{ density: number, supernodeCount: number, recommendation: string }}
     */
    _evaluateNetworkDensity() {
        const peers = Object.values(State.peersMap || {});
        // Densidade é baseada apenas em quem está "comigo" no mesmo espaço (Shard ou Lobby)
        const densityPeers = peers.filter(p => !State.activeShard || p.roomType !== 'bridge');
        const density = densityPeers.length;
        const supernodeCount = densityPeers.filter(p => p.isSupernode).length;

        let recommendation = 'stay';

        if (density >= P2P_DENSITY_SPLIT) {
            recommendation = 'split';
        } else if (density <= P2P_DENSITY_MERGE) {
            recommendation = 'merge';
        }


        const info = { density, supernodeCount, recommendation };
        // console.log(`[Network Service] 📊 Densidade: ${density}, Supernodes: ${supernodeCount}, Recomendação: ${recommendation}`);

        if (recommendation !== 'stay') {
            this._handleShardingDecision(info);
        }

        // 🌉 Monitoramento de Saúde do Lobby para Pontes (Bypass Signaling)
        // Se estamos no Lobby e a densidade é baixa, mas existimos em Shards (pelas pontes)
        // No caso de Supernodes, eles enviariam para o shard-control do Shard
        if (!State.activeShard && State.roomBridge === null && supernodeCount > 0 && density < 10) {
            if (State.room && State._senders.shardControl.primary && DeviceUtils.getDeviceTier() >= 3) {
                // Notifica o Shard que ele pode fechar e voltar
                State._senders.shardControl.primary({ action: 'merge_suggested' });
            }
        }

        return info;
    },

    /**
     * Retorna o modo de sincronização atual.
     * @returns {'p2p' | 'cloud'}
     */
    getSyncMode() {
        // Se estamos sozinhos, os updates nunca chegariam ao destino via P2P.
        // Forçamos Cloud Mode ativo para que as modificações locais subam pro Storage/Supabase.
        return (State.isCloudMode || State.peerCount === 0) ? 'cloud' : 'p2p';
    },

    /**
     * Registra os callbacks de rede usados pelo VotacaoService.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes, onProposalCancel }) {
        State.setOnProposalReceived(onProposal);
        State.setOnVoteReceived(onVote);
        State.setOnSyncRequest(onSyncReq);
        State.setOnSyncResponse(onSyncRes);
        State.setOnProposalCancelReceived(onProposalCancel);
    },

    /**
     * Inicializa o rastreador de quorum para uma nova raiz (Onda 2.2).
     * @private
     */
    _prepareQuorum(root) {
        if (!root) return;
        if (!State.quorumTracker.has(root)) {
            State.quorumTracker.set(root, new Set());
            // Limpa rastreios antigos para poupar memória (mantém apenas as últimas 10 raízes)
            if (State.quorumTracker.size > 10) {
                const firstKey = State.quorumTracker.keys().next().value;
                State.quorumTracker.delete(firstKey);
            }
        }
    },

    /**
     * Processa um ACK de quorum recebido.
     * @private
     */
    _processQuorumAck(root, peerId) {
        const peer = State.peersMap[peerId];
        if (!peer || !peer.isSupernode) return;

        if (!State.quorumTracker.has(root)) State.quorumTracker.set(root, new Set());
        const acks = State.quorumTracker.get(root);
        acks.add(peerId);

        // console.log(`[Oedipa] ✅ QuorumACK recebido de ${peerId} para ${root}. Total: ${acks.size}/${P2P_QUORUM_SIZE}`);

        if (acks.size === P2P_QUORUM_SIZE) {
            // console.warn(`[Oedipa] 🏆 QUORUM ALCANÇADO: A raiz ${root} está protegida por ${P2P_QUORUM_SIZE} Supernodes.`);
            window.dispatchEvent(new CustomEvent('p2p-quorum-reached', { detail: { root } }));
        }
    },

    /**
     * Retorna o status de quorum para uma raiz.
     * @param {string} root 
     * @returns {{ reached: boolean, count: number }}
     */
    getQuorumStatus(root) {
        const acks = State.quorumTracker.get(root);
        const count = acks ? acks.size : 0;
        return {
            reached: count >= P2P_QUORUM_SIZE,
            count
        };
    },

    /**
     * Carrega o Trystero e conecta na sala principal.
     */
    async init(skipSignaling = false) {
        // [Unicidade] Abortar se esta aba não for a líder orquestrada pelo InstanceService
        if (!InstanceService.getIsLeader()) {
            console.warn('[NetworkService] 🛡️ Ignorando init() - Esta aba não é líder da rede.');
            return;
        }

        console.log(`[NetworkService] 🌐 Inicializando v2 (Bypass=${skipSignaling})...`);
        State.setIsCloudMode(false);
        State.setPeerCount(0); // Reset radical de contagem de pares para disparar contagem regressiva
        State.setLastInitTime(Date.now());
        
        // Inicializa o alvo de isolamento imediatamente para que o modal de conexão tenha um timer
        // Esse valor será refinado futuramente pelos métodos de sanidade da rede.
        State.setIsolationTargetTime(Date.now() + 60000); 

        NetworkService.updateTimeline('nostr', 'searching', 'Iniciando Conexão de Rede...');

        // 1. Configura identidades baseadas no Trystero
        try {
            State.setSelfId(TrysteroAdapter.getSelfId());
            // console.log('[NetworkService] ✅ Trystero pronto. selfId:', State.selfId);
        } catch (e) {
            console.error('[NetworkService] ❌ Erro ao configurar Trystero (SSOT):', e);
            NetworkService.updateTimeline('nostr', 'error', 'Falha na Conexão', e.message);
            return;
        }

        // 2. Entra na sala (Se já estiver em uma sala, ignoramos, a menos que seja troca via Bypass)
        if (!skipSignaling && (State.room || State.roomTorrent)) return;

        const currentRoom = State.activeShard ? `${ROOM_NAME}-${State.activeShard}` : ROOM_NAME;
        // console.log(`[NetworkService] 🏠 Entrando na sala: ${currentRoom}`);

        NetworkService.updateTimeline('nostr', 'searching', 'Buscando usuários (Nostr + Torrent)...');

        // Corrida Inicial: Disparamos as conexões simultaneamente sem usar 'await' bloqueante
        const promessasSinalizacao = [];

        // 2.1 Nostr Room (Primary)
        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const type = skipSignaling ? 'p2p' : 'nostr';
                const rNostr = TrysteroAdapter.joinRoom(type, {
                    relayRedundancy: 2
                }, currentRoom);

                this._setupRoom(rNostr, 'primary');
                // console.log(`[NetworkService] 📡 Sinalização (${type.toUpperCase()}) disparada na sala "${currentRoom}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Nostr Signaling:', e);
                resolve();
            }
        }));

        // 2.2 Torrent Room (Fallback/Secondary)
        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const rTorrent = TrysteroAdapter.joinRoom('torrent', {}, currentRoom);
                this._setupRoom(rTorrent, 'torrent');
                // console.log(`[NetworkService] 🧲 Torrent Signaling disparado na sala "${currentRoom}"`);
                resolve();
            } catch (e) {
                console.error('[NetworkService] ❌ Falha no Torrent Signaling:', e);
                resolve();
            }
        }));

        // 2.3 Bridge Handover (Onda 3.2): Supernodes mantêm o Lobby como ponte ao entrar no Shard
        if (State.activeShard && DeviceUtils.getDeviceTier() >= 3) {
            promessasSinalizacao.push(new Promise((resolve) => {
                try {
                    // Se já temos a sala do Lobby aberta como 'room', promovemos ela a Bridge
                    if (State.room && !State.roomBridge) {
                        // console.log(`[NetworkService] 🌉 Atuando como BRIDGE: Promovendo conexão atual para Ponte.`);
                        State.setRoomBridge(State.room);
                        State.setRoom(null); // Libera o slot primary para o Shard
                        resolve();
                    } else if (!State.roomBridge) {
                        // console.log(`[NetworkService] 🌉 Atuando como BRIDGE: Conectando ao Lobby principal (ROOM_NAME)...`);
                        const rBridge = TrysteroAdapter.joinRoom('nostr', { relayRedundancy: 2 }, ROOM_NAME);
                        this._setupRoom(rBridge, 'bridge');
                        resolve();
                    } else {
                        resolve();
                    }
                } catch (e) {
                    console.error('[NetworkService] ❌ Falha na Ponte (Bridge):', e);
                    resolve();
                }
            }));
        }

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
                    // console.log(`[NetworkService] 👁️ Foco detectado (Mobile). Verificando rede...`);
                    if (State.peerCount === 0) {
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
        if (!State.heartbeatInterval) {
            State.setHeartbeatInterval(setInterval(() => {
                const now = Date.now();
                const gap = now - State.lastHeartbeat;

                // Se o gap for maior que 5 minutos (300.000ms), 
                // assumimos que o dispositivo acordou de suspensão profunda.
                if (gap > P2P_WAKEUP_GAP_LIMIT_MS) {
                    console.warn(`[NetworkService] 💓 Batimento restaurado após gap de ${Math.round(gap / 60000)}m. Forçando reconexão...`);
                    this.reconnect();
                }
                State.setLastHeartbeat(now);
            }, P2P_HEARTBEAT_INTERVAL_MS)); // Batida a cada 1 minuto (Leve)
        }
    },

    /**
     * Inicia o cronômetro para Isolamento Total:
     * Disparado quando nenhuma resposta P2P chega em 60 segundos.
     * Marca o nó como isolado, o que futuramente ativará o pull do Supabase.
     */
    startIsolationTimer() {
        if (State.fallbackTimer) clearTimeout(State.fallbackTimer);

        // Onda 4.1: Timer elástico baseado na saúde da rede. 
        // Se a rede estiver saudável, demoramos mais para assumir isolamento e incomodar a nuvem.
        const health = this._getNetworkHealthScore();
        const baseDelay = P2P_ISOLATION_TIMEOUT_MS; // 60s
        const elasticDelay = baseDelay + (health * 300); // Até +30s de lambuja se a rede estiver top.

        State.setIsolationTargetTime(Date.now() + elasticDelay);

        State.setFallbackTimer(setTimeout(async () => {
            if (State.peerCount === 0) {
                console.warn('[NetworkService] ⏳ 60 segundos sem pares. Estado assumido: ISOLAMENTO TOTAL.');
                State.setIsCloudMode(true);
                NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');

                // Ativa conector nativo Fireproof e tenta recuperação
                import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());

                // Notifica a UI para mudar para Modo Nuvem
                NetworkService.updatePeerCountUI(0);
            }
        }, P2P_ISOLATION_TIMEOUT_MS)); // 60s (Fase de Reconhecimento Rápido)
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
        if (State.room && typeof State.room.leave === 'function') {
            try { State.room.leave(); } catch (e) { }
        }
        if (State.roomTorrent && typeof State.roomTorrent.leave === 'function') {
            try { State.roomTorrent.leave(); } catch (e) { }
        }
        if (State.roomBridge && typeof State.roomBridge.leave === 'function') {
            try { State.roomBridge.leave(); } catch (e) { }
        }

        // 1.5. Notifica o Fireproof para parar comunicações P2P e limpar assinaturas
        import('./FireproofService.js').then(m => m.FireproofService.teardownTrysteroConnector());

        // 2. Limpa referências e estados
        State.setRoom(null);
        State.setRoomTorrent(null);
        State.setRoomBridge(null);
        State.setPeersMap({});
        this._teardownLock = false;
        State.setSenders(null); // Limpa emissores

        // 3. Pausa reconexões automáticas de relays (Battery Saving v0.22.0)
        TrysteroAdapter.pauseReconnection();

        // 4. Notifica UI
        NetworkService.updatePeerCountUI(0);
        this.updateTimeline('nostr', 'idle', 'Rede interrompida (Sleeping)');
    },

    /**
     * Tenta restabelecer a conexão de rede do zero ou via Bypass Signaling.
     * @param {boolean} forceServer - Se true, ignora o Bypass e usa Nostr/Torrent.
     */
    async reconnect(forceServer = false) {
        console.warn(`[NetworkService] 🔄 Reiniciando motor de rede (Bypass=${!forceServer})...`);
        TrysteroAdapter.resumeReconnection();

        // Se temos uma Ponte (Lobby ativo) e não for forçado servidor, tentamos Sinalização P2P
        const canBypass = !forceServer && (State.room || State.roomBridge);

        if (!canBypass) {
            this.stop();
            return NetworkService.init();
        }

        // Fluxo de Bypass: Mantemos a conexão atual para sinalizar a nova
        // console.log('[Bypass Signaling] 🚀 Tentando troca de sala sem tocar no Nostr/Torrent...');
        const skipSignaling = true;
        return NetworkService.init(skipSignaling);
    },

    /**
     * Verifica se a rede pode ser reiniciada (lockout de 1 minuto).
     * @returns {{ can: boolean, remaining: number }}
     */
    canReconnect() {
        const now = Date.now();
        const diff = now - State.lastInitTime;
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
        if (type === 'primary') State.setRoom(r);
        else if (type === 'torrent') State.setRoomTorrent(r);
        else if (type === 'bridge') State.setRoomBridge(r);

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
        const [sendAck, receiveAck] = r.makeAction('fp-ack');

        const [sendShardControl, receiveShardControl] = r.makeAction('shd-ctrl');

        // 🛡️ Alertas de Segurança (Anticorpos)
        const [sendAlert, receiveAlert] = r.makeAction('alrt-anom');
        const [sendVerify, receiveVerify] = r.makeAction('qry-val');
        const [sendVerifyRes, receiveVerifyRes] = r.makeAction('res-val');


        // 🌉 Bypass Signaling: Relay de sinais WebRTC (Offers/Answers) via P2P


        const [sendP2PSignal, receiveP2PSignal] = r.makeAction('p2p-signal');

        // Registro de Senders dinâmicos para suportar Single-Channel Survivor
        if (!State._senders) {
            State.setSenders({
                proposal: { primary: null, torrent: null, bridge: null },
                vote: { primary: null, torrent: null, bridge: null },
                syncReq: { primary: null, torrent: null, bridge: null },
                syncRes: { primary: null, torrent: null, bridge: null },
                propCancel: { primary: null, torrent: null, bridge: null },
                fpAnnounce: { primary: null, torrent: null, bridge: null },
                fpReqDelta: { primary: null, torrent: null, bridge: null },
                fpChunk: { primary: null, torrent: null, bridge: null },
                fpAck: { primary: null, torrent: null, bridge: null },
                shardControl: { primary: null, torrent: null, bridge: null },
                alert: { primary: null, torrent: null, bridge: null },
                verify: { primary: null, torrent: null, bridge: null },
                verifyRes: { primary: null, torrent: null, bridge: null },
                p2pSignal: { primary: null, torrent: null, bridge: null }
            });
        }


        const s = State._senders;
        let key = 'primary';
        if (type === 'torrent') key = 'torrent';
        if (type === 'bridge') key = 'bridge';

        s.proposal[key] = sendProposal;
        s.vote[key] = sendVote;
        s.syncReq[key] = sendSyncReq;
        s.syncRes[key] = sendSyncRes;
        s.propCancel[key] = sendProposalCancel;
        s.fpAnnounce[key] = sendAnnounce;
        s.fpReqDelta[key] = sendRequestDelta;
        s.fpChunk[key] = sendDeltaChunk;
        s.fpAck[key] = sendAck;
        s.shardControl[key] = sendShardControl;
        s.alert[key] = sendAlert;
        s.verify[key] = sendVerify;
        s.verifyRes[key] = sendVerifyRes;
        s.p2pSignal[key] = sendP2PSignal;

        // --- Interface Pública Unificada (Dispatcher) ---

        this.sendP2PSignal = (signal, targetId, roomId) => {
            const payload = { targetId, signal, roomId };
            // Enviamos via qualquer canal ativo (preferencialmente a Ponte se disponível)
            if (State.roomBridge && s.p2pSignal.bridge) s.p2pSignal.bridge(payload, targetId);
            else if (State.room && s.p2pSignal.primary) s.p2pSignal.primary(payload, targetId);
            else if (State.roomTorrent && s.p2pSignal.torrent) s.p2pSignal.torrent(payload, targetId);
        };

        this.announceRoot = (root) => {
            if (!root) return;
            this._prepareQuorum(root);
            if (State.room && s.fpAnnounce.primary) s.fpAnnounce.primary({ root });
            if (State.roomTorrent && s.fpAnnounce.torrent) s.fpAnnounce.torrent({ root });
            if (State.roomBridge && s.fpAnnounce.bridge) s.fpAnnounce.bridge({ root });
        };

        this.requestDelta = (remoteRoot, localRoot, targetId) => {
            let finalTarget = targetId;

            // Onda 4.2: Auto-Healing - Prioriza Supernodes ao buscar deltas Merkle
            if (!finalTarget && remoteRoot && State.rootPeersMap[remoteRoot]) {
                const peers = Array.from(State.rootPeersMap[remoteRoot])
                    .map(id => State.peersMap[id])
                    .filter(p => !!p);

                // 1. Tenta Supernodes primeiro
                const supernodes = peers.filter(p => p.isSupernode);
                if (supernodes.length > 0) {
                    finalTarget = supernodes[Math.floor(Math.random() * supernodes.length)].peerId;
                }
                // 2. Fallback para peers comuns
                else if (peers.length > 0) {
                    finalTarget = peers[Math.floor(Math.random() * peers.length)].peerId;
                }
            }

            if (!finalTarget) return;

            const payload = { from: localRoot, to: remoteRoot };
            console.log(`[Oedipa] 📡 Solicitando Delta Healing de ${finalTarget} para ${remoteRoot}`);
            if (State.room && s.fpReqDelta.primary) s.fpReqDelta.primary(payload, finalTarget);
            if (State.roomTorrent && s.fpReqDelta.torrent) s.fpReqDelta.torrent(payload, finalTarget);
        };

        this.deliverDelta = (data, targetId, metadata) => {
            if (!State.peersMap[targetId]) return;
            const peer = State.peersMap[targetId];
            const targetKey = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');

            if (State.room && targetKey === 'primary' && s.fpChunk.primary) s.fpChunk.primary(data, targetId, metadata);
            if (State.roomTorrent && targetKey === 'torrent' && s.fpChunk.torrent) s.fpChunk.torrent(data, targetId, metadata);
            if (State.roomBridge && targetKey === 'bridge' && s.fpChunk.bridge) s.fpChunk.bridge(data, targetId, metadata);
        };

        this.sendAck = (root, targetId) => {
            if (!State.peersMap[targetId]) return;
            const peer = State.peersMap[targetId];
            const targetKey = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');

            if (State.room && targetKey === 'primary' && s.fpAck.primary) s.fpAck.primary({ root }, targetId);
            if (State.roomTorrent && targetKey === 'torrent' && s.fpAck.torrent) s.fpAck.torrent({ root }, targetId);
            if (State.roomBridge && targetKey === 'bridge' && s.fpAck.bridge) s.fpAck.bridge({ root }, targetId);
        };

        this.broadcastProposal = (data) => {
            if (!data.id) data.id = `prop-${State.selfId}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
            this._isMessageNew(data);

            // Inicia rastreio de quorum se for uma proposta que altera estado (CID opcional)
            if (data.root) this._prepareQuorum(data.root);

            if (State.room && s.proposal.primary) s.proposal.primary(data);
            if (State.roomTorrent && s.proposal.torrent) s.proposal.torrent(data);
            if (State.roomBridge && s.proposal.bridge) s.proposal.bridge(data);
        };

        this.broadcastProposalCancel = (data) => {
            if (State.room && s.propCancel.primary) s.propCancel.primary(data);
            if (State.roomTorrent && s.propCancel.torrent) s.propCancel.torrent(data);
            if (State.roomBridge && s.propCancel.bridge) s.propCancel.bridge(data);
        };

        this.broadcastVote = (data) => {
            if (!data.id) data.id = `vote-${State.selfId}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
            this._isMessageNew(data);
            if (State.room && s.vote.primary) s.vote.primary(data);
            if (State.roomTorrent && s.vote.torrent) s.vote.torrent(data);
            if (State.roomBridge && s.vote.bridge) s.vote.bridge(data);
        };

        this.requestSync = async () => {
            const root = await import('./FireproofService.js').then(m => m.FireproofService.getRootCID());
            const payload = { ts: Date.now(), root };
            if (State.room && s.syncReq.primary) s.syncReq.primary(payload);
            if (State.roomTorrent && s.syncReq.torrent) s.syncReq.torrent(payload);
            if (State.roomBridge && s.syncReq.bridge) s.syncReq.bridge(payload);
            if (root) this.announceRoot(root);
        };

        this.sendSyncData = (data, targetId) => {
            if (!State.peersMap[targetId]) return;
            const peer = State.peersMap[targetId];
            const targetKey = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');

            if (State.room && targetKey === 'primary' && s.syncRes.primary) try { s.syncRes.primary(data, targetId); } catch (e) { }
            if (State.roomTorrent && targetKey === 'torrent' && s.syncRes.torrent) try { s.syncRes.torrent(data, targetId); } catch (e) { }
            if (State.roomBridge && targetKey === 'bridge' && s.syncRes.bridge) try { s.syncRes.bridge(data, targetId); } catch (e) { }
        };

        // Handlers de recebimento
        receiveAnnounce((data, peerId) => {
            if (!data.root) return;
            // console.log(`[Oedipa] 📢 Root anunciado por ${peerId}: ${data.root}`);

            // 🌉 Bridge Forwarding
            if (type === 'bridge' && State.room) {
                if (s.fpAnnounce.primary) s.fpAnnounce.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.fpAnnounce.bridge) s.fpAnnounce.bridge(data);
            }

            if (!State.rootPeersMap[data.root]) State.rootPeersMap[data.root] = new Set();
            State.rootPeersMap[data.root].add(peerId);
            import('./FireproofService.js').then(m => m.FireproofService.connectRemote(data.root, peerId));
        });

        receiveRequestDelta((data, peerId) => {
            // 🌉 Bridge Forwarding (RequestDelta é point-to-point, mas a Bridge pode atuar como relay)
            // Se o alvo não estiver nesta sala, a bridge não encaminha automaticamente para evitar spam,
            // mas nós tratamos aqui se o callback onDeltaRequested existir.
            if (this.onDeltaRequested) this.onDeltaRequested(data.from, data.to, peerId);
        });

        receiveDeltaChunk(async (data, peerId, metadata) => {
            // 🌉 Bridge Forwarding (Chunks são pesados, só encaminha se o destino for conhecido em outra sala)
            // No caso de broadcast/gossip de chunks (futuro), faríamos aqui.

            if (this.onDeltaReceived) {
                await this.onDeltaReceived(data, metadata, peerId);
                // Após importar com sucesso, se formos Supernode, enviamos ACK
                if (DeviceUtils.getDeviceTier() >= 2) {
                    console.log(`[Oedipa] 🛡️ Enviando QuorumACK para ${peerId} (Raiz: ${metadata.root})`);
                    this.sendAck(metadata.root, peerId);
                }
            }
        });

        receiveAck((data, peerId) => {
            const { root } = data;

            // 🌉 Bridge Forwarding Acks
            if (type === 'bridge' && State.room) {
                if (s.fpAck.primary) s.fpAck.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.fpAck.bridge) s.fpAck.bridge(data);
            }

            const peer = State.peersMap[peerId];
            if (!peer || !peer.isSupernode) return;

            if (!State.quorumTracker.has(root)) State.quorumTracker.set(root, new Set());
            const acks = State.quorumTracker.get(root);
            acks.add(peerId);

            console.log(`[Oedipa] ✅ QuorumACK recebido de ${peerId} para ${root}. Total: ${acks.size}/${P2P_QUORUM_SIZE}`);

            if (acks.size === P2P_QUORUM_SIZE) {
                console.warn(`[Oedipa] 🏆 QUORUM ALCANÇADO: A raiz ${root} está protegida por ${P2P_QUORUM_SIZE} Supernodes.`);
                window.dispatchEvent(new CustomEvent('p2p-quorum-reached', { detail: { root } }));
            }

        });

        // 🌉 Bypass Signaling: Relay de sinais WebRTC (Offers/Answers) via P2P
        receiveP2PSignal((payload, peerId) => {
            const { targetId, signal, roomId } = payload;
            
            // Se o sinal é para MIM, processar
            if (targetId === State.selfId) {
                // console.log(`[Bypass Signaling] 📨 Sinal recebido via P2P de ${peerId} para a sala ${roomId}`);
                if (this._onP2PSignal) this._onP2PSignal(signal, peerId, roomId);
            } 
            // Se eu sou uma PONTE e o sinal é para OUTRO, encaminhar (Relay)
            else if (State.room && State.roomBridge && DeviceUtils.getDeviceTier() >= 3) {
                // console.log(`[Bypass Signaling] 🌉 Atuando como Relay para sinal de ${peerId} -> ${targetId}`);
                if (type === 'bridge' && s.p2pSignal.primary) s.p2pSignal.primary(payload, targetId);
                else if (type === 'primary' && s.p2pSignal.bridge) s.p2pSignal.bridge(payload, targetId);
            }
        });

        receiveProposal((data, peerId) => {
            if (!this._isMessageNew(data)) return;
            if (this._checkRateLimit(peerId)) return; // 🛡️ Rate Limiting

            const payloadSize = JSON.stringify(data).length;
            if (payloadSize > P2P_PROPOSAL_LIMIT_BYTES) return;

            // 🌉 Bridge Forwarding (Onda 3.2)
            if (type === 'bridge' && State.room) {
                // console.log(`[Bridge] 📤 Propagando Proposal do Lobby para o Shard`);
                if (s.proposal.primary) s.proposal.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                // console.log(`[Bridge] 📥 Propagando Proposal do Shard para o Lobby`);
                if (s.proposal.bridge) s.proposal.bridge(data);
            }

            // Repassa para a malha (Gossip interno)
            this._forwardGossip('proposal', data);

            State.onProposalReceived(data, peerId);

            // 🌉 Bypass Signaling: Discovery de peers em salas P2P
            if (data.type === 'shard_presence' && data.roomId) {
                // Notifica o provedor de sinalização customizado que um novo peer apareceu no Shard
                // console.log(`[Bypass Signaling] 🔍 Peer ${data.peerId} descoberto no ${data.roomId} via Gossip.`);
                if (this._onPeerJoin) this._onPeerJoin(data.peerId, data.roomId);
            }
        });

        receiveVote((data, peerId) => {
            if (!this._isMessageNew(data)) return;
            if (this._checkRateLimit(peerId)) return; // 🛡️ Rate Limiting

            // 🌉 Bridge Forwarding (Onda 3.2)
            if (type === 'bridge' && State.room) {
                if (s.vote.primary) s.vote.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.vote.bridge) s.vote.bridge(data);
            }

            // Repassa para a malha (Gossip)
            this._forwardGossip('vote', data);

            State.onVoteReceived(data, peerId);
        });
        receiveSyncReq((data, peerId) => {
            if (this._checkRateLimit(peerId)) return; // 🛡️ Rate Limiting
            State.onSyncRequest(data, peerId);
        });
        receiveSyncRes((data, peerId) => {
            if (this._checkRateLimit(peerId)) return; // 🛡️ Rate Limiting
            State.onSyncResponse(data, peerId);
        });
        receiveProposalCancel((data, peerId) => {
            if (State.onProposalCancelReceived) State.onProposalCancelReceived(data, peerId);
        });

        receiveAlert((data, peerId) => {
            if (!this._isMessageNew(data)) return;
            QuarantineService.processAlert(data, peerId, State.selfId, this.broadcastAnomaly.bind(this));
            // Gossip para alertas sobre terceiros (não sobre nós mesmos)
            if (data.targetPeerId !== State.selfId) this._forwardGossip('alert', data);
        });


        receiveVerify(async (data, peerId) => {
            const { docId, cid } = data;
            // console.log(`[NetworkService] 🔍 Recebida solicitação de auditoria para ${docId} de ${peerId}`);
            
            try {
                const { FireproofService } = await import('./FireproofService.js');
                const { IntegridadeService } = await import('./IntegridadeService.js');
                
                // Busca o doc localmente para auditar
                const doc = await FireproofService.db.get(docId);
                const val = await IntegridadeService.validarSyncDoc(doc);
                
                this.sendValidationResult(peerId, { 
                    docId, 
                    isValid: val.valido, 
                    reason: val.motivo,
                    isSupernode: DeviceUtils.getDeviceTier() >= 2 
                });
            } catch (e) {
                // Se não temos o doc, não respondemos
            }
        });

        receiveVerifyRes((data, peerId) => {
            // Repassa para o IntegridadeService que orquestra o quórum de cura
            import('./IntegridadeService.js').then(m => {
                m.IntegridadeService.processarResultadoAuditoria(data, peerId);
            });
        });

        // 🌉 Bypass Signaling: Controle de Shard via P2P (Onda 3.2)


        receiveShardControl((data, peerId) => {
            if (data.action === 'merge_suggested' && State.activeShard) {
                const peer = State.peersMap[peerId];
                if (peer && peer.isSupernode) {
                    // console.warn(`[Bridge] 🌉 Sugestão de Merge recebida do Supernode ${peerId}. Lobby está calmo.`);
                    this._handleShardingDecision({ recommendation: 'merge', supernodeCount: 0 }); 
                }
            }
        });

        // Troca de identidade entre peers (nick + UUID do sistema + tipo de nó + hardware metrics)
        receiveNick((payload, peerId) => {
            const localTier = DeviceUtils.getDeviceTier();
            const supernodeCount = Object.values(State.peersMap).filter(p => p.isSupernode).length;

            // Mobile Shield: Proteção contra sobrecarga de conexão em celulares
            if (localTier === 1 && State.peerCount >= P2P_MAX_CONNECTIONS_MOBILE) {
                const isRemoteSupernode = payload?.isSupernode || (payload?.hardware?.tier >= 2);


                // Caso 1: Novo peer é um Supernode -> Sacrificamos um nó fraco para abrir vaga
                if (isRemoteSupernode) {
                    const weakPeerId = Object.keys(State.peersMap).find(id => !State.peersMap[id].isSupernode);
                    if (weakPeerId) {
                        console.log(`[Mobile Shield] ♻️ Abrindo vaga para Supernode: Desconectando do peer comum ${weakPeerId}`);
                        delete State.peersMap[weakPeerId];
                    }
                }
                // Caso 2: Novo peer é um Celular E já temos Supernodes -> Recusamos para poupar rádio
                else if (supernodeCount > 0) {
                    console.warn(`[Mobile Shield] 🛑 Ignorando peer ${peerId} (Tier 1). Já possuímos âncoras Supernode e estamos no limite.`);
                    return;
                }
                // Caso 3: Novo peer é um Celular, MAS não temos NENHUM Supernode -> Permitimos a malha esparsa
                else {
                    console.log(`[Mobile Shield] 🌐 Malha Esparsa: Aceitando peer ${peerId} (Tier 1) pois não há Supernodes disponíveis.`);
                }
            }

            // Suporta formato antigo (string) e novo (objeto completo)
            if (typeof payload === 'string') {
                State.peersMap[peerId] = { ...State.peersMap[peerId], peerId, nick: payload, roomType: type };
            } else {
                const { nick, usuarioId, isSupernode, emoji, hardware } = payload;
                State.peersMap[peerId] = {
                    ...State.peersMap[peerId],
                    peerId,
                    nick,
                    usuarioId,
                    isSupernode: isSupernode || (hardware?.tier >= 2),
                    emoji,
                    hardware: hardware || null,
                    roomType: type
                };

                console.log(`[Oedipa] 🆔 Identidade recebida de ${peerId}: nick=${nick}, Supernode=${State.peersMap[peerId].isSupernode}`);
                /* if (hardware) {
                    console.log(`[Oedipa] ⚡ Hardware Metrics: Tier ${hardware.tier}, CPU: ${hardware.cores}, RAM: ${hardware.memory}GB, Bat: ${hardware.battery ? Math.round(hardware.battery * 100) + '%' : 'N/A'}`);
                } */
            }
            this.updatePeerCountUI(Object.keys(State.peersMap).length);
            const peer = State.peersMap[peerId];
            this._salvarPeersRecentes(peer.nick, peerId, peer.usuarioId);
            this._evaluateNetworkDensity(); // Onda 2.1: Monitoramento reativo

            // 🛡️ Onda 4: Se a rede cresceu (novo peer pronto), tentamos processar o que estava retido
            const activePeers = Object.keys(State.peersMap).length + 1;
            if (activePeers >= 3) {
                QuarantineService.retryPendingSyncs(activePeers, async (data, pid) => {
                    // 🗃️ Caso 1: Lote de Votações (Objeto simples)
                    if (typeof data === 'object' && !(data instanceof Uint8Array) && !(data instanceof ArrayBuffer)) {
                        const { VotacaoService } = await import('./VotacaoService.js');
                        VotacaoService.processarSincronizacao(data, pid);
                    } 
                    // 📦 Caso 2: Delta CAR ou Bloco (TypedArray binária)
                    else if (data instanceof Uint8Array || data instanceof ArrayBuffer) {
                        const { FireproofService } = await import('./FireproofService.js');
                        // No retry, os bytes são re-importados e as anomalias agora serão reportadas (pois activePeers >= 3)
                        FireproofService.importFromCAR(data, pid).catch(e => {
                            console.warn(`[NetworkService] Falha ao processar delta retido de ${pid.slice(0, 8)}:`, e.message);
                        });
                    }
                });
            }

            const isNostrWinning = (type === 'primary');
            this.updateTimeline(type === 'primary' ? 'nostr' : 'torrent', 'connected', `Identidade: ${peer.nick}`);

            if (peer.isSupernode) {
                if (this._teardownLock) return;
                this._teardownLock = true;
                console.warn(`[NetworkService] 🔋 Fase 3 (Ancoragem): Supernode encontrado no ${type}. Desligando redundância...`);
                if (isNostrWinning && State.roomTorrent) {
                    try { State.roomTorrent.leave(); } catch (e) { } State.setRoomTorrent(null);
                    this.updateTimeline('torrent', 'idle', 'Abatido (Supernode no Nostr)');
                } else if (!isNostrWinning && State.room) {
                    try { State.room.leave(); } catch (e) { } State.setRoom(null);
                    this.updateTimeline('nostr', 'idle', 'Abatido (Supernode no Torrent)');
                }
            } else if (!this._teardownLock && isNostrWinning && State.roomTorrent) {
                this._teardownLock = true;
                console.log('[NetworkService] 🔋 Fase 3 (Single-Channel Survivor): Nostr vencedor, desligando redundância Torrent.');
                try { State.roomTorrent.leave(); } catch (e) { } State.setRoomTorrent(null);
                this.updateTimeline('torrent', 'idle', 'Tracker desligado');
            }
        });

        r.onPeerJoin((peerId) => {
            // Verificação de limite síncrona antes do handshake pesado
            const tier = DeviceUtils.getDeviceTier();
            const limit = tier === 1 ? P2P_MAX_CONNECTIONS_MOBILE : (tier === 2 ? P2P_MAX_CONNECTIONS_DESKTOP : 999);


            if (State.peerCount >= limit) {
                console.log(`[NetworkService] 🛑 Limite de conexões (${limit}) atingido para Tier ${tier}. Aguardando handshake para decidir evicção.`);
            }

            console.log(`[Oedipa] 🟢 Usuário conectado: ${peerId}`);
            State.peersMap[peerId] = State.peersMap[peerId] || { peerId, nick: '...', isSupernode: false };
            this.updatePeerCountUI(Object.keys(State.peersMap).length);

            const sendMyIdentity = async () => {
                const hardware = await DeviceUtils.getHardwareScore();
                const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
                const meuUsuarioId = localStorage.getItem('usuarioId') || null;
                const meuEmoji = localStorage.getItem('userEmoji') || '👤';

                sendNick({
                    nick: meuNick,
                    usuarioId: meuUsuarioId,
                    isSupernode: hardware.tier >= 2,
                    emoji: meuEmoji,
                    hardware: hardware
                }, peerId);
            };
            sendMyIdentity();

            import('./FireproofService.js').then(async m => {
                const root = await m.FireproofService.getRootCID();
                if (root) this.announceRoot(root);
            });
        });

        r.onPeerLeave((peerId) => {
            console.log(`[Oedipa] 🔴 Usuário desconectou: ${peerId}`);
            delete State.peersMap[peerId];
            Object.values(State.rootPeersMap).forEach(peerSet => peerSet.delete(peerId));
            this.updatePeerCountUI(Object.keys(State.peersMap).length);
            this._evaluateNetworkDensity(); // Onda 2.1: Monitoramento reativo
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
        const peer = State.peersMap[trysteroId];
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
        return State.peersMap[trysteroId]?.usuarioId || trysteroId;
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
        let mode = State.peerCount > 0 ? 'p2p' : 'searching';

        if (status === 'error' || status === 'idle') {
            // Só permitimos mudar para offline/cloud se não houver pares ativos
            if (State.peerCount === 0) {
                if (!navigator.onLine) {
                    mode = 'offline';
                } else if (State.isCloudMode) {
                    mode = 'cloud';
                }
            }
        } else if (status === 'connected') {
            mode = step === 'cloud' ? 'cloud' : 'p2p';
            if (step === 'cloud') State.setIsCloudMode(true);
            else State.setIsCloudMode(false);
        }

        const peers = Object.values(State.peersMap || {});
        const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');

        window.connectionModal.updateState({ mode, peers, recentPeers, selfId: State.selfId });
    },

    /**
     * Fase 4: Oportunismo de Supernode.
     * Salva o estado atual P2P no Supabase apenas se a rede ficar muito isolada (ex: sobrou apenas você e 1 mobile),
     * removendo totalmente o gargalo do banco de dados na operação normal.
     */
    _checkFragileNetwork() {
        const isMobile = this.isMobile();
        const { peerCount } = State; // Usando o contador atualizado em tempo real

        // Gatilhos diferentes por tipo de nó:
        // Supernode: detecta rede frágil (<= 1 peer) para ancorar o estado do outro par.
        // Light Node: detecta isolamento total (0 peers) conforme solicitado.
        const shouldTrigger = isMobile ? (State.peerCount === 0) : (State.peerCount <= 1);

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

                if (State.peerCount === 0) {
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

        // Mantém apenas o top 3 para evitar poluição visual e de armazenamento
        localStorage.setItem('recent_peers', JSON.stringify(recent.slice(0, 3)));
    },

    /**
     * Atualiza a UI com o número de peers.
     */
    updatePeerCountUI(count) {
        const previousPeerCount = State.peerCount;
        State.setPeerCount(count);

        // Atualiza o pill button na sidebar se existir (legado ou util)
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        const elFloat = document.getElementById('floating-peers-count');
        if (elSidebarCount) elSidebarCount.textContent = count;
        if (elFloat) elFloat.textContent = count;

        if (count > 0) {
            State.setIsCloudMode(false);
            // Se entramos em P2P, podemos cancelar o timer de busca inicial
            if (State.fallbackTimer) {
                clearTimeout(State.fallbackTimer);
                State.setFallbackTimer(null);
            }
        } else if (previousPeerCount > 0) {
            // Se ficamos sozinhos após perder o último par (desconexão):
            // Assuma Isolamento Imediato para reancoragem na Nuvem.
            console.warn('[NetworkService] 🚪 O último par local foi desconectado. Ativando modo Isolamento Total.');
            NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');
            import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
            State.setIsCloudMode(true);
        }

        // Repassa a responsabilidade de visualização para o modal
        if (window.connectionModal) {
            const peers = Object.values(State.peersMap || {});
            const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');
            // O modo é 'cloud' se isCloudMode for true OU se o peerCount for 0 e o tempo expirou
            const mode = State.isCloudMode ? 'cloud' : (count > 0 ? 'p2p' : 'searching');

            window.connectionModal.updateState({
                mode,
                peers,
                recentPeers,
                selfId: State.selfId,
                isolationTargetTime: State.isolationTargetTime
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