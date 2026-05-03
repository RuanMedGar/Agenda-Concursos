/**
 * @file network-sharding.js
 * @description Lógica de Sharding (Fragmentação) e Densidade de Rede.
 */

import * as State from './network-state.js';
import { DeviceUtils } from '../../../utils/deviceUtils.js';
import { NetworkCore } from './network-core.js';
import {
    P2P_DENSITY_SPLIT,
    P2P_DENSITY_MERGE,
    P2P_SUPERNODE_MIN_SPLIT
} from '../../../utils/constants.js';

export const NetworkSharding = {
    /**
     * Monitora a densidade da rede para preparar Splitting/Merging (Onda 2.1).
     */
    evaluateNetworkDensity(context) {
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

        if (recommendation !== 'stay') {
            this.handleShardingDecision(context, info);
        }

        // 🌉 Monitoramento de Saúde do Lobby para Pontes (Bypass Signaling)
        if (!State.activeShard && State.roomBridge === null && supernodeCount > 0 && density < 10) {
            if (State.room && State._senders.shardControl.primary && DeviceUtils.getDeviceTier() >= 3) {
                // Notifica o Shard que ele pode fechar e voltar
                State._senders.shardControl.primary({ action: 'merge_suggested' });
            }
        }

        return info;
    },

    /**
     * Lida com decisões de fragmentação (Split/Merge).
     */
    async handleShardingDecision(context, densityInfo) {
        const { recommendation, supernodeCount } = densityInfo;

        // Caso 1: SPLIT (Fragmentação de Lobby)
        if (recommendation === 'split' && !State.activeShard && supernodeCount >= P2P_SUPERNODE_MIN_SPLIT) {
            const shardId = (this._hash(State.selfId) % 2) + 1;
            State.setActiveShard(`shard-${shardId}`);
            return NetworkCore.reconnect(context);
        }

        // Caso 2: MERGE (Fusão ao Lobby Pai)
        if (recommendation === 'merge' && State.activeShard) {
            State.setActiveShard(null);
            return NetworkCore.reconnect(context);
        }

        // Regra de Veto: Se estivermos num shard mas sem supernode, merge forçado.
        if (State.activeShard && supernodeCount === 0) {
            State.setActiveShard(null);
            return NetworkCore.reconnect(context);
        }
    },

    /**
     * Calcula o score de saúde da rede (0 a 100) para persistência elástica (Onda 4.1).
     */
    getNetworkHealthScore() {
        const peers = Object.values(State.peersMap || {});
        if (peers.length === 0) return 0;

        const supernodeCount = peers.filter(p => p.isSupernode).length;
        const total = peers.length;

        // Score básico: proporção de supernodes + densidade total
        const supernodeScore = Math.min((supernodeCount / 2) * 50, 50); // 2 supernodes = 50 pts
        const densityScore = Math.min((total / 10) * 50, 50); // 10 peers = 50 pts

        return Math.round(supernodeScore + densityScore);
    },

    _hash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    }
};
