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
const DB_VERSION = 1;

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
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('[StorageService] ✅ Banco local privado inicializado.');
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
