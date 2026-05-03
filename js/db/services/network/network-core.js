/**
 * @file network-core.js
 * @description Ciclo de vida e gerenciamento de salas Trystero.
 * Responsável por init, stop, reconnect e monitoramento de batimento.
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
    P2P_RECONNECT_LOCKOUT_MS,
    P2P_QUORUM_SIZE,
    P2P_MAX_CONNECTIONS_MOBILE,
    P2P_MAX_CONNECTIONS_DESKTOP,
    P2P_PROPOSAL_LIMIT_BYTES
} from '../../../utils/constants.js';
import { QuarantineService } from '../QuarantineService.js';

export const NetworkCore = {
    /**
     * Inicializa o motor de rede.
     * @param {Object} context - Referência ao NetworkService (wrapper).
     * @param {boolean} skipSignaling - Se true, não abre salas Nostr/Torrent.
     */
    async init(context, skipSignaling = false) {
        if (typeof window === 'undefined') return;

        if (!InstanceService.getIsLeader()) {
            console.warn('[NetworkCore] 🛡️ Ignorando init() - Esta aba não é líder da rede.');
            return;
        }

        console.log(`[NetworkCore] 🌐 Inicializando v2 (Bypass=${skipSignaling})...`);
        State.setIsCloudMode(false);
        State.setPeerCount(0);
        State.setLastInitTime(Date.now());
        State.setIsolationTargetTime(Date.now() + 60000);

        context.updateTimeline('nostr', 'searching', 'Iniciando Conexão de Rede...');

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

        if (!window._networkListenersSet) {
            window._networkListenersSet = true;
            window.addEventListener('online', () => {
                console.warn(`[NetworkCore] 🌐 Internet detectada. Forçando reconexão...`);
                this.reconnect(context);
            });

            window.addEventListener('visibilitychange', () => {
                if (DeviceUtils.getDeviceTier() > 1) return;
                if (document.visibilityState === 'visible') {
                    if (State.peerCount === 0) this.reconnect(context);
                    else context.requestSync();
                } else if (document.visibilityState === 'hidden') {
                    console.warn('[NetworkCore] 🛌 Mobile em background. Interrompendo rede...');
                    this.stop();
                }
            });
        }

        this._startHeartbeat(context);
        context.startIsolationTimer();
    },

    /**
     * Para todos os motores de rede.
     */
    stop() {
        console.warn('[NetworkCore] 🛑 Parando motor de rede...');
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
    },

    /**
     * Tenta reconectar a rede.
     */
    reconnect(context, forceServer = false) {
        const { can, remaining } = this.canReconnect();
        if (!can && !forceServer) {
            console.warn(`[NetworkCore] 🛡️ Reconexão bloqueada por cooldown. Aguarde ${remaining}s.`);
            return;
        }

        console.warn(`[NetworkCore] 🔄 Reiniciando motor de rede (Bypass=${!forceServer})...`);
        TrysteroAdapter.resumeReconnection();

        const canBypass = !forceServer && (State.room || State.roomBridge);
        if (!canBypass) {
            this.stop();
            this.init(context);
        } else {
            this.init(context, true);
        }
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
     * @private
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

        const health = context._getNetworkHealthScore();
        const baseDelay = P2P_ISOLATION_TIMEOUT_MS;
        const elasticDelay = baseDelay + (health * 300);

        State.setIsolationTargetTime(Date.now() + elasticDelay);

        State.setFallbackTimer(setTimeout(async () => {
            if (State.peerCount === 0) {
                console.warn('[NetworkCore] ⏳ Isolamento assumido.');
                State.setIsCloudMode(true);
                context.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');
                import('../FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
                context.updatePeerCountUI(0);
            }
        }, P2P_ISOLATION_TIMEOUT_MS));
    },

    /**
     * Inicializa a estratégia via Supabase Realtime (Trystero).
     */
    async initSupabaseFallback(context, url, key) {
        try {
            const r = TrysteroAdapter.joinRoom('supabase', { supabaseUrl: url, supabaseKey: key });
            this._setupRoom(context, r, 'supabase');
        } catch (e) { }
    },

    /**
     * Configura os handlers de uma sala (Nostr, Torrent ou Bridge).
     * @private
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
        s.identity[type] = sendNick; //nick_sync mapping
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

        // Handlers Customizados em NetworkService
        context.announceRoot = (root) => {
            if (State.room && s.fpAnnounce.primary) s.fpAnnounce.primary({ root });
            if (State.roomTorrent && s.fpAnnounce.torrent) s.fpAnnounce.torrent({ root });
            if (State.roomBridge && s.fpAnnounce.bridge) s.fpAnnounce.bridge({ root });
        };

        context.requestSync = (payload) => {
            if (State.room && s.syncReq.primary) s.syncReq.primary(payload);
            if (State.roomTorrent && s.syncReq.torrent) s.syncReq.torrent(payload);
            if (State.roomBridge && s.syncReq.bridge) s.syncReq.bridge(payload);
        };

        context.sendSyncData = (data, targetId) => {
            if (!State.peersMap[targetId]) return;
            const peer = State.peersMap[targetId];
            const targetKey = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
            if (State.room && targetKey === 'primary' && s.syncRes.primary) try { s.syncRes.primary(data, targetId); } catch (e) { }
            if (State.roomTorrent && targetKey === 'torrent' && s.syncRes.torrent) try { s.syncRes.torrent(data, targetId); } catch (e) { }
            if (State.roomBridge && targetKey === 'bridge' && s.syncRes.bridge) try { s.syncRes.bridge(data, targetId); } catch (e) { }
        };

        // Listeners de Recebimento
        receiveProposal((data, peerId) => {
            if (!context._isMessageNew(data)) return;
            if (context._checkRateLimit(peerId)) return;
            const payloadSize = JSON.stringify(data).length;
            if (payloadSize > P2P_PROPOSAL_LIMIT_BYTES) return;

            if (type === 'bridge' && State.room) {
                if (s.proposal.primary) s.proposal.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.proposal.bridge) s.proposal.bridge(data);
            }
            context._forwardGossip('proposal', data);
            State.onProposalReceived(data, peerId);

            if (data.type === 'shard_presence' && data.roomId) {
                if (context._onPeerJoin) context._onPeerJoin(data.peerId, data.roomId);
            }
        });

        receiveVote((data, peerId) => {
            if (!context._isMessageNew(data)) return;
            if (context._checkRateLimit(peerId)) return;
            if (type === 'bridge' && State.room) {
                if (s.vote.primary) s.vote.primary(data);
            } else if (type === 'primary' && State.roomBridge) {
                if (s.vote.bridge) s.vote.bridge(data);
            }
            context._forwardGossip('vote', data);
            State.onVoteReceived(data, peerId);
        });

        receiveSyncReq((data, peerId) => {
            if (context._checkRateLimit(peerId)) return;
            State.onSyncRequest(data, peerId);
        });

        receiveSyncRes((data, peerId) => {
            if (context._checkRateLimit(peerId)) return;
            State.onSyncResponse(data, peerId);
        });

        receiveProposalCancel((data, peerId) => {
            if (State.onProposalCancelReceived) State.onProposalCancelReceived(data, peerId);
        });

        receiveAlert((data, peerId) => {
            if (!context._isMessageNew(data)) return;
            QuarantineService.processAlert(data, peerId, State.selfId, context.broadcastAnomaly.bind(context));
            if (data.targetPeerId !== State.selfId) context._forwardGossip('alert', data);
        });

        receiveVerify(async (data, peerId) => {
            const { docId } = data;
            try {
                const { FireproofService } = await import('../FireproofService.js');
                const { IntegridadeService } = await import('../IntegridadeService.js');
                const doc = await FireproofService.db.get(docId);
                const val = await IntegridadeService.validarSyncDoc(doc);
                context.sendValidationResult(peerId, { 
                    docId, isValid: val.valido, reason: val.motivo,
                    isSupernode: DeviceUtils.getDeviceTier() >= 2 
                });
            } catch (e) { }
        });

        receiveVerifyRes((data, peerId) => {
            import('../IntegridadeService.js').then(m => {
                m.IntegridadeService.processarResultadoAuditoria(data, peerId);
            });
        });

        receiveShardControl((data, peerId) => {
            if (data.action === 'merge_suggested' && State.activeShard) {
                const peer = State.peersMap[peerId];
                if (peer && peer.isSupernode) {
                    context._handleShardingDecision({ recommendation: 'merge', supernodeCount: 0 }); 
                }
            }
        });

        receiveNick((payload, peerId) => {
            const localTier = DeviceUtils.getDeviceTier();
            const supernodeCount = Object.values(State.peersMap).filter(p => p.isSupernode).length;

            if (localTier === 1 && State.peerCount >= P2P_MAX_CONNECTIONS_MOBILE) {
                const isRemoteSupernode = payload?.isSupernode || (payload?.hardware?.tier >= 2);
                if (isRemoteSupernode) {
                    const weakPeerId = Object.keys(State.peersMap).find(id => !State.peersMap[id].isSupernode);
                    if (weakPeerId) {
                        delete State.peersMap[weakPeerId];
                    }
                } else if (supernodeCount > 0) {
                    return;
                }
            }

            if (typeof payload === 'string') {
                State.peersMap[peerId] = { ...State.peersMap[peerId], peerId, nick: payload, roomType: type };
            } else {
                const { nick, usuarioId, isSupernode, emoji, hardware } = payload;
                State.peersMap[peerId] = {
                    ...State.peersMap[peerId],
                    peerId, nick, usuarioId,
                    isSupernode: isSupernode || (hardware?.tier >= 2),
                    emoji, hardware: hardware || null, roomType: type
                };
            }
            context.updatePeerCountUI(Object.keys(State.peersMap).length);
            const peer = State.peersMap[peerId];
            context._salvarPeersRecentes(peer.nick, peerId, peer.usuarioId);
            context._evaluateNetworkDensity();

            const activePeers = Object.keys(State.peersMap).length + 1;
            if (activePeers >= 3) {
                QuarantineService.retryPendingSyncs(activePeers, async (data, pid) => {
                    if (typeof data === 'object' && !(data instanceof Uint8Array) && !(data instanceof ArrayBuffer)) {
                        const { VotacaoService } = await import('../VotacaoService.js');
                        VotacaoService.processarSincronizacao(data, pid);
                    } else if (data instanceof Uint8Array || data instanceof ArrayBuffer) {
                        const { FireproofService } = await import('../FireproofService.js');
                        FireproofService.importFromCAR(data, pid).catch(e => { });
                    }
                });
            }

            const isNostrWinning = (type === 'primary');
            context.updateTimeline(type === 'primary' ? 'nostr' : 'torrent', 'connected', `Identidade: ${peer.nick}`);

            if (peer.isSupernode) {
                if (isNostrWinning && State.roomTorrent) {
                    try { State.roomTorrent.leave(); } catch (e) { } State.setRoomTorrent(null);
                    context.updateTimeline('torrent', 'idle', 'Abatido (Supernode no Nostr)');
                } else if (!isNostrWinning && State.room) {
                    try { State.room.leave(); } catch (e) { } State.setRoom(null);
                    context.updateTimeline('nostr', 'idle', 'Abatido (Supernode no Torrent)');
                }
            } else if (isNostrWinning && State.roomTorrent) {
                try { State.roomTorrent.leave(); } catch (e) { } State.setRoomTorrent(null);
                context.updateTimeline('torrent', 'idle', 'Tracker desligado');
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
            import('../FireproofService.js').then(m => m.FireproofService.connectRemote(data.root, peerId));
        });

        receiveRequestDelta((data, peerId) => {
            if (context.onDeltaRequested) context.onDeltaRequested(data.from, data.to, peerId);
        });

        receiveDeltaChunk(async (data, peerId, metadata) => {
            if (context.onDeltaReceived) {
                await context.onDeltaReceived(data, metadata, peerId);
                if (DeviceUtils.getDeviceTier() >= 2) {
                    context.sendAck(metadata.root, peerId);
                }
            }
        });

        receiveAck((data, peerId) => {
            const { root } = data;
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

        receiveP2PSignal((payload, peerId) => {
            const { targetId, signal, roomId } = payload;
            if (targetId === State.selfId) {
                if (context._onP2PSignal) context._onP2PSignal(signal, peerId, roomId);
            } else if (State.room && State.roomBridge && DeviceUtils.getDeviceTier() >= 3) {
                if (type === 'bridge' && s.p2pSignal.primary) s.p2pSignal.primary(payload, targetId);
                else if (type === 'primary' && s.p2pSignal.bridge) s.p2pSignal.bridge(payload, targetId);
            }
        });

        r.onPeerJoin((peerId) => {
            const tier = DeviceUtils.getDeviceTier();
            const limit = tier === 1 ? P2P_MAX_CONNECTIONS_MOBILE : (tier === 2 ? P2P_MAX_CONNECTIONS_DESKTOP : 999);
            State.peersMap[peerId] = State.peersMap[peerId] || { peerId, nick: '...', isSupernode: false };
            context.updatePeerCountUI(Object.keys(State.peersMap).length);
            const sendMyIdentity = async () => {
                const hardware = await DeviceUtils.getHardwareScore();
                const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
                const meuUsuarioId = localStorage.getItem('usuarioId') || null;
                const meuEmoji = localStorage.getItem('userEmoji') || '👤';
                sendNick({
                    nick: meuNick, usuarioId: meuUsuarioId,
                    isSupernode: hardware.tier >= 2,
                    emoji: meuEmoji, hardware: hardware
                }, peerId);
            };
            sendMyIdentity();
            import('../FireproofService.js').then(async m => {
                const root = await m.FireproofService.getRootCID();
                if (root) context.announceRoot(root);
            });
        });

        r.onPeerLeave((peerId) => {
            delete State.peersMap[peerId];
            Object.values(State.rootPeersMap).forEach(peerSet => peerSet.delete(peerId));
            context.updatePeerCountUI(Object.keys(State.peersMap).length);
            context._evaluateNetworkDensity();
            context._checkFragileNetwork();
        });
    }
};
