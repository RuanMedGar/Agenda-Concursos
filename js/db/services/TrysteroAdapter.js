/**
 * @file TrysteroAdapter.js
 * @description Adaptador modular para o Trystero v0.22.0.
 * Isola a criação de salas e ações, permitindo o uso de múltiplos transportes.
 */
import { Trystero } from '../../deps.js';

const APP_ID = 'agenda-residencia';
const ROOM_NAME = 'main-room';

export const TrysteroAdapter = {
    /**
     * Cria uma sala Trystero baseada no tipo de transporte.
     * @param {'nostr'|'torrent'|'supabase'} type 
     * @param {Object} config Configurações extras (ex: credenciais Supabase)
     * @param {string} roomName Nome da sala (default para constants.js)
     * @returns {Object} Instância da sala
     */
    joinRoom(type = 'nostr', config = {}, roomName = ROOM_NAME) {
        // console.log(`[TrysteroAdapter] 🚪 Entrando na sala "${roomName}" via ${type.toUpperCase()}...`);

        try {
            if (type === 'nostr') {
                const nostrConfig = {
                    appId: APP_ID,
                    relayRedundancy: config.relayRedundancy || 2
                };
                if (config.relayUrls) nostrConfig.relayUrls = config.relayUrls;

                return Trystero.joinRoom(nostrConfig, roomName);
            }

            if (type === 'torrent') {
                return Trystero.torrent.joinRoom({ appId: APP_ID }, roomName);
            }

            if (type === 'supabase') {
                return Trystero.supabase.joinRoom({
                    appId: APP_ID,
                    supabaseUrl: config.supabaseUrl,
                    supabaseKey: config.supabaseKey
                }, roomName);
            }

            if (type === 'p2p') {
                // Onda 3.2: Bypass Signaling via P2P Mesh
                const p2pSignalingProvider = (roomId, onSignal, onPeerJoin, onPeerLeave) => {
                    // Vincula os handlers de recebimento global do NetworkService a esta instância de sala
                    import('./NetworkService.js').then(m => {
                        m.NetworkService._onP2PSignal = (signal, peerId, sid) => {
                            if (sid === roomId) onSignal(signal, peerId);
                        };

                        m.NetworkService._onPeerJoin = (peerId, sid) => {
                            if (sid === roomId) onPeerJoin(peerId);
                        };

                        // Notifica peers conhecidos sobre nossa presença nesta sub-sala (Discovery)
                        m.NetworkService.broadcastProposal({
                            type: 'shard_presence',
                            roomId: roomId,
                            peerId: m.TrysteroAdapter.getSelfId()
                        });
                    });

                    return {
                        sendSignal: (signal, targetId) => {
                            import('./NetworkService.js').then(m => {
                                m.NetworkService.sendP2PSignal(signal, targetId, roomId);
                            });
                        }
                    };
                };

                return Trystero.joinRoom({
                    appId: APP_ID,
                    signaling: p2pSignalingProvider
                }, roomName);
            }
        } catch (error) {
            console.error(`[TrysteroAdapter] ❌ Erro ao entrar na sala "${roomName}" (${type}):`, error);
            throw error;
        }
    },

    /**
     * Pausa a reconexão automática de relays (v0.22.0+).
     * Útil para economizar bateria em background.
     */
    pauseReconnection() {
        if (typeof Trystero.pauseRelayReconnection === 'function') {
            console.log('[TrysteroAdapter] 🔋 Pausando reconexão de relays...');
            Trystero.pauseRelayReconnection();
        }
    },

    /**
     * Retoma a reconexão automática de relays (v0.22.0+).
     */
    resumeReconnection() {
        if (typeof Trystero.resumeRelayReconnection === 'function') {
            console.log('[TrysteroAdapter] 🔋 Retomando reconexão de relays...');
            Trystero.resumeRelayReconnection();
        }
    },

    /**
     * Extrai o selfId (compatibilidade v0.20 -> v0.22)
     */
    getSelfId() {
        return typeof Trystero.selfId === 'function' ? Trystero.selfId() : Trystero.selfId;
    }
};
