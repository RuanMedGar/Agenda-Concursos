/**
 * @file ImportValidationTab.js
 * @description Componente para renderização da aba de validação da importação em lote.
 */

export const ImportValidationTab = {
    render(props) {
        const { parsedData, issues } = props;
        if (!parsedData) return '<div class="empty-state">Nenhum dado processado.</div>';

        const data = parsedData;
        const totalVagas = (data.vagas || []).reduce((acc, v) => acc + (parseInt(v.quantidade) || 0), 0);

        return `
            <div>
                <!--Header Validação-->
                <div class="card" style="margin-bottom: 1.5rem;">
                    <div class="card-body">
                        <div class="flex justify-between items-center gap-4" style="flex-wrap: wrap;">
                            <div>
                                <h3 style="margin-bottom: 0.25rem;"><i class="ph-bold ph-shield-check text-success"></i> Validação de Integridade</h3>
                                <p class="text-sm text-muted" style="margin: 0;">Abaixo estão as sugestões de ajuste baseadas no schema esperado pelo sistema.</p>
                            </div>
                            <div class="flex gap-2" style="flex-wrap: wrap;">
                                <button id="btn-back-draft" class="btn btn-outline" style="display: flex; align-items: center; gap: 0.5rem; white-space: nowrap;">
                                    <i class="ph ph-arrow-left"></i> Ajustar Rascunho
                                </button>
                                <button id="btn-submit-batch" class="btn btn-primary" style="display: flex; align-items: center; gap: 0.5rem; background: var(--success); border-color: var(--success); white-space: nowrap;" ${issues.some(i => i.type === 'error') ? 'disabled' : ''}>
                                    <i class="ph ph-paper-plane-tilt"></i> Finalizar & Enviar Lote
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="form-row" style="align-items: start;">
                    <!-- Lista de Problemas/Sugestões -->
                    <div style="flex: 2; min-width: 300px;">
                        <h4 style="font-weight: 700; color: var(--text-color); margin-bottom: 1rem;">Sugestões da Agenda</h4>
                        
                        ${issues.length === 0 ? `
                            <div class="card bg-success-light" style="border-left: 4px solid var(--success);">
                                <div class="card-body flex items-center gap-4">
                                    <i class="ph-fill ph-check-circle" style="color: var(--success); font-size: 1.5rem;"></i>
                                    <div>
                                        <p style="font-weight: 700; color: #166534; margin: 0;">Tudo parece correto!</p>
                                        <p class="text-xs" style="color: #166534; margin: 0;">Os dados coincidem com os formatos aceitos pelo banco de dados.</p>
                                    </div>
                                </div>
                            </div>
                        ` : issues.map(issue => `
                            <div class="card ${issue.type === 'error' ? 'bg-danger-light' : 'bg-warning-light'}" style="border-left: 4px solid ${issue.type === 'error' ? 'var(--danger)' : 'var(--warning)'}; margin-bottom: 1rem;">
                                <div class="card-body flex items-center gap-4" style="flex-wrap: wrap;">
                                    <i class="ph-bold ${issue.type === 'error' ? 'ph-x-circle' : 'ph-info'}" style="color: ${issue.type === 'error' ? 'var(--danger)' : 'var(--warning)'}; font-size: 1.4rem;"></i>
                                    <div style="flex: 1; min-width: 200px;">
                                        <p style="font-weight: 700; margin: 0; color: var(--text-color);">${this._escapeHtml(issue.msg)}</p>
                                        <p class="text-xs text-muted" style="margin-top: 5px; margin-bottom: 0;">Este campo é obrigatório para que a votação e o ranking funcionem corretamente.</p>
                                    </div>
                                    <button class="btn btn-ghost btn-sm btn-quick-fix" 
                                            data-code="${this._escapeHtml(issue.code)}" 
                                            data-context='${JSON.stringify(issue.data || {})}'>
                                        <i class="ph ph-wrench"></i> <span class="text-xs">Corrigir Agora</span>
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Resumo Final -->
                    <div style="flex: 1; min-width: 250px;">
                        <div class="card" style="position: sticky; top: 1.5rem;">
                            <div class="card-body">
                                <h4 style="margin-bottom: 1rem; font-weight: 700;">Resumo do Lote</h4>
                                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                    <div class="flex justify-between text-sm">
                                        <span class="text-muted">Instituição(ões):</span>
                                        <span style="font-weight: 600; text-align: right;">
                                            ${(data.instituicoes || (data.instituicao ? [data.instituicao] : [])).map(i => i.sigla || i.nome || 'N/A').join(', ')}
                                        </span>
                                    </div>
                                    <div class="flex justify-between text-sm">
                                        <span class="text-muted">Total de Vagas:</span>
                                        <span style="font-weight: 600;">${totalVagas}</span>
                                    </div>
                                    <div class="flex justify-between text-sm">
                                        <span class="text-muted">Cronograma:</span>
                                        <span style="font-weight: 600;">${data.cronograma?.length || 0} datas</span>
                                    </div>
                                </div>
                                
                                <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--slate-200);">
                                    <div class="form-group">
                                        <label class="form-label text-xs uppercase text-muted">Justificativa (Opcional)</label>
                                        <textarea id="batch-justificativa" class="form-control form-textarea" rows="3" placeholder="Ex: Informações extraídas do edital oficial..." style="min-height: 80px;"></textarea>
                                    </div>
                                    <p class="text-xs text-muted italic" style="margin: 0;">Ao clicar em Finalizar, esses dados serão enviados para análise da comunidade e votação pública.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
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
