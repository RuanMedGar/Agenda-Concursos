/**
 * @file EtapasDAO.js
 * @description Data Access Object (DAO) para a entidade 'etapas'.
 * Gerencia o cronograma e a estrutura hierarquica de eventos (etapas e subetapas) 
 * de um certame. Suporta operacoes de arvore para representar dependencias temporais.
 */

import { FireproofService } from '../services/FireproofService.js';
import { IntegridadeService } from '../services/IntegridadeService.js';

export const EtapasDAO = {
    /**
     * Cria uma nova etapa no cronograma.
     * @async
     * @param {Object} dados - Atributos da etapa.
     * @returns {Promise<string>} ID da etapa criada.
     */
    async criar(dados) {
        const etapa = {
            ...dados,
            type: 'etapas',
            ordem: dados.ordem || 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(etapa);
        return res.id;
    },

    /**
     * Busca uma etapa individual pelo ID.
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
     * Recupera as subetapas (filhos) de uma etapa específica.
     * @async
     * @param {string} certameId - ID do certame.
     * @param {string|null} etapaPaiId - ID da etapa pai ou null para raizes.
     * @returns {Promise<Array>} Lista de subetapas ordenada por 'ordem'.
     */
    async buscarFilhos(certameId, etapaPaiId) {
        // No Fireproof, filtramos via query
        const result = await FireproofService.query('certameId', { key: certameId });
        const etapas = result.rows
            .map(r => r.doc)
            .filter(d => d.type === 'etapas' && d.etapaPaiId === etapaPaiId);

        etapas.sort((a, b) => a.ordem - b.ordem);
        return etapas;
    },

    /**
     * Retorna todas as etapas vinculadas a um certame.
     * @async
     * @param {string} certameId 
     * @returns {Promise<Array>}
     */
    async buscarPorCertame(certameId) {
        const result = await FireproofService.query('certameId', { key: certameId });
        return result.rows.map(r => {
            const doc = r.doc;
            if (!doc.id) doc.id = doc._id;
            return doc;
        }).filter(d => d.type === 'etapas');
    },

    /**
     * Recupera as etapas de nivel superior (que nao tem pai) de um certame.
     */
    async buscarRaizes(certameId) {
        return this.buscarFilhos(certameId, null);
    },

    /**
     * Constroi uma estrutura de arvore (objeto aninhado) com todas as etapas de um certame.
     */
    async montarArvore(certameId) {
        const todasEtapas = await this.buscarPorCertame(certameId);
        const mapa = new Map();
        const raizes = [];

        todasEtapas.forEach(etapa => {
            mapa.set(etapa.id, { ...etapa, filhos: [] });
        });

        todasEtapas.forEach(etapa => {
            const no = mapa.get(etapa.id);
            if (etapa.etapaPaiId === null) {
                raizes.push(no);
            } else {
                const pai = mapa.get(etapa.etapaPaiId);
                if (pai) {
                    pai.filhos.push(no);
                }
            }
        });

        raizes.forEach(raiz => this._ordenarFilhos(raiz));
        return raizes;
    },

    /**
     * Metodo interno recursivo para ordenar filhos de um no.
     * @private
     */
    _ordenarFilhos(no) {
        no.filhos.sort((a, b) => a.ordem - b.ordem);
        no.filhos.forEach(filho => this._ordenarFilhos(filho));
    },

    /**
     * Atualiza informacoes de uma etapa.
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Etapa não encontrada');

        const atualizada = {
            ...atual,
            ...dados,
            id,
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(atualizada);
        return res.id;
    },

    /**
     * Remove uma etapa.
     */
    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao('etapas', id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    },

    /**
     * Recupera todos os descendentes de uma etapa de forma recursiva.
     */
    async buscarDescendentes(etapaId, certameId) {
        const todas = await this.buscarPorCertame(certameId);
        const descendentes = [];

        const buscar = (parentId) => {
            const filhos = todas.filter(e => e.etapaPaiId === parentId);
            filhos.forEach(filho => {
                descendentes.push(filho);
                buscar(filho.id);
            });
        };

        buscar(etapaId);
        return descendentes;
    }
};

