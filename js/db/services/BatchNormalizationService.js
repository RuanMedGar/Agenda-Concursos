/**
 * @file BatchNormalizationService.js
 * @description Serviço para normalização e auto-correção de dados extraídos via IA.
 */

import { InstituicoesDAO } from '../daos/InstituicoesDAO.js';
import { ProgramasDAO } from '../daos/ProgramasDAO.js';
import { similaridade, normalizarString, soundex } from '../../utils/stringUtils.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL } from '../../utils/constants.js';

export class BatchNormalizationService {
    /**
     * Tenta normalizar automaticamente os nomes de programas e instituições
     * baseando-se no que já existe no banco de dados.
     * @param {Object} parsedData 
     * @returns {Promise<{parsedData: Object, correctionsCount: number, allProgramas: Array, allInstituicoes: Array}>}
     */
    static async autoCorrectData(parsedData) {
        if (!parsedData) return { parsedData, correctionsCount: 0 };

        const existingProgramas = await ProgramasDAO.listarTodos();
        const existingInstituicoes = await InstituicoesDAO.listarTodas();

        let correctionsCount = 0;

        // 1. Normalização de Programas
        const programMap = new Map(); // Para rastrear trocas de nomes original -> novo

        if (parsedData.programas) {
            for (let p of parsedData.programas) {
                const originalName = p.nome;
                let matches = [];

                const normOrig = normalizarString(originalName);
                const soundexOrig = soundex(normOrig.substring(0, 10));

                for (let existing of existingProgramas) {
                    const normExist = normalizarString(existing.especialidade);

                    if (normOrig === normExist) {
                        matches.push({ score: 1.0, data: existing });
                        continue;
                    }

                    // Se um contém o outro, damos um score alto mas não absoluto
                    if (normOrig.includes(normExist) || normExist.includes(normOrig)) {
                        matches.push({ score: 0.92, data: existing });
                        continue;
                    }

                    let sim = similaridade(originalName, existing.especialidade);
                    if (soundexOrig === soundex(normExist.substring(0, 10))) {
                        sim = Math.max(sim, 0.86);
                    }

                    if (sim >= 0.85) {
                        matches.push({ score: sim, data: existing });
                    }
                }

                matches.sort((a, b) => b.score - a.score);

                if (matches.length > 0) {
                    const topScore = matches[0].score;
                    const topMatches = matches.filter(m => m.score === topScore);

                    if (topScore === 1.0) {
                        // Match perfeito, apenas vinculamos
                        p.matchedId = topMatches[0].data.id;
                        p.tipo = topMatches[0].data.tipo || (topMatches[0].data.acessoDireto ? 'acesso-direto' : 'pre-requisito');
                    } else if (topMatches.length === 1 && topScore >= 0.95) {
                        // Match muito forte, podemos sugerir troca automática
                        let bestMatch = topMatches[0].data;
                        if (p.nome !== bestMatch.especialidade) {
                            programMap.set(p.nome, bestMatch.especialidade);
                            p.nome = bestMatch.especialidade;
                            correctionsCount++;
                        }
                        p.matchedId = bestMatch.id;
                        p.tipo = bestMatch.tipo || (bestMatch.acessoDireto ? 'acesso-direto' : 'pre-requisito');
                    } else {
                        // Ambiguidade ou match fraco, mantém original e sugere
                        p.suggestions = topMatches.map(m => m.data);
                    }
                }

                if (p.preRequisito && normalizarString(p.preRequisito).includes(normalizarString(QUALQUER_ESPECIALIDADE_LABEL))) {
                    p.preRequisitosIds = [QUALQUER_ESPECIALIDADE_ID];
                }
            }
        }

        // 2. Sincronização de Nomes entre Vagas e Programas
        if (parsedData.vagas && parsedData.programas) {
            for (let v of parsedData.vagas) {
                // Primeiro tenta via mapa de trocas automáticas
                if (programMap.has(v.programa)) {
                    v.programa = programMap.get(v.programa);
                    continue;
                }

                // Senão busca por similaridade atualizada
                const progMatch = parsedData.programas.find(p =>
                    normalizarString(p.nome) === normalizarString(v.programa) ||
                    similaridade(p.nome, v.programa) > 0.9
                );

                if (progMatch && v.programa !== progMatch.nome) {
                    v.programa = progMatch.nome;
                    correctionsCount++;
                }
                if (v.perfil) v.perfil = v.perfil.trim();
            }
        }

        // 3. Normalização de Instituições (Única ou Múltiplas)
        // Se a IA retornar o formato de Instituição Única, convertemos para o array padrão de processamento
        if (parsedData.instituicao && !parsedData.instituicoes) {
            parsedData.instituicoes = [parsedData.instituicao];
            delete parsedData.instituicao;
        }

        if (parsedData.instituicoes) {
            for (let inst of parsedData.instituicoes) {
                let matches = [];

                for (let existing of existingInstituicoes) {
                    if (inst.sigla && existing.sigla && inst.sigla.toUpperCase() === existing.sigla.toUpperCase()) {
                        matches.push({ score: 1.0, data: existing });
                        continue;
                    }

                    const sim = similaridade(inst.nome, existing.nome);
                    if (sim >= 0.85) {
                        matches.push({ score: sim, data: existing });
                    }
                }

                matches.sort((a, b) => b.score - a.score);

                if (matches.length > 0) {
                    const topScore = matches[0].score;
                    const topMatches = matches.filter(m => m.score === topScore);

                    if (topMatches.length === 1 || topScore === 1.0) {
                        let bestMatch = topMatches[0].data;
                        if (inst.nome !== bestMatch.nome) {
                            inst.nome = bestMatch.nome;
                            inst.sigla = bestMatch.sigla;
                            correctionsCount++;
                        }
                        inst.id = bestMatch.id;
                        inst.matchedId = bestMatch.id;
                        inst.isNovo = false;
                    } else {
                        inst.suggestions = topMatches.map(m => m.data);
                    }
                }
            }
        }

        return {
            parsedData,
            correctionsCount,
            allProgramas: existingProgramas,
            allInstituicoes: existingInstituicoes
        };
    }

    /**
     * Aplica uma correção específica baseada no código do erro.
     * @param {string} code 
     * @param {Object} context 
     * @param {Object} parsedData
     * @returns {boolean} True se a correção foi aplicada.
     */
    static applyQuickFix(code, context, parsedData) {
        let changed = false;

        switch (code) {
            case 'DATE_ORDER_ERROR':
                const item = parsedData.cronograma[context.index];
                if (item) {
                    const temp = item.dataInicio;
                    item.dataInicio = item.dataFim;
                    item.dataFim = temp;
                    changed = true;
                }
                break;

            case 'VAGA_PROGRAMA_MISMATCH':
                // O tratamento é feito interativamente na BatchImportPage
                return false;
        }

        return changed;
    }
}
