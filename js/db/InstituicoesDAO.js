import { db } from './ResidenciaDB.js';

export const InstituicoesDAO = {
    async criar(dados) {
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');
        const instituicao = {
            ...dados,
            sigla: dados.sigla ? dados.sigla.toUpperCase() : null,
            uf: dados.uf ? dados.uf.toUpperCase() : null,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(instituicao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorSigla(sigla) {
        if (!sigla) return null;
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        const index = store.index('idx_sigla');
        return new Promise((resolve, reject) => {
            const request = index.get(sigla.toUpperCase());
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarTodas() {
        const tx = await db.transaction(['instituicoes'], 'readonly');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async atualizar(id, dados) {
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const instituicao = getRequest.result;
                if (!instituicao) {
                    reject(new Error('Instituição não encontrada'));
                    return;
                }
                const atualizada = {
                    ...instituicao,
                    ...dados,
                    sigla: dados.sigla !== undefined ? (dados.sigla ? dados.sigla.toUpperCase() : null) : instituicao.sigla,
                    uf: dados.uf !== undefined ? (dados.uf ? dados.uf.toUpperCase() : null) : instituicao.uf,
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
        const tx = await db.transaction(['instituicoes'], 'readwrite');
        const store = tx.objectStore('instituicoes');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};
