/**
 * @file ResidenciaDB.js
 * @description Classe responsavel pela configuracao e inicializacao do banco de dados IndexedDB.
 * Este arquivo define o schema do banco de dados local, incluindo Object Stores (tabelas) e Indices.
 * O IndexedDB e utilizado para persistencia offline dos dados das instituicoes, certames, 
 * programas e do sistema de votacao distribuida.
 */

/**
 * @class ResidenciaDB
 * @description Gerenciador de conexao e schema do IndexedDB para a aplicacao Agenda Residencia.
 */
export class ResidenciaDB {
    /**
     * Cria uma instancia do gerenciador de banco de dados.
     * Define o nome do banco e a versao atual.
     */
    constructor() {
        /** @type {string} Nome unico do banco de dados no navegador */
        this.dbName = 'ResidenciaMedicaDB';

        /** @type {number} Versao do schema. Incrementar este numero dispara o evento onupgradeneeded */
        this.dbVersion = 3;

        /** @type {IDBDatabase|null} Instancia da conexao aberta com o banco */
        this.db = null;
    }

    /**
     * Abre uma conexao com o banco de dados.
     * Se ja houver uma conexao aberta, retorna a instancia existente (Singleton parcial por instancia).
     * @async
     * @returns {Promise<IDBDatabase>} Uma promessa que resolve com a instancia do banco de dados.
     */
    async open() {
        // Retorna conexao existente se ja abrimos antes
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            console.log(`📦 Abrindo banco de dados: ${this.dbName} (v${this.dbVersion})...`);
            const request = indexedDB.open(this.dbName, this.dbVersion);

            // Handler de erro genérico na abertura
            request.onerror = () => {
                console.error('❌ Erro ao abrir IndexedDB:', request.error);
                reject(request.error);
            };

            // Handler de sucesso: banco aberto com a versão atual
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            /**
             * Evento disparado quando o banco e criado pela primeira vez ou quando
             * a versao solicitada e maior que a versao instalada no usuario.
             * Aqui definimos toda a estrutura de tabelas (object stores).
             */
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const oldVersion = event.oldVersion;
                console.log(`🛠️ Atualizando schema do DB da versão ${oldVersion} para ${this.dbVersion}`);

                /**
                 * Funcao auxiliar para recriar stores.
                 * Por questao de simplicidade neste projeto, estamos deletando e recriando 
                 * os stores durante o upgrade. EM PRODUCAO, deveria ser feito migrate de dados.
                 * @param {string} name - Nome do Store.
                 * @param {Object} options - Opcoes extras de criacao.
                 * @returns {IDBObjectStore}
                 */
                const recriarStore = (name, options = {}) => {
                    if (db.objectStoreNames.contains(name)) {
                        db.deleteObjectStore(name);
                    }
                    // Usamos 'id' como chave primaria padrao para todos os registros
                    return db.createObjectStore(name, { keyPath: 'id', ...options });
                };

                // --- TABELA: instituicoes ---
                // Armazena dados das instituicoes de ensino/saude
                const instituicoes = recriarStore('instituicoes');
                instituicoes.createIndex('idx_sigla', 'sigla', { unique: true }); // Sigla deve ser unica
                instituicoes.createIndex('idx_uf', 'uf', { unique: false });     // Filtragem por Estado

                // --- TABELA: certames ---
                // Armazena as edicoes de concursos (ex: PSU 2024.1)
                const certames = recriarStore('certames');
                certames.createIndex('idx_instituicaoId', 'instituicaoId', { unique: false });
                certames.createIndex('idx_ano', 'ano', { unique: false });
                certames.createIndex('idx_semestre', 'semestre', { unique: false });
                // Indice composto para garantir unicidade de edicao por instituicao
                certames.createIndex('idx_inst_ano_sem', ['instituicaoId', 'ano', 'semestre'], { unique: true });

                // --- TABELA: etapas ---
                // Armazena o cronograma (Inscricao, Prova, Resultado) de forma hierarquica (Arvore)
                const etapas = recriarStore('etapas');
                etapas.createIndex('idx_certameId', 'certameId', { unique: false });
                etapas.createIndex('idx_etapaPaiId', 'etapaPaiId', { unique: false });
                certames.createIndex('idx_certame_pai', ['certameId', 'etapaPaiId'], { unique: false });

                // --- TABELA: programas ---
                // Armazena as especialidades medicas mapeadas
                const programas = recriarStore('programas');
                programas.createIndex('idx_especialidade', 'especialidade', { unique: true });
                programas.createIndex('idx_preRequisitoId', 'preRequisitoId', { unique: false });
                programas.createIndex('idx_acessoDireto', 'acessoDireto', { unique: false });

                // --- TABELA: certame_programas ---
                // Tabela de ligacao (N:N) entre Concursos/Certames e as Vagas oferecidas (Programas)
                const certameProgramas = recriarStore('certame_programas');
                certameProgramas.createIndex('idx_certameId', 'certameId', { unique: false });
                certameProgramas.createIndex('idx_programaId', 'programaId', { unique: false });
                certameProgramas.createIndex('idx_certame_programa', ['certameId', 'programaId'], { unique: true });

                // --- TABELA: votacoes ---
                // Armazena o log de propostas de alteracao e seus votos para consenso P2P
                const votacoes = recriarStore('votacoes');
                votacoes.createIndex('idx_status', 'status', { unique: false });
                votacoes.createIndex('idx_entidade', 'entidade', { unique: false });
                votacoes.createIndex('idx_uid', 'uid', { unique: true }); // Identificador global unico da votacao
            };
        });
    }

    /**
     * Inicia uma transacao com o banco de dados.
     * @async
     * @param {string|string[]} storeNames - Nome ou array de nomes das tabelas envolvidas.
     * @param {string} mode - Modo de acesso: 'readonly' ou 'readwrite'.
     * @returns {Promise<IDBTransaction>} A instancia da transacao iniciada.
     */
    async transaction(storeNames, mode) {
        const db = await this.open();
        return db.transaction(storeNames, mode);
    }
}

/** 
 * Exporta uma instancia global (Singleton) para ser usada em toda a aplicacao.
 * Centraliza o acesso ao banco evitando multiplas instanciacoes de classe.
 */
export const db = new ResidenciaDB();

