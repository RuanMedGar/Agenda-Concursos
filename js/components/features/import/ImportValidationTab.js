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
            <div class="validation-container" style="display: flex; flex-direction: column; gap: 1.5rem;">
                <!--Header Validação-->
                <div class="card" style="background: #f8fafc; border: 1px solid #e2e8f0;">
                    <div class="card-body" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                        <div>
                            <h3 style="margin-bottom: 0.25rem;"><i class="ph-bold ph-shield-check" style="color: var(--success);"></i> Validação de Integridade</h3>
                            <p class="text-sm text-muted">Abaixo estão as sugestões de ajuste baseadas no schema esperado pelo sistema.</p>
                        </div>
                        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                            <button id="btn-back-draft" class="btn btn-outline" style="display: flex; align-items: center; gap: 0.5rem; white-space: nowrap;">
                                <i class="ph ph-arrow-left"></i> Ajustar Rascunho
                            </button>
                            <button id="btn-submit-batch" class="btn btn-primary" style="display: flex; align-items: center; gap: 0.5rem; background: var(--success); border-color: var(--success); white-space: nowrap;" ${issues.some(i => i.type === 'error') ? 'disabled' : ''}>
                                <i class="ph ph-paper-plane-tilt"></i> Finalizar & Enviar Lote
                            </button>
                        </div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(Min(100%, 300px), 1fr)); gap: 1.5rem; align-items: start;">
                    <!-- Lista de Problemas/Sugestões -->
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <h4 style="font-weight: 700; color: var(--text-main);">Sugestões da Agenda</h4>
                        
                        ${issues.length === 0 ? `
                            <div class="card" style="border-left: 5px solid var(--success); background: #f0fdf4;">
                                <div class="card-body" style="display: flex; align-items: center; gap: 1rem;">
                                    <i class="ph-fill ph-check-circle" style="color: var(--success); font-size: 1.5rem;"></i>
                                    <div>
                                        <p style="font-weight: 700; color: #166534; margin: 0;">Tudo parece correto!</p>
                                        <p class="text-xs" style="color: #166534; margin: 0;">Os dados coincidem com os formatos aceitos pelo banco de dados.</p>
                                    </div>
                                </div>
                            </div>
                        ` : issues.map(issue => `
                            <div class="card" style="border-left: 5px solid ${issue.type === 'error' ? '#ef4444' : '#f59e0b'};">
                                <div class="card-body" style="display: flex; align-items: flex-start; gap: 1rem; padding: 1.25rem;">
                                    <i class="ph-bold ${issue.type === 'error' ? 'ph-x-circle' : 'ph-info'}" style="color: ${issue.type === 'error' ? '#ef4444' : '#f59e0b'}; font-size: 1.4rem;"></i>
                                    <div style="flex: 1;">
                                        <p style="font-weight: 700; margin: 0; color: var(--text-main);">${this._escapeHtml(issue.msg)}</p>
                                        <p class="text-xs text-muted" style="margin-top: 5px;">Este campo é obrigatório para que a votação e o ranking funcionem corretamente.</p>
                                    </div>
                                    <button class="btn btn-ghost btn-sm btn-quick-fix" 
                                            data-code="${this._escapeHtml(issue.code)}" 
                                            data-context='${JSON.stringify(issue.data || {})}'>
                                        <i class="ph ph-wrench"></i> <span class="desktop-only text-xs">Corrigir Agora</span>
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Resumo Final -->
                    <div>
                        <div class="card" style="position: sticky; top: 1.5rem;">
                            <div class="card-body">
                                <h4 style="margin-bottom: 1rem; font-weight: 700;">Resumo do Lote</h4>
                                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Instituição(ões):</span>
                                        <span style="font-weight: 600; text-align: right;">
                                            ${(data.instituicoes || (data.instituicao ? [data.instituicao] : [])).map(i => i.sigla || i.nome || 'N/A').join(', ')}
                                        </span>
                                    </div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Total de Vagas:</span>
                                        <span style="font-weight: 600;">${totalVagas}</span>
                                    </div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Cronograma:</span>
                                        <span style="font-weight: 600;">${data.cronograma?.length || 0} datas</span>
                                    </div>
                                </div>
                                
                                <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #eee;">
                                    <label class="form-label text-xs font-bold uppercase" style="color: var(--text-muted); margin-bottom: 0.5rem; display: block;">Justificativa (Opcional)</label>
                                    <textarea id="batch-justificativa" class="form-control" rows="3" placeholder="Ex: Informações extraídas do edital oficial publicado em..." style="font-size: 0.8rem; border-radius: 8px; margin-bottom: 1rem; width: 100%;"></textarea>
                                    <p class="text-xs text-muted italic">Ao clicar em Finalizar, esses dados serão enviados para análise da comunidade e votação pública.</p>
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
