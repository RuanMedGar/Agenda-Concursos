/**
 * @file network-resilience.js
 * @description Lógica de Resiliência, Segurança e Consenso P2P.
 * Integração com QuarantineService e auditoria de anomalias.
 */

import * as State from './network-state.js';
import { QuarantineService } from '../QuarantineService.js';
import { DeviceUtils } from '../../../utils/deviceUtils.js';

export const NetworkResilience = {
    /**
     * Verifica se um peer atingiu o limite de mensagens (Rate Limit).
     */
    checkRateLimit(context, peerId) {
        // Delega para o QuarantineService e injeta o broadcast de anomalia do contexto
        return QuarantineService.checkRateLimit(peerId, (target, type, proof) => {
            context.broadcastAnomaly(target, type, proof);
        });
    },

    /**
     * Processa um alerta de anomalia recebido da rede.
     */
    processAlert(context, data, peerId) {
        const { NetworkMessaging } = import('./network-messaging.js');
        
        QuarantineService.processAlert(data, peerId, State.selfId, (target, type, proof) => {
            context.broadcastAnomaly(target, type, proof);
        });

        // Gossip do alerta se não for para nós
        if (data.targetPeerId !== State.selfId) {
            import('./network-messaging.js').then(m => {
                m.NetworkMessaging._forwardGossip(context, 'alert', data);
            });
        }
    },

    /**
     * Executa auditoria de um documento solicitado por outro peer.
     */
    async auditDocument(context, data, peerId) {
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
        } catch (e) {
            console.warn('[NetworkResilience] Falha ao auditar documento:', e.message);
        }
    },

    /**
     * Trata o recebimento de um sinal P2P (WebRTC ou similar).
     */
    handleP2PSignal(context, payload, peerId, type, senders) {
        const { targetId, signal, roomId } = payload;
        
        if (targetId === State.selfId) {
            if (context._onP2PSignal) context._onP2PSignal(signal, peerId, roomId);
        } else if (State.room && State.roomBridge && DeviceUtils.getDeviceTier() >= 3) {
            // Atua como ponte de sinalização entre shards
            if (type === 'bridge' && senders.p2pSignal.primary) {
                senders.p2pSignal.primary(payload, targetId);
            } else if (type === 'primary' && senders.p2pSignal.bridge) {
                senders.p2pSignal.bridge(payload, targetId);
            }
        }
    }
};
