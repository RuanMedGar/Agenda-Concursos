import { formatarData, formatarDataHora } from '../utils/formatters.js';

export class EtapaTree {
    constructor(onEdit, onDelete) {
        this.onEdit = onEdit;
        this.onDelete = onDelete;
    }

    render(raizes) {
        if (!raizes || raizes.length === 0) {
            return `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <div class="empty-state-title">Nenhuma etapa cadastrada</div>
                    <p class="text-muted">Clique em "+ Nova Etapa" para adicionar.</p>
                </div>
            `;
        }

        return `<div class="etapa-tree">${raizes.map(raiz => this.renderNo(raiz, 0)).join('')}</div>`;
    }

    renderNo(no, profundidade) {
        const tempoHTML = this.renderTempo(no);
        const filhosHTML = no.filhos && no.filhos.length > 0
            ? `<div class="etapa-children">${no.filhos.map(filho => this.renderNo(filho, profundidade + 1)).join('')}</div>`
            : '';

        return `
            <div class="etapa-node" style="margin-left: ${profundidade * 1.5}rem;">
                <div class="etapa-item">
                    <div class="etapa-content">
                        <div class="etapa-name">${this.escapeHtml(no.nome)}</div>
                        ${no.descricao ? `<div class="etapa-desc">${this.escapeHtml(no.descricao)}</div>` : ''}
                        ${tempoHTML}
                    </div>
                    <div class="etapa-actions">
                        <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${no.id}">✏️</button>
                        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${no.id}">🗑️</button>
                    </div>
                </div>
                ${filhosHTML}
            </div>
        `;
    }

    renderTempo(etapa) {
        const partes = [];

        if (etapa.dataHoraUnica) {
            partes.push(`📅 ${formatarDataHora(etapa.dataHoraUnica)}`);
        }

        if (etapa.dataInicio && etapa.dataFim) {
            partes.push(`📅 ${formatarData(etapa.dataInicio)} → ${formatarData(etapa.dataFim)}`);
        } else if (etapa.dataInicio) {
            partes.push(`📅 Início: ${formatarData(etapa.dataInicio)}`);
        } else if (etapa.dataFim) {
            partes.push(`📅 Fim: ${formatarData(etapa.dataFim)}`);
        }

        if (partes.length === 0) return '';

        return `<div class="etapa-time">${partes.join(' | ')}</div>`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    bindEvents(container) {
        container.querySelectorAll('[data-action="edit"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (this.onEdit) this.onEdit(id);
            });
        });

        container.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (this.onDelete) this.onDelete(id);
            });
        });
    }
}
