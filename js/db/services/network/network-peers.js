/**
 * @file network-peers.js
 * @description Gerenciamento de Peers e Identidades P2P.
 * Responsável por handshakes, resolução de nomes e monitoramento básico de peers.
 */

import * as State from './network-state.js';
import { DeviceUtils } from '../../../utils/deviceUtils.js';
import { QuarantineService } from '../QuarantineService.js';
import { NetworkSharding } from './network-sharding.js';
import {
    P2P_MAX_CONNECTIONS_MOBILE,
    P2P_MAX_CONNECTIONS_DESKTOP
} from '../../../utils/constants.js';

export const NetworkPeers = {
    /**
     * Resolve a identidade completa de um peer pelo seu selfId Trystero.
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
     */
    getUsuarioId(trysteroId) {
        return State.peersMap[trysteroId]?.usuarioId || trysteroId;
    },

    /**
     * Processa a entrada de um novo peer (handshake inicial).
     */
    async onPeerJoin(context, peerId, type, sendNick) {
        const tier = DeviceUtils.getDeviceTier();
        const limit = tier === 1 ? P2P_MAX_CONNECTIONS_MOBILE : (tier === 2 ? P2P_MAX_CONNECTIONS_DESKTOP : 999);

        if (State.peerCount >= limit) {
            console.log(`[NetworkPeers] 🛑 Limite de conexões (${limit}) atingido. Aguardando handshake.`);
        }

        console.log(`[NetworkPeers] 🤝 Novo peer detectado: ${peerId} (${type})`);

        State.peersMap[peerId] = State.peersMap[peerId] || { peerId, nick: '...', isSupernode: false };
        context.updatePeerCountUI(Object.keys(State.peersMap).length);

        const hardware = await DeviceUtils.getHardwareScore();
        const meuNick = localStorage.getItem('userDisplayName') || 'Anon';
        const meuUsuarioId = localStorage.getItem('usuarioId') || null;
        const meuEmoji = localStorage.getItem('userEmoji') || '👤';

        sendNick({
            nick: meuNick, usuarioId: meuUsuarioId,
            isSupernode: hardware.tier >= 2,
            emoji: meuEmoji, hardware: hardware
        }, peerId);

        import('../FireproofService.js').then(async m => {
            const root = await m.FireproofService.getRootCID();
            if (root) context.announceRoot(root);
        });
    },

    /**
     * Processa a saída de um peer.
     */
    onPeerLeave(context, peerId) {
        delete State.peersMap[peerId];
        Object.values(State.rootPeersMap).forEach(peerSet => peerSet.delete(peerId));
        context.updatePeerCountUI(Object.keys(State.peersMap).length);
        
        NetworkSharding.evaluateNetworkDensity(context);
        this._checkFragileNetwork(context);
    },

    /**
     * Trata o recebimento da identidade de um peer.
     */
    handleIdentity(context, payload, peerId, type) {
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
        console.log(`[NetworkPeers] 👤 Identidade resolvida para ${peerId}: ${State.peersMap[peerId].nick} (${State.peersMap[peerId].isSupernode ? 'Supernode' : 'Peer'})`);
        context.updatePeerCountUI(Object.keys(State.peersMap).length);
        const peer = State.peersMap[peerId];
        this._salvarPeersRecentes(peer.nick, peerId, peer.usuarioId);
        
        NetworkSharding.evaluateNetworkDensity(context);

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
    },

    _salvarPeersRecentes(nick, peerId, usuarioId) {
        const recent = JSON.parse(localStorage.getItem('recent_peers') || '[]');
        const idx = recent.findIndex(p => p.usuarioId === usuarioId || p.peerId === peerId);
        const peerData = { nick, peerId, usuarioId, lastSeen: Date.now() };
        if (idx >= 0) recent[idx] = peerData;
        else recent.unshift(peerData);
        localStorage.setItem('recent_peers', JSON.stringify(recent.slice(0, 3)));
    },

    _checkFragileNetwork(context) {
        const isMobile = DeviceUtils.getDeviceTier() === 1;
        const shouldTrigger = isMobile ? (State.peerCount === 0) : (State.peerCount <= 1);
        if (!shouldTrigger) return;

        import('../FireproofService.js').then(async m => {
            const root = await m.FireproofService.getRootCID();
            if (root) {
                // Se estamos em Grace Period (peerCount 0 mas não isCloudMode ainda), 
                // evitamos o uso desnecessário da infraestrutura de nuvem agora.
                if (State.peerCount === 0 && !State.isCloudMode) {
                    console.log('[NetworkPeers] 🛡️ Ignorando backup preventivo durante Grace Period.');
                    return;
                }

                try {
                    const { SupabaseService } = await import('../SupabaseService.js');
                    const cooldown = isMobile ? 5 * 60 * 1000 : SupabaseService.WRITE_COOLDOWN;
                    const carBlob = await m.FireproofService.exportToCAR();
                    await SupabaseService.saveSnapshot(root, carBlob, cooldown);
                } catch (err) { }
                
                if (State.peerCount === 0 && State.isCloudMode) {
                    context.updateTimeline('cloud', 'connected', 'Malha local caiu. Operando em Nuvem.');
                }
            }
        });
    }
};
