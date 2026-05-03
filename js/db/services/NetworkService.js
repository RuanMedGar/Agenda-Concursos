/**
 * @file NetworkService.js
 * @description Motor de rede P2P para o Agenda Residência.
 * Atua como fachada (wrapper) para os submódulos especializados.
 */

import { DeviceUtils } from '../../utils/deviceUtils.js';
import * as State from './network/network-state.js';
import { NetworkCore } from './network/network-core.js';
import { NetworkPeers } from './network/network-peers.js';
import { NetworkSharding } from './network/network-sharding.js';
import { NetworkMessaging } from './network/network-messaging.js';
import { NetworkResilience } from './network/network-resilience.js';

// Re-exportar estado para manter compatibilidade
export { 
    room, peersMap, peerCount, isCloudMode, selfId, activeShard, 
    roomTorrent, roomBridge, isolationTargetTime 
} from './network/network-state.js';

export const NetworkService = {
    // ── Ciclo de Vida (Delegado ao Core) ───────────────────────────────────
    init() { return NetworkCore.init(this); },
    stop() { return NetworkCore.stop(); },
    reconnect(force = false) { return NetworkCore.reconnect(this, force); },
    canReconnect() { return NetworkCore.canReconnect(); },
    startIsolationTimer() { return NetworkCore.startIsolationTimer(this); },

    // ── Gerenciamento de Peers (Delegado ao Peers/Sharding) ────────────────
    resolverUsuario(id) { return NetworkPeers.resolverUsuario(id); },
    getUsuarioId(id) { return NetworkPeers.getUsuarioId(id); },
    _evaluateNetworkDensity() { return NetworkSharding.evaluateNetworkDensity(this); },
    _getNetworkHealthScore() { return NetworkSharding.getNetworkHealthScore(); },
    _handleShardingDecision(info) { return NetworkSharding.handleShardingDecision(this, info); },
    _salvarPeersRecentes(n, p, u) { return NetworkPeers._salvarPeersRecentes(n, p, u); },
    _checkFragileNetwork() { return NetworkPeers._checkFragileNetwork(this); },

    // ── Protocolo de Mensagens (Delegado ao Messaging) ─────────────────────
    setupHandlers(handlers) { return NetworkMessaging.setupHandlers(handlers); },
    broadcastProposal(data) { return NetworkMessaging.broadcastProposal(this, data); },
    broadcastVote(data) { return NetworkMessaging.broadcastVote(this, data); },
    broadcastProposalCancel(data) { return NetworkMessaging.broadcastProposalCancel(this, data); },
    broadcastAnomaly(target, type, proof) { return NetworkMessaging.broadcastAnomaly(this, target, type, proof); },
    broadcastVerificationRequest(docId, cid) { return NetworkMessaging.broadcastVerificationRequest(this, docId, cid); },
    sendValidationResult(target, res) { return NetworkMessaging.sendValidationResult(this, target, res); },
    
    _isMessageNew(data) { return NetworkMessaging._isMessageNew(data); },
    _checkRateLimit(peerId) { return NetworkResilience.checkRateLimit(this, peerId); },
    _forwardGossip(type, data) { return NetworkMessaging._forwardGossip(this, type, data); },

    // ── Métodos do Fireproof (Sincronização de Blocos - Delegados) ─────────
    requestDelta(to, from, peerId) { return NetworkMessaging.requestDelta(this, to, from, peerId); },
    deliverDelta(data, peerId, meta) { return NetworkMessaging.deliverDelta(this, data, peerId, meta); },
    announceRoot(root) { return NetworkMessaging.announceRoot(this, root); },
    requestSync(payload) { return NetworkMessaging.requestSync(this, payload); },
    sendSyncData(data, targetId) { return NetworkMessaging.sendSyncData(this, data, targetId); },
    sendAck(root, peerId) { return NetworkMessaging.sendAck(this, root, peerId); },

    // ── Helpers de UI ──────────────────────────────────────────────────────
    updateTimeline(step, status, message, errorMsg = null) {
        if (!window.connectionModal) return;
        let mode = State.peerCount > 0 ? 'p2p' : 'searching';
        if (status === 'error' || status === 'idle') {
            if (State.peerCount === 0) {
                if (!navigator.onLine) mode = 'offline';
                else if (State.isCloudMode) mode = 'cloud';
            }
        } else if (status === 'connected') {
            mode = step === 'cloud' ? 'cloud' : 'p2p';
            State.setIsCloudMode(step === 'cloud');
        }
        const peers = Object.values(State.peersMap || {});
        const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');
        window.connectionModal.updateState({ mode, peers, recentPeers, selfId: State.selfId });
    },

    updatePeerCountUI(count) {
        const previousPeerCount = State.peerCount;
        State.setPeerCount(count);
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        const elFloat = document.getElementById('floating-peers-count');
        if (elSidebarCount) elSidebarCount.textContent = count;
        if (elFloat) elFloat.textContent = count;

        if (count > 0) {
            State.setIsCloudMode(false);
            if (State.fallbackTimer) {
                clearTimeout(State.fallbackTimer);
                State.setFallbackTimer(null);
            }
        } else if (previousPeerCount > 0) {
            console.warn('[NetworkService] 🚪 Isolamento imediato ativado.');
            this.updateTimeline('supabase', 'searching', 'Isolamento ativo...');
            import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
            State.setIsCloudMode(true);
        }

        if (window.connectionModal) {
            window.connectionModal.updateState({
                mode: State.isCloudMode ? 'cloud' : (count > 0 ? 'p2p' : 'searching'),
                peers: Object.values(State.peersMap || {}),
                recentPeers: JSON.parse(localStorage.getItem('recent_peers') || '[]'),
                selfId: State.selfId,
                isolationTargetTime: State.isolationTargetTime
            });
        }
    },

    onDeltaRequested: null,
    onDeltaReceived: null,
    getSyncMode() { return (State.isCloudMode || State.peerCount === 0) ? 'cloud' : 'p2p'; },
    isMobile() { return DeviceUtils.getDeviceTier() === 1; }
};