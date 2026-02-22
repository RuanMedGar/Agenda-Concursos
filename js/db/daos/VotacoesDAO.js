/**
 * @file VotacoesDAO.js
 * @description Data Access Object (DAO) para a entidade 'votacoes'.
 * Este modulo encapsula todas as operacoes de leitura e escrita no Object Store 'votacoes'
 * do IndexedDB. Ele gerencia o ciclo de vida dos metadados de votacao, incluindo
 * expiracao e manutencao periodica.
 */

import { db } from '../ResidenciaDB.js';

/**
 * @namespace VotacoesDAO
 * @description Fornece metodos para persistencia e consulta de votacoes no sistema local.
 */
export const VotacoesDAO = {
    /**
     * Adiciona uma nova proposta de votacao ao banco de dados.
     * @async
     * @param {Object} votacao - Objeto completo da votacao a ser persistido.
     * @returns {Promise<string|number>} O ID do registro inserido.
     */
    async criar(votacao) {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.add(votacao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma votacao pelo seu ID interno (chave primaria do IndexedDB).
     * @async
     * @param {string|number} id - Chave primaria.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma votacao pelo seu UID (Unique Identifier usado na rede P2P).
     * @async
     * @param {string} uid - Identificador unico global.
     * @returns {Promise<Object|undefined>}
     */
    async buscarPorUid(uid) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_uid');
        return new Promise((resolve, reject) => {
            const request = index.get(uid);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Lista todas as votacoes que possuem um determinado status.
     * @async
     * @param {string} status - Ex: 'pendente', 'aprovada', 'rejeitada', 'expirada'.
     * @returns {Promise<Array<Object>>}
     */
    async listarPorStatus(status) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_status');
        return new Promise((resolve, reject) => {
            const request = index.getAll(status);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Retorna todas as votacoes registradas no banco local.
     * @async
     * @returns {Promise<Array<Object>>}
     */
    async listarTodas() {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Atualiza um registro de votacao existente (usando UPSERT via put).
     * @async
     * @param {Object} votacao - O objeto atualizado com o mesmo ID original.
     * @returns {Promise<string|number>}
     */
    async atualizar(votacao) {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.put(votacao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Varre todas as votacoes pendentes e marca como 'expirada' aquelas que 
     * ultrapassaram a data limite (expiresAt).
     * @async
     * @returns {Promise<number>} Quantidade de votacoes expiradas nesta execucao.
     */
    async expirarVencidas() {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        const now = new Date();

        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = async () => {
                const votacoes = request.result;
                // Filtra apenas propostas que ainda estao em aberto mas ja venceram o prazo
                const vencidas = votacoes.filter(v =>
                    v.status === 'pendente' && new Date(v.expiresAt) < now
                );

                for (const votacao of vencidas) {
                    votacao.status = 'expirada';
                    votacao.updatedAt = new Date();
                    // Atualiza cada uma individualmente
                    await new Promise((res, rej) => {
                        const updateReq = store.put(votacao);
                        updateReq.onsuccess = res;
                        updateReq.onerror = rej;
                    });
                }
                resolve(vencidas.length);
            };
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Conta quantas votacoes estao atualmente com status 'pendente'.
     * Util para exibicao de badges na interface.
     * @async
     * @returns {Promise<number>}
     */
    async contarPendentes() {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_status');
        return new Promise((resolve, reject) => {
            const request = index.count('pendente');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Realiza a faxina (garbage collection) de registros antigos para evitar
     * que o IndexedDB cresca indefinidamente.
     * Regras:
     * - Expiradas ha mais de 7 dias sao removidas.
     * - Aprovadas/Rejeitadas ha mais de 1 mes sao removidas.
     * @async
     * @returns {Promise<number>} Numero de registros deletados.
     */
    async limparAntigas() {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');

        const agora = new Date();
        const limiteExpiradas = new Date(agora);
        limiteExpiradas.setDate(agora.getDate() - 7); // 7 dias para expiradas

        const limiteConcluidas = new Date(agora);
        limiteConcluidas.setMonth(agora.getMonth() - 1); // 1 mês para decididas (Aprovadas/Rejeitadas)

        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = async () => {
                const votacoes = request.result;
                const paraExcluir = votacoes.filter(v => {
                    const dataRef = new Date(v.updatedAt || v.createdAt);

                    // Se expirou a muito tempo
                    if (v.status === 'expirada') {
                        return new Date(v.expiresAt) < limiteExpiradas;
                    }

                    // Se ja foi decidida a muito tempo
                    if (v.status === 'aprovada' || v.status === 'rejeitada') {
                        return dataRef < limiteConcluidas;
                    }

                    return false;
                });

                // Deleta os registros identificados
                for (const v of paraExcluir) {
                    await new Promise((res, rej) => {
                        const delReq = store.delete(v.id);
                        delReq.onsuccess = res;
                        delReq.onerror = rej;
                    });
                }

                if (paraExcluir.length > 0) {
                    console.log(`🧹 Manutenção de Banco: ${paraExcluir.length} registros antigos removidos.`);
                }
                resolve(paraExcluir.length);
            };
            request.onerror = () => reject(request.error);
        });
    }
};

