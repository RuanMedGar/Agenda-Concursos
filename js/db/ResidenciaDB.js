export class ResidenciaDB {
    constructor() {
        this.dbName = 'ResidenciaMedicaDB';
        this.dbVersion = 3;
        this.db = null;
    }

    async open() {
        if (this.db) return this.db;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const oldVersion = event.oldVersion;

                // Função auxiliar para recriar stores sem autoIncrement
                const recriarStore = (name, options = {}) => {
                    if (db.objectStoreNames.contains(name)) {
                        db.deleteObjectStore(name);
                    }
                    return db.createObjectStore(name, { keyPath: 'id', ...options });
                };

                // instituicoes
                const instituicoes = recriarStore('instituicoes');
                instituicoes.createIndex('idx_sigla', 'sigla', { unique: true });
                instituicoes.createIndex('idx_uf', 'uf', { unique: false });

                // certames
                const certames = recriarStore('certames');
                certames.createIndex('idx_instituicaoId', 'instituicaoId', { unique: false });
                certames.createIndex('idx_ano', 'ano', { unique: false });
                certames.createIndex('idx_semestre', 'semestre', { unique: false });
                certames.createIndex('idx_inst_ano_sem', ['instituicaoId', 'ano', 'semestre'], { unique: true });

                // etapas
                const etapas = recriarStore('etapas');
                etapas.createIndex('idx_certameId', 'certameId', { unique: false });
                etapas.createIndex('idx_etapaPaiId', 'etapaPaiId', { unique: false });
                etapas.createIndex('idx_certame_pai', ['certameId', 'etapaPaiId'], { unique: false });

                // programas
                const programas = recriarStore('programas');
                programas.createIndex('idx_especialidade', 'especialidade', { unique: true });
                programas.createIndex('idx_preRequisitoId', 'preRequisitoId', { unique: false });
                programas.createIndex('idx_acessoDireto', 'acessoDireto', { unique: false });

                // certame_programas
                const certameProgramas = recriarStore('certame_programas');
                certameProgramas.createIndex('idx_certameId', 'certameId', { unique: false });
                certameProgramas.createIndex('idx_programaId', 'programaId', { unique: false });
                certameProgramas.createIndex('idx_certame_programa', ['certameId', 'programaId'], { unique: true });

                // votacoes
                const votacoes = recriarStore('votacoes');
                votacoes.createIndex('idx_status', 'status', { unique: false });
                votacoes.createIndex('idx_entidade', 'entidade', { unique: false });
                votacoes.createIndex('idx_uid', 'uid', { unique: true });
            };
        });
    }

    async transaction(storeNames, mode) {
        const db = await this.open();
        return db.transaction(storeNames, mode);
    }
}

export const db = new ResidenciaDB();
