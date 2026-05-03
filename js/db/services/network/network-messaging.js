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

    requestDelta(context, to, from, peerId) {
        const s = State._senders;
        if (!s) return;
        const payload = { to, from };
        if (peerId) {
            const peer = State.peersMap[peerId];
            if (!peer) return;
            const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
            if (s.fpReqDelta[key]) s.fpReqDelta[key](payload, peerId);
        } else {
            if (State.room && s.fpReqDelta.primary) s.fpReqDelta.primary(payload);
            if (State.roomTorrent && s.fpReqDelta.torrent) s.fpReqDelta.torrent(payload);
        }
    },

    deliverDelta(context, data, peerId, meta) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[peerId];
        if (!peer) return;
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        if (s.fpChunk[key]) s.fpChunk[key](data, peerId, meta);
    },

    announceRoot(context, root) {
        const s = State._senders;
        if (!s) return;
        if (State.room && s.fpAnnounce.primary) s.fpAnnounce.primary({ root });
        if (State.roomTorrent && s.fpAnnounce.torrent) s.fpAnnounce.torrent({ root });
        if (State.roomBridge && s.fpAnnounce.bridge) s.fpAnnounce.bridge({ root });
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

    sendAck(context, root, peerId) {
        const s = State._senders;
        if (!s) return;
        const peer = State.peersMap[peerId];
        if (!peer) return;
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        if (s.fpAck[key]) s.fpAck[key]({ root }, peerId);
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
