/**
 * @file CertamesDAO.js
 * @description Data Access Object (DAO) para a entidade 'certames' (Exames/Processos Seletivos).
 * Gerencia a persistencia de certames, que sao eventos de selecao vinculados a uma instituicao 
 * em um determinado periodo (Ano/Semestre).
 */

import { FireproofService } from '../FireproofService.js';

export const CertamesDAO = {
    /**
     * Registra um novo certame.
     * @async
     * @param {Object} dados - Atributos do certame.
     * @returns {Promise<string>}
     */
    async criar(dados) {
        const certame = {
            ...dados,
            type: 'certames',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(certame);
        return res.id;
    },

    /**
     * Busca um certame especifico pelo ID.
     * @async
     * @param {string} id 
     * @returns {Promise<Object>}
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
     * Lista todos os certames cadastrados.
     * @async
     * @returns {Promise<Array>}
     */
    async listarTodos() {
        const result = await FireproofService.query('type', { key: 'certames' });
        const certames = result.rows.map(r => {
            const doc = r.doc;
            if (!doc.id) doc.id = doc._id;
            return doc;
        });

        // Ordenacao cronologica reversa: Mais recentes primeiro
        certames.sort((a, b) => {
            if (b.ano !== a.ano) return b.ano - a.ano;
            return b.semestre - a.semestre;
        });
        return certames;
    },

    /**
     * Recupera todos os certames vinculados a uma instituicao especifica.
     * @async
     * @param {string} instituicaoId 
     * @returns {Promise<Array>}
     */
    async listarPorInstituicao(instituicaoId) {
        const result = await FireproofService.query('instituicaoId', { key: instituicaoId });
        return result.rows.map(r => r.doc).filter(d => d.type === 'certames');
    },

    /**
     * Atualiza os dados de um certame existente.
     * @async
     * @param {string} id 
     * @param {Object} dados 
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Certame não encontrado');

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
     * Remove um certame do banco de dados.
     * @async
     * @param {string} id 
     */
    async deletar(id) {
        await FireproofService.del(id);
    }
};

