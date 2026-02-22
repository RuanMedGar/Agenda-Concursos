/**
 * @file validators.js
 * @description Conjunto de funcoes para validacao de regras de negocio e integridade de dados.
 * Inclui verificacoes de ciclos em grafos de pre-requisitos e validacao de formatos (URLs).
 */

/**
 * Verifica se a adicao de um pre-requisito a um programa criaria uma dependencia circular.
 * Essencial para evitar loops infinitos em algoritmos de busca e formatacao de cadeias.
 * 
 * @param {string} programaId - ID do programa que esta sendo editado.
 * @param {string} candidatoPreReqId - ID do programa que se deseja definir como pre-requisito.
 * @param {Array<Object>} todosProgramas - Lista global de programas para percurso.
 * @returns {boolean} True se houver ciclo (invalido), False caso contrario (valido).
 */
export function verificarCiclo(programaId, candidatoPreReqId, todosProgramas) {
    if (!candidatoPreReqId) return false;

    // Suporte para múltiplos pre-requisitos ou único
    const candidatos = Array.isArray(candidatoPreReqId) ? candidatoPreReqId : [candidatoPreReqId];

    for (const candidatoId of candidatos) {
        if (!candidatoId) continue;
        // Auto-referencia eh um ciclo imediato
        if (programaId == candidatoId) return true;

        const visited = new Set();
        let queue = [candidatoId];

        /**
         * Algoritmo de percurso em largura (BFS).
         * Sobe a arvore de dependencias do pre-requisito
         */
        while (queue.length > 0) {
            const currentId = queue.shift();

            // Se encontrarmos o proprio programaId na subida, detectamos o ciclo
            if (currentId == programaId) return true;

            // Protecao contra ciclos pre-existentes ou inconsistencias
            if (visited.has(currentId)) continue;
            visited.add(currentId);

            // Busca o objeto do programa para encontrar o proximo elo da corrente
            const programa = todosProgramas.find(p => p.id == currentId);
            if (!programa) continue;

            if (programa.preRequisitosIds && programa.preRequisitosIds.length > 0) {
                queue.push(...programa.preRequisitosIds);
            } else if (programa.preRequisitoId) {
                queue.push(programa.preRequisitoId);
            }
        }
    }

    return false;
}

/**
 * Valida se uma string eh uma URL formalmente correta.
 * @param {string} string - Texto a ser verificado.
 * @returns {boolean} True se for valida ou vazia, False caso contrario.
 */
export function isValidURL(string) {
    // Strings vazias sao consideradas validas (campo opcional)
    if (!string) return true;

    try {
        // Usa o construtor nativo URL do navegador como validador rigoroso
        new URL(string);
        return true;
    } catch (_) {
        // Se o construtor disparar erro, a URL eh malformada
        return false;
    }
}

