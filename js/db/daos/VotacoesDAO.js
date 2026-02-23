/**
 * @file VotacoesDAO.js
 * @description Data Access Object (DAO) para a entidade 'votacoes'.
 * Este modulo encapsula todas as operacoes de leitura e escrita no Object Store 'votacoes'
 * do IndexedDB. Ele gerencia o ciclo de vida dos metadados de votacao, incluindo
 * expiracao e manutencao periodica.
 */

/**
 * @namespace VotacoesDAO
 * @description Fornece metodos para persistencia e consulta de votacoes usando Fireproof.
 */
import { FireproofService } from '../FireproofService.js';

/**
 * @namespace VotacoesDAO
 * @description Fornece metodos para persistencia e consulta de votacoes usando Fireproof.
 */
export const VotacoesDAO = {
    /**
     * Adiciona uma nova proposta de votacao.
     * @async
     * @param {Object} votacao - Objeto completo da votacao.
     * @returns {Promise<string>} O ID do registro inserido.
     */
    async criar(votacao) {
        const doc = {
            ...votacao,
            type: 'votacoes',
            createdAt: (votacao.createdAt instanceof Date ? votacao.createdAt.toISOString() : votacao.createdAt) || new Date().toISOString(),
            updatedAt: (votacao.updatedAt instanceof Date ? votacao.updatedAt.toISOString() : votacao.updatedAt) || new Date().toISOString()
        };

        // Garante que as datas nos votos também sejam strings se por acaso passarem como Date
        if (doc.votos && Array.isArray(doc.votos)) {
            doc.votos = doc.votos.map(v => ({
                ...v,
                data: v.data instanceof Date ? v.data.toISOString() : v.data
            }));
        }

        // Garante que expiresAt seja string
        if (doc.expiresAt instanceof Date) {
            doc.expiresAt = doc.expiresAt.toISOString();
        }
        const res = await FireproofService.put(doc);
        return res.id;
    },

    /**
     * Busca uma votacao pelo seu ID interno.
     */
    async buscarPorId(id) {
        try {
            const doc = await FireproofService.get(id);
            if (doc && !doc.id) doc.id = doc._id;
            return doc;
        } catch (e) {
            return undefined;
        }
    },

    /**
     * Busca uma votacao pelo seu UID (rede P2P).
     */
    async buscarPorUid(uid) {
        if (!uid) return null;
        const result = await FireproofService.query('uid', { key: uid });
        const doc = result.rows[0]?.doc;
        if (doc && !doc.id) doc.id = doc._id;
        return doc;
    },

    /**
     * Lista todas as votacoes que possuem um determinado status.
     */
    async listarPorStatus(status) {
        const result = await FireproofService.query('status', { key: status });
        return result.rows.map(r => {
            const doc = r.doc;
            if (!doc.id) doc.id = doc._id;
            return doc;
        }).filter(d => d.type === 'votacoes');
    },

    /**
     * Retorna todas as votacoes registradas.
     */
    async listarTodas() {
        const result = await FireproofService.query('type', { key: 'votacoes' });
        return result.rows.map(r => {
            const doc = r.doc;
            if (!doc.id) doc.id = doc._id;
            return doc;
        });
    },

    /**
     * Atualiza um registro de votacao.
     */
    async atualizar(votacao) {
        // Garante que o ID correto seja usado como chave primária
        const doc = { ...votacao };
        if (doc.id && !doc._id) doc._id = doc.id;

        const res = await FireproofService.put({
            ...doc,
            updatedAt: new Date().toISOString()
        });
        return res.id;
    },

    /**
     * Marca como 'expirada' aquelas que ultrapassaram a data limite.
     */
    async expirarVencidas() {
        const pendentes = await this.listarPorStatus('pendente');
        const now = new Date();
        let count = 0;

        for (const v of pendentes) {
            if (new Date(v.expiresAt) < now) {
                await this.atualizar({ ...v, status: 'expirada' });
                count++;
            }
        }
        return count;
    },

    /**
     * Conta quantas votacoes estao 'pendente'.
     */
    async contarPendentes() {
        const pendentes = await this.listarPorStatus('pendente');
        return pendentes.length;
    },

    /**
     * Realiza a faxina (garbage collection) de registros antigos.
     */
    async limparAntigas() {
        const todas = await this.listarTodas();
        const agora = new Date();
        const limiteExpiradas = new Date(agora);
        limiteExpiradas.setDate(agora.getDate() - 7);

        const limiteConcluidas = new Date(agora);
        limiteConcluidas.setMonth(agora.getMonth() - 1);

        let count = 0;
        for (const v of todas) {
            const dataRef = new Date(v.updatedAt || v.createdAt);
            let deveExcluir = false;

            if (v.status === 'expirada') {
                deveExcluir = new Date(v.expiresAt) < limiteExpiradas;
            } else if (v.status === 'aprovada' || v.status === 'rejeitada') {
                deveExcluir = dataRef < limiteConcluidas;
            }

            if (deveExcluir) {
                await FireproofService.del(v._id || v.id);
                count++;
            }
        }

        if (count > 0) {
            console.log(`🧹 Manutenção de Banco: ${count} registros antigos removidos.`);
        }
        return count;
    }
};

