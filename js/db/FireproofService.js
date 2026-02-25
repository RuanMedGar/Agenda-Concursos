/**
 * @file FireproofService.js
 * @description Servico de persistencia descentralizada usando Fireproof.
 * Gerencia a instancia do banco de dados e a sincronizacao P2P via Trystero.
 */

import { room } from './NetworkService.js';

// O script IIFE do Fireproof expoem um objeto global 'Fireproof' (maiusculo)
// que contem a funcao 'fireproof' (minusculo) dentro dele.
const fireproof = window.Fireproof && window.Fireproof.fireproof;
const index = window.Fireproof && window.Fireproof.index;

/**
 * @namespace FireproofService
 */
export const FireproofService = {
    /** @type {Object|null} Instancia do banco operacional */
    db: null,

    /** @type {boolean} Flag de inicializacao */
    initialized: false,

    /**
     * Inicializa o Fireproof e o conector Trystero.
     * @async
     */
    async init() {
        if (this.initialized) return;
        console.log('🔥 Inicializando Ignifugus...');
        if (this.db) return;

        // Inicializa o banco de dados
        if (typeof fireproof !== 'function') {
            console.error('[Fireproof] O motor "fireproof" não foi encontrado no namespace global window.Fireproof.fireproof.', {
                Fireproof: window.Fireproof,
                fireproof
            });
            throw new Error('Falha ao carregar motor Fireproof. Verifique a conexão com o CDN e se o script IIFE foi carregado.');
        }

        this.db = fireproof('agenda-residencia-operacional');

        // Configura a sincronizacao via Epistulae Oedipae
        this.setupTrysteroConnector();

        this.initialized = true;
        console.log('✅ Ignifugus inicializado e conectado à Oedipae.');

        // Dispara limpeza de tombstones (GC) se nao rodou ultimamente
        this.triggerAutoCleanup();
    },

    /**
     * Dispara o Garbage Collection se o ultimo cleanup foi ha mais de 24h.
     */
    async triggerAutoCleanup() {
        const lastCleanup = localStorage.getItem('fp_last_cleanup');
        const now = Date.now();
        const interval = 24 * 60 * 60 * 1000; // 24h

        if (!lastCleanup || (now - parseInt(lastCleanup)) > interval) {
            // Executa em background para nao travar o init
            setTimeout(async () => {
                await this.cleanupTombstones();
                localStorage.setItem('fp_last_cleanup', now.toString());
            }, 5000); // Delay de 5s para estabilizar o app primeiro
        }
    },

    /**
     * Configura o conector P2P usando o Trystero Data Channel.
     */
    setupTrysteroConnector() {
        if (!room) {
            console.warn('[Ignifugus] Rede não encontrada. Sincronização offline.');
            return;
        }

        // 1. Criar canal de comunicação no Trystero
        const [sendUpdate, receiveUpdate] = room.makeAction('fp-delta');

        // 2. Escutar mudanças locais e enviar para os peers
        // Usamos um debounce simples ou enviamos conforme ocorrem
        this.db.subscribe(async (updates) => {
            // O Fireproof fornece o estado atualizado. 
            // Para sincronização eficiente em P2P, enviamos o snapshot das mudanças se houver peers
            const peers = Object.keys(window.peersMap || {});
            if (peers.length > 0) {
                // Aqui enviamos um sinal de que houve mudança
                // Peers solicitarão o delta se necessário ou enviamos o CID da nova raiz
                const root = await this.db.main.cachedRoot();
                sendUpdate({ root: root.toString() });
            }
        }, true);

        // 3. Receber atualizações de outros peers
        receiveUpdate(async (msg, peerId) => {
            console.log(`[Ignifugus] 📡 Update recebido de ${peerId}:`, msg.root);
            try {
                // O Ignifugus resolve o merge automaticamente ao conectar raízes
                this.db.main.cachedRoot().then(current => {
                    if (current !== msg.root) {
                        this.db.connect(msg.root);
                    }
                });
            } catch (e) {
                console.error('[Ignifugus] Erro ao processar update remoto:', e);
            }
        });

        // 4. Conscientização de Mobile e Retorno de Foco (Reconexões)
        if (!this._reconnectListenersAdded) {
            this._reconnectListenersAdded = true;

            const sendCurrentRoot = async () => {
                try {
                    const root = await this.db.main.cachedRoot();
                    if (root) sendUpdate({ root: root.toString() });
                } catch (err) { }
            };

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    console.log('[Fireproof] 👁️ Banco detectou foco, enviando root para reconciliação...');
                    sendCurrentRoot();
                }
            });

            window.addEventListener('online', () => {
                console.log('[Fireproof] 🌐 Internet voltou. Sincronizando raiz P2P...');
                setTimeout(sendCurrentRoot, 2500);
            });
        }
    },

    /**
     * Retorna o CID da raiz atual do banco de dados.
     * @async
     * @returns {Promise<string|null>}
     */
    async getRootCID() {
        if (!this.db) await this.init();
        try {
            const root = await this.db.main.cachedRoot();
            return root ? root.toString() : null;
        } catch (e) {
            console.error('[Fireproof] Erro ao obter Root CID:', e);
            return null;
        }
    },

    /**
     * Força o merge com uma raiz remota.
     * @async
     * @param {string} remoteRoot - CID da raiz remota.
     */
    async connectRemote(remoteRoot) {
        if (!this.db) await this.init();
        try {
            const current = await this.getRootCID();
            if (current !== remoteRoot) {
                console.log(`[Fireproof] 🔗 Sincronizando raiz local (${current}) com remota (${remoteRoot})`);
                await this.db.connect(remoteRoot);
            }
        } catch (e) {
            console.error('[Fireproof] Erro ao conectar raiz remota:', e);
        }
    },

    /**
     * Atalho para salvar um documento.
     * @param {Object} doc - Documento JSON.
     */
    async put(doc) {
        if (!this.db) await this.init();

        // Garante compatibilidade entre 'id' (usado pelo app) e '_id' (usado pelo Fireproof)
        const document = { ...doc };
        if (document.id && !document._id) {
            document._id = document.id;
        }

        return await this.db.put(document);
    },

    /**
     * Atalho para buscar por ID.
     * No Fireproof, o ID primario e o '_id'.
     * @param {string} id 
     */
    async get(id) {
        if (!this.db) await this.init();
        try {
            const doc = await this.db.get(id);
            // Simula "não encontrado" se o documento possuir o timestamp de deleção (_d)
            if (doc && doc._d) {
                const error = new Error('not_found');
                error.status = 404;
                throw error;
            }
            return doc;
        } catch (e) {
            throw e;
        }
    },

    /**
     * Realiza uma consulta usando índices (views).
     * @param {string} field - Campo indexed.
     * @param {Object} options - Limites, prefixos, etc.
     */
    async query(field, options = {}) {
        if (!this.db) await this.init();
        const result = await this.db.query(field, options);

        // Filtra documentos deletados (que possuem o campo _d)
        if (result && result.rows) {
            result.rows = result.rows.filter(row => {
                if (row.doc && row.doc._d) return false;
                return true;
            });
        }
        return result;
    },

    /**
     * Deleta um documento.
     * @param {string} id 
     */
    async del(id) {
        if (!this.db) await this.init();
        try {
            const doc = await this.db.get(id);
            // Substitui o documento original por um Tombstone Mínimo com timestamp
            // Usamos o campo _d para guardar o timestamp de deleção (Flag + Data)
            const tombstone = {
                _id: doc._id,
                _d: Date.now()
            };
            return await this.db.put(tombstone);
        } catch (e) {
            if (e.status === 404) return; // Já não existe
            throw e;
        }
    },

    /**
     * Limpa fisicamente (hard delete) os documentos marcados como deletados (tombstones)
     * que ja passaram do tempo de vida util (TTL).
     * @param {number} maxAge - Idade maxima em milissegundos (default: 5 anos).
     */
    async cleanupTombstones(maxAge = 5 * 12 * 30 * 24 * 60 * 60 * 1000) {
        if (!this.db) await this.init();
        const cutoff = Date.now() - maxAge;
        const allDocs = await this.db.query('_id'); // Busca todos

        const toDelete = allDocs.rows.filter(row =>
            row.doc && row.doc._d && row.doc._d < cutoff
        );

        console.log(`[Fireproof] 🧹 Iniciando limpeza de ${toDelete.length} tombstones antigos...`);

        for (const row of toDelete) {
            try {
                await this.db.del(row.doc._id);
            } catch (e) {
                console.warn(`[Fireproof] Falha ao deletar tombstone ${row.doc._id}:`, e);
            }
        }

        if (toDelete.length > 0) {
            console.log(`[Fireproof] ✅ Limpeza concluída.`);
        }
    },

    /**
     * Inscreve um callback para ser notificado de mudanças no banco de dados.
     * @param {Function} callback 
     * @returns {Function} Função para cancelar a assinatura.
     */
    subscribe(callback) {
        if (!this.db) {
            // Se o banco ainda não foi inicializado, tentamos inicializar e avisar
            this.init().then(() => this.db.subscribe(callback));
            return () => { }; // Retorno dummy no desespero, o ideal é init() rodar antes.
        }
        return this.db.subscribe(callback);
    }
};
