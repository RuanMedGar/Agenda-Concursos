/**
 * @file ProgramasDAO.js
 * @description Data Access Object (DAO) para a entidade 'programas' (Especialidades Medicas).
 * Gerencia o cadastro base de programas de residencia, incluindo regras de 
 * pre-requisito e classificacao de acesso direto.
 */

import { db } from '../ResidenciaDB.js';
import { CertameProgramasDAO } from './CertameProgramasDAO.js';
import { verificarCiclo } from '../../utils/validators.js';

export const ProgramasDAO = {
    /**
     * Registra um novo programa de especialidade.
     * @async
     * @param {Object} dados - Atributos do programa (especialidade, acessoDireto, preRequisitoId).
     * @returns {Promise<number>} ID do programa criado.
     */
    async criar(dados) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        const programa = {
            ...dados,
            // Normaliza o acesso direto para true se nao especificado explicitamente como false
            acessoDireto: dados.acessoDireto !== false,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(programa);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca um programa pelo seu ID.
     * @async
     * @param {number} id 
     * @returns {Promise<Object>}
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Lista todos os programas cadastrados.
     * @async
     * @returns {Promise<Array>}
     */
    async listarTodos() {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Filtra e retorna apenas programas de Acesso Direto.
     * @async
     * @returns {Promise<Array>}
     */
    async listarAcessoDireto() {
        const todos = await this.listarTodos();
        return todos.filter(p => p.acessoDireto);
    },

    /**
     * Filtra e retorna apenas programas que exigem um Pre-Requisito.
     * @async
     * @returns {Promise<Array>}
     */
    async listarComPreRequisito() {
        const todos = await this.listarTodos();
        return todos.filter(p => !p.acessoDireto && (p.preRequisitoId || (p.preRequisitosIds && p.preRequisitosIds.length > 0)));
    },

    /**
     * Busca um programa pelo nome exato da especialidade usando indice.
     * @async
     * @param {string} especialidade 
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorEspecialidade(especialidade) {
        const tx = await db.transaction(['programas'], 'readonly');
        const store = tx.objectStore('programas');
        const index = store.index('idx_especialidade');
        return new Promise((resolve, reject) => {
            const request = index.get(especialidade);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Identifica programas que possuem o programa atual como pre-requisito.
     * Util para impedir a delecao de um programa "pai".
     * @async
     * @param {number} programaId 
     * @returns {Promise<Array>} Lista de dependentes.
     */
    async buscarDependentes(programaId) {
        const todos = await this.listarTodos();
        return todos.filter(p => p.preRequisitoId == programaId || (p.preRequisitosIds && (p.preRequisitosIds.includes(String(programaId)) || p.preRequisitosIds.includes(Number(programaId)))));
    },

    /**
     * Verifica se o programa esta sendo ofertado em algum certame.
     * @async
     * @param {number} programaId 
     * @returns {Promise<boolean>}
     */
    async buscarEmUsoEmCertames(programaId) {
        const certameProgramas = await CertameProgramasDAO.buscarPorPrograma(programaId);
        return certameProgramas.length > 0;
    },

    /**
     * Wrapper para o utilitario de verificacao de ciclos, injetando o estado atual do banco.
     * @async
     * @param {number} programaId 
     * @param {number} candidatoPreReqId 
     * @returns {Promise<boolean>}
     */
    async verificarCiclo(programaId, candidatoPreReqId) {
        const todos = await this.listarTodos();
        return verificarCiclo(programaId, candidatoPreReqId, todos);
    },

    /**
     * Atualiza dados de um programa.
     * @async
     * @param {number} id 
     * @param {Object} dados 
     */
    async atualizar(id, dados) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const programa = getRequest.result;
                if (!programa) {
                    reject(new Error('Programa não encontrado'));
                    return;
                }
                const atualizado = {
                    ...programa,
                    ...dados,
                    id, // Mantém o ID original
                    updatedAt: new Date()
                };
                const putRequest = store.put(atualizado);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    },

    /**
     * Remove um programa do cadastro base.
     * @async
     * @param {number} id 
     */
    async deletar(id) {
        const tx = await db.transaction(['programas'], 'readwrite');
        const store = tx.objectStore('programas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};

