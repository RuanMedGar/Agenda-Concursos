/**
 * @file formatters.js
 * @description Colecao de funcoes utilitarias para formatacao de dados.
 * Transforma valores brutos (datas, moedas, IDs) em representacoes textuais 
 * amigaveis para exibiçao na interface do usuario.
 */

/**
 * Formata a exibição de um semestre letivo.
 * @param {number|string} ano - O ano de referencia.
 * @param {number|string} semestre - O semestre (1 ou 2).
 * @returns {string} Ex: "1º Semestre de 2024".
 */
export function formatarSemestre(ano, semestre) {
    return `${semestre === 1 ? '1º' : '2º'} Semestre de ${ano}`;
}

/**
 * Formata uma data para o padrao brasileiro (DD/MM/AAAA).
 * @param {string|Date} date - A data a ser formatada.
 * @returns {string} Data formatada ou barra (—) se for invalida.
 */
export function formatarData(date) {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR');
}

/**
 * Formata data e hora para o padrao brasileiro com separador textual.
 * @param {string|Date} date - Valor cronologico.
 * @returns {string} Ex: "22/02/2026 às 15:30".
 */
export function formatarDataHora(date) {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    const data = d.toLocaleDateString('pt-BR');
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${data} às ${hora}`;
}

/**
 * Formata valores numericos em Real Brasileiro (BRL).
 * @param {number} valor - Quantia monetaria.
 * @returns {string} Ex: "R$ 1.250,00".
 */
export function formatarMoeda(valor) {
    if (valor === null || valor === undefined || isNaN(valor)) return '—';
    return valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

/**
 * Calcula e formata o tempo decorrido desde uma data ate o momento atual.
 * @param {string|Date} date - Data passada.
 * @returns {string} Descricao relativa (ex: "há 5 minutos").
 */
export function formatarTempoRelativo(date) {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `há ${days} dia${days > 1 ? 's' : ''}`;
    if (hours > 0) return `há ${hours} hora${hours > 1 ? 's' : ''}`;
    if (minutes > 0) return `há ${minutes} minuto${minutes > 1 ? 's' : ''}`;
    return 'agora mesmo';
}

import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL } from './constants.js';

/**
 * Gera recursivamente uma string representando a linhagem de pre-requisitos de um programa.
 * @param {string} programaId - ID do programa inicial.
 * @param {Array<Object>} todosProgramas - Lista completa para busca.
 * @param {Set} visited - Controle de recursao para evitar loops infinitos.
 * @returns {string} Ex: "Clínica Médica → Cardiologia".
 */
export function formatarCadeiaPreRequisito(programaId, todosProgramas, visited = new Set()) {
    if (!programaId || visited.has(programaId)) return '';

    if (programaId === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;

    visited.add(programaId);

    const programa = todosProgramas.find(p => p.id == programaId);
    if (!programa) return '';

    const cadeia = [programa.especialidade];

    if (programa.tipo === 'area-atuacao' && programa.preRequisitosIds && programa.preRequisitosIds.length > 0) {
        // Para áreas de atuação com múltiplas portas de entrada
        const cadeiasPreReq = programa.preRequisitosIds.map(id => formatarCadeiaPreRequisito(id, todosProgramas, new Set(visited)));
        const preReqStr = `[${cadeiasPreReq.filter(c => c).join(' ou ')}]`;
        if (preReqStr !== '[]') cadeia.unshift(preReqStr);

    } else if (programa.preRequisitoId) {
        // Pré-requisito único da especialidade antiga ou padrão
        const preReqCadeia = formatarCadeiaPreRequisito(programa.preRequisitoId, todosProgramas, visited);
        if (preReqCadeia) {
            cadeia.unshift(preReqCadeia);
        }
    }

    return cadeia.join(' → ');
}

/**
 * Formata um valor generico baseado no seu tipo semantico.
 * Utilizado por componentes dinamicos de visualizacao de delta (DIF).
 * @param {any} valor - O dado bruto.
 * @param {string} tipo - A chave do campo (ex: 'dataInicio', 'acessoDireto').
 * @returns {string} Representacao textual formatada.
 */
export function formatarValor(valor, tipo) {
    if (valor === null || valor === undefined || valor === '') return '—';

    switch (tipo) {
        case 'dataInicio':
        case 'dataFim':
            return formatarData(valor);
        case 'dataHoraUnica':
            return formatarDataHora(valor);
        case 'preRequisitoId':
            return `Programa ID ${valor}`;
        case 'programaId':
            return `Programa ID ${valor}`;
        case 'certameId':
            return `Certame ID ${valor}`;
        case 'etapaPaiId':
            return `Etapa ID ${valor}`;
        case 'acessoDireto':
            return valor ? 'Sim' : 'Não';
        default:
            return String(valor);
    }
}

