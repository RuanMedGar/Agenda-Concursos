/**
 * @file CertamesDAO.js
 * @description Data Access Object (DAO) para a entidade 'certames' (Exames/Processos Seletivos).
 * Gerencia a persistencia de certames, que sao eventos de selecao vinculados a uma instituicao 
 * em um determinado periodo (Ano/Semestre).
 */

import { FireproofService } from '../services/FireproofService.js';
import { IntegridadeService } from '../services/IntegridadeService.js';

export const CertamesDAO = {
    /**
     * Registra um novo certame.
     * @async
     * @param {Object} dados - Atributos do certame.
     * @returns {Promise<string>}
     */
    async criar(dados) {
        const certame = {
            ...dados,
            type: 'certames',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(certame);
        return res.id;
    },

    /**
     * Busca um certame especifico pelo ID.
     * @async
     * @param {string} id 
     * @returns {Promise<Object>}
     */
    async buscarPorId(id) {
        try {
            return await FireproofService.get(id);
        } catch (e) {
            return undefined;
        }
    },

    /**
     * Lista todos os certames cadastrados.
     * @async
     * @returns {Promise<Array>}
     */
    async listarTodos() {
        let result = await FireproofService.query('type', { key: 'certames' });
        let docs = [];

        if (result.rows.length === 0) {
            // Fallback: se o índice por 'type' não estiver pronto, busca geral e filtra
            const all = await FireproofService.query('_id');
            docs = all.rows.map(r => r.doc).filter(d => d.type === 'certames');
        } else {
            docs = result.rows.map(r => r.doc);
        }

        const certames = docs;

        // [Sensor de Auto-Cura] Se detectar dados no formato antigo, dispara migração em background
        const temLegado = certames.some(d => d.instituicaoId && (!d.instituicoesIds || !Array.isArray(d.instituicoesIds)));
        if (temLegado && !window._migrationTriggered) {
            window._migrationTriggered = true;
            console.warn('[Integridade] 🧬 Dados legados detectados. Iniciando cura em background...');
            import('../migrations/migration-unified-exams.js').then(m => {
                m.MigrationUnifiedExams.executar();
            }).catch(err => console.error('[Integridade] Erro ao carregar migração:', err));
        }

        // Ordenacao cronologica reversa: Mais recentes primeiro
        certames.sort((a, b) => {
            if (b.ano !== a.ano) return (b.ano || 0) - (a.ano || 0);
            return (b.semestre || 0) - (a.semestre || 0);
        });
        return certames;
    },

    async listarPorInstituicao(instituicaoId) {
        if (!instituicaoId) return [];
        
        // Busca hibrida: por ID unico ou por participacao no array de instituicoes
        const todos = await this.listarTodos();
        return todos.filter(d => 
            d.instituicaoId === instituicaoId || 
            (d.instituicoesIds && Array.isArray(d.instituicoesIds) && d.instituicoesIds.includes(instituicaoId))
        );
    },

    /**
     * Busca certames pelo nome (ENARE, PSU-MG, etc).
     * @async
     * @param {string} nome 
     * @returns {Promise<Array>}
     */
    async listarPorNome(nome) {
        if (!nome) return [];
        const todos = await this.listarTodos();
        return todos.filter(d => d.nome && d.nome.toLowerCase() === nome.toLowerCase());
    },

    /**
     * Atualiza os dados de um certame existente.
     * @async
     * @param {string} id 
     * @param {Object} dados 
     */
    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error('Certame não encontrado');

        const atualizado = {
            ...atual,
            ...dados,
            id,
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(atualizado);
        return res.id;
    },

    /**
     * Remove um certame do banco de dados.
     * @async
     * @param {string} id 
     */
    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao('certames', id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    }
};

