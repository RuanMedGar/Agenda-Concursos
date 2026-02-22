import { db } from './ResidenciaDB.js';

export const CertameProgramasDAO = {
    async criar(dados) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        const certamePrograma = {
            ...dados,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(certamePrograma);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorCertame(certameId) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        const index = store.index('idx_certameId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(certameId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorPrograma(programaId) {
        const tx = await db.transaction(['certame_programas'], 'readonly');
        const store = tx.objectStore('certame_programas');
        const index = store.index('idx_programaId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(programaId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarOferta(certameId, programaId) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas.find(o => o.programaId === programaId);
    },

    async calcularTotalVagas(certameId) {
        const ofertas = await this.buscarPorCertame(certameId);
        return ofertas
            .filter(o => o.vagas !== null && o.vagas !== undefined)
            .reduce((sum, o) => sum + o.vagas, 0);
    },

    async atualizar(id, dados) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const certamePrograma = getRequest.result;
                if (!certamePrograma) {
                    reject(new Error('Registro não encontrado'));
                    return;
                }
                const atualizado = {
                    ...certamePrograma,
                    ...dados,
                    updatedAt: new Date()
                };
                const putRequest = store.put(atualizado);
                putRequest.onsuccess = () => resolve(putRequest.result);
                putRequest.onerror = () => reject(putRequest.error);
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    },

    async deletar(id) {
        const tx = await db.transaction(['certame_programas'], 'readwrite');
        const store = tx.objectStore('certame_programas');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};
