import { db } from './ResidenciaDB.js';

export const VotacoesDAO = {
    async criar(votacao) {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.add(votacao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorId(id) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async buscarPorUid(uid) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_uid');
        return new Promise((resolve, reject) => {
            const request = index.get(uid);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarPorStatus(status) {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_status');
        return new Promise((resolve, reject) => {
            const request = index.getAll(status);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async listarTodas() {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async atualizar(votacao) {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        return new Promise((resolve, reject) => {
            const request = store.put(votacao);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async expirarVencidas() {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');
        const now = new Date();

        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = async () => {
                const votacoes = request.result;
                const vencidas = votacoes.filter(v =>
                    v.status === 'pendente' && new Date(v.expiresAt) < now
                );

                for (const votacao of vencidas) {
                    votacao.status = 'expirada';
                    votacao.updatedAt = new Date();
                    await new Promise((res, rej) => {
                        const updateReq = store.put(votacao);
                        updateReq.onsuccess = res;
                        updateReq.onerror = rej;
                    });
                }
                resolve(vencidas.length);
            };
            request.onerror = () => reject(request.error);
        });
    },

    async contarPendentes() {
        const tx = await db.transaction(['votacoes'], 'readonly');
        const store = tx.objectStore('votacoes');
        const index = store.index('idx_status');
        return new Promise((resolve, reject) => {
            const request = index.count('pendente');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    async limparAntigas() {
        const tx = await db.transaction(['votacoes'], 'readwrite');
        const store = tx.objectStore('votacoes');

        const agora = new Date();
        const limiteExpiradas = new Date(agora);
        limiteExpiradas.setDate(agora.getDate() - 7); // 7 dias para expiradas

        const limiteConcluidas = new Date(agora);
        limiteConcluidas.setMonth(agora.getMonth() - 1); // 1 mês para decididas

        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = async () => {
                const votacoes = request.result;
                const paraExcluir = votacoes.filter(v => {
                    const dataRef = new Date(v.updatedAt || v.createdAt);

                    if (v.status === 'expirada') {
                        return new Date(v.expiresAt) < limiteExpiradas;
                    }

                    if (v.status === 'aprovada' || v.status === 'rejeitada') {
                        return dataRef < limiteConcluidas;
                    }

                    return false;
                });

                for (const v of paraExcluir) {
                    await new Promise((res, rej) => {
                        const delReq = store.delete(v.id);
                        delReq.onsuccess = res;
                        delReq.onerror = rej;
                    });
                }

                if (paraExcluir.length > 0) {
                    console.log(`🧹 Manutenção de Banco: ${paraExcluir.length} registros antigos removidos.`);
                }
                resolve(paraExcluir.length);
            };
            request.onerror = () => reject(request.error);
        });
    }
};
