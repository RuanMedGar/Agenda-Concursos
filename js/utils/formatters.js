export function formatarSemestre(ano, semestre) {
    return `${semestre === 1 ? '1º' : '2º'} Semestre de ${ano}`;
}

export function formatarData(date) {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('pt-BR');
}

export function formatarDataHora(date) {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).replace(',', ' às');
}

export function formatarMoeda(valor) {
    if (valor === null || valor === undefined || isNaN(valor)) return '—';
    return valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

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

export function formatarCadeiaPreRequisito(programaId, todosProgramas, visited = new Set()) {
    if (!programaId || visited.has(programaId)) return '';
    visited.add(programaId);
    
    const programa = todosProgramas.find(p => p.id === programaId);
    if (!programa) return '';
    
    const cadeia = [programa.especialidade];
    if (programa.preRequisitoId) {
        const preReqCadeia = formatarCadeiaPreRequisito(programa.preRequisitoId, todosProgramas, visited);
        if (preReqCadeia) {
            cadeia.unshift(preReqCadeia);
        }
    }
    return cadeia.join(' → ');
}

export function formatarValor(valor, tipo) {
    if (valor === null || valor === undefined || valor === '') return '—';
    
    switch(tipo) {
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
