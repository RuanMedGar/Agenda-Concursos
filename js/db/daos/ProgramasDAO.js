/**
 * @file ProgramasDAO.js
 * @description Data Access Object (DAO) para a entidade 'programas' (Especialidades Medicas).
 * Gerencia o cadastro base de programas de residencia, incluindo regras de 
 * pre-requisito e classificacao de acesso direto.
 */

import { FireproofService } from '../services/FireproofService.js';
import { CertameProgramasDAO } from './CertameProgramasDAO.js';
import { verificarCiclo } from '../../utils/validators.js';
import { IntegridadeService } from '../services/IntegridadeService.js';

export const ProgramasDAO = {
    /**
     * Registra um novo programa de especialidade.
     * @async
     * @param {Object} dados - Atributos do programa.
     * @returns {Promise<string>}
     */
    async criar(dados) {
        const programa = {
            ...dados,
            type: 'programas',
            acessoDireto: dados.acessoDireto !== false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(programa);
        return res.id;
    },

    /**
     * Busca um programa pelo seu ID.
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
     * Lista todos os programas cadastrados.
     * @async
     * @returns {Promise<Array>}
     */
    async listarTodos() {
        const result = await FireproofService.query('type', { key: 'programas' });
        let docs = [];
        if (result.rows.length === 0) {
            const all = await FireproofService.query('_id');
            docs = all.rows.map(r => r.doc).filter(d => d.type === 'programas');
        } else {
            docs = result.rows.map(r => r.doc);
        }
        return docs.map(doc => {
            if (!doc.id) doc.id = doc._id;
            return doc;
        });
    },

    /**
     * Filtra e retorna apenas programas de Acesso Direto.
     */
    async listarAcessoDireto() {
        const todos = await this.listarTodos();
        return todos.filter(p => p.acessoDireto);
    },

    /**
     * Filtra e retorna apenas programas que exigem um Pre-Requisito.
     */
    async listarComPreRequisito() {
        const todos = await this.listarTodos();
        return todos.filter(p => !p.acessoDireto && (p.preRequisitoId || (p.preRequisitosIds && p.preRequisitosIds.length > 0)));
    },

    /**
     * Busca um programa pelo nome exato da especialidade.
     */
    async buscarPorEspecialidade(especialidade) {
        const result = await FireproofService.query('especialidade', { key: especialidade });
        return result.rows[0]?.doc;
    },

    /**
     * Identifica programas que possuem o programa atual como pre-requisito.
     */
    async buscarDependentes(programaId) {
        const todos = await this.listarTodos();
        return todos.filter(p => p.preRequisitoId == programaId || (p.preRequisitosIds && (p.preRequisitosIds.includes(String(programaId)) || p.preRequisitosIds.includes(Number(programaId)))));
    },

    /**
     * Verifica se o programa esta sendo ofertado em algum certame.
     */
    async buscarEmUsoEmCertames(programaId) {
        const certameProgramas = await CertameProgramasDAO.buscarPorPrograma(programaId);
        return certameProgramas.length > 0;
    },

    /**
     * Wrapper para o utilitario de verificacao de ciclos.
     */
    async verificarCiclo(programaId, candidatoPreReqId) {
        const todos = await this.listarTodos();
        return verificarCiclo(programaId, candidatoPreReqId, todos);
    },

    /**
     * Atualiza dados de um programa.
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Programa não encontrado');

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
     * Remove um programa do cadastro base.
     */
    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao('programas', id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    }
};

