/**
 * @file EtapasDAO.js
 * @description Data Access Object (DAO) para a entidade 'etapas'.
 * Gerencia o cronograma e a estrutura hierarquica de eventos (etapas e subetapas) 
 * de um certame. Suporta operacoes de arvore para representar dependencias temporais.
 */

import { db } from '../ResidenciaDB.js';

export const EtapasDAO = {
    /**
     * Cria uma nova etapa no cronograma.
     * @async
     * @param {Object} dados - Atributos da etapa (nome, certameId, etapaPaiId, dataInicio, etc).
     * @returns {Promise<number>} ID da etapa criada.
     */
    async criar(dados) {
        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');
        const etapa = {
            ...dados,
            ordem: dados.ordem || 0, // Posicao de exibicao na lista
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(etapa);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Busca uma etapa individual pelo ID.
     * @async
     * @param {number} id 
     * @returns {Promise<Object>}
     */
    async buscarPorId(id) {
        const tx = await db.transaction(['etapas'], 'readonly');
        const store = tx.objectStore('etapas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera as subetapas (filhos) de uma etapa especifica utilizando um indice composto.
     * @async
     * @param {number} certameId - ID do certame.
     * @param {number|null} etapaPaiId - ID da etapa pai ou null para raizes.
     * @returns {Promise<Array>} Lista de subetapas ordenada por 'ordem'.
     */
    async buscarFilhos(certameId, etapaPaiId) {
        const tx = await db.transaction(['etapas'], 'readonly');
        const store = tx.objectStore('etapas');
        const index = store.index('idx_certame_pai');
        return new Promise((resolve, reject) => {
            // Usa KeyRange para buscar pela tupla [certameId, etapaPaiId] definida no schema
            const range = IDBKeyRange.only([certameId, etapaPaiId]);
            const request = index.getAll(range);
            request.onsuccess = () => {
                const etapas = request.result;
                // Ordenacao manual complementar para garantir sequencia correta
                etapas.sort((a, b) => a.ordem - b.ordem);
                resolve(etapas);
            };
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Retorna todas as etapas vinculadas a um certame, independente da hierarquia.
     * @async
     * @param {number} certameId 
     * @returns {Promise<Array>}
     */
    async buscarPorCertame(certameId) {
        const tx = await db.transaction(['etapas'], 'readonly');
        const store = tx.objectStore('etapas');
        const index = store.index('idx_certameId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(certameId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera as etapas de nivel superior (que nao tem pai) de um certame.
     * @async
     * @param {number} certameId 
     * @returns {Promise<Array>}
     */
    async buscarRaizes(certameId) {
        return this.buscarFilhos(certameId, null);
    },

    /**
     * Constroi uma estrutura de arvore (objeto aninhado) com todas as etapas de um certame.
     * @async
     * @param {number} certameId 
     * @returns {Promise<Array>} Array de objetos com propriedade 'filhos'.
     */
    async montarArvore(certameId) {
        const todasEtapas = await this.buscarPorCertame(certameId);
        const mapa = new Map();
        const raizes = [];

        // Primeiro passo: Cria um mapa de nos e inicializa o array de filhos
        todasEtapas.forEach(etapa => {
            mapa.set(etapa.id, { ...etapa, filhos: [] });
        });

        // Segundo passo: Vincula filhos aos respectivos pais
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

        // Ordena recursivamente cada nivel da arvore
        raizes.forEach(raiz => this._ordenarFilhos(raiz));
        return raizes;
    },

    /**
     * Metodo interno recursivo para ordenar filhos de um no.
     * @private
     * @param {Object} no 
     */
    _ordenarFilhos(no) {
        no.filhos.sort((a, b) => a.ordem - b.ordem);
        no.filhos.forEach(filho => this._ordenarFilhos(filho));
    },

    /**
     * Atualiza informacoes de uma etapa.
     * @async
     * @param {number} id 
     * @param {Object} dados 
     */
    async atualizar(id, dados) {
        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const etapa = getRequest.result;
                if (!etapa) {
                    reject(new Error('Etapa não encontrada'));
                    return;
                }
                const atualizada = {
                    ...etapa,
                    ...dados,
                    id, // Garante que o ID não seja perdido/sobrescrito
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
     * Remove uma etapa. 
     * Nota: O VotacaoService cuida da remocao recursiva de descendentes para manter a integridade.
     * @async
     * @param {number} id 
     */
    async deletar(id) {
        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    /**
     * Recupera todos os descendentes (filhos, netos, etc) de uma etapa de forma recursiva (flat).
     * Util para operacoes de exclusao em massa.
     * @async
     * @param {number} etapaId - ID do ancestral.
     * @param {number} certameId - ID do certame para otimizacao de busca.
     * @returns {Promise<Array>} Lista achatada de descendentes.
     */
    async buscarDescendentes(etapaId, certameId) {
        const todas = await this.buscarPorCertame(certameId);
        const descendentes = [];

        // Funcao recursiva interna para busca em profundidade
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

