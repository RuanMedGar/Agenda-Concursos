/**
 * @file CertameProgramasDAO.js
 * @description Data Access Object (DAO) para a entidade 'certame_programas'.
 * Esta tabela atua como uma tabela de ligacao (N:N) entre 'certames' e 'programas',
 * armazenando informacoes especificas da oferta de um programa em um determinado certame,
 * como o numero de vagas e valores de taxas.
 */

import { db } from '../ResidenciaDB.js';

export const CertameProgramasDAO = {
    /**
     * Associa um programa a um certame (cria uma oferta).
     * @async
     * @param {Object} dados - Atributos da oferta (certameId, programaId, vagas, taxa, etc).
     * @returns {Promise<number>} ID do registro criado.
     */
    async criar(dados) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        const certamePrograma = {
            ...dados,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(certamePrograma);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma oferta especifica pelo seu ID unico.
     * @async
     * @param {number} id - Chave primaria da associacao.
     * @returns {Promise<Object>} Dados da oferta.
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera todas as ofertas (programas disponiveis) de um certame.
     * @async
     * @param {number} certameId - ID do certame pai.
     * @returns {Promise<Array>} Lista de associacoes encontradas.
     */
    async buscarPorCertame(certameId) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        const index = store.index('idx_certameId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(certameId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera todos os certames que oferecem um determinado programa.
     * @async
     * @param {number} programaId - ID do programa.
     * @returns {Promise<Array>} Lista de associacoes encontradas.
     */
    async buscarPorPrograma(programaId) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        const index = store.index('idx_programaId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(programaId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Atalho para buscar uma oferta especifica entre um certame e um programa.
     * @async
     * @param {number} certameId 
     * @param {number} programaId 
     * @returns {Promise<Object|undefined>}
     */
    async buscarOferta(certameId, programaId) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas.find(o => o.programaId === programaId);
    },

    /**
     * Calcula a soma total de vagas oferecidas em um certame somando todos os seus programas.
     * @async
     * @param {number} certameId 
     * @returns {Promise<number>} Total de vagas.
     */
    async calcularTotalVagas(certameId) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas
            .filter(o => o.vagas !== null && o.vagas !== undefined)
            .reduce((sum, o) => sum + o.vagas, 0);
    },

    /**
     * Atualiza dados de uma oferta (ex: mudar numero de vagas).
     * @async
     * @param {number} id - ID da associacao.
     * @param {Object} dados - Novos atributos.
     */
    async atualizar(id, dados) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const certamePrograma = getRequest.result;
                if (!certamePrograma) {
                    reject(new Error('Registro não encontrado'));
                    return;
                }
                const atualizado = {
                    ...certamePrograma,
                    ...dados,
                    id, // Preserva a chave primária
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
     * Remove um programa de um certame (deleta a oferta).
     * @async
     * @param {number} id 
     */
    async deletar(id) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};

