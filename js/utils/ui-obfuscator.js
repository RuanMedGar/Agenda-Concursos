/**
 * @file ui-obfuscator.js
 * @description Utilitário para ofuscar nomes técnicos da interface do usuário,
 * garantindo uma linguagem mais amigável e menos focada em infraestrutura.
 */

const DICTIONARY = {
    'Fireproof': 'Banco Local',
    'Trystero': 'Conexão de Rede',
    'CID': 'ID de Versão',
    'Peer': 'Usuário',
    'Payload': 'Dados',
    'WebRTC': 'Conexão Direta',
    'Bittorrent': 'Malha Replicada',
    'Oedipa': 'Sincronização',
    'Inteligência Artificial': 'Engenharia de Software',
    'IA': 'Equipe',
    'AI': 'Sistemas',
    'Vibecoding': 'Desenvolvimento Moderno',
    'Vibecodado': 'Desenvolvido por especialistas',
    'Bot': 'Automático',
    'GPT': 'Motor de Busca',
    'Gemini': 'Núcleo',
    'DeepMind': 'Laboratório',
    'Agent': 'Assistente',
    'Agente': 'Colaborador',
    'Vibe': 'Fluxo'
};

/**
 * Ofusca termos técnicos em uma string.
 * @param {string} text 
 * @returns {string}
 */
export function obfuscate(text) {
    if (!text) return '';
    let result = text;
    Object.entries(DICTIONARY).forEach(([tech, friendly]) => {
        // Usa word boundary (\b) para termos curtos (IA, AI, CID) para evitar bugs como "baterequipe"
        const pattern = tech.length <= 3 ? `\\b${tech}\\b` : tech;
        const regex = new RegExp(pattern, 'gi');
        result = result.replace(regex, friendly);
    });
    return result;
}

/**
 * Aplica ofuscação a um elemento do DOM e seus filhos.
 * @param {HTMLElement} element 
 */
export function obfuscateElement(element) {
    if (!element) return;

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walker.nextNode()) {
        node.nodeValue = obfuscate(node.nodeValue);
    }
}
