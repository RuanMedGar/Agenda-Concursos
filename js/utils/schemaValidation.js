/**
 * @file schemaValidation.js
 * @description Funções puras para validação de estrutura de dados (Schema) 
 * dos objetos que trafegam na rede P2P e são persistidos no banco.
 */

export const SchemaValidation = {
    /**
     * Valida se um objeto possui as propriedades obrigatórias.
     * @param {Object} obj - Objeto a ser validado.
     * @param {string[]} required - Lista de campos obrigatórios.
     * @returns {boolean}
     */
    hasRequired(obj, required) {
        if (!obj || typeof obj !== 'object') return false;
        return required.every(field => {
            const value = obj[field];
            return value !== undefined && value !== null && value !== '';
        });
    },

    /**
     * Valida uma Instituição.
     */
    isValidInstituicao(obj) {
        const required = ['nome', 'sigla', 'uf'];
        // hasRequired já garante que os campos existem e não são vazios —
        // só então acessamos .length para evitar TypeError que engole a rejeição no catch do IntegridadeService.
        if (!this.hasRequired(obj, required)) return false;
        if (obj.sigla.length < 2) return false;
        if (obj.uf.length !== 2) return false;
        return true;
    },

    /**
     * Valida um Programa.
     */
    isValidPrograma(obj) {
        const required = ['especialidade'];
        if (!this.hasRequired(obj, required)) return false;
        return true;
    },

    /**
     * Valida um Certame (Edital).
     */
    isValidCertame(obj) {
        // Migração Automática: se for dado legado, converte para o novo formato de array
        if (obj.instituicaoId && (!obj.instituicoesIds || !Array.isArray(obj.instituicoesIds))) {
            obj.instituicoesIds = [obj.instituicaoId];
            if (obj.isUnificado === undefined) obj.isUnificado = false;
        }

        const required = ['ano', 'semestre', 'instituicoesIds'];
        if (!this.hasRequired(obj, required)) return false;

        const ano = parseInt(obj.ano);
        if (isNaN(ano) || ano < 2020 || ano > 2100) return false;
        return true;
    },

    /**
     * Valida uma Vaga (Oferta de Programa em um Certame).
     */
    isValidVaga(obj) {
        const required = ['certameId', 'programaId', 'instituicaoId'];
        if (!this.hasRequired(obj, required)) return false;
        return true;
    },

    /**
     * Valida uma Etapa de Cronograma.
     */
    isValidEtapa(obj) {
        const required = ['certameId', 'titulo', 'dataInicio'];
        if (!this.hasRequired(obj, required)) return false;
        return true;
    },

    /**
     * Valida uma Proposta de Votação (P2P).
     */
    isValidProposal(obj) {
        const required = ['uid', 'entidade', 'operacao', 'dadosNovos', 'criadoPor'];
        if (!this.hasRequired(obj, required)) return false;

        const validEntidades = ['instituicoes', 'programas', 'certames', 'etapas', 'vagas'];
        if (!validEntidades.includes(obj.entidade)) return false;

        const validOperacoes = ['criar', 'editar', 'deletar', 'batch_criar'];
        if (!validOperacoes.includes(obj.operacao)) return false;

        return true;
    },

    /**
     * Valida um Voto (P2P).
     */
    isValidVote(obj) {
        const required = ['uid', 'usuarioId', 'voto'];
        if (!this.hasRequired(obj, required)) return false;

        const validEscolhas = ['sim', 'nao'];
        if (!validEscolhas.includes(obj.voto)) return false;

        return true;
    }
};
