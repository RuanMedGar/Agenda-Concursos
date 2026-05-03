/**
 * @file CertameProgramasDAO.js
 * @description Data Access Object (DAO) para a entidade 'certame_programas'.
 * Esta tabela atua como uma tabela de ligacao (N:N) entre 'certames' e 'programas',
 * armazenando informacoes especificas da oferta de um programa em um determinado certame,
 * como o numero de vagas e valores de taxas.
 */

import { FireproofService } from '../services/FireproofService.js';

export const CertameProgramasDAO = {
    /**
     * Associa um programa a um certame (cria uma oferta).
     * @async
     * @param {Object} dados - Atributos da oferta.
     * @returns {Promise<string>} ID do registro criado.
     */
    async criar(dados) {
        const certamePrograma = {
            ...dados,
            type: 'rel_certame_programa',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(certamePrograma);
        return res.id;
    },

    /**
     * Busca uma oferta especifica pelo seu ID unico.
     * @async
     * @param {string} id 
     * @returns {Promise<Object>}
     */
    async buscarPorId(id) {
        try {
            return await FireproofService.get(id);
        } catch (e) {
            return undefined;
        }
    },

    /**
     * Recupera todas as ofertas (programas disponiveis) de um certame.
     * @async
     * @param {string} certameId 
     * @returns {Promise<Array>}
     */
    async buscarPorCertame(certameId) {
        if (!certameId) return [];
        const result = await FireproofService.query('certameId', { key: certameId });
        return result.rows.map(r => r.doc).filter(d => d.type === 'rel_certame_programa');
    },

    async buscarPorPrograma(programaId) {
        if (!programaId) return [];
        const result = await FireproofService.query('programaId', { key: String(programaId) });
        return result.rows.map(r => r.doc).filter(d => d.type === 'rel_certame_programa');
    },

    /**
     * Recupera todas as ofertas vinculadas a uma instituicao especifica.
     * @async
     * @param {string} instituicaoId 
     * @returns {Promise<Array>}
     */
    async buscarPorInstituicao(instituicaoId) {
        if (!instituicaoId) return [];
        const result = await FireproofService.query('instituicaoId', { key: instituicaoId });
        return result.rows.map(r => r.doc).filter(d => d.type === 'rel_certame_programa');
    },

    /**
     * Atalho para buscar uma oferta especifica entre um certame e um programa.
     */
    async buscarOferta(certameId, programaId, instituicaoId = null) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas.find(o => 
            o.programaId === programaId && 
            (!instituicaoId || o.instituicaoId === instituicaoId)
        );
    },

    /**
     * Calcula a soma total de vagas oferecidas em um certame.
     */
    async calcularTotalVagas(certameId) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas
            .filter(o => o.vagas !== null && o.vagas !== undefined)
            .reduce((sum, o) => sum + Number(o.vagas), 0);
    },

    /**
     * Atualiza dados de uma oferta.
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Registro não encontrado');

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
     * Remove um programa de um certame (deleta a oferta).
     */
    async deletar(id) {
        await FireproofService.del(id);
    }
};

