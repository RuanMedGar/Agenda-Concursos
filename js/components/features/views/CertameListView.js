/**
 * @file CertameListView.js
 * @description Template para a lista de certames (Desktop e Mobile).
 */

import { PageUtils } from '../../../utils/pageUtils.js';
import { formatarData } from '../../../utils/formatters.js';

export const CertameListView = {
    /**
     * Renderiza o container principal da lista.
     * @returns {string}
     */
    renderContainer(filtros) {
        return `
            <div class="filters-card card">
                <div class="filters-grid">
                    <div class="filter-group">
                        <label class="filter-label"><i class="ph ph-buildings"></i> Instituição</label>
                        <div id="filter-instituicao-container"></div>
                    </div>
                    
                    <div class="filter-group">
                        <label class="filter-label"><i class="ph ph-calendar"></i> Ano</label>
                        <select class="form-select" id="filtro-ano">
                            <option value="">Todos os anos</option>
                            <option value="2026" ${filtros.ano === '2026' ? 'selected' : ''}>2026</option>
                            <option value="2025" ${filtros.ano === '2025' ? 'selected' : ''}>2025</option>
                            <option value="2024" ${filtros.ano === '2024' ? 'selected' : ''}>2024</option>
                        </select>
                    </div>

                    <div class="filter-group">
                        <label class="filter-label"><i class="ph ph-calendar-blank"></i> Semestre</label>
                        <select class="form-select" id="filtro-semestre">
                            <option value="">Todos</option>
                            <option value="1" ${filtros.semestre === '1' ? 'selected' : ''}>1º Semestre</option>
                            <option value="2" ${filtros.semestre === '2' ? 'selected' : ''}>2º Semestre</option>
                        </select>
                    </div>

                    <div class="filter-group">
                        <label class="filter-label"><i class="ph ph-stethoscope"></i> Especialidade</label>
                        <input type="text" class="form-input" id="filtro-programa-busca" placeholder="Busca por nome..." value="${PageUtils.escapeHtml(filtros.programaSearch)}">
                    </div>

                    <div class="filter-group">
                        <label class="filter-label"><i class="ph ph-star"></i> Status</label>
                        <select class="form-select" id="filtro-seguidos">
                            <option value="todos" ${filtros.seguidosStatus === 'todos' ? 'selected' : ''}>Todos os editais</option>
                            <option value="seguidos" ${filtros.seguidosStatus === 'seguidos' ? 'selected' : ''}>⭐ Apenas Seguidos</option>
                            <option value="nao-seguidos" ${filtros.seguidosStatus === 'nao-seguidos' ? 'selected' : ''}>Não Seguidos</option>
                        </select>
                    </div>
                </div>
            </div>

            <div id="certames-list-container">
                <div class="text-center p-10">
                    <p class="text-muted italic">Carregando lista de certames...</p>
                </div>
            </div>
        `;
    },

    /**
     * Renderiza a listagem de certames (vários formatos).
     * @param {Array} certames - Lista filtrada de certames.
     * @param {Object} context - { instituicoesMap, seguidos, datasMap }
     */
    renderList(certames, context) {
        if (!certames || certames.length === 0) {
            return `
                <div class="text-center p-10">
                    <div class="empty-state">
                        <div class="empty-state-icon">📅</div>
                        <div class="empty-state-title">Nenhum certame encontrado</div>
                        <p class="text-muted">Tente ajustar seus filtros ou pesquisar por outro termo.</p>
                    </div>
                </div>
            `;
        }

        return `
            ${this._renderDesktopGrid(certames, context)}
            ${this._renderMobileCards(certames, context)}
        `;
    },

    _renderDesktopGrid(certames, context) {
        return `
            <div class="table-container desktop-only">
                <div class="table-responsive">
                    <table class="table" id="certames-table">
                        <thead>
                            <tr>
                                <th>Certame</th>
                                <th>Instituição</th>
                                <th>Último Evento</th>
                                <th>Próximo Evento</th>
                                <th style="text-align: right; width: 140px;">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${certames.map(c => this._renderDesktopRow(c, context)).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    _renderDesktopRow(c, context) {
        const inst = context.instituicoesMap.get(c.instituicaoId);
        const isSeguindo = context.seguidos.has(c.id);
        const { ultimo, proximo } = context.datasMap.get(c.id) || { ultimo: null, proximo: null };

        return `
            <tr class="clickable-row" data-id="${c.id}">
                <td>
                    <div class="certame-nome-cell" style="display: flex; align-items: center; gap: 0.5rem; font-weight: 600;">
                        <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                            ${isSeguindo ? '★' : '☆'}
                        </button>
                        <span>${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}</span>
                    </div>
                </td>
                <td>
                    <span class="text-muted" style="font-size: 0.9rem;">${inst ? PageUtils.escapeHtml(inst.nome) : 'Desconhecida'}</span>
                </td>
                <td>
                    ${ultimo ? `
                        <div class="text-xs font-semibold">${PageUtils.escapeHtml(ultimo.nome)}</div>
                        <div class="text-muted" style="font-size: 0.75rem;">${formatarData(ultimo.data.toISOString())}</div>
                    ` : '<span class="text-muted">—</span>'}
                </td>
                <td>
                    ${proximo ? `
                        <div class="text-xs font-semibold text-primary">${PageUtils.escapeHtml(proximo.nome)}</div>
                        <div class="text-muted" style="font-size: 0.75rem;">${formatarData(proximo.data.toISOString())}</div>
                    ` : '<span class="text-muted">—</span>'}
                </td>
                <td style="text-align: right;" onclick="event.stopPropagation()">
                    <div class="kebab-menu">
                        <button class="kebab-trigger">⋮</button>
                        <div class="kebab-content horizontal">
                            <button class="kebab-item btn-editar-certame" data-id="${c.id}" title="Editar">✏️</button>
                            <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}" title="Excluir">🗑️</button>
                        </div>
                    </div>
                </td>
            </tr>
        `;
    },

    _renderMobileCards(certames, context) {
        return `
            <div class="mobile-cards-container mobile-only">
                ${certames.map(c => this._renderMobileCard(c, context)).join('')}
            </div>
        `;
    },

    _renderMobileCard(c, context) {
        const inst = context.instituicoesMap.get(c.instituicaoId);
        const isSeguindo = context.seguidos.has(c.id);
        const { ultimo, proximo } = context.datasMap.get(c.id) || { ultimo: null, proximo: null };

        return `
            <div class="mobile-card clickable-row ${isSeguindo ? 'border-amber-200 bg-amber-50/20' : ''}" data-id="${c.id}">
                <div class="mobile-card-certame-header">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}">
                            ${isSeguindo ? '★' : '☆'}
                        </button>
                        <div class="mobile-card-title">${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}</div>
                    </div>
                    <div class="kebab-menu" onclick="event.stopPropagation()">
                        <button class="kebab-trigger">⋮</button>
                        <div class="kebab-content horizontal">
                            <button class="kebab-item btn-editar-certame" data-id="${c.id}">✏️</button>
                            <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}">🗑️</button>
                        </div>
                    </div>
                </div>
                
                <div class="mobile-card-subtitle">${inst ? PageUtils.escapeHtml(inst.nome) : 'Instituição Desconhecida'}</div>
                
                <div class="mobile-card-events">
                    <div class="mobile-card-event">
                        <span class="label">Último:</span>
                        <span class="value">${ultimo ? `${PageUtils.escapeHtml(ultimo.nome)} (${formatarData(ultimo.data.toISOString())})` : '—'}</span>
                    </div>
                    <div class="mobile-card-event">
                        <span class="label">Próximo:</span>
                        <span class="value text-primary">${proximo ? `${PageUtils.escapeHtml(proximo.nome)} (${formatarData(proximo.data.toISOString())})` : '—'}</span>
                    </div>
                </div>
            </div>
        `;
    }
};
