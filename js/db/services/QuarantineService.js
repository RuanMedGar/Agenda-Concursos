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
     * Regra fundamental: NENHUM dos dois peers envolvidos decide a contenda.
     * Apenas terceiros arbitram verificando o doc localmente e votando.
     *
     * Fluxo:
     *   - Alerta 'false_report' aponta para NÓS:
     *       Verificamos o doc. Se ele for REALMENTE válido, aceitamos a quarentena (Auto-correção).
     *
     *   - Alerta 'bad_schema' aponta para NÓS:
     *       Ignoramos a arbitragem direta (Regra de Neutralidade).
     *
     *   - Alerta sobre TERCEIROS:
     *       Verificamos o doc localmente. Se detectarmos mentira, respondemos com 'false_report'.
     *
     * @param {Object} data           - Payload do alerta.
     * @param {string} peerId         - Peer que enviou o alerta (reporter).
     * @param {string} selfId         - ID local.
     * @param {Function} broadcastAnomaly - Callback para contra-denúncias.
     */
    async processAlert(data, peerId, selfId, broadcastAnomaly) {
        const { targetPeerId, type, proof } = data;

        // 1. Auto-correção e Auto-Cura: Se um árbitro reporta que NÓS mentimos ou temos dados ruins,
        // verificamos localmente. Se o alerta for confirmado, aceitamos a decisão e limpamos o estado.
        if (targetPeerId === selfId) {
            try {
                const { FireproofService } = await import('./FireproofService.js');
                const { IntegridadeService } = await import('./IntegridadeService.js');
                const doc = await FireproofService.db.get(proof).catch(() => null);
                const val = doc ? await IntegridadeService.validarSyncDoc(doc) : { valido: false };

                if (type === 'false_report' && val.valido) {
                    // Reconhecemos que mentimos (intencionalmente ou por erro de validação) sobre um dado válido.
                    this.quarantine(selfId, 30 * 60 * 1000, 'false_report');
                    console.warn(`[QuarantineService] 🛡️ Auto-correção: Aceitando quarentena por reporte falso sobre "${proof}".`);
                } else if (type === 'bad_schema' && !val.valido) {
                    // Reconhecemos que possuímos um dado corrompido ou fora do padrão.
                    this.quarantine(selfId, 60 * 60 * 1000, 'bad_schema'); // Quarentena para isolar o 'vírus'
                    console.warn(`[QuarantineService] 🧬 Auto-Cura Detonada: "${proof}" é inválido localmente. Iniciando extirpação e recuperação...`);
                    
                    // Remove o dado inválido (Tombstone)
                    await IntegridadeService.executarCura(proof);

                    // Solicita sincronização imediata para tentar recuperar o dado correto de Supernodes
                    const { NetworkService } = await import('./NetworkService.js');
                    if (NetworkService && typeof NetworkService.requestSync === 'function') {
                        console.log(`[QuarantineService] 📡 Solicitando dado saudável para a malha P2P após cura.`);
                        NetworkService.requestSync(); 
                    }
                }
            } catch (e) { 
                console.error(`[QuarantineService] 🚨 Erro durante auto-cura:`, e);
            }
            return;
        }

        // 2. Trava de Segurança: Alvos e Repórteres não arbitram a contenda direta sozinhos (Evita Loops).
        if (targetPeerId === selfId || peerId === selfId) return;

        // 3. Arbitragem Neutra (Terceiro Peer):
        if (!['bad_schema', 'false_report'].includes(type) || !proof) return;

        try {
            const { FireproofService } = await import('./FireproofService.js');
            const { IntegridadeService } = await import('./IntegridadeService.js');
            const doc = await FireproofService.db.get(proof).catch(() => null);
            
            if (!doc) {
                // Não temos o doc para julgar, ignoramos silenciosamente
                return;
            }

            const val = await IntegridadeService.validarSyncDoc(doc);
            
            if (type === 'bad_schema') {
                if (!val.valido) {
                    // Caso A: O reporte estava correto. O alvo merece distrust.
                    const score = this.addDistrust(targetPeerId);
                    this.quarantine(targetPeerId, 30 * 60 * 1000, 'bad_schema');
                    console.warn(`[QuarantineService] ⚖️ Doc inválido confirmado. Voto de distrust em ${targetPeerId.slice(0, 8)}.`);
                } else {
                    // Caso B: O reporte era MENTIROSO. Denunciamos o reportador.
                    const score = this.addDistrust(peerId);
                    this.quarantine(peerId, 30 * 60 * 1000, 'false_report');
                    console.warn(`[QuarantineService] ⚖️ Acusação FALSA de ${peerId.slice(0, 8)} sobre "${proof}". Contra-atacando...`);
                    
                    // Propaga a mentira para a rede para que outros arbitrem e o mentiroso se corrija
                    if (broadcastAnomaly) {
                        broadcastAnomaly(peerId, 'false_report', proof);
                    }
                }
            } else if (type === 'false_report') {
                // Estamos arbitrando se alguém mentiu ao fazer um reporte.
                if (val.valido) {
                    // Confirmado: quem fez o 'bad_schema' original (agora targetPeerId) mentiu.
                    const score = this.addDistrust(targetPeerId);
                    this.quarantine(targetPeerId, 30 * 60 * 1000, 'false_report');
                    console.warn(`[QuarantineService] ⚖️ Mentira de ${targetPeerId.slice(0, 8)} confirmada via árbitro neutro.`);
                }
            }
        } catch (e) {
            console.error(`[QuarantineService] 🚨 Erro na arbitragem neutra:`, e);
        }
    },

    // ── Dados Pendentes (Arbitragem Tardia) ────────────────────────────────

    // ── Dados Pendentes (Arbitragem Tardia) ────────────────────────────────

    /** @type {Map<string, {data: any, peerId: string, timestamp: number}>} */
    _pendingSyncs: new Map(),

    /**
     * Decide se um sync deve ser importado agora ou retido.
     * @param {string} peerId
     * @param {string} rootCID
     * @param {any} data - CAR ArrayBuffer ou Lote de Votações (Object)
     * @param {number} networkSize - Tamanho total da rede (self + outros)
     * @param {boolean} hasInconsistency - Se os dados já foram pré-validados como suspeitos.
     * @returns {boolean} True se deve importar agora, False se foi retido.
     */
    shouldImportSync(peerId, rootCID, data, networkSize, hasInconsistency = false) {
        // Onda 4: Só disparar proteção se houver suspeita real de inconsistência.
        if (!hasInconsistency) return true;

        const distrust = peerDistrustScore.get(peerId) || 0;

        // Se houver inconsistência detectada E não houver pelo menos 3 peers (nós + ele + 1 terceiro),
        // não podemos decidir sozinhos. Retemos os dados até arbitragem.
        if (networkSize < 3) {
            console.warn(`[QuarantineService] ⏳ DADOS RETIDOS: Inconsistência de ${peerId.slice(0, 8)} (${rootCID}) aguardando terceiros.`);
            this._pendingSyncs.set(rootCID, { data, peerId, timestamp: Date.now() });
            return false;
        }

        return true;
    },

    /**
     * Re-avalia o bufê de pendentes quando a rede muda ou desconfiança é lavada.
     * @param {number} networkSize
     * @param {Function} importCallback - (data, peerId) => void
     */
    async retryPendingSyncs(networkSize, importCallback) {
        if (this._pendingSyncs.size === 0 || networkSize < 3) return;

        for (const [cid, sync] of this._pendingSyncs.entries()) {
            // Agora temos quórum de terceiros para arbitrar qualquer anomalia.
            // Aqui poderíamos forçar um QuorumACK antes de processar.
            // Por enquanto, apenas liberamos o gargalo se a rede estiver "populada".
            console.log(`[QuarantineService] 🔓 Liberando sync retido: ${cid}`);
            importCallback(sync.data, sync.peerId);
            this._pendingSyncs.delete(cid);
        }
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
        return {
            peers: stats,
            pendingSyncs: this._pendingSyncs.size
        };
    }
};
