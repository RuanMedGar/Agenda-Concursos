/**
 * @file IntegridadeService.js
 * @description Servico central para verificacao de integridade referencial 
 * antes de operacoes destrutivas (delecao) no sistema P2P.
 */

import { InstituicoesDAO } from './daos/InstituicoesDAO.js';
import { CertamesDAO } from './daos/CertamesDAO.js';
import { EtapasDAO } from './daos/EtapasDAO.js';
import { ProgramasDAO } from './daos/ProgramasDAO.js';
import { CertameProgramasDAO } from './daos/CertameProgramasDAO.js';
import { PerfisDAO } from './daos/PerfisDAO.js';

export const IntegridadeService = {
    /**
     * Verifica se uma entidade pode ser deletada ou se a operacao deve ser bloqueada.
     * @param {string} entidade - Nome da entidade ('instituicoes', 'programas', 'certames', etc).
     * @param {string} id - ID da entidade.
     * @returns {Promise<{pode: boolean, motivo?: string, dependentes?: Array}>}
     */
    async checarIntegridadeDelecao(entidade, id) {
        console.log(`[IntegridadeService] Verificando integridade para: ${entidade} (${id})`);

        try {
            switch (entidade) {
                case 'instituicoes':
                    return await this._checarInstituicao(id);
                case 'programas':
                    return await this._checarPrograma(id);
                case 'perfis':
                    return await this._checarPerfil(id);
                case 'certames':
                    return { pode: true, acao: 'cascata' }; // Certames deletam etapas e vagas em cascata
                case 'etapas':
                    return { pode: true, acao: 'cascata' }; // Etapas deletam subetapas em cascata
                default:
                    return { pode: true };
            }
        } catch (error) {
            console.error(`[IntegridadeService] Erro na verificação:`, error);
            // Em caso de erro técnico, permitimos a operação por segurança (para não travar o app),
            // mas logamos o erro.
            return { pode: true };
        }
    },

    /**
     * BLOQUEIA se houver certames vinculados.
     */
    async _checarInstituicao(id) {
        const certames = await CertamesDAO.listarPorInstituicao(id);
        if (certames.length > 0) {
            return {
                pode: false,
                motivo: 'Não é possível excluir a instituição pois ela possui certames (editais) vinculados.',
                dependentes: certames.map(c => `${c.ano}.${c.semestre}`)
            };
        }
        return { pode: true };
    },

    /**
     * BLOQUEIA se for pré-requisito de outro ou se estiver em uso em vagas de editais.
     */
    async _checarPrograma(id) {
        // 1. Verificar dependentes (pré-requisito)
        const dependentes = await ProgramasDAO.buscarDependentes(id);
        if (dependentes.length > 0) {
            return {
                pode: false,
                motivo: 'Este programa é pré-requisito para outras especialidades cadastradas.',
                dependentes: dependentes.map(p => p.especialidade)
            };
        }

        // 2. Verificar se está sendo ofertado em algum edital
        const emUso = await CertameProgramasDAO.buscarPorPrograma(id);
        if (emUso.length > 0) {
            const certamesIds = [...new Set(emUso.map(o => o.certameId))];
            const certames = await Promise.all(certamesIds.map(cid => CertamesDAO.buscarPorId(cid)));

            return {
                pode: false,
                motivo: 'Este programa está sendo ofertado em editais ativos/históricos.',
                dependentes: certames.filter(c => c).map(c => `Certame ${c.ano}.${c.semestre}`)
            };
        }
        return { pode: true };
    },

    /**
     * BLOQUEIA se houver vagas alocadas ou etapas específicas para este perfil no certame.
     */
    async _checarPerfil(id) {
        const perfil = await PerfisDAO.buscarPorId(id);
        if (!perfil) return { pode: true };

        const certameId = perfil.certameId;
        const nomePerfil = perfil.nome;

        // 1. Verificar Vagas (Ofertas)
        const ofertas = await CertameProgramasDAO.buscarPorCertame(certameId);
        const emUsoVagas = ofertas.some(o =>
            o.distribuicaoVagas &&
            o.distribuicaoVagas[id] > 0
        );

        if (emUsoVagas) {
            return {
                pode: false,
                motivo: 'Existem vagas reservadas para este perfil em programas deste certame.'
            };
        }

        // 2. Verificar Etapas do Cronograma
        const etapas = await EtapasDAO.buscarPorCertame(certameId);
        const emUsoEtapas = etapas.some(e => {
            if (!e.perfil) return false;
            if (Array.isArray(e.perfil)) return e.perfil.includes(nomePerfil);
            return e.perfil === nomePerfil;
        });

        if (emUsoEtapas) {
            return {
                pode: false,
                motivo: 'Existem etapas no cronograma vinculadas especificamente a este perfil.'
            };
        }

        return { pode: true };
    }
};
