/**
 * @file CertamesDAO.js
 * @description Data Access Object (DAO) para a entidade 'certames' (Exames/Processos Seletivos).
 * Gerencia a persistencia de certames, que sao eventos de selecao vinculados a uma instituicao 
 * em um determinado periodo (Ano/Semestre).
 */

import { db } from '../ResidenciaDB.js';

export const CertamesDAO = {
    /**
     * Registra um novo certame.
     * @async
     * @param {Object} dados - Atributos do certame (nome, instituicaoId, ano, semestre, etc).
     * @returns {Promise<number>} ID do certame criado.
     */
    async criar(dados) {
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        const certame = {
            ...dados,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(certame);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca um certame especifico pelo ID.
     * @async
     * @param {number} id - Chave primaria do certame.
     * @returns {Promise<Object>} Dados do certame.
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Lista todos os certames cadastrados, ordenados por Ano e Semestre (descendente).
     * @async
     * @returns {Promise<Array>} Lista de certames.
     */
    async listarTodos() {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => {
                const certames = request.result;
                // Ordenacao cronologica reversa: Mais recentes primeiro
                certames.sort((a, b) => {
                    if (b.ano !== a.ano) return b.ano - a.ano;
                    return b.semestre - a.semestre;
                });
                resolve(certames);
            };
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera todos os certames vinculados a uma instituicao especifica.
     * @async
     * @param {number} instituicaoId 
     * @returns {Promise<Array>}
     */
    async listarPorInstituicao(instituicaoId) {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        const index = store.index('idx_instituicaoId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(instituicaoId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Atualiza os dados de um certame existente.
     * @async
     * @param {number} id 
     * @param {Object} dados - Campos a serem atualizados.
     */
    async atualizar(id, dados) {
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const certame = getRequest.result;
                if (!certame) {
                    reject(new Error('Certame não encontrado'));
                    return;
                }
                const atualizado = {
                    ...certame,
                    ...dados,
                    id, // Preserva o ID original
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
     * Remove um certame do banco de dados.
     * Nota: No VotacaoService ha logica complementar para cascata se necessario.
     * @async
     * @param {number} id 
     */
    async deletar(id) {
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};

