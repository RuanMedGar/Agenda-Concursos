import { db } from './ResidenciaDB.js';

export const EtapasDAO = {
    async criar(dados) {
        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');
        const etapa = {
            ...dados,
            ordem: dados.ordem || 0,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(etapa);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['etapas'], 'readonly');
        const store = tx.objectStore('etapas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarFilhos(certameId, etapaPaiId) {
        const tx = await db.transaction(['etapas'], 'readonly');
        const store = tx.objectStore('etapas');
        const index = store.index('idx_certame_pai');
        return new Promise((resolve, reject) => {
            const range = IDBKeyRange.only([certameId, etapaPaiId]);
            const request = index.getAll(range);
            request.onsuccess = () => {
                const etapas = request.result;
                etapas.sort((a, b) => a.ordem - b.ordem);
                resolve(etapas);
            };
            request.onerror = () => reject(request.error);
        });
    },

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

    async buscarRaizes(certameId) {
        return this.buscarFilhos(certameId, null);
    },

    async montarArvore(certameId) {
        const todasEtapas = await this.buscarPorCertame(certameId);
        const mapa = new Map();
        const raizes = [];

        todasEtapas.forEach(etapa => {
            mapa.set(etapa.id, { ...etapa, filhos: [] });
        });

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

        raizes.forEach(raiz => this._ordenarFilhos(raiz));
        return raizes;
    },

    _ordenarFilhos(no) {
        no.filhos.sort((a, b) => a.ordem - b.ordem);
        no.filhos.forEach(filho => this._ordenarFilhos(filho));
    },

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
                    updatedAt: new Date()
                };
                const putRequest = store.put(atualizada);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    },

    async deletar(id) {
        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    },

    async buscarDescendentes(etapaId, certameId) {
        const todas = await this.buscarPorCertame(certameId);
        const descendentes = [];
        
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
