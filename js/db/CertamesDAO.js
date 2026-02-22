import { db } from './ResidenciaDB.js';

export const CertamesDAO = {
    async criar(dados) {
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        const certame = {
            ...dados,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        return new Promise((resolve, reject) => {
            const request = store.add(certame);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarTodos() {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => {
                const certames = request.result;
                certames.sort((a, b) => {
                    if (b.ano !== a.ano) return b.ano - a.ano;
                    return b.semestre - a.semestre;
                });
                resolve(certames);
            };
            request.onerror = () => reject(request.error);
        });
    },

    async listarPorInstituicao(instituicaoId) {
        const tx = await db.transaction(['certames'], 'readonly');
        const store = tx.objectStore('certames');
        const index = store.index('idx_instituicaoId');
        return new Promise((resolve, reject) => {
            const request = index.getAll(instituicaoId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async atualizar(id, dados) {
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = async () => {
                const certame = getRequest.result;
                if (!certame) {
                    reject(new Error('Certame não encontrado'));
                    return;
                }
                const atualizado = {
                    ...certame,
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
        const tx = await db.transaction(['certames'], 'readwrite');
        const store = tx.objectStore('certames');
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
};
