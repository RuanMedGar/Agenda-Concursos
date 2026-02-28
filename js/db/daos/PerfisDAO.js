/**
 * @file PerfisDAO.js
 * @description Data Access Object (DAO) para a entidade 'perfis'.
 * Gerencia os perfis de candidatos disponíveis em um certame (ex: Ampla Concorrência, Cotas, etc).
 */

import { FireproofService } from '../services/FireproofService.js';
import { IntegridadeService } from '../services/IntegridadeService.js';

export const PerfisDAO = {
    /**
     * Cria um novo perfil para um certame.
     * @async
     * @param {Object} dados - Atributos do perfil.
     * @returns {Promise<string>}
     */
    async criar(dados) {
        const perfil = {
            ...dados,
            type: 'perfis',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(perfil);
        return res.id;
    },

    /**
     * Busca um perfil específico pelo ID.
     */
    async buscarPorId(id) {
        try {
            const doc = await FireproofService.get(id);
            if (doc && !doc.id) doc.id = doc._id;
            return doc;
        } catch (e) {
            return undefined;
        }
    },

    /**
     * Lista todos os perfis de um certame específico.
     * @async
     * @param {string} certameId 
     * @returns {Promise<Array>}
     */
    async buscarPorCertame(certameId) {
        // Busca geral e filtra por certameId e tipo 'perfis'
        // Em produção, o ideal é ter um índice por certameId
        const result = await FireproofService.query('certameId', { key: certameId });
        return result.rows
            .map(r => {
                const doc = r.doc;
                if (!doc.id) doc.id = doc._id;
                return doc;
            })
            .filter(d => d.type === 'perfis');
    },

    /**
     * Atualiza um perfil.
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Perfil não encontrado');

        const atualizado = {
            ...atual,
            ...dados,
            id,
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(atualizado);
        return res.id;
    },

    /**
     * Remove um perfil.
     */
    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao('perfis', id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    }
};
