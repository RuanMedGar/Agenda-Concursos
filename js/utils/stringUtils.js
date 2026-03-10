/**
 * @file stringUtils.js
 * @description utilitários para manipulação de strings, incluindo algoritmos de fonética e similaridade.
 */

/**
 * Retorna o código Soundex de uma string (adaptado para o português).
 * Simplificado para focar em consoantes principais.
 * @param {string} s 
 * @returns {string}
 */
export function soundex(s) {
    if (!s) return "";
    let a = s.toLowerCase().split("");
    let first = a.shift();
    let codes = {
        a: "", e: "", i: "", o: "", u: "", y: "", h: "", w: "",
        b: 1, f: 1, p: 1, v: 1,
        c: 2, g: 2, j: 2, k: 2, q: 2, s: 2, x: 2, z: 2,
        d: 3, t: 3,
        l: 4,
        m: 5, n: 5,
        r: 6
    };

    let r = [first.toUpperCase()];
    let last = codes[first];

    for (let char of a) {
        let code = codes[char];
        if (code === undefined) continue;
        if (code !== "" && code !== last) {
            r.push(code);
        }
        last = code;
    }

    return (r.join("") + "000").slice(0, 4);
}

/**
 * Normaliza uma string para comparação (remove acentos, espaços extras, etc).
 * @param {string} str 
 * @returns {string}
 */
export function normalizarString(str) {
    if (!str) return "";
    return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Remove acentos
        .replace(/[^a-z0-9]/g, " ")     // Mantém apenas alfanuméricos
        .replace(/\s+/g, " ")           // Consolida espaços
        .trim();
}

/**
 * Calcula a distância de Levenshtein entre duas strings.
 * @param {string} a 
 * @param {string} b 
 * @returns {number}
 */
export function levenshtein(a, b) {
    const matrix = [];
    for (let i = 0; i <= b.length; matrix[i] = [i++]);
    for (let j = 0; j <= a.length; matrix[0][j] = j++);

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
                );
            }
        }
    }
    return matrix[b.length][a.length];
}

/**
 * Retorna um score de similaridade entre 0 e 1.
 * @param {string} s1 
 * @param {string} s2 
 * @returns {number}
 */
export function similaridade(s1, s2) {
    const n1 = normalizarString(s1);
    const n2 = normalizarString(s2);
    if (n1 === n2) return 1;
    const dist = levenshtein(n1, n2);
    const maxLen = Math.max(n1.length, n2.length);
    return 1 - (dist / maxLen);
}
