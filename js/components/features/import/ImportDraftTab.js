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
            <div class="draft-container" style="display: flex; flex-direction: column; gap: 1.5rem;">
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
                const isV = instsOk && progsOk;
                const tooltipMsg = !instsOk ? "Todas as instituições precisam ser vinculadas ou criadas." : (!progsOk ? "Todos os programas precisam ser vinculados aos registros existentes." : "");

                return `
                            <div class="alert alert-info" style="margin-bottom: 0; font-size: 0.8rem; background: var(--surface); border: 1px solid var(--border);">
                                <i class="ph ph-info"></i> Certifique-se de que todos os dados acima estão corretos.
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
                <div class="alert alert-warning" style="margin-bottom: 0; background: rgba(245, 158, 11, 0.05); border: 1px dashed var(--warning); padding: 1rem;">
                    <i class="ph ph-warning" style="font-size: 1.2rem; margin-bottom: 0.5rem; display: block;"></i> 
                    <strong style="display: block; margin-bottom: 0.25rem;">Vínculo Obrigatório</strong>
                    <p class="text-xs mb-3" style="color: var(--text-muted);">Não conseguimos ter certeza qual é a instituição no catálogo. Selecione abaixo ou marque como nova.</p>
                    
                    ${suggestionsHTML}

                    <div id="searchable-inst-container-${idx}" class="searchable-inst-container mb-3" data-idx="${idx}"></div>

                    <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 0.75rem;">
                        <span class="text-xs text-muted">Não encontrou?</span>
                        <button class="btn btn-primary btn-sm btn-create-inst" data-idx="${idx}" style="font-size: 0.75rem;">Criar Nova Instituição</button>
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

        return `
            <div class="space-y-6">
                ${programas.map((p, i) => {
                    const progOk = p.matchedId || p.id;
                    // Filtra as vagas desse programa (pelo nome ou ID)
                    const vagasDoProg = vagas.map((v, vIdx) => ({ ...v, originalIndex: vIdx })).filter(v => v.programa === p.nome || (p.nome && v.programa === p.nome));
                    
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
                            suggestionsHTML = `<div class="mb-1" style="font-size: 0.70rem; color: var(--text-muted); line-height: 1.2;">Sugestões IA: ${p.suggestions.map(s => `<strong style="color:var(--primary)">${this._escapeHtml(s.especialidade)}</strong>`).join(', ')}</div>`;
                        }

                        contentHTML = `
                            <div style="margin-bottom: 1rem; border-left: 4px solid var(--warning); padding-left: 1rem;">
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.5rem;">
                                    <div style="font-weight: 600; color: var(--text-main);">Extraído: <span class="bg-warning-light p-1 rounded text-xs">${this._escapeHtml(p.nome || 'N/A')}</span></div>
                                    <button class="btn btn-ghost btn-sm text-danger btn-remove-prog" data-idx="${i}"><i class="ph ph-trash"></i></button>
                                </div>
                                ${suggestionsHTML}
                                <div id="searchable-prog-${i}" class="searchable-prog-container" data-idx="${i}" style="margin-top: 4px;"></div>
                            </div>
                        `;
                    }

                    return `
                        <div class="program-vagas-card" style="background: var(--slate-50); border: 1px solid var(--border-color); border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem;">
                            ${contentHTML}
                            
                            <div class="vagas-section" style="background: white; border-radius: 8px; border: 1px solid var(--border-color); padding: 1rem; margin-top: 0.75rem;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                    <strong style="font-size: 0.85rem; text-transform: uppercase; color: var(--slate-600);">Vagas por Perfil</strong>
                                    ${p.nome ? `<button class="btn btn-xs btn-outline btn-add-vaga-prog" data-prog-nome="${p.nome}" data-prog-idx="${i}"><i class="ph ph-plus"></i> Adicionar Vaga</button>` : ''}
                                </div>
                                
                                ${vagasDoProg.length === 0 
                                    ? `<div class="text-center text-muted text-xs p-4">Nenhuma vaga cadastrada para este programa.</div>`
                                    : `
                                    <div class="table-responsive">
                                        <table class="table" style="font-size: 0.8rem;">
                                            <thead>
                                                <tr>
                                                    <th>Perfil / Cota</th>
                                                    <th width="100">Quantidade</th>
                                                    <th width="40"></th>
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
            <div class="table-responsive">
                <table class="table" style="font-size: 0.85rem;">
                    <thead>
                        <tr>
                            <th>Etapa</th>
                            <th>Subetapa</th>
                            <th width="150">Perfil / Público</th>
                            <th width="120">Início</th>
                            <th width="120">Fim</th>
                            <th width="50"></th>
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
