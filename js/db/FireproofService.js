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

        console.log('🔥 Inicializando Fireproof...');

        // Inicializa o banco de dados
        if (typeof fireproof !== 'function') {
            console.error('[Fireproof] O motor "fireproof" não foi encontrado no namespace global window.Fireproof.fireproof.', {
                Fireproof: window.Fireproof,
                fireproof
            });
            throw new Error('Falha ao carregar motor Fireproof. Verifique a conexão com o CDN e se o script IIFE foi carregado.');
        }

        this.db = fireproof('agenda-residencia-operacional');

        // Configura a sincronizacao via Trystero
        this.setupTrysteroConnector();

        this.initialized = true;
        console.log('✅ Fireproof inicializado e conectado ao Trystero.');
    },

    /**
     * Configura o conector P2P usando o Trystero Data Channel.
     */
    setupTrysteroConnector() {
        if (!room) {
            console.warn('[Fireproof] Trystero Room não encontrada. Sincronização offline.');
            return;
        }

        // 1. Criar canal de comunicação no Trystero
        const [sendUpdate, receiveUpdate] = room.makeAction('fireproof-delta');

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
            console.log(`[Fireproof] 📡 Update recebido de ${peerId}:`, msg.root);
            try {
                // O Fireproof resolve o merge automaticamente ao conectar raízes
                // Em uma implementação P2P pura, os peers trocam blocos (cars)
                // Usaremos a integração de "connect" de alto nível se disponível,
                // ou apenas dispararemos um re-sync via query.
            } catch (e) {
                console.error('[Fireproof] Erro ao processar update remoto:', e);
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
            return await this.db.get(id);
        } catch (e) {
            // Se falhar a busca por _id, tentamos buscar via query se houver indice por 'id'
            // Mas o ideal e que _id e id sejam iguais.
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
        return await this.db.query(field, options);
    },

    /**
     * Deleta um documento.
     * @param {string} id 
     */
    async del(id) {
        if (!this.db) await this.init();
        return await this.db.del(id);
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
