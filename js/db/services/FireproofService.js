/**
 * @file FireproofService.js
 * @description Servico de persistencia descentralizada usando Fireproof.
 * Gerencia a instancia do banco de dados e a sincronizacao P2P via Trystero.
 */

import { fireproof, index } from '../../deps.js';
import { room, peersMap } from './NetworkService.js';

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

        // Configura a sincronizacao via Oedipa
        this.setupTrysteroConnector();

        this.initialized = true;
        console.log('✅ Ignifugus inicializado e conectado à Oedipa.');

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

        // 2. Escutar mudanças locais e enviar para os peers P2P + Supabase (se isolado)
        this.db.subscribe(async (updates) => {
            const root = await this.getRootCID();
            if (root) {
                const peers = Object.keys(peersMap || {});

                if (peers.length > 0) {
                    // 🌐 PRIORIDADE P2P: Se tem gente online, espalha por eles (custo zero)
                    sendUpdate({ root });
                    // console.log('[Ignifugus] 🤝 Sync P2P enviado (Backup Supabase evitado).');
                } else {
                    // 🛡️ MODO ISOLADO: Salva no Supabase para garantir resiliência global
                    // E agora enviamos o arquivo completo (Storage) junto com o Beacon
                    try {
                        const { SupabaseService } = await import('./SupabaseService.js');
                        await SupabaseService.saveSnapshot(root);
                    } catch (e) {
                        console.warn('[Ignifugus] Falha ao preparar backup para Supabase:', e);
                    }
                }
            }
        }, true);

        // 3. Receber atualizações de outros peers
        receiveUpdate(async (msg, peerId) => {
            console.log(`[Ignifugus] 📡 Update recebido de ${peerId}:`, msg.root);
            if (msg.root) {
                await this.connectRemote(msg.root);
            }
        });

        // 4. Conscientização de Mobile e Retorno de Foco (Reconexões)
        if (!this._reconnectListenersAdded) {
            this._reconnectListenersAdded = true;

            const sendCurrentRoot = async () => {
                const root = await this.getRootCID();
                if (root) sendUpdate({ root });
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
            // Tenta db.main.cachedRoot() (API interna do Fireproof, pode não existir em todas as versões)
            if (this.db.main && typeof this.db.main.cachedRoot === 'function') {
                const root = await this.db.main.cachedRoot();
                return root ? root.toString() : null;
            }
            return null;
        } catch (e) {
            // Silencia — não é crítico. Reconciliação via votações ainda funciona.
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
     * Remove recursivamente valores 'undefined' de um objeto,
     * pois o modelo de dados IPLD (Fireproof) não os suporta.
     * @private
     */
    _sanitize(obj) {
        if (Array.isArray(obj)) {
            return obj.map(v => this._sanitize(v));
        } else if (obj !== null && typeof obj === 'object') {
            const newObj = {};
            for (const key in obj) {
                if (obj[key] !== undefined) {
                    newObj[key] = this._sanitize(obj[key]);
                }
            }
            return newObj;
        }
        return obj;
    },

    /**
     * Atalho para salvar um documento.
     * @param {Object} doc - Documento JSON.
     */
    async put(doc) {
        if (!this.db) await this.init();

        // 1. Sanitiza contra 'undefined' (IPLD fix)
        // 2. Garante compatibilidade entre 'id' (app) e '_id' (Fireproof)
        const document = this._sanitize(doc);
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
     * Exporta todo o banco de dados em formato CAR (Content Addressable Archive).
     * @async
     * @returns {Promise<Blob>} O arquivo consolidado.
     */
    async exportToCAR() {
        if (!this.db) await this.init();
        const chunks = [];
        for await (const chunk of this.db.export()) {
            chunks.push(chunk);
        }
        return new Blob(chunks, { type: 'application/car' });
    },

    /**
     * Importa blocos de um arquivo CAR para o banco local.
     * @async
     * @param {Blob|ArrayBuffer} carData - O arquivo CAR.
     */
    async importFromCAR(carData) {
        if (!this.db) await this.init();
        console.log('[Ignifugus] 📦 Iniciando download de blocos via Storage...');
        await this.db.import(carData);
        console.log('[Ignifugus] ✅ Reconstituído via arquivo consolidado.');
    },

    /**
     * Tenta resgatar os dados globais do Supabase se o usuário estiver isolado da rede P2P.
     * @async
     */
    async recoverFromCloud() {
        try {
            const { SupabaseService } = await import('./SupabaseService.js');
            const latestRoot = await SupabaseService.getLatestRoot();
            const currentRoot = await this.getRootCID();

            if (latestRoot && latestRoot !== currentRoot) {
                console.log(`[Cloud Recovery] 🚁 Raiz global encontrada: ${latestRoot}`);

                // 1. Conecta e mescla
                console.log('[Cloud Recovery] 📡 Snapshot encontrado na nuvem sob demanda. Sincronizando raiz...');
                await this.db.connect(latestRoot);
                console.log('[Cloud Recovery] ✅ Estado global reconstituído e mesclado.');

                // Atualiza UI para Modo Nuvem
                const { NetworkService } = await import('./NetworkService.js');
                NetworkService.updateTimeline('cloud', 'connected', 'Conectado via Nuvem (Sobrevivente Único)');

                // 2. Após o merge, o CID local mudou. Precisamos garantir que este par "sozinho"
                // carimbe a nuvem com o novo estado unificado para o próximo que chegar.
                const newRoot = await this.getRootCID();
                if (newRoot && newRoot !== latestRoot) {
                    console.log(`[Cloud Recovery] ⚓ Mesclagem gerou nova raiz: ${newRoot}. Atualizando farol da nuvem...`);
                    // Bypass temporário no cooldown para garantir este carimbo vital de sincronia inicial
                    const originalCooldown = SupabaseService.WRITE_COOLDOWN;
                    SupabaseService.WRITE_COOLDOWN = 0;
                    await SupabaseService.saveSnapshot(newRoot);
                    SupabaseService.WRITE_COOLDOWN = originalCooldown;
                }
            } else {
                console.log('[Cloud Recovery] ⛵ Estado sincronizado ou já atualizado localmente.');

                const { NetworkService } = await import('./NetworkService.js');
                NetworkService.updateTimeline('cloud', 'connected', 'Sincronizado via Nuvem');

                // Mesmo que as raízes sejam iguais, se estamos em isolamento total, 
                // garantimos um push preventivo caso o par local tenha algo que a nuvem não viu (raro, mas possível)
                const finalRoot = await this.getRootCID();
                if (finalRoot) await SupabaseService.saveSnapshot(finalRoot);
            }
        } catch (e) {
            console.error('[Cloud Recovery] ❌ Erro ao resgatar estado da nuvem:', e.message);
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
