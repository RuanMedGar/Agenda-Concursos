/**
 * @file SchemaValidatorService.js
 * @description Centraliza as regras de negócio e validações lógicas para importação de dados.
 */

export const SchemaValidatorService = {
    /**
     * Valida um objeto de lote (batch) completo.
     * @param {Object} data - O parsedData da importação.
     * @returns {Array} Lista de issues { type: 'error'|'warning', msg: string, field: string }
     */
    validateBatch(data) {
        const issues = [];
        if (!data) return [{ type: 'error', code: 'MISSING_DATA', msg: 'Dados ausentes para validação.' }];

        // 1. Instituição (Array)
        const insts = data.instituicoes || (data.instituicao ? [data.instituicao] : []);
        
        if (insts.length === 0) {
            issues.push({ type: 'error', code: 'MISSING_INSTITUTION', msg: 'Instituição promotora não identificada.' });
        } else {
            insts.forEach((inst, idx) => {
                const label = inst.nome || inst.name || inst.sigla || `Instituição #${idx + 1}`;
                if (!inst.nome && !inst.name) {
                    issues.push({ type: 'error', code: 'MISSING_INSTITUTION_NAME', msg: `Nome não identificado para: ${label}` });
                }
                if (!inst.id && !inst.isNovo) {
                    issues.push({ type: 'warning', code: 'INSTITUTION_NOT_BOUND', msg: `Vínculo pendente para: ${label}` });
                }
            });
        }

        // 2. Programas
        if (!data.programas || data.programas.length === 0) {
            issues.push({ type: 'error', code: 'EMPTY_PROGRAMS', msg: 'Nenhum programa/especialidade detectado no edital.' });
        } else {
            data.programas.forEach((p, i) => {
                if (!p.nome) issues.push({ type: 'error', code: 'PROGRAM_MISSING_NAME', msg: `Programa na linha ${i + 1} sem nome.` });
            });
        }

        // 3. Vagas
        if (!data.vagas || data.vagas.length === 0) {
            issues.push({ type: 'warning', code: 'EMPTY_VAGAS', msg: 'Quadro de vagas não identificado ou vazio.' });
        } else {
            const totalVagas = data.vagas.reduce((acc, v) => acc + (parseInt(v.quantidade) || 0), 0);
            if (totalVagas === 0) {
                issues.push({ type: 'warning', code: 'TOTAL_VAGAS_ZERO', msg: 'O somatório total de vagas é zero.' });
            }

            // Verifica se as vagas apontam para programas existentes no rascunho
            const nomesProgramas = new Set(data.programas?.map(p => p.nome.toLowerCase()));
            data.vagas.forEach((v, i) => {
                if (v.programa && !nomesProgramas.has(v.programa.toLowerCase())) {
                    issues.push({
                        type: 'warning',
                        code: 'VAGA_PROGRAMA_MISMATCH',
                        msg: `Vaga #${i + 1} refere-se ao programa "${v.programa}", que não consta na lista de programas.`,
                        data: { index: i, programa: v.programa }
                    });
                }
            });
        }

        // 4. Cronograma
        if (!data.cronograma || data.cronograma.length === 0) {
            issues.push({ type: 'error', code: 'EMPTY_CRONOGRAMA', msg: 'Cronograma de eventos ausente.' });
        } else {
            data.cronograma.forEach((c, i) => {
                if (!c.etapa) issues.push({ type: 'warning', code: 'CRONO_MISSING_TYPE', msg: `Etapa #${i + 1} sem título/tipo.` });

                if (c.dataInicio && c.dataFim) {
                    const d1 = new Date(c.dataInicio);
                    const d2 = new Date(c.dataFim);
                    if (d1 > d2) {
                        issues.push({
                            type: 'error',
                            code: 'DATE_ORDER_ERROR',
                            msg: `Inconsistência de datas em "${c.etapa}": Início (${c.dataInicio}) é posterior ao fim (${c.dataFim}).`,
                            data: { index: i }
                        });
                    }
                }
            });
        }

        return issues;
    }
};
