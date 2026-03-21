/**
 * @file StorageService.js
 * @description Servico para gerenciamento de dados privados locais do usuario usando IndexedDB.
 * Esses dados nao sao compartilhados na rede P2P.
 * 
 * Funcionalidades:
 * - Persistencia de IDs de certames seguidos (favoritos)
 * - Configuracoes de perfil e interface
 * - Cache local privado
 */

const DB_NAME = 'AgendaResidencia_Private';
const DB_VERSION = 4;

/**
 * @class StorageService
 * @description Abstracao sobre o IndexedDB para dados locais.
 */
export const StorageService = {
    db: null,

    /**
     * Inicializa o banco de dados local.
     * @returns {Promise<IDBDatabase>}
     */
    async init() {
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Tabela de certames seguidos
                if (!db.objectStoreNames.contains('seguidos')) {
                    db.createObjectStore('seguidos', { keyPath: 'id' });
                }

                // Tabela de configuracoes gerais (chave-valor)
                if (!db.objectStoreNames.contains('config')) {
                    db.createObjectStore('config', { keyPath: 'key' });
                }

                // Tabela de etapas concluídas (Nova na V2)
                if (!db.objectStoreNames.contains('etapas_concluidas')) {
                    db.createObjectStore('etapas_concluidas', { keyPath: 'id' });
                }

                // Tabela de perfis do usuário por certame (Nova na V3)
                // Armazena { certameId: string, perfis: string[] }
                if (!db.objectStoreNames.contains('perfis_usuario')) {
                    db.createObjectStore('perfis_usuario', { keyPath: 'certameId' });
                }

                // Tabela de programa do usuário por certame (Nova na V4)
                if (!db.objectStoreNames.contains('programas_usuario')) {
                    db.createObjectStore('programas_usuario', { keyPath: 'certameId' });
                }
            };

            request.onsuccess = () => {
                this.db = request.result;
                // console.log('[StorageService] ✅ Banco local privado inicializado.');
                resolve(this.db);
            };

            request.onerror = () => {
                console.error('[StorageService] ❌ Erro ao abrir banco local:', request.error);
                reject(request.error);
            };
        });
    },

    /**
     * Marca um certame como seguido.
     * @param {string} certameId 
     */
    async seguirCertame(certameId) {
        await this.init();
        return this._perform('seguidos', 'put', { id: certameId, timestamp: Date.now() });
    },

    /**
     * Para de seguir um certame.
     * @param {string} certameId 
     */
    async deixarDeSeguirCertame(certameId) {
        await this.init();
        return this._perform('seguidos', 'delete', certameId);
    },

    /**
     * Verifica se o usuário segue um certame.
     * @param {string} certameId 
     * @returns {Promise<boolean>}
     */
    async isSeguindo(certameId) {
        await this.init();
        const result = await this._perform('seguidos', 'get', certameId);
        return !!result;
    },

    /**
     * Lista todos os IDs de certames seguidos.
     * @returns {Promise<string[]>}
     */
    async listarSeguidos() {
        await this.init();
        const todos = await this._perform('seguidos', 'getAll');
        return todos.map(item => item.id);
    },

    /**
     * Salva uma configuracao local.
     * @param {string} key 
     * @param {any} value 
     */
    async setConfig(key, value) {
        await this.init();
        return this._perform('config', 'put', { key, value, updatedAt: Date.now() });
    },

    /**
     * Recupera uma configuracao local.
     * @param {string} key 
     * @returns {Promise<any>}
     */
    async getConfig(key) {
        await this.init();
        const result = await this._perform('config', 'get', key);
        return result ? result.value : null;
    },

    /**
     * Marca uma etapa como concluída pelo usuário.
     * @param {string} etapaId 
     */
    async marcarEtapaConcluida(etapaId) {
        await this.init();
        return this._perform('etapas_concluidas', 'put', { id: etapaId, updatedAt: Date.now() });
    },

    /**
     * Desmarca uma etapa concluída.
     * @param {string} etapaId 
     */
    async desmarcarEtapaConcluida(etapaId) {
        await this.init();
        return this._perform('etapas_concluidas', 'delete', etapaId);
    },

    /**
     * Lista todos os IDs de etapas concluídas.
     * @returns {Promise<string[]>}
     */
    async listarEtapasConcluidas() {
        await this.init();
        const todos = await this._perform('etapas_concluidas', 'getAll');
        return todos.map(item => item.id);
    },

    /**
     * Salva a lista de perfis (tags) que se aplicam ao usuário em um certame específico.
     * @param {string} certameId 
     * @param {string[]} perfis 
     */
    async salvarPerfisUsuario(certameId, perfis) {
        await this.init();
        return this._perform('perfis_usuario', 'put', { certameId, perfis, updatedAt: Date.now() });
    },

    /**
     * Recupera os perfis selecionados pelo usuário para um certame.
     * @param {string} certameId 
     * @returns {Promise<string[]>}
     */
    async listarPerfisUsuario(certameId) {
        await this.init();
        const result = await this._perform('perfis_usuario', 'get', certameId);
        return result ? result.perfis : [];
    },

    /**
     * Salva qual programa/vaga o usuário se candidatou em um certame.
     * @param {string} certameId 
     * @param {Object} vaga - { programaId, perfilId } 
     */
    async salvarVagaUsuario(certameId, vaga) {
        await this.init();
        if (!vaga || !vaga.programaId) {
            return this._perform('programas_usuario', 'delete', certameId);
        }
        return this._perform('programas_usuario', 'put', { certameId, ...vaga, updatedAt: Date.now() });
    },

    /**
     * Recupera a vaga selecionada pelo usuário em um certame.
     * @param {string} certameId 
     * @returns {Promise<Object|null>} Retorna { programaId, perfilId }
     */
    async buscarVagaUsuario(certameId) {
        await this.init();
        const result = await this._perform('programas_usuario', 'get', certameId);
        return result ? { programaId: result.programaId, perfilId: result.perfilId } : null;
    },

    /**
     * Exporta todo o banco de dados privado.
     * @returns {Promise<Object>}
     */
    async exportarDados() {
        await this.init();
        const objectStoreNames = Array.from(this.db.objectStoreNames);
        const data = {};
        for (const storeName of objectStoreNames) {
            data[storeName] = await this._perform(storeName, 'getAll');
        }
        return data;
    },

    /**
     * Importa dados para o banco de dados privado.
     * @param {Object} data 
     */
    async importarDados(data) {
        await this.init();
        for (const storeName of Object.keys(data)) {
            if (this.db.objectStoreNames.contains(storeName)) {
                const registros = data[storeName];
                for (const reg of registros) {
                    await this._perform(storeName, 'put', reg);
                }
            }
        }
    },

    /**
     * Auxiliar para operacoes no IndexedDB.
     * @private
     */
    _perform(storeName, method, data = null) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = data !== null ? store[method](data) : store[method]();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
};
