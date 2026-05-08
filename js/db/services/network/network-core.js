/**
 * @file network-core.js
 * @description Ciclo de vida e gerenciamento de salas Trystero.
 */

import * as State from './network-state.js';
import { TrysteroAdapter } from '../TrysteroAdapter.js';
import { InstanceService } from '../InstanceService.js';
import { DeviceUtils } from '../../../utils/deviceUtils.js';
import {
    ROOM_NAME,
    P2P_HEARTBEAT_INTERVAL_MS,
    P2P_WAKEUP_GAP_LIMIT_MS,
    P2P_ISOLATION_TIMEOUT_MS,
    P2P_ISOLATION_HEALTH_FACTOR_MS,
    P2P_RECONNECT_LOCKOUT_MS,
    P2P_QUORUM_SIZE,
    P2P_PROPOSAL_LIMIT_BYTES
} from '../../../utils/constants.js';
import { NetworkPeers } from './network-peers.js';
import { NetworkSharding } from './network-sharding.js';
import { NetworkMessaging } from './network-messaging.js';
import { NetworkResilience } from './network-resilience.js';

export const NetworkCore = {
    /**
     * Inicializa o motor de rede.
     */
    async init(context, skipSignaling = false) {
        if (typeof window === 'undefined') return;

        // [CORREÇÃO] Limpar timers residuais de sessões anteriores (evita pulo para nuvem no mobile)
        if (State.fallbackTimer) {
            clearTimeout(State.fallbackTimer);
            State.setFallbackTimer(null);
        }

        if (!InstanceService.getIsLeader()) {
            console.warn('[NetworkCore] 🛡️ Ignorando init() - Esta aba não é líder da rede.');
            return;
        }

        console.log(`[NetworkCore] 🌐 Inicializando v2 (Bypass=${skipSignaling})...`);
        State.setIsCloudMode(false);
        State.setPeerCount(0);
        State.setLastInitTime(Date.now());
        State.setIsolationTargetTime(Date.now() + P2P_ISOLATION_TIMEOUT_MS);

        context.updateTimeline('nostr', 'searching', 'Iniciando Conexão de Rede...');
        
        // Reset visual imediato
        context.updatePeerCountUI(0);

        try {
            State.setSelfId(TrysteroAdapter.getSelfId());
        } catch (e) {
            console.error('[NetworkCore] ❌ Erro ao configurar Trystero:', e);
            context.updateTimeline('nostr', 'error', 'Falha na Conexão', e.message);
            return;
        }

        if (!skipSignaling && (State.room || State.roomTorrent)) return;

        const currentRoom = State.activeShard ? `${ROOM_NAME}-${State.activeShard}` : ROOM_NAME;
        context.updateTimeline('nostr', 'searching', 'Buscando usuários (Nostr + Torrent)...');

        const promessasSinalizacao = [];

        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const r = TrysteroAdapter.joinRoom('nostr', { relayRedundancy: 2 }, currentRoom);
                this._setupRoom(context, r, 'primary');
                resolve();
            } catch (e) {
                console.error('[NetworkCore] ❌ Falha Nostr:', e);
                context.updateTimeline('nostr', 'error', 'Relay indisponível', e.message);
                resolve();
            }
        }));

        promessasSinalizacao.push(new Promise((resolve) => {
            try {
                const rTorrent = TrysteroAdapter.joinRoom('torrent', { relayRedundancy: 2 }, currentRoom);
                this._setupRoom(context, rTorrent, 'torrent');
                resolve();
            } catch (e) {
                console.error('[NetworkCore] ❌ Falha Torrent:', e);
                context.updateTimeline('torrent', 'error', 'Tracker offline', e.message);
                resolve();
            }
        }));

        if (State.activeShard && DeviceUtils.getDeviceTier() >= 3) {
            promessasSinalizacao.push(new Promise((resolve) => {
                try {
                    if (State.room && !State.roomBridge) {
                        State.setRoomBridge(State.room);
                        State.setRoom(null);
                        resolve();
                    } else if (!State.roomBridge) {
                        const rBridge = TrysteroAdapter.joinRoom('nostr', { relayRedundancy: 2 }, ROOM_NAME);
                        this._setupRoom(context, rBridge, 'bridge');
                        resolve();
                    } else {
                        resolve();
                    }
                } catch (e) {
                    console.error('[NetworkCore] ❌ Falha na Ponte:', e);
                    resolve();
                }
            }));
        }

        await Promise.all(promessasSinalizacao);

        // 🛠️ Handlers de Mensagens e Descoberta
        // [FIX] Registramos os receivers para cada nova instância de sala
        const attachReceivers = (r) => {
            if (!r) return;
            r.onMessage('put', (data, peerId) => NetworkPeers.handleGossip(context, 'put', data, peerId));
            r.onMessage('vote', (data, peerId) => NetworkPeers.handleGossip(context, 'vote', data, peerId));
            r.onMessage('sync_request', (data, peerId) => NetworkPeers.handleGossip(context, 'sync_request', data, peerId));
            r.onMessage('sync_response', (data, peerId) => NetworkPeers.handleGossip(context, 'sync_response', data, peerId));
            r.onMessage('cancel_proposal', (data, peerId) => NetworkPeers.handleGossip(context, 'cancel_proposal', data, peerId));
        };

        attachReceivers(State.room);
        attachReceivers(State.roomTorrent);

        if (!window._networkListenersSet) {
            window.addEventListener('online', () => {
                console.warn(`[NetworkCore] 🌐 Internet detectada. Forçando reconexão...`);
                this.reconnect(context);
            });

            window.addEventListener('visibilitychange', () => {
                if (DeviceUtils.getDeviceTier() > 1) return;
                
                if (document.visibilityState === 'visible') {
                    console.log('[NetworkCore] ☀️ Mobile retornando. Retomando conexões...');
                    TrysteroAdapter.resumeReconnection();
                    
                    setTimeout(() => {
                        if (State.peerCount === 0 && !State.isCloudMode) {
                            console.warn('[NetworkCore] 🔄 Sessão P2P perdida no background. Reconectando...');
                            this.reconnect(context);
                        } else {
                            context.requestSync();
                        }
                    }, 5000);
                } else if (document.visibilityState === 'hidden') {
                    console.warn('[NetworkCore] 🛌 Mobile em background. Pausando sinalização para poupar bateria.');
                    TrysteroAdapter.pauseReconnection();
                }
            });
            window._networkListenersSet = true;
        }

        this._startHeartbeat(context);
        context.startIsolationTimer();

        // [NOVO] Inicializa o conector P2P do Fireproof para sincronização de dados binários
        import('../FireproofService.js').then(m => {
            console.log('[NetworkCore] 🔗 Ativando conector P2P Fireproof...');
            m.FireproofService.setupTrysteroConnector();
        });
    },

    /**
     * Para todos os motores de rede.
     */
    stop(context) {
        console.warn('[NetworkCore] 🛑 Parando motor de rede...');
        
        // [CORREÇÃO] Limpar timers de isolamento ao parar a rede
        if (State.fallbackTimer) {
            clearTimeout(State.fallbackTimer);
            State.setFallbackTimer(null);
        }
        State.setIsolationTargetTime(0);

        if (State.room?.leave) try { State.room.leave(); } catch (e) { }
        if (State.roomTorrent?.leave) try { State.roomTorrent.leave(); } catch (e) { }
        if (State.roomBridge?.leave) try { State.roomBridge.leave(); } catch (e) { }

        import('../FireproofService.js').then(m => m.FireproofService.teardownTrysteroConnector());

        State.setRoom(null);
        State.setRoomTorrent(null);
        State.setRoomBridge(null);
        State.setPeersMap({});
        State.setSenders(null);
        TrysteroAdapter.pauseReconnection();

        if (context) context.updatePeerCountUI(0);
    },

    /**
     * Tenta reconectar a rede.
     */
    reconnect(context, forceServer = false) {
        // [BACKOFF] Incrementa o tempo de espera a cada tentativa falha
        const attempt = State.reconnectAttempt;
        const delay = Math.min(P2P_WAKEUP_GAP_LIMIT_MS, 2000 * Math.pow(2, attempt)); 
        
        console.warn(`[NetworkCore] 🔄 Tentativa de reconexão #${attempt + 1} em ${delay}ms...`);
        
        if (State.retryTimer) clearTimeout(State.retryTimer);
        
        State.setRetryTimer(setTimeout(() => {
            const canBypass = !forceServer && (State.room || State.roomBridge);
            if (!canBypass) {
                this.stop(context);
                this.init(context);
            } else {
                this.init(context, true);
            }
            State.setReconnectAttempt(attempt + 1);
        }, delay));
    },

    /**
     * Verifica se a reconexão é permitida (cooldown).
     */
    canReconnect() {
        const now = Date.now();
        const diff = now - State.lastInitTime;
        const limit = P2P_RECONNECT_LOCKOUT_MS;
        return {
            can: diff >= limit,
            remaining: Math.max(0, Math.ceil((limit - diff) / 1000))
        };
    },

    /**
     * Inicia o monitoramento de batimento cardíaco.
     */
    _startHeartbeat(context) {
        if (!State.heartbeatInterval) {
            State.setHeartbeatInterval(setInterval(() => {
                const now = Date.now();
                const gap = now - State.lastHeartbeat;
                if (gap > P2P_WAKEUP_GAP_LIMIT_MS) {
                    console.warn(`[NetworkCore] 💓 Batimento restaurado após gap. Reconectando...`);
                    this.reconnect(context);
                }
                State.setLastHeartbeat(now);
            }, P2P_HEARTBEAT_INTERVAL_MS));
        }
    },

    /**
     * Inicia o cronômetro para Isolamento Total.
     */
    startIsolationTimer(context) {
        if (State.fallbackTimer) clearTimeout(State.fallbackTimer);

        const health = NetworkSharding.getNetworkHealthScore();
        const baseDelay = P2P_ISOLATION_TIMEOUT_MS;
        const elasticDelay = baseDelay + (health * P2P_ISOLATION_HEALTH_FACTOR_MS);

        State.setIsolationTargetTime(Date.now() + elasticDelay);

        State.setFallbackTimer(setTimeout(async () => {
            if (State.peerCount === 0) {
                console.warn('[NetworkCore] ⏳ Isolamento assumido.');
                State.setIsCloudMode(true);
                context.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');
                import('../FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
                context.updatePeerCountUI(0);
            }
        }, elasticDelay));
    },

    /**
     * Configura os handlers de uma sala.
     */
    _setupRoom(context, r, type) {
        if (type === 'primary') State.setRoom(r);
        else if (type === 'torrent') State.setRoomTorrent(r);
        else if (type === 'bridge') State.setRoomBridge(r);

        // Registra canais (actions) com nomes ORIGINAIS para compatibilidade
        const [sendProposal, receiveProposal] = r.makeAction('proposal');
        const [sendVote, receiveVote] = r.makeAction('vote');
        const [sendSyncReq, receiveSyncReq] = r.makeAction('sync_req');
        const [sendSyncRes, receiveSyncRes] = r.makeAction('sync_res');
        const [sendNick, receiveNick] = r.makeAction('nick_sync');
        const [sendProposalCancel, receiveProposalCancel] = r.makeAction('prop_cancel');
        const [sendAnnounce, receiveAnnounce] = r.makeAction('fp-announce');
        const [sendRequestDelta, receiveRequestDelta] = r.makeAction('fp-req-delta');
        const [sendDeltaChunk, receiveDeltaChunk] = r.makeAction('fp-chunk');
        const [sendAck, receiveAck] = r.makeAction('fp-ack');
        const [sendShardControl, receiveShardControl] = r.makeAction('shd-ctrl');
        const [sendAlert, receiveAlert] = r.makeAction('alrt-anom');
        const [sendVerify, receiveVerify] = r.makeAction('qry-val');
        const [sendVerifyRes, receiveVerifyRes] = r.makeAction('res-val');
        const [sendP2PSignal, receiveP2PSignal] = r.makeAction('p2p-signal');

        console.log(`[NetworkCore] 🛠️ Configurando handlers para sala: ${type}`);


        // Configuração de Senders
        let s = State._senders || {
            proposal: {}, vote: {}, syncReq: {}, syncRes: {}, identity: {},
            propCancel: {}, fpAnnounce: {}, fpReqDelta: {}, fpChunk: {},
            fpAck: {}, shardControl: {}, alert: {}, verify: {},
            verifyRes: {}, p2pSignal: {}
        };

        s.proposal[type] = sendProposal;
        s.vote[type] = sendVote;
        s.syncReq[type] = sendSyncReq;
        s.syncRes[type] = sendSyncRes;
        s.identity[type] = sendNick;
        s.propCancel[type] = sendProposalCancel;
        s.fpAnnounce[type] = sendAnnounce;
        s.fpReqDelta[type] = sendRequestDelta;
        s.fpChunk[type] = sendDeltaChunk;
        s.fpAck[type] = sendAck;
        s.shardControl[type] = sendShardControl;
        s.alert[type] = sendAlert;
        s.verify[type] = sendVerify;
        s.verifyRes[type] = sendVerifyRes;
        s.p2pSignal[type] = sendP2PSignal;

        State.setSenders(s);

        // Handlers de Recebimento
        receiveNick((payload, peerId) => NetworkPeers.handleIdentity(context, payload, peerId, type));

        receiveProposal((data, peerId) => {
            if (!NetworkMessaging._isMessageNew(data)) return;
            if (NetworkResilience.checkRateLimit(context, peerId)) return;
            const payloadSize = JSON.stringify(data).length;
            if (payloadSize > P2P_PROPOSAL_LIMIT_BYTES) return;

            if (type === 'bridge' && State.room) {
                if (s.proposal.primary) s.proposal.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.proposal.bridge) s.proposal.bridge(data);
            }
            NetworkMessaging._forwardGossip(context, 'proposal', data);
            State.onProposalReceived(data, peerId);

            if (data.type === 'shard_presence' && data.roomId) {
                NetworkPeers.onPeerJoin(context, data.peerId, data.roomId, s.identity[type]);
            }
        });

        receiveVote((data, peerId) => {
            if (!NetworkMessaging._isMessageNew(data)) return;
            if (NetworkResilience.checkRateLimit(context, peerId)) return;
            if (type === 'bridge' && State.room) {
                if (s.vote.primary) s.vote.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.vote.bridge) s.vote.bridge(data);
            }
            NetworkMessaging._forwardGossip(context, 'vote', data);
            State.onVoteReceived(data, peerId);
        });

        receiveSyncReq((data, peerId) => {
            if (NetworkResilience.checkRateLimit(context, peerId)) return;
            State.onSyncRequest(data, peerId);
        });

        receiveSyncRes((data, peerId) => {
            if (NetworkResilience.checkRateLimit(context, peerId)) return;
            State.onSyncResponse(data, peerId);
        });

        receiveProposalCancel((data, peerId) => {
            if (State.onProposalCancelReceived) State.onProposalCancelReceived(data, peerId);
        });

        receiveAlert((data, peerId) => NetworkResilience.processAlert(context, data, peerId));

        receiveVerify((data, peerId) => NetworkResilience.auditDocument(context, data, peerId));

        receiveVerifyRes((data, peerId) => {
            import('../IntegridadeService.js').then(m => {
                m.IntegridadeService.processarResultadoAuditoria(data, peerId);
            });
        });

        receiveShardControl((data, peerId) => {
            if (data.action === 'merge_suggested' && State.activeShard) {
                const peer = State.peersMap[peerId];
                if (peer && peer.isSupernode) {
                    NetworkSharding.handleShardingDecision(context, { recommendation: 'merge', supernodeCount: 0 }); 
                }
            }
        });

        receiveAnnounce((data, peerId) => {
            if (!data.root) return;
            if (type === 'bridge' && State.room) {
                if (s.fpAnnounce.primary) s.fpAnnounce.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.fpAnnounce.bridge) s.fpAnnounce.bridge(data);
            }
            if (!State.rootPeersMap[data.root]) State.rootPeersMap[data.root] = new Set();
            State.rootPeersMap[data.root].add(peerId);
            console.log(`[NetworkCore] 📡 Root anunciado por ${peerId}: ${data.root}`);
            import('../FireproofService.js').then(m => m.FireproofService.connectRemote(data.root, peerId));
        });

        receiveRequestDelta((data, peerId) => {
            if (context.onDeltaRequested) {
                context.onDeltaRequested(data.from, data.to, peerId);
            }
        });

        receiveDeltaChunk(async (data, peerId, metadata) => {
            if (context.onDeltaReceived) {
                await context.onDeltaReceived(data, metadata, peerId);
                // No original, Supernodes enviam ACK de quorum
                if (DeviceUtils.getDeviceTier() >= 2) {
                    context.sendAck(metadata.root, peerId);
                }
            }
        });

        receiveAck((data, peerId) => {
            const { root } = data;
            
            // Propagação entre salas (Ponte)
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

            if (acks.size === P2P_QUORUM_SIZE) {
                window.dispatchEvent(new CustomEvent('p2p-quorum-reached', { detail: { root } }));
            }
        });

        receiveP2PSignal((payload, peerId) => NetworkResilience.handleP2PSignal(context, payload, peerId, type, s));

        r.onPeerJoin((peerId) => NetworkPeers.onPeerJoin(context, peerId, type, s.identity[type]));
        r.onPeerLeave((peerId) => NetworkPeers.onPeerLeave(context, peerId));
    }
};
