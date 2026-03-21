/**
 * @file QuarantineService.js
 * @description Sistema imune P2P: gerenciamento de quarentena, distrust e arbitragem
 * de alertas de anomalia entre peers.
 *
 * Responsabilidades:
 *  - Rate limiting por peer (spam → quarentena automática)
 *  - Score de desconfiança por peer (bad_schema, false_report)
 *  - Processamento de alertas recebidos com arbitragem por terceiros
 *  - Banimento por consenso da rede (score ≥ 3)
 */

import {
    P2P_MAX_MPS,
    P2P_RATE_LIMIT_WINDOW_MS,
    P2P_QUARANTINE_DURATION_MS,
} from '../../utils/constants.js';

/** @type {Map<string, {count: number, lastWindow: number, quarantineUntil: number}>} */
const peerMutationStats = new Map();

/** @type {Map<string, number>} Score de votos de desconfiança por peer */
const peerDistrustScore = new Map();

export const QuarantineService = {

    // ── Rate Limiting ──────────────────────────────────────────────────────

    /**
     * Verifica se um peer excedeu o limite de mensagens e deve entrar em quarentena.
     * @param {string} peerId
     * @param {Function} broadcastAnomaly - Callback para propagar o alerta na rede.
     * @returns {boolean} True se o peer estiver bloqueado.
     */
    checkRateLimit(peerId, broadcastAnomaly) {
        const now = Date.now();
        let stats = peerMutationStats.get(peerId);

        if (!stats) {
            stats = { count: 0, lastWindow: now, quarantineUntil: 0 };
            peerMutationStats.set(peerId, stats);
        }

        if (stats.quarantineUntil > now) return true;

        if (now - stats.lastWindow > P2P_RATE_LIMIT_WINDOW_MS) {
            stats.count = 0;
            stats.lastWindow = now;
        }

        stats.count++;

        if (stats.count > P2P_MAX_MPS) {
            stats.quarantineUntil = now + P2P_QUARANTINE_DURATION_MS;
            console.warn(`[QuarantineService] 🛡️ Peer ${peerId} em QUARENTENA por excesso de mensagens (${stats.count} msg na janela).`);

            if (broadcastAnomaly) broadcastAnomaly(peerId, 'spam', `mps-${stats.count}`);

            window.dispatchEvent(new CustomEvent('p2p-quarantine', {
                detail: { peerId, duration: P2P_QUARANTINE_DURATION_MS }
            }));

            return true;
        }

        return false;
    },

    // ── Quarentena Direta ──────────────────────────────────────────────────

    /**
     * Aplica quarentena direta a um peer (sem depender de contagem de msgs).
     * @param {string} peerId
     * @param {number} duration - Duração em ms.
     * @param {string} reason - Motivo (para logging e evento DOM).
     */
    quarantine(peerId, duration, reason = 'manual') {
        let stats = peerMutationStats.get(peerId) || { count: 0, lastWindow: Date.now(), quarantineUntil: 0 };
        stats.quarantineUntil = Date.now() + duration;
        peerMutationStats.set(peerId, stats);
        console.warn(`[QuarantineService] ⏸️ Peer ${peerId.slice(0, 8)} em quarentena (${reason}, ${Math.round(duration / 60000)}min).`);
        window.dispatchEvent(new CustomEvent('p2p-quarantine', {
            detail: { peerId, duration, reason }
        }));
    },

    // ── Banimento por Consenso ─────────────────────────────────────────────

    /**
     * Adiciona um voto de desconfiança contra um peer.
     * Se atingir 3 votos, aplica banimento de 24h.
     * @param {string} peerId
     * @returns {number} Score atual.
     */
    addDistrust(peerId) {
        let score = (peerDistrustScore.get(peerId) || 0) + 1;
        peerDistrustScore.set(peerId, score);

        if (score >= 3) {
            console.error(`[QuarantineService] 🛡️ BANIMENTO POR CONSENSO: Peer ${peerId.slice(0, 8)} removido da malha.`);
            let stats = peerMutationStats.get(peerId) || { count: 0, lastWindow: Date.now(), quarantineUntil: 0 };
            stats.quarantineUntil = Date.now() + (24 * 60 * 60 * 1000);
            peerMutationStats.set(peerId, stats);
            window.dispatchEvent(new CustomEvent('p2p-peer-banned', {
                detail: { peerId, reason: 'consenso_antimalicioso' }
            }));
        }

        return score;
    },

    // ── Processamento de Alertas ───────────────────────────────────────────

    /**
     * Processa um alerta de anomalia recebido da rede.
     *
     * Fluxo de arbitragem:
     *   - CASO 1 (alerta aponta para nós com 'bad_schema'):
     *       Verificamos o doc localmente. Se válido (acusação falsa), reportamos
     *       à rede com 'false_report' para que terceiros arbitrem.
     *
     *   - CASO 2 (alerta aponta para nós com 'false_report'):
     *       A rede já está arbitrando. Apenas aceitamos — sem contra-reportar.
     *
     *   - CASO 3 ('false_report' sobre terceiro — somos árbitros):
     *       Verificamos o doc localmente e votamos no distrust de quem mentiu.
     *
     *   - CASO 4 ('bad_schema' sobre terceiro — voto direto de distrust):
     *       Incrementamos o score sem verificar (peer foi reportado por mau comportamento).
     *
     * @param {Object} data           - Payload do alerta.
     * @param {string} peerId         - Peer que enviou o alerta.
     * @param {string} selfId         - ID local.
     * @param {Function} broadcastAnomaly - Callback para propagar na rede.
     */
    async processAlert(data, peerId, selfId, broadcastAnomaly) {
        const { targetPeerId, type, proof } = data;

        // ─── CASO 1 e 2: Alerta aponta para NÓS ────────────────────────────
        if (targetPeerId === selfId) {
            if (type === 'bad_schema' && proof) {
                // Verificamos localmente. Se inocentes, pedimos à rede que arbitre.
                // Não respondemos diretamente ao acusador — terceiros decidem.
                try {
                    const { FireproofService } = await import('./FireproofService.js');
                    const { IntegridadeService } = await import('./IntegridadeService.js');
                    const doc = await FireproofService.db.get(proof);
                    if (!doc) return; // Sem o doc = não podemos contestar
                    const val = await IntegridadeService.validarSyncDoc(doc);
                    if (val.valido) {
                        console.warn(`[QuarantineService] ⚠️ Acusação FALSA de ${peerId.slice(0, 8)}: "${proof}" é válido. Reportando à rede.`);
                        broadcastAnomaly(peerId, 'false_report', proof);
                    }
                } catch (_) { /* doc não encontrado = acusação possivelmente legítima */ }
            }
            // 'false_report' apontando para nós: rede arbitrando. Apenas aceitamos.
            return;
        }

        // ─── CASO 3: 'false_report' sobre terceiro — somos árbitros ─────────
        if (type === 'false_report' && proof) {
            try {
                const { FireproofService } = await import('./FireproofService.js');
                const { IntegridadeService } = await import('./IntegridadeService.js');
                const doc = await FireproofService.db.get(proof);
                if (!doc) return; // Sem o doc = sem voto
                const val = await IntegridadeService.validarSyncDoc(doc);
                if (val.valido) {
                    // Doc válido → targetPeerId acusou falsamente → voto de distrust
                    const score = this.addDistrust(targetPeerId);
                    console.warn(`[QuarantineService] ⚖️ Árbitro: "${proof}" é válido. Voto de distrust em ${targetPeerId.slice(0, 8)} (score=${score}).`);
                }
            } catch (_) { /* sem o doc = sem voto */ }
            return;
        }

        // ─── CASO 4: 'bad_schema' sobre terceiro — voto direto ───────────────
        const score = this.addDistrust(targetPeerId);
        console.warn(`[QuarantineService] 🗳️ Voto bad_schema em ${targetPeerId.slice(0, 8)} (score=${score}).`);
    },

    // ── Inspeção ───────────────────────────────────────────────────────────

    /** @returns {Object} Estado atual de todos os peers monitorados */
    getStats() {
        const stats = {};
        peerMutationStats.forEach((v, k) => {
            stats[k] = {
                ...v,
                inQuarantine: v.quarantineUntil > Date.now(),
                remainingMs: Math.max(0, v.quarantineUntil - Date.now()),
                distrustScore: peerDistrustScore.get(k) || 0,
            };
        });
        return stats;
    }
};
