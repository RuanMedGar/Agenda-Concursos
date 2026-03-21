/**
 * @file BadgeService.js
 * @description Servico responsavel por monitorar mudanças no banco e atualizar as badges da interface.
 */

import { UIHelpers } from '../../utils/uiHelpers.js';
import { FireproofService } from './FireproofService.js';

export const BadgeService = {
    /**
     * Inicia o monitoramento de badges.
     */
    init() {
        // Debounce para evitar sobrecarga durante sincronizações massivas
        let debounceTimer;
        const debouncedUpdate = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => this.update(), 1000);
        };

        // Execucao inicial
        this.update();

        // Atualizacao periodica em background (Polling de 30s)
        setInterval(() => this.update(), 30000);

        // Reacao imediata a mudanças no banco via Fireproof Subscriptions
        FireproofService.subscribe(debouncedUpdate);
    },

    /**
     * Executa a contagem de itens pendentes e atualiza a UI.
     */
    async update() {
        try {
            const { VotacoesDAO } = await import('../daos/VotacoesDAO.js');
            const pendentes = await VotacoesDAO.listarPorStatus('pendente');

            const counts = {
                instituicoes: 0,
                certames: 0,
                programas: 0,
                votacoes: 0
            };

            const badgeVotacoes = document.getElementById('badge-votacoes');
            if (badgeVotacoes) {
                const usuarioId = localStorage.getItem('usuarioId');
                const realmentePendentes = pendentes.filter(v => 
                    !(v.votos || []).some(voto => voto.usuarioId === usuarioId)
                );

                if (realmentePendentes.length > 0) {
                    counts.votacoes = realmentePendentes.length;
                }
            }

            UIHelpers.updateBadges(counts);
        } catch (error) {
            console.warn('[BadgeService] Erro ao sincronizar contadores de votação.', error);
        }
    }
};
