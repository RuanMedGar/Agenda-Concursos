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
import { FireproofService } from '../services/FireproofService.js';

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
            votos: votacao.votos || [],
            createdAt: (votacao.createdAt instanceof Date ? votacao.createdAt.toISOString() : votacao.createdAt) || new Date().toISOString(),
            updatedAt: (votacao.updatedAt instanceof Date ? votacao.updatedAt.toISOString() : votacao.updatedAt) || new Date().toISOString()
        };

        // Garante que as datas nos votos também sejam strings se por acaso passarem como Date
        if (doc.votos && Array.isArray(doc.votos)) {
            doc.votos = doc.votos.map(v => {
                const novoVoto = { ...v };
                if (v.data) {
                    novoVoto.data = v.data instanceof Date ? v.data.toISOString() : v.data;
                }
                return novoVoto;
            });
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
            return await FireproofService.get(id);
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
        return result.rows[0]?.doc;
    },

    /**
     * Lista todas as votacoes que possuem um determinado status.
     */
    async listarPorStatus(status) {
        const result = await FireproofService.query('status', { key: status });
        return result.rows.map(r => r.doc).filter(d => d.type === 'votacoes');
    },

    /**
     * Retorna todas as votacoes registradas.
     */
    async listarTodas() {
        const result = await FireproofService.query('type', { key: 'votacoes' });
        return result.rows.map(r => r.doc);
    },

    /**
     * Atualiza um registro de votacao.
     */
    async atualizar(votacao) {
        const res = await FireproofService.put({
            ...votacao,
            updatedAt: new Date().toISOString()
        });
        return res.id;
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

        // Regras de Retenção (Tombstone Ativo):
        // Mantemos um rastro longo (180 dias / 6 meses) para todos os estados terminais
        // para garantir a convergência P2P e evitar "Zombie Records".
        const limiteTombstone = new Date(agora);
        limiteTombstone.setMonth(agora.getMonth() - 6);

        let count = 0;
        for (const v of todas) {
            const dataRef = new Date(v.updatedAt || v.createdAt);
            let deveTombstonar = false;

            if (v.status === 'expirada' || v.status === 'rejeitada' || v.status === 'cancelada' || v.status === 'aprovada') {
                const dataBase = v.status === 'expirada' ? new Date(v.expiresAt) : dataRef;
                deveTombstonar = dataBase < limiteTombstone;
            }

            if (deveTombstonar) {
                // O FireproofService.del agora realiza o Soft Delete (Tombstone)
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

