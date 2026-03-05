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
     * @returns {Object} Instância da sala
     */
    joinRoom(type = 'nostr', config = {}) {
        console.log(`[TrysteroAdapter] 🚪 Entrando na sala via ${type.toUpperCase()}...`);

        try {
            if (type === 'nostr') {
                const nostrConfig = {
                    appId: APP_ID,
                    relayRedundancy: config.relayRedundancy || 2
                };
                if (config.relayUrls) nostrConfig.relayUrls = config.relayUrls;

                return Trystero.joinRoom(nostrConfig, ROOM_NAME);
            }

            if (type === 'torrent') {
                return Trystero.torrent.joinRoom({ appId: APP_ID }, ROOM_NAME);
            }

            if (type === 'supabase') {
                return Trystero.supabase.joinRoom({
                    appId: APP_ID,
                    supabaseUrl: config.supabaseUrl,
                    supabaseKey: config.supabaseKey
                }, ROOM_NAME);
            }
        } catch (error) {
            console.error(`[TrysteroAdapter] ❌ Erro ao entrar na sala (${type}):`, error);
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
