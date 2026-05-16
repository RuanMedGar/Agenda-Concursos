/**
 * @file ImportDraftTab.js
 * @description Componente para renderização da aba de rascunho da importação em lote.
 */

export const ImportDraftTab = {
    render(props) {
        const { parsedData, allInstituicoes, allProgramas } = props;
        if (!parsedData) return '<div class="empty-state">Nenhum dado processado.</div>';

        const data = parsedData;

        return `
            <div class="draft-container" style="display: flex; flex-direction: column; gap: 1.5rem; max-width: 100%; overflow-x: hidden;">
                <div class="card bg-surface" style="border-left: 4px solid var(--warning, #f59e0b);">
                    <div class="card-body">
                        <h3 style="margin-bottom: 0.25rem;"><i class="ph ph-magic-wand"></i> Revisão de Extração da IA</h3>
                        <p class="text-sm text-muted">Revise os dados antes de propor o cadastro em lote na rede. Os botões para avançar estão ao final da página.</p>
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h3>1. Instituições Participantes (${data.instituicoes?.length || 0})</h3>
                            <span class="badge ${data.isUnificado ? 'bg-primary' : 'bg-secondary'}" style="font-size: 0.7rem;">
                                ${data.isUnificado ? 'EDITAL UNIFICADO' : 'INSTITUIÇÃO ÚNICA'}
                            </span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 1rem;">
                            ${(data.instituicoes || []).map((inst, idx) => this.renderDraftInstituicao(inst, idx, allInstituicoes)).join('')}
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h3 style="margin-bottom: 0;">2. Programas e Vagas (${data.programas?.length || 0})</h3>
                            <button id="btn-add-prog" class="btn btn-sm btn-primary"><i class="ph ph-plus"></i> Adicionar Programa</button>
                        </div>
                        ${this.renderDraftProgramasEVagas(data.programas, data.vagas, allProgramas)}
                    </div>
                </div>


                <div class="card">
                    <div class="card-body">
                        <h3 style="margin-bottom: 1rem;">4. Cronograma (${data.cronograma?.length || 0})</h3>
                        ${this.renderDraftCronograma(data.cronograma)}
                    </div>
                </div>

                <div class="card" style="margin-top: 1rem; border-top: 2px solid var(--primary);">
                    <div class="card-body" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                        <button id="btn-back-input" class="btn btn-outline" style="display: flex; align-items: center; gap: 0.5rem; white-space: nowrap;">
                            <i class="ph ph-arrow-left"></i> Voltar para Edição RAW
                        </button>
                        ${(() => {
                const instsOk = (parsedData.instituicoes || []).every(inst => inst.id || inst.matchedId || inst.isNovo);
                const progsOk = (!parsedData.programas || parsedData.programas.length === 0) || parsedData.programas.every(p => p.matchedId || p.id);
                
                // Nova validação de discrepâncias (Módulo 7.2.1)
                const nomesProgramasSet = new Set((parsedData.programas || []).map(p => p.nome));
                const temVagasOrfas = (parsedData.vagas || []).some(v => !nomesProgramasSet.has(v.programa));

                const isV = instsOk && progsOk && !temVagasOrfas;
                
                let tooltipMsg = "";
                if (!instsOk) tooltipMsg = "Todas as instituições precisam ser vinculadas ou criadas.";
                else if (!progsOk) tooltipMsg = "Todos os programas precisam ser vinculados aos registros existentes.";
                else if (temVagasOrfas) tooltipMsg = "Existem vagas apontando para programas que não estão no rascunho. Corrija o destaque em vermelho acima.";

                return `
                            <div class="${isV ? 'alert alert-info' : 'alert alert-danger'}" style="margin-bottom: 0; font-size: 0.8rem; background: ${isV ? 'var(--surface)' : '#fef2f2'}; border: 1px solid ${isV ? 'var(--border)' : '#f87171'};">
                                <i class="${isV ? 'ph ph-info' : 'ph ph-warning-octagon'}" style="color: ${isV ? 'var(--primary)' : '#b91c1c'};"></i> 
                                ${isV ? 'Certifique-se de que todos os dados acima estão corretos.' : `<strong>Erro:</strong> ${tooltipMsg}`}
                            </div>
                            <div title="${tooltipMsg}" style="cursor: ${!isV ? 'not-allowed' : 'pointer'}">
                                <button id="btn-go-validation" class="btn ${isV ? 'btn-primary' : 'btn-outline'}" 
                                        style="display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 2rem; pointer-events: ${!isV ? 'none' : 'auto'}; opacity: ${!isV ? '0.5' : '1'};">
                                    Continuar para Validação <i class="ph ph-arrow-right"></i>
                                </button>
                            </div>
                            `;
            })()}
                    </div>
                </div>
            </div>
        `;
    },

    renderDraftInstituicao(inst, idx, allInstituicoes) {
        if (!inst) return '<p class="text-danger">Instituição não encontrada.</p>';

        const isOk = inst.id || inst.matchedId || inst.isNovo;
        let suggestionsHTML = '';
        if (inst.suggestions && inst.suggestions.length > 0) {
            suggestionsHTML = `
                <div class="mb-2" style="font-size: 0.75rem; color: var(--text-muted); background: #fffbeb; padding: 0.5rem; border-radius: 8px; border: 1px solid #fef3c7;">
                    <i class="ph ph-sparkle" style="color: #d97706;"></i> <strong>Dúvida na IA:</strong> Pode ser qualquer uma destas: 
                    ${inst.suggestions.map(s => `<span class="badge bg-white text-muted" style="border:1px solid #ddd; margin-left: 4px;">${s.nome} (${s.sigla})</span>`).join('')}
                </div>
            `;
        }

        const alerta = isOk ? `
                <div class="alert alert-success" style="margin-bottom: 0; background: rgba(16, 185, 129, 0.05); border: 1px dashed var(--success); padding: 0.75rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-bold ph-check-circle" style="color: var(--success); font-size: 1.1rem;"></i> 
                        <div style="flex: 1;">
                            <strong style="color: var(--success); font-size: 0.85rem;">Instituição Vinculada</strong>
                            <p class="text-xs mb-0" style="color: var(--text-muted); margin-top: 2px;">${inst.isNovo ? 'Esta instituição será cadastrada como nova na rede.' : 'Corresponde a um registro oficial no seu banco de dados.'}</p>
                        </div>
                        <button class="btn btn-ghost btn-sm text-primary btn-rebind-inst" data-idx="${idx}" style="font-size: 0.7rem;">Mudar</button>
                    </div>
                </div>
            ` : `
                <div class="alert alert-danger" style="margin-bottom: 0; background: #fef2f2; border: 1px dashed #ef4444; padding: 1rem;">
                    <i class="ph-bold ph-warning-octagon" style="font-size: 1.2rem; margin-bottom: 0.5rem; display: block; color: #b91c1c;"></i> 
                    <strong style="display: block; margin-bottom: 0.25rem; color: #b91c1c;">Vínculo Institucional Obrigatório</strong>
                    <p class="text-xs mb-3" style="color: #991b1b;">Não conseguimos identificar esta instituição no catálogo oficial. Você deve selecioná-la manualmente ou marcá-la como nova.</p>
                    
                    ${suggestionsHTML}
                    <div id="searchable-inst-container-${idx}" class="searchable-inst-container mb-3" data-idx="${idx}"></div>

                    <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #fecaca; padding-top: 0.75rem;">
                        <span class="text-xs" style="color: #991b1b;">Não encontrou no catálogo?</span>
                        <button class="btn btn-danger btn-sm btn-create-inst" data-idx="${idx}" style="font-size: 0.75rem; background: #dc2626; border-color: #dc2626;">Criar Nova Instituição</button>
                    </div>
                </div>
            `;

        return `
            <div style="background: var(--background); padding: 1.25rem; border-radius: 16px; border: 1px solid var(--border-color); box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                <div style="display: flex; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem;">
                    <div class="form-group" style="flex: 1; min-width: 200px;">
                        <label class="form-label text-xs uppercase font-bold text-muted">Nome Extraído pela IA</label>
                        <input type="text" class="form-control" value="${this._escapeHtml(inst.name || inst.nome || '')}" readonly style="background: #fcfcfc;">
                    </div>
                    <div class="form-group" style="width: 120px; flex-shrink: 0;">
                        <label class="form-label text-xs uppercase font-bold text-muted">Sigla</label>
                        <input type="text" class="form-control" value="${this._escapeHtml(inst.sigla || '')}" readonly style="background: #fcfcfc; text-align: center; font-weight: 700;">
                    </div>
                </div>
                ${alerta}
            </div>
        `;
    },

    renderDraftProgramasEVagas(programas, vagas, allProgramas) {
        if (!programas) programas = [];
        if (!vagas) vagas = [];

        const nomesProgramasSet = new Set(programas.map(p => p.nome));
        const vagasOrfas = vagas.map((v, vIdx) => ({ ...v, originalIndex: vIdx }))
                               .filter(v => !nomesProgramasSet.has(v.programa));

        return `
            <div class="space-y-6">
                <!-- Seção de Erros Críticos -->
                ${vagasOrfas.length > 0 ? `
                    <div class="card" style="border: 2px solid #ef4444; background: #fef2f2; margin-bottom: 2rem;">
                        <div class="card-body">
                            <h4 style="color: #b91c1c; margin-bottom: 0.5rem;"><i class="ph-bold ph-warning-octagon"></i> Erro de Vínculo: Vagas sem Programa</h4>
                            <p class="text-xs text-danger mb-4">As vagas abaixo referem-se a programas que não foram extraídos ou listados no rascunho. Você deve criar esses programas ou corrigir o nome das vagas.</p>
                            
                            <div class="table-responsive">
                                <table class="table table-sm">
                                    <thead>
                                        <tr style="color: #b91c1c; font-size: 0.75rem;">
                                            <th>Programa Referenciado</th>
                                            <th>Vagas</th>
                                            <th width="120">Ação</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${vagasOrfas.map(v => `
                                            <tr>
                                                <td style="font-weight: 700;">${this._escapeHtml(v.programa)}</td>
                                                <td>${v.quantidade}</td>
                                                <td>
                                                    <button class="btn btn-xs btn-danger btn-quick-add-prog" data-nome="${this._escapeHtml(v.programa)}">
                                                        <i class="ph ph-plus"></i> Criar Programa
                                                    </button>
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ` : ''}

                ${programas.map((p, i) => {
                    const progOk = p.matchedId || p.id;
                    const vagasDoProg = vagas.map((v, vIdx) => ({ ...v, originalIndex: vIdx }))
                                           .filter(v => v.programa === p.nome);
                    
                    let contentHTML = '';

                    if (progOk) {
                        contentHTML = `
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem;">
                                <div>
                                    <h4 style="margin: 0; font-size: 1.1rem; color: var(--primary-800);">${this._escapeHtml(p.nome || '')}</h4>
                                    <span class="badge ${p.tipo === 'acesso-direto' || (p.tipo && p.tipo.toLowerCase().includes('direto')) ? 'badge-primary' : 'badge-neutral'}" style="margin-top: 0.25rem;">
                                        ${p.tipo === 'acesso-direto' || (p.tipo && p.tipo.toLowerCase().includes('direto')) ? 'Acesso Direto' : 'Pré-requisito'}
                                    </span>
                                </div>
                                <button class="btn btn-ghost btn-sm text-danger btn-remove-prog" data-idx="${i}"><i class="ph ph-trash"></i></button>
                            </div>
                        `;
                    } else {
                        let suggestionsHTML = '';
                        if (p.suggestions && p.suggestions.length > 0) {
                            suggestionsHTML = `<div class="mb-1" style="font-size: 0.70rem; color: #b91c1c; line-height: 1.2;"><strong>Sugestões do Catálogo:</strong> ${p.suggestions.map(s => `<span class="badge bg-white text-danger" style="border:1px solid #f87171; margin-left: 2px;">${this._escapeHtml(s.especialidade)}</span>`).join('')}</div>`;
                        }

                        contentHTML = `
                            <div style="margin-bottom: 1rem; border-left: 4px solid #ef4444; padding-left: 1rem; background: #fff1f2; padding: 1rem; border-radius: 8px;">
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.5rem;">
                                    <div style="font-weight: 800; color: #991b1b;"><i class="ph-bold ph-warning"></i> PROGRAMA NÃO VINCULADO: <span style="background: #fec1c1; padding: 2px 6px; border-radius: 4px;">${this._escapeHtml(p.nome || 'N/A')}</span></div>
                                    <button class="btn btn-ghost btn-sm text-danger btn-remove-prog" data-idx="${i}"><i class="ph ph-trash"></i></button>
                                </div>
                                <p class="text-xs text-danger mb-2">Este programa foi extraído pela IA mas ainda não está conectado a um registro oficial do catálogo.</p>
                                ${suggestionsHTML}
                                <div id="searchable-prog-${i}" class="searchable-prog-container" data-idx="${i}" style="margin-top: 8px;"></div>
                            </div>
                        `;
                    }

                    return `
                        <div class="program-vagas-card" style="background: ${progOk ? 'var(--slate-50)' : '#fef2f2'}; border: 1px solid ${progOk ? 'var(--border-color)' : '#fecaca'}; border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem;">
                            ${contentHTML}
                            
                            <div class="vagas-section" style="background: white; border-radius: 8px; border: 1px solid ${progOk ? 'var(--border-color)' : '#fecaca'}; padding: 1rem; margin-top: 0.75rem;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                    <strong style="font-size: 0.85rem; text-transform: uppercase; color: var(--slate-600);">Vagas por Perfil</strong>
                                    ${p.nome ? `<button class="btn btn-xs btn-outline btn-add-vaga-prog" data-prog-nome="${p.nome}" data-prog-idx="${i}"><i class="ph ph-plus"></i> Adicionar Vaga</button>` : ''}
                                </div>
                                
                                ${vagasDoProg.length === 0 
                                    ? `<div class="text-center text-muted text-xs p-4">Nenhuma vaga cadastrada para este programa.</div>`
                                    : `
                                    <div class="table-responsive" style="overflow-x: auto; -webkit-overflow-scrolling: touch; margin-bottom: 1rem; border-radius: 8px;">
                                        <table class="table" style="font-size: 0.8rem; width: 100%; min-width: 400px; table-layout: fixed;">
                                            <thead>
                                                <tr>
                                                    <th style="width: 60%;">Perfil / Cota</th>
                                                    <th style="width: 30%;">Quantidade</th>
                                                    <th style="width: 10%;"></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                ${vagasDoProg.map(v => `
                                                    <tr>
                                                        <td><input type="text" class="form-control form-control-sm edit-vaga-perfil" value="${this._escapeHtml(v.perfil || 'Ampla Concorrência')}" data-idx="${v.originalIndex}"></td>
                                                        <td><input type="number" class="form-control form-control-sm edit-vaga-qtd" value="${v.quantidade || 0}" data-idx="${v.originalIndex}"></td>
                                                        <td><button class="btn btn-ghost btn-sm text-danger btn-remove-vaga" data-idx="${v.originalIndex}"><i class="ph ph-trash"></i></button></td>
                                                    </tr>
                                                `).join('')}
                                            </tbody>
                                        </table>
                                    </div>
                                    `
                                }
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },


    renderDraftCronograma(crono) {
        if (!crono) crono = [];
        return `
            <div style="display: flex; justify-content: flex-end; margin-bottom: 0.5rem;">
                <button id="btn-add-etapa" class="btn btn-sm btn-primary"><i class="ph ph-plus"></i> Adicionar Etapa</button>
            </div>
            <div class="table-responsive" style="overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 8px;">
                <table class="table" style="font-size: 0.85rem; width: 100%; min-width: 800px; table-layout: fixed;">
                    <thead>
                        <tr>
                            <th style="width: 15%;">Etapa</th>
                            <th style="width: 25%;">Subetapa</th>
                            <th style="width: 20%;">Perfil / Público</th>
                            <th style="width: 15%;">Início</th>
                            <th style="width: 15%;">Fim</th>
                            <th style="width: 10%;"></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${crono.map((c, i) => `
                            <tr data-index="${i}">
                                <td><input type="text" class="form-control form-control-sm edit-etapa" value="${this._escapeHtml(c.etapa || '')}" data-idx="${i}"></td>
                                <td><input type="text" class="form-control form-control-sm edit-subetapa" value="${this._escapeHtml(c.subetapa || '')}" data-idx="${i}"></td>
                                <td><input type="text" class="form-control form-control-sm edit-perfil" value="${this._escapeHtml(c.perfil || '')}" placeholder="Comum a todos" data-idx="${i}"></td>
                                <td><input type="date" class="form-control form-control-sm edit-inicio" value="${c.dataInicio || ''}" data-idx="${i}"></td>
                                <td><input type="date" class="form-control form-control-sm edit-fim" value="${c.dataFim || ''}" data-idx="${i}"></td>
                                <td><button class="btn btn-ghost btn-sm text-danger btn-remove-etapa" data-idx="${i}"><i class="ph ph-trash"></i></button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },


    _escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
