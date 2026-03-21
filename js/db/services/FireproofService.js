/**
 * @file FireproofService.js
 * @description Servico de persistencia descentralizada usando Fireproof.
 * Gerencia a instancia do banco de dados e a sincronizacao P2P via Trystero.
 */

import { fireproof, CID, DagCBOR, CarWriter, CarReader } from '../../deps.js';
import { NetworkService, peersMap, peerCount } from './NetworkService.js';
import {
    DB_NAME,
    GC_INTERVAL_MS,
    GC_TOMBSTONE_TTL_MS,
    CLOUD_WRITE_COOLDOWN_MOBILE_MS,
    CLOUD_WRITE_COOLDOWN_DESKTOP_MS
} from '../../utils/constants.js';

/**
 * @namespace FireproofService
 */
export const FireproofService = {
    /** @type {Object|null} Instancia do banco operacional */
    db: null,

    /** @type {boolean} Flag de inicializacao */
    initialized: false,

    /** @type {string|null} Evita echo loops de P2P da mesma raiz */
    _lastAnnouncedRoot: null,

    /** @type {Function|null} Funcao de desassinatura do Fireproof subscribe */
    _unsubscribe: null,

    /** @type {boolean} Trava para evitar multiplos setups */
    _trysteroSetup: false,

    /**
     * Inicializa o Fireproof e o conector Trystero.
     * @async
     */
    async init() {
        if (this.initialized) return;
        console.log('🔥 Inicializando Ignifugus...');
        if (this.db) return;

        // Inicializa o banco de dados via import local (deps.js)
        this.db = fireproof(DB_NAME);

        // 🛠️ Polyfill para o método connect (ausente em algumas versões mas usado no projeto)
        if (typeof this.db.connect !== 'function') {
            this.db.connect = async (root) => {
                console.log(`[Ignifugus] 🔗 Reconciliando com a raiz: ${root}`);
                const head = Array.isArray(root)
                    ? root.map(r => (typeof r === 'string' ? CID.parse(r) : r))
                    : [typeof root === 'string' ? CID.parse(root) : root];
                const crdt = this.db._crdt || this.db.ledger?.crdt;
                if (!crdt) throw new Error('Crdt internal engine not found');
                return await crdt.clock.applyHead(head, crdt.clock.head || []);
            };
        }

        // 🛠️ Polyfill para export (v0.24 modular não expõe na DatabaseImpl)
        // Agora suporta exportação de delta baseada em caminhada no Merkle DAG
        if (typeof this.db.export !== 'function') {
            const svc = this; // Guarda a referência do Serviço para acessar _findLinks
            this.db.export = async function* (options = {}) {
                const crdt = this._crdt || this.ledger?.crdt;
                if (!crdt) return;

                const { root, since = [] } = options;

                if (!root) {
                    // Fallback: exportação total se nenhuma raiz for especificada
                    yield* crdt.blockstore.loader.entries();
                    return;
                }

                // Exportação de Delta (Caminhada no Grafo)
                const stopAt = new Set(Array.isArray(since) ? since : [since]);
                const queue = [root.toString()];
                const visited = new Set();

                while (queue.length > 0) {
                    const cidStr = queue.shift();
                    if (visited.has(cidStr) || stopAt.has(cidStr)) continue;

                    try {
                        const cid = CID.parse(cidStr);
                        const blockObj = await crdt.blockstore.get(cid);
                        if (!blockObj) continue;

                        const bytes = blockObj.bytes || blockObj;

                        yield { cid, bytes };
                        visited.add(cidStr);

                        // Decodifica o bloco para encontrar links IPLD (CIDs)
                        // Fireproof v0.24 usa dag-cbor para a estrutura do Merkle DAG
                        try {
                            const data = DagCBOR.decode(bytes);
                            svc._findLinks(data, (link) => {
                                const linkStr = link.toString();
                                if (!visited.has(linkStr) && !stopAt.has(linkStr)) {
                                    queue.push(linkStr);
                                }
                            });
                        } catch (decodeErr) {
                            // Se não for CBOR válido (ex: blob binário), não tem links
                        }
                    } catch (err) {
                        console.warn(`[Ignifugus] Falha ao processar bloco ${cidStr} no export:`, err);
                    }
                }
            };
        }



        // 🩺 Health check: verifica se o banco está íntegro
        try {
            await this.db.ready();
            // Tenta uma operação simples para verificar integridade dos blocos
            const crdt = this.db._crdt || this.db.ledger?.crdt;
            if (crdt && crdt.clock.head.length > 0) {
                await this.db.changes([], { limit: 1 });
            }
            console.log('[Ignifugus] 🩺 Banco de dados carregado.');
        } catch (healthErr) {
            if (healthErr.message && healthErr.message.includes('missing block')) {
                console.warn('[Ignifugus] 🧩 Alguns blocos ainda estão em trânsito P2P. Sincronização em andamento...');
            } else {
                console.warn('[Ignifugus] 🩺 Health check falhou (não-fatal):', healthErr.message);
            }
        }

        // O conector de Nuvem (S3) NÃO é ativado no init.
        // Ele aguarda o gatilho de isolamento/rede frágil do NetworkService.

        // 🪦 Dispara limpeza física de tombstones antigos (GC) se nao rodou ultimamente
        this.triggerAutoCleanup();

        this.initialized = true;
        // console.log('✅ Ignifugus inicializado e conectado à Oedipa.');
    },

    /**
     * Dispara o Garbage Collection se o último cleanup foi há mais de 24h.
     * @private
     */
    async triggerAutoCleanup() {
        const lastRun = localStorage.getItem('fireproof_gc_last_run');
        const now = Date.now();
        const interval = GC_INTERVAL_MS; // 24 horas

        if (!lastRun || (now - parseInt(lastRun)) > interval) {
            try {
                // Remove fisicamente tombstones com mais de 3 anos de vida
                // (O período de Soft-Delete de 180 dias é controlado nas DAOs)
                const TRES_ANOS_MS = GC_TOMBSTONE_TTL_MS;
                await this.cleanupTombstones(TRES_ANOS_MS);
                localStorage.setItem('fireproof_gc_last_run', now.toString());
            } catch (e) {
                console.warn('[Ignifugus] Falha no cleanup automático:', e.message);
            }
        }
    },





    /**
     * Configura o conector P2P usando o Trystero Data Channel.
     */
    async setupTrysteroConnector() {
        // 0. Limpa conexao anterior se existir (Preve vazamento de bufferedAmount)
        this.teardownTrysteroConnector();

        // Tenta obter as salas do NetworkService (que agora as gerencia via Adapter)
        const { room, roomTorrent } = await import('./NetworkService.js');

        if (!room && !roomTorrent) {
            // console.log('[Ignifugus] Conectores suspensos: Nenhuma sala ativa.');
            return;
        }

        this._trysteroSetup = true;

        // 1. Criar canal de comunicação no Trystero
        // 1. Criar canal de comunicação em todas as salas ativas
        const rooms = [room, roomTorrent].filter(Boolean);
        const senders = [];

        rooms.forEach(r => {
            const [sendUpdate, receiveUpdate] = r.makeAction('fp-delta');
            senders.push(sendUpdate);

            // 3. Receber atualizações de raízes (Roots) de outros peers nesta sala
            receiveUpdate(async (msg, peerId) => {
                console.log(`[Ignifugus] 📡 Update de Raiz recebido de ${peerId}:`, msg.root);
                if (msg.root) {
                    await this.connectRemote(msg.root, peerId);
                }
            });
        });

        // Interface unificada para broadcast de deltas
        const sendUpdateAll = (data) => senders.forEach(send => {
            try { send(data); } catch (e) { }
        });

        const _updateLastMutation = () => {
            localStorage.setItem('fp_last_mutation_at', Date.now().toString());
        };

        // 2. Escutar mudanças locais e enviar para os peers P2P + Supabase (se isolado)
        this._unsubscribe = this.db.subscribe(async (updates) => {
            // Marca que o banco local avançou no tempo
            _updateLastMutation();

            const root = await this.getRootCID();

            // Avisa a UI de forma genérica e emite eventos detalhados
            window.dispatchEvent(new CustomEvent('db-changed', { detail: { updates, root } }));

            // Reage a mudanças emitindo 'dao-update' para cada documento modificado (útil para a UI)
            if (Array.isArray(updates)) {
                updates.forEach(doc => {
                    // Identifica deleção: ou nativa (_deleted) ou via Tombstone (_tombstone)
                    const action = (doc._deleted || doc._tombstone) ? 'del' : 'put';
                    // Mantemos a compatibilidade visual de 'id' nos eventos
                    const docId = doc._id || doc.id;
                    if (docId) doc.id = docId;

                    window.dispatchEvent(new CustomEvent('dao-update', {
                        detail: { action, collection: doc.type, id: docId, data: doc }
                    }));
                });
            }

            if (root) {
                const syncMode = net.getSyncMode();

                // Lógica de "Usuário Fantasma" (Onda 2.3):
                // A nuvem só é acionada se a rede P2P estiver literalmente morta (Modo Isolamento).
                // Se houver malha P2P, a redundância entre os usuários é suficiente.
                const shouldCheckpoint = (syncMode === 'cloud');

                if (syncMode === 'p2p') {
                    if (this._lastAnnouncedRoot !== root) {
                        this._lastAnnouncedRoot = root;
                        try {
                            net.announceRoot(root);
                        } catch (err) {
                            console.warn('[Ignifugus] Falha ao enviar update P2P:', err.message);
                        }
                    }
                }

                if (shouldCheckpoint) {
                    const isMobile = net.isMobile();
                    const cloudCooldown = isMobile ? CLOUD_WRITE_COOLDOWN_MOBILE_MS : CLOUD_WRITE_COOLDOWN_DESKTOP_MS;

                    console.log(`[Ignifugus] ⚓ Rede isolada (Modo Nuvem). Sincronizando com "Usuário Fantasma" de segurança.`);

                    const { SupabaseService } = await import('./SupabaseService.js');
                    try {
                        const carBlob = await this.exportToCAR();
                        await SupabaseService.saveSnapshot(root, carBlob, cloudCooldown);
                    } catch (carErr) {
                        console.warn('[Ignifugus] Falha no Checkpoint de Segurança (Cloud):', carErr.message);
                        // Fallback: salva apenas o CID como beacon
                        await SupabaseService.saveSnapshot(root, null, cloudCooldown);
                    }
                }
            }
        }, true);

        // 4. Registrar Handlers de blocos no NetworkService (Fase 6)
        const net = NetworkService;

        // Recebe solicitação de delta de outro par
        net.onDeltaRequested = async (fromCid, toCid, peerId) => {
            if (!peersMap[peerId]) return;

            console.log(`[P2P] 📤 Usuário ${peerId} solicitou delta: [${fromCid || 'vazio'}] -> ${toCid}`);
            try {
                const rootCid = CID.parse(toCid);
                const { writer, out } = CarWriter.create([rootCid]);

                const chunks = [];
                const readPromise = new Promise(async (resolve) => {
                    for await (const chunk of out) {
                        chunks.push(chunk);
                    }
                    resolve();
                });

                let count = 0;
                // Usa o export polyfilled com suporte a delta
                for await (const blockObj of this.db.export({ root: toCid, since: fromCid ? [fromCid] : [] })) {
                    if (!peersMap[peerId]) break;
                    await writer.put(blockObj);
                    count++;
                }

                await writer.close();
                await readPromise;

                if (!peersMap[peerId]) return;

                if (chunks.length > 0) {
                    const carData = new Uint8Array(await new Blob(chunks).arrayBuffer());
                    console.log(`[P2P] 📦 Despachando delta CAR com ${count} blocos (${carData.length} bytes) para ${peerId}.`);
                    net.deliverDelta(carData, peerId, { root: toCid, from: fromCid });
                }
            } catch (e) {
                console.warn(`[P2P] ❌ Falha ao montar delta para ${peerId}:`, e);
            }
        };

        // Mantemos o handler antigo para compatibilidade durante a migração
        net.onBlockRequested = async (cid, peerId) => {
            await net.onDeltaRequested(null, cid, peerId);
        };

        // Recebe os dados (Delta CAR) após a negociação
        net.onDeltaReceived = async (data, meta, peerId) => {
            console.log(`[P2P] 📥 Delta recebido de ${peerId} (Raiz alvo: ${meta.root}, Base: ${meta.from || 'vazia'})`);
            
            // Avisa a UI que um bloco de dados está chegando para evitar 'flicker' sem aviso
            window.dispatchEvent(new CustomEvent('sync-started', { detail: { peerId, root: meta.root } }));

            try {
                // Sincroniza CAR localmente através da nossa engine consolidada
                const carBlob = new Blob([data], { type: 'application/car' });
                await this.importFromCAR(carBlob, peerId);

                console.log(`[P2P] ✅ Sincronia de delta concluída para ${meta.root}`);

                // A própria reatividade nativa do subscribe() pegará a nova raiz e anunciará (se for inédita).
                const newRoot = await this.getRootCID();
                // Apenas avisamos localmente que o sync delta ajudou:
                console.log(`[P2P] ✅ Sincronia de CAR concluída. Novo estado alcançado: ${newRoot}`);
                
                window.dispatchEvent(new CustomEvent('sync-finished', { detail: { root: newRoot } }));
            } catch (e) {
                console.error(`[P2P] ❌ Falha ao importar delta recebido:`, e);
                window.dispatchEvent(new CustomEvent('sync-finished', { detail: { error: e.message } }));
            }
        };

        // Mantemos o handler antigo para compatibilidade
        net.onBlockReceived = async (data, meta, peerId) => {
            await net.onDeltaReceived(data, meta, peerId);
        };

    },


    /**
     * Retorna o CID da raiz atual do banco de dados.
     * @async
     * @returns {Promise<string|null>}
     */
    async getRootCID() {
        if (!this.db) await this.init();
        try {
            // Em V3+, o root está no _crdt.clock.head
            const crdt = this.db._crdt || this.db.ledger?.crdt;
            if (crdt && crdt.clock && crdt.clock.head) {
                const head = crdt.clock.head;
                return head.length > 0 ? head[0].toString() : null;
            }
            return null;
        } catch (e) {
            return null;
        }
    },

    /**
     * Força o merge com uma raiz remota.
     * Tenta resolver P2P se os blocos não estiverem disponíveis.
     * @async
     * @param {string} remoteRoot - CID da raiz remota.
     * @param {string|null} peerId - ID do peer que anunciou (opcional).
     */
    async connectRemote(remoteRoot, peerId = null) {
        if (!this.db) await this.init();
        try {
            const current = await this.getRootCID();
            if (current === remoteRoot) return;

            // console.log(`[Ignifugus] 🔗 Iniciando negociação de delta com ${peerId || 'broadcast'} para ${remoteRoot}`);

            // Solicita o delta seletivo em vez do bloco completo
            if (peerId) {
                NetworkService.requestDelta(remoteRoot, current, peerId);
            } else {
                // Se não temos um peer específico, tentamos o broadcast (o NetworkService escolherá um par se souber quem tem)
                NetworkService.requestDelta(remoteRoot, current, null);
            }
        } catch (e) {
            console.error('[Ignifugus] Erro ao conectar raiz remota:', e);
        }
    },

    /**
     * Substitui recursivamente valores 'undefined' por string vazia ("")
     * pois o modelo de dados IPLD (Fireproof) crasha nativamente se tentar indexar uma chave ausente/undefined.
     * @private
     */
    _sanitize(obj) {
        if (obj === undefined) return "";
        if (obj === null) return null;

        if (obj instanceof Date) {
            return obj.toISOString();
        }

        if (Array.isArray(obj)) {
            return obj.map(v => this._sanitize(v));
        } else if (typeof obj === 'object') {
            const newObj = {};
            for (const key in obj) {
                newObj[key] = this._sanitize(obj[key]);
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

        // 1. Sanitiza contra 'undefined' (IPLD fix) - Recursive Deep Clean
        const document = this._sanitize(doc);

        // 2. Garante compatibilidade entre 'id' (app) e '_id' (Fireproof)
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

            // 🪦 Verificação de Tombstone (Soft Delete)
            if (doc && doc._tombstone) {
                const error = new Error(`Documento '${id}' não encontrado (Deletado em ${new Date(doc._tombstone).toLocaleString()})`);
                error.status = 404;
                error.reason = 'tombstone';
                throw error;
            }

            // Garante que o documento tenha sempre a propriedade 'id' (compatibilidade com a app)
            if (doc && !doc.id) doc.id = doc._id;
            return doc;
        } catch (e) {
            // Se o bloco do documento sumiu ou está inacessível (Not found/missing block)
            if (e.message && (e.message.includes('missing block') || e.message.includes('Not found:'))) {
                console.warn(`[Ignifugus] 🧩 Documento '${id}' está incompleto localmente. Aguardando sincronização...`);
                return null; // Retorna null para sinalizar que o dado não está disponível AGORA
            }
            // Se o Fireproof retornar 404 (documento deletado nativamente ou inexistente)
            if (e.status === 404) return null;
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
        try {
            // WORKAROUND (Issue #IPLDUndefined): 
            // O indexador nativo de String do Fireproof tenta acessar doc[field] para CRIAR índices no ledger.
            // Se um documento qualquer na base (ex: Votacao) NÃO possui a propriedade (ex: 'sigla'),
            // ele passa 'undefined' para o serializador DAG-CBOR, o que explode a aplicação instantaneamente.
            // A solução definitiva é fazer bypass na query desses campos e filtrar via memória (_id scan).
            const bypassIndexerFields = ['_id', 'type', 'uid', 'status', 'sigla', 'nome', 'certameId', 'programaId', 'instituicaoId', 'especialidade'];

            if (typeof field === 'string' && bypassIndexerFields.includes(field)) {
                // Leitura plana segura garantindo que não retornamos undefined pro DAG-CBOR
                // Usar string pura (ex: '_id' ou 'sigla') causa crash se o campo faltar no payload indexado
                const safeMapFn = function (doc) {
                    return doc.type || 'all';
                };

                const all = await this.db.query(safeMapFn);
                const matched = all.rows.filter(r => {
                    const doc = r.doc;
                    if (!doc || doc._tombstone) return false;

                    if (options.key !== undefined) {
                        return doc[field] === options.key;
                    }
                    return doc[field] !== undefined;
                });

                // Formatação unificada
                const rows = matched.map(r => {
                    if (!r.doc.id) r.doc.id = r.doc._id;
                    return r;
                });
                return { rows };
            }

            const result = await this.db.query(field, options);

            // 🪦 Filtra tombstones e normaliza IDs de forma resiliente
            if (result && result.rows) {
                const filteredRows = [];
                for (const row of result.rows) {
                    try {
                        const doc = row.doc;
                        // Se o doc existe e não é um tombstone, mantemos no resultado
                        if (doc && !doc._tombstone) {
                            if (!doc.id) doc.id = doc._id;
                            filteredRows.push(row);
                        }
                    } catch (docErr) {
                        // Se o bloco do documento específico sumiu/deletado (Not found), 
                        // apenas não o listamos agora para evitar quebrar a aplicação.
                        if (docErr.message && (docErr.message.includes('missing block') || docErr.message.includes('Not found:'))) {
                            // Silencioso por item para não poluir o terminal, o catch externo já avisa o estado geral
                        } else {
                            throw docErr;
                        }
                    }
                }
                result.rows = filteredRows;
            }
            return result;
        } catch (e) {
            // Trata erros de blocos faltantes na Tree (Nível Prolly Tree/Index)
            if (e.message && (e.message.includes('missing block') || e.message.includes('Not found:'))) {
                console.warn(`[Ignifugus] 🧩 Blocos do índice '${field}' incompletos. Resultados parciais ou vazios aguardando sincronização...`);
                // Retornamos um objeto de resultado vazio em vez de estourar a exception,
                // permitindo que a UI carregue e os DAOs operem "best effort".
                return { rows: [] };
            }
            throw e;
        }
    },

    /**
     * Deleta um documento nativamente.
     * @param {string} id 
     */
    async del(id) {
        if (!this.db) await this.init();
        try {
            // Tenta obter o documento para verificar se ele já é um tombstone
            let doc = null;
            try {
                doc = await this.db.get(id);
            } catch (e) {
                if (e.status === 404) return; // Se não existe nativamente, não faz nada
                throw e;
            }

            if (doc && doc._tombstone) return; // Já é um tombstone

            // 🪦 Soft Delete: Substitui o documento original por um Tombstone Mínimo.
            // Removemos todos os campos originais (incluindo 'type') para que suma dos índices.
            const tombstone = {
                _id: doc._id || id,
                _tombstone: Date.now()
            };

            console.log(`[Ignifugus] 🪦 Criando tombstone para: ${id}`);
            return await this.db.put(tombstone);
        } catch (e) {
            if (e.status === 404) return;
            throw e;
        }
    },

    /**
     * Limpa fisicamente (hard delete) os documentos marcados como tombstones
     * que já passaram do tempo de vida útil (TTL).
     * @param {number} maxAge - Idade máxima em milissegundos para manter a lápide.
     */
    async cleanupTombstones(maxAge = 3 * 365 * 24 * 60 * 60 * 1000) {
        if (!this.db) await this.init();
        const cutoff = Date.now() - maxAge;

        // Busca todos os IDs nativamente para varredura
        const allDocs = await this.db.query('_id');

        const toDelete = [];
        for (const row of allDocs.rows) {
            try {
                const doc = row.doc;
                if (doc && doc._tombstone && doc._tombstone < cutoff) {
                    toDelete.push(row);
                }
            } catch (err) {
                // Pula docs com blocos inacessíveis durante o GC
            }
        }

        if (toDelete.length === 0) return;

        console.log(`[Ignifugus] 🧹 Iniciando limpeza física de ${toDelete.length} tombstones antigos...`);

        for (const row of toDelete) {
            try {
                // Chama o db.del NATIVO do motor (Expurga blocos definitivamente)
                await this.db.del(row.doc._id);
            } catch (e) {
                console.warn(`[Ignifugus] Falha ao expurgar tombstone ${row.doc._id}:`, e);
            }
        }
        console.log(`[Ignifugus] ✅ Garbage Collection concluído. ${toDelete.length} lápides removidas.`);
    },



    /**
     * Exporta todo o banco de dados em formato CAR (Content Addressable Archive).
     * Usa @ipld/car (já dependência transitiva do Fireproof) para serialização correta.
     * Roda compact() antes para minimizar tamanho.
     * @async
     * @returns {Promise<Blob|null>} O arquivo CAR consolidado, ou null se vazio.
     */
    async exportToCAR() {
        if (!this.db) await this.init();
        await this.db.ready();

        const crdt = this.db._crdt || this.db.crdt || this.db.ledger?.crdt;
        if (!crdt) throw new Error('No CRDT engine found for export');

        // Compact antes de exportar para minimizar tamanho
        try {
            await this.db.compact();
            console.log('[Ignifugus] 🧹 Compact concluído antes do export.');
        } catch (compactErr) {
            console.warn('[Ignifugus] Compact falhou (continuando export):', compactErr.message);
        }

        const roots = [...crdt.clock.head];
        if (roots.length === 0) {
            console.warn('[Ignifugus] Nenhuma raiz para exportar.');
            return null;
        }

        // Coletar todos os blocos do blockstore
        const blocks = [];
        for await (const block of crdt.blockstore.loader.entries()) {
            blocks.push({ cid: block.cid, bytes: block.bytes });
        }

        if (blocks.length === 0) {
            console.warn('[Ignifugus] Nenhum bloco para exportar.');
            return null;
        }

        // Serializar usando @ipld/car (CarWriter) centralizados
        const { writer, out } = CarWriter.create(roots);

        // Coletar stream de saída em paralelo com a escrita
        const chunks = [];
        const readPromise = (async () => {
            for await (const chunk of out) {
                chunks.push(chunk);
            }
        })();

        for (const block of blocks) {
            await writer.put(block);
        }
        await writer.close();
        await readPromise;

        const blob = new Blob(chunks, { type: 'application/car' });
        console.log(`[Ignifugus] 📦 CAR exportado: ${roots.length} roots, ${blocks.length} blocos, ${blob.size} bytes`);
        return blob;
    },

    /**
     * Importa blocos de um arquivo CAR para o banco local.
     * Usa @ipld/car (CarReader) para deserializar e insere os blocos via transaction.
     * @async
     * @param {Blob} carBlob - O arquivo CAR.
     * @param {string|null} peerId - ID do peer de origem (para alertas do Sistema Imune).
     */
    async importFromCAR(carBlob, peerId = null) {
        if (!this.db) await this.init();
        await this.db.ready();

        const crdt = this.db._crdt || this.db.crdt || this.db.ledger?.crdt;
        if (!crdt) throw new Error('No CRDT engine found for import');

        const carBytes = carBlob instanceof Blob
            ? new Uint8Array(await carBlob.arrayBuffer())
            : carBlob;
        console.log(`[Ignifugus] 📦 Importando CAR (${carBytes.length} bytes)...`);

        // 1. Ler o CAR
        const reader = await CarReader.fromBytes(carBytes);

        // 2. Inserir blocos no blockstore via transaction (persiste no IndexedDB)
        const transaction = crdt.blockstore.openTransaction({ noLoader: true, add: false });
        let blockCount = 0;

        for await (const block of reader.blocks()) {
            transaction.putSync(block);
            blockCount++;
        }

        // 3. Commit da transaction para persistir os blocos
        const roots = await reader.getRoots();
        // ⚠️ Captura o head ANTES do commit para possível rollback e para o applyHead abaixo
        const currentHead = crdt.clock.head || [];

        // Guarda: CAR sem blocos (só header/root) não deve avançar o clock.
        // Isso ocorre quando o peer ainda não tem o delta e manda um ACK vazio,
        // ou quando há dessincronização na negociação. Avançar o clock sem ter os
        // blocos correspondentes quebra os índices locais (missing block).
        if (blockCount === 0) {
            console.warn(`[Ignifugus] ⚠️ CAR recebido com 0 blocos (${carBytes.length} bytes). Clock preservado. Aguardando delta completo...`);
            return;
        }

        await crdt.blockstore.commitTransaction(transaction, { head: roots }, { add: false, noLoader: true });

        // 4. Aplicar o head do CAR e validar documentos (Onda 2 - Filtro Zero)
        if (roots.length > 0) {
            // Aplicar provisoriamente
            await crdt.clock.applyHead(roots, currentHead);

            try {
                // Checar mudanças introduzidas por este CAR.
                // IMPORTANTE: Fireproof v0.24 não popula `change.doc` nas rows de changes().
                // `change.key` é o _id do documento e `change.value` é o valor indexado.
                // A única forma garantida de obter o doc completo (com `type`) é via db.get(change.key).
                const changes = await this.db.changes(currentHead, { limit: 500 });

                const { IntegridadeService } = await import('./IntegridadeService.js');

                for (const change of (changes.rows || [])) {
                    // Busca o documento completo garantidamente
                    let doc = change.doc;
                    if (!doc || !doc.type) {
                        try {
                            doc = await this.db.get(change.key);
                        } catch (_) {
                            doc = change.value;
                        }
                    }
                    const val = await IntegridadeService.validarSyncDoc(doc);
                    
                    if (!val.valido) {
                        const activePeers = peerCount + 1; // self + outros
                        const { nick } = NetworkService.resolverUsuario(peerId);

                        console.error(`[Ignifugus] 🛡️ SYNC REJEITADO: Dados inválidos de ${nick}. Realizando rollback...`, val.motivo);
                        
                        // Reverter o Head para o estado anterior (Isola os blocos infectados)
                        await crdt.clock.applyHead(currentHead, roots);
                        
                        // 🔥 Onda 4: Se não houver terceiros, "guardamos" os dados no QuarantineService
                        if (activePeers < 3) {
                            const { QuarantineService } = await import('./QuarantineService.js');
                            QuarantineService.shouldImportSync(peerId, roots[0].toString(), carBytes, activePeers, true);
                            window.Toast?.info(`Dados suspeitos de ${nick} retidos (Aguardando terceiros).`);
                        } else {
                        // Se houver quórum, reportamos a anomalia ativamente
                            if (peerId) {
                                NetworkService.broadcastAnomaly(peerId, 'bad_schema', doc?._id || roots[0].toString());
                            }
                        }

                        window.dispatchEvent(new CustomEvent('p2p-sync-rejected', { 
                            detail: { motivo: val.motivo, docId: doc?._id } 
                        }));

                        throw new Error(`Sync Infectado: ${val.motivo}`);
                    }
                }
            } catch (fail) {
                // Se falhou por causa da integridade ou erro no loop, o rollback já ocorreu ou deve ocorrer
                if (fail.message.includes('Sync Infectado')) {
                    throw fail;
                }
                // Rollback de segurança para erro genérico
                await crdt.clock.applyHead(currentHead, roots);
                throw fail;
            }
        }

        console.log(`[Ignifugus] ✅ CAR importado: ${roots.length} roots, ${blockCount} blocos restaurados.`);

    },

    /**
     * Tenta resgatar os dados globais do Supabase se o usuário estiver isolado da rede P2P.
     * Baixa o .car do bucket e importa via importFromCAR.
     * @async
     */
    async recoverFromCloud() {
        try {
            const { SupabaseService } = await import('./SupabaseService.js');
            const { NetworkService } = await import('./NetworkService.js');

            const latestSnap = await SupabaseService.getLatestRoot();
            const currentRoot = await this.getRootCID();
            const localTime = parseInt(localStorage.getItem('fp_last_mutation_at') || '0');

            if (!latestSnap) {
                console.log('[Cloud Recovery] ⛵ Nenhum snapshot disponível no Supabase.');
                NetworkService.updateTimeline('cloud', 'connected', 'Nuvem vazia. Operando Modo Local.');
                return;
            }

            const cloudTime = new Date(latestSnap.created_at).getTime();
            const latestRoot = latestSnap.cid;

            // Arbitragem Temporal: Quem teve a palavra final?
            if (localTime > cloudTime && currentRoot) {
                // O estado local é mais novo que o da nuvem! 
                // Provavelmente acabou de sair de um P2P bem sucedido.
                // Em vez de puxar dado velho, vamos ANCORAR o novo imediatamente.
                console.warn(`[Cloud Recovery] ⚓ Local é mais novo que a Nuvem (${new Date(localTime).toLocaleString()} > ${new Date(cloudTime).toLocaleString()}). Ancorando estado local...`);

                try {
                    const carBlob = await this.exportToCAR();
                    if (carBlob) {
                        await SupabaseService.saveSnapshot(currentRoot, carBlob, 0); // Force save
                        console.log('[Cloud Recovery] ✅ Nuvem atualizada com o estado local mais recente.');
                    }
                } catch (anchorErr) {
                    console.error('[Cloud Recovery] ❌ Falha ao tentar ancorar estado local:', anchorErr);
                }

                NetworkService.updateTimeline('cloud', 'connected', 'Estado Local Ancorado na Nuvem');
                return;
            }

            if (latestRoot === currentRoot) {
                console.log('[Cloud Recovery] ⛵ Estado já sincronizado com a Nuvem.');
                NetworkService.updateTimeline('cloud', 'connected', 'Sincronizado via Cloud');
                return;
            }

            // Se chegamos aqui e a nuvem é mais nova (ou local é vazio), puxamos o backup
            console.log(`[Cloud Recovery] 🚁 Nuvem é mais nova. Recuperando snapshot: ${latestRoot}`);

            // Baixar o arquivo .car do Supabase Storage
            const carBlob = await SupabaseService.downloadSnapshot(latestRoot);
            if (!carBlob) {
                console.warn('[Cloud Recovery] ❌ Arquivo .car não encontrado no bucket.');
                return;
            }

            // Importar via CAR nativo (Aplica o Merge do CRDT)
            await this.importFromCAR(carBlob);

            console.log('[Cloud Recovery] ✅ Estado global reconstituído via CAR nativo.');
            NetworkService.updateTimeline('cloud', 'connected', 'Restaurado via Backup Cloud');
        } catch (e) {
            console.error('[Cloud Recovery] ❌ Falha na recuperação:', e);
        }
    },

    /**
     * Desliga o conector Trystero e limpa as assinaturas do banco.
     * Chamado pelo NetworkService.stop() para evitar erros de bufferedAmount.
     */
    teardownTrysteroConnector() {
        if (this._unsubscribe) {
            console.log('[Ignifugus] 🔌 Desconectando assinaturas P2P...');
            try {
                this._unsubscribe();
            } catch (e) {
                console.warn('[Ignifugus] Erro ao desassinar:', e);
            }
            this._unsubscribe = null;
        }
        this._trysteroSetup = false;
        // Limpa handlers globais injetados no NetworkService
        if (NetworkService) {
            NetworkService.onBlockRequested = null;
            NetworkService.onBlockReceived = null;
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
    },

    /**
     * Auxiliar recursivo para encontrar CIDs em objetos decodificados.
     * @private
     */
    _findLinks(obj, callback) {
        if (!obj || typeof obj !== 'object') return;

        // Verifica se o objeto é um CID (instância da lib multiformats)
        if (obj.asCID === obj || (obj['/'] && Object.keys(obj).length === 1)) {
            callback(obj);
            return;
        }

        for (const key in obj) {
            const val = obj[key];
            if (val && typeof val === 'object') {
                this._findLinks(val, callback);
            }
        }
    }
};
