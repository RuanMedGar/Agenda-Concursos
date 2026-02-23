/**
 * @file InstituicoesDAO.js
 * @description Data Access Object (DAO) para a entidade 'instituicoes'.
 * Gerencia a persistencia de dados das instituicoes de saude/ensino no IndexedDB.
 */

import { db } from '../ResidenciaDB.js';

/**
 * @namespace InstituicoesDAO
 * @description Fornece metodos para CRUD (Create, Read, Update, Delete) de Instituicoes.
 */
export const InstituicoesDAO = {
    /**
     * Cria uma nova instituicao no banco de dados.
     * Normaliza a sigla e a UF para letras maiusculas.
     * @async
     * @param {Object} dados - Objeto contendo nome, sigla, uf, etc.
     * @returns {Promise<string|number>} ID do registro criado.
     */
    async criar(dados) {
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');

        // Montagem do objeto com metadados de auditoria
        const instituicao = {
            ...dados,
            // Garante padronizacao de dados geograficos e identificadores
            sigla: dados.sigla ? dados.sigla.toUpperCase() : null,
            uf: dados.uf ? dados.uf.toUpperCase() : null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(instituicao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma instituicao pelo seu ID unico.
     * @async
     * @param {string|number} id - ID da instituicao.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma instituicao atraves da sua sigla.
     * Util para validacoes de duplicidade.
     * @async
     * @param {string} sigla - Sigla da instituicao (ex: 'USP').
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorSigla(sigla) {
        if (!sigla) return null;
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        const index = store.index('idx_sigla');

        return new Promise((resolve, reject) => {
            // A busca no indice tambem eh feita em maiuscula para consistencia
            const request = index.get(sigla.toUpperCase());
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera todas as instituicoes cadastradas no banco de data.
     * @async
     * @returns {Promise<Array<Object>>}
     */
    async listarTodas() {
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Atualiza os dados de uma instituicao existente.
     * Realiza um merge entre os dados antigos e os novos.
     * @async
     * @param {string|number} id - ID da instituicao a ser alterada.
     * @param {Object} dados - Novos valores para os campos.
     * @returns {Promise<string|number>}
     */
    async atualizar(id, dados) {
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');

        return new Promise((resolve, reject) => {
            // Primeiro busca o registro atual para garantir que existe e preservar createdAt
            const getRequest = store.get(id);

            getRequest.onsuccess = async () => {
                const instituicao = getRequest.result;
                if (!instituicao) {
                    reject(new Error('Instituição não encontrada'));
                    return;
                }

                // Merge de objetos
                const atualizada = {
                    ...instituicao,
                    ...dados,
                    id, // Preserva o ID original e evita perda por sobrescrita (ex: dados.id undefined)
                    // Re-aplica normalizacao se o campo foi alterado
                    sigla: dados.sigla !== undefined ? (dados.sigla ? dados.sigla.toUpperCase() : null) : instituicao.sigla,
                    uf: dados.uf !== undefined ? (dados.uf ? dados.uf.toUpperCase() : null) : instituicao.uf,
                    updatedAt: new Date()
                };

                const putRequest = store.put(atualizada);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };

            getRequest.onerror = () => reject(getRequest.error);
        });
    },

    /**
     * Remove permanentemente uma instituicao do banco de dados local.
     * Nota: A delecao automatica de certames relacionados nao eh tratada aqui (cascade manual).
     * @async
     * @param {string|number} id - ID da instituicao.
     * @returns {Promise<void>}
     */
    async deletar(id) {
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};

