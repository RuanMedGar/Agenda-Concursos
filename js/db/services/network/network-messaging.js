/**
 * @file network-messaging.js
 * @description Protocolo de Mensageria P2P, Gossip, Broadcast e Sincronização de Dados.
 */

import * as State from './network-state.js';
import { P2P_PROPOSAL_LIMIT_BYTES } from '../../../utils/constants.js';

export const NetworkMessaging = {
    /**
     * Configura os handlers de rede usados pelo VotacaoService.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes, onProposalCancel }) {
        State.setOnProposalReceived(onProposal);
        State.setOnVoteReceived(onVote);
        State.setOnSyncRequest(onSyncReq);
        State.setOnSyncResponse(onSyncRes);
        State.setOnProposalCancelReceived(onProposalCancel);
    },

    /**
     * Broadcast de uma nova proposta.
     */
    broadcastProposal(context, data) {
        if (!this._isMessageNew(data)) return;
        const s = State._senders;
        if (!s) return;
        if (State.room && s.proposal.primary) s.proposal.primary(data);
        if (State.roomTorrent && s.proposal.torrent) s.proposal.torrent(data);
        if (State.roomBridge && s.proposal.bridge) s.proposal.bridge(data);
        console.log(`[NetworkMessaging] 📢 Broadcast de Proposta: ${data.uid} (${data.entidade})`);
    },

    /**
     * Broadcast de um voto.
     */
    broadcastVote(context, data) {
        if (!this._isMessageNew(data)) return;
        const s = State._senders;
        if (!s) return;
        if (State.room && s.vote.primary) s.vote.primary(data);
        if (State.roomTorrent && s.vote.torrent) s.vote.torrent(data);
        if (State.roomBridge && s.vote.bridge) s.vote.bridge(data);
        console.log(`[NetworkMessaging] 🗳️ Broadcast de Voto para ${data.uid}: ${data.voto}`);
    },

    /**
     * Broadcast de cancelamento de proposta.
     */
    broadcastProposalCancel(context, data) {
        const s = State._senders;
        if (!s) return;
        if (State.room && s.propCancel.primary) s.propCancel.primary(data);
        if (State.roomTorrent && s.propCancel.torrent) s.propCancel.torrent(data);
    },

    /**
     * Reporta uma anomalia detectada para a rede.
     */
    broadcastAnomaly(context, targetPeerId, type, proof) {
        if (!targetPeerId) return;
        const payload = { targetPeerId, type, proof, reporter: State.selfId, id: `abc-${Date.now()}` };
        const s = State._senders;
        if (!s) return;
        if (State.room && s.alert.primary) s.alert.primary(payload);
        if (State.roomTorrent && s.alert.torrent) s.alert.torrent(payload);
        if (State.roomBridge && s.alert.bridge) s.alert.bridge(payload);
    },

    /**
     * Inicia uma consulta de consenso para validar um dado suspeito.
     */
    broadcastVerificationRequest(context, docId, cid) {
        const payload = { docId, cid };
        const s = State._senders;
        if (!s) return;
        if (State.room && s.verify.primary) s.verify.primary(payload);
        if (State.roomTorrent && s.verify.torrent) s.verify.torrent(payload);
    },

    /**
     * Responde a uma consulta de validação de outro peer.
     */
    sendValidationResult(context, targetPeerId, response) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[targetPeerId];
        if (!peer) return;
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        if (key === 'primary' && s.verifyRes.primary) s.verifyRes.primary(response, targetPeerId);
        if (key === 'torrent' && s.verifyRes.torrent) s.verifyRes.torrent(response, targetPeerId);
    },

    // ── Métodos do Fireproof (Sincronização de Blocos) ─────────────────────

    requestDelta(context, remoteRoot, localRoot, targetId) {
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

        if (!finalTarget) {
            // Se não temos um alvo específico, fazemos broadcast (Fallback do Fallback)
            const s = State._senders;
            if (!s) return;
            const payload = { from: localRoot, to: remoteRoot };
            console.log(`[NetworkMessaging] 🛰️ Broadcasting fp-req-delta:`, payload);
            if (State.room && s.fpReqDelta.primary) s.fpReqDelta.primary(payload);
            if (State.roomTorrent && s.fpReqDelta.torrent) s.fpReqDelta.torrent(payload);
            return;
        }

        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[finalTarget];
        if (!peer) return;

        const payload = { from: localRoot, to: remoteRoot };
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        
        console.log(`[NetworkMessaging] 📡 Solicitando Delta de ${finalTarget} (${key}) para ${remoteRoot}`);
        if (s.fpReqDelta[key]) s.fpReqDelta[key](payload, finalTarget);
    },

    deliverDelta(context, data, targetId, metadata) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[targetId];
        if (!peer) return;

        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        console.log(`[NetworkMessaging] 📦 Despachando delta CAR (${data.length} bytes) para ${targetId} via ${key}`);
        
        if (key === 'primary' && s.fpChunk.primary) s.fpChunk.primary(data, targetId, metadata);
        else if (key === 'torrent' && s.fpChunk.torrent) s.fpChunk.torrent(data, targetId, metadata);
        else if (key === 'bridge' && s.fpChunk.bridge) s.fpChunk.bridge(data, targetId, metadata);
    },

    announceRoot(context, root) {
        const s = State._senders;
        if (!s) return;
        
        // Inicializa o rastreador de quorum para esta raiz (Original parity)
        if (root && !State.quorumTracker.has(root)) {
            State.quorumTracker.set(root, new Set());
            if (State.quorumTracker.size > 10) {
                const firstKey = State.quorumTracker.keys().next().value;
                State.quorumTracker.delete(firstKey);
            }
        }

        if (State.room && s.fpAnnounce.primary) s.fpAnnounce.primary({ root });
        if (State.roomTorrent && s.fpAnnounce.torrent) s.fpAnnounce.torrent({ root });
        if (State.roomBridge && s.fpAnnounce.bridge) s.fpAnnounce.bridge({ root });
        console.log(`[NetworkMessaging] 🛰️ Root anunciado para a rede: ${root}`);
    },

    requestSync(context, payload) {
        const s = State._senders;
        if (!s) return;
        if (State.room && s.syncReq.primary) s.syncReq.primary(payload);
        if (State.roomTorrent && s.syncReq.torrent) s.syncReq.torrent(payload);
        if (State.roomBridge && s.syncReq.bridge) s.syncReq.bridge(payload);
    },

    sendSyncData(context, data, targetId) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[targetId];
        if (!peer) return;
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        if (s.syncRes[key]) s.syncRes[key](data, targetId);
    },

    sendAck(context, root, targetId) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[targetId];
        if (!peer) return;
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        if (s.fpAck[key]) s.fpAck[key]({ root }, targetId);
    },

    // ── Helpers Internos ───────────────────────────────────────────────────

    _isMessageNew(data) {
        if (!data || !data.id) return true;
        if (State.seenMessages.has(data.id)) return false;
        State.seenMessages.add(data.id);
        if (State.seenMessages.size > State.GOSSIP_CACHE_MAX_SIZE) {
            const firstIt = State.seenMessages.values().next().value;
            State.seenMessages.delete(firstIt);
        }
        return true;
    },

    _forwardGossip(context, type, data) {
        if (!data._hops) data._hops = 0;
        data._hops++;
        if (data._hops > 10) return;
        const s = State._senders;
        if (!s || !s[type]) return;
        if (State.room && s[type].primary) s[type].primary(data);
        if (State.roomTorrent && s[type].torrent) s[type].torrent(data);
        if (State.roomBridge && s[type].bridge) s[type].bridge(data);
    }
};
