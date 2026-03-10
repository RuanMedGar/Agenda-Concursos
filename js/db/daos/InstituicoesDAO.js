/**
 * @file InstituicoesDAO.js
 * @description Data Access Object (DAO) para a entidade 'instituicoes'.
 * Gerencia a persistencia de dados das instituicoes de saude/ensino no IndexedDB.
 */

import { FireproofService } from '../services/FireproofService.js';
import { IntegridadeService } from '../services/IntegridadeService.js';

/**
 * @namespace InstituicoesDAO
 * @description Fornece metodos para CRUD (Create, Read, Update, Delete) de Instituicoes usando Fireproof.
 */
export const InstituicoesDAO = {
    /**
     * Cria uma nova instituicao no Fireproof.
     * @async
     * @param {Object} dados - Objeto contendo nome, sigla, uf, etc.
     * @returns {Promise<string>} ID do registro criado.
     */
    async criar(dados) {
        const instituicao = {
            ...dados,
            type: 'instituicao',
            sigla: dados.sigla ? dados.sigla.toUpperCase() : null,
            uf: dados.uf ? dados.uf.toUpperCase() : null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const res = await FireproofService.put(instituicao);
        return res.id;
    },

    /**
     * Busca uma instituicao pelo seu ID.
     * @async
     * @param {string} id - ID da instituicao.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorId(id) {
        try {
            return await FireproofService.get(id);
        } catch (e) {
            return undefined;
        }
    },

    /**
     * Busca uma instituicao atraves da sua sigla.
     * @async
     * @param {string} sigla - Sigla da instituicao.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorSigla(sigla) {
        if (!sigla) return null;
        const s = sigla.toUpperCase();
        const result = await FireproofService.query('sigla', { key: s });
        return result.rows[0]?.doc;
    },

    /**
     * Busca uma instituicao atraves do seu nome (case insensitive).
     * @async
     * @param {string} nome - Nome da instituicao.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorNome(nome) {
        if (!nome) return null;
        const result = await FireproofService.query('nome', { key: nome });
        if (result.rows.length > 0) return result.rows[0].doc;

        // Fallback para listagem se o índice não for exato (busca por aproximação simples)
        const todas = await this.listarTodas();
        return todas.find(i => i.nome.toLowerCase() === nome.toLowerCase());
    },

    /**
     * Recupera todas as instituicoes cadastradas.
     * @async
     * @returns {Promise<Array<Object>>}
     */
    async listarTodas() {
        // Fireproof query by type or index
        const result = await FireproofService.query('type', { key: 'instituicao' });
        // Se não houver índice por type, podemos filtrar manualmente ou criar um
        let docs = [];
        if (result.rows.length === 0) {
            // Tenta busca genérica se o índice type não existir ainda (Fireproof cria sob demanda)
            const all = await FireproofService.query('_id');
            docs = all.rows.map(r => r.doc).filter(d => d.type === 'instituicao');
        } else {
            docs = result.rows.map(r => r.doc);
        }

        return docs;
    },

    /**
     * Atualiza os dados de uma instituicao existente.
     * @async
     * @param {string} id - ID da instituicao.
     * @param {Object} dados - Novos valores.
     * @returns {Promise<string>}
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Instituição não encontrada');

        const nova = {
            ...atual,
            ...dados,
            id,
            sigla: dados.sigla !== undefined ? (dados.sigla ? dados.sigla.toUpperCase() : null) : atual.sigla,
            uf: dados.uf !== undefined ? (dados.uf ? dados.uf.toUpperCase() : null) : atual.uf,
            updatedAt: new Date().toISOString()
        };

        const res = await FireproofService.put(nova);
        return res.id;
    },

    /**
     * Remove permanentemente uma instituicao.
     * @async
     * @param {string} id - ID da instituicao.
     * @returns {Promise<void>}
     */
    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao('instituicoes', id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    }
};

