export function verificarCiclo(programaId, candidatoPreReqId, todosProgramas) {
    if (!candidatoPreReqId) return false;
    if (programaId === candidatoPreReqId) return true;
    
    const visited = new Set();
    let currentId = candidatoPreReqId;
    
    while (currentId) {
        if (currentId === programaId) return true;
        if (visited.has(currentId)) return false;
        visited.add(currentId);
        
        const programa = todosProgramas.find(p => p.id === currentId);
        if (!programa) break;
        currentId = programa.preRequisitoId;
    }
    
    return false;
}

export function isValidURL(string) {
    if (!string) return true;
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}
