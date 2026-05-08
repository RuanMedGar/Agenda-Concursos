/**
 * @file CertameListView.js
 * @description Template para a lista de certames (Desktop e Mobile).
 */

import { PageUtils } from '../../../utils/pageUtils.js';
import { formatarData } from '../../../utils/formatters.js';
import { UIStates } from '../../../utils/uiStates.js';

export const CertameListView = {
    /**
     * Renderiza o container principal da lista.
     * @returns {string}
     */
    renderContainer(filtros) {
        const filtrosHTML = `
            <div class="filter-group" style="flex: 0 0 auto; width: 40px; align-items: center; justify-content: center; display: flex; flex-direction: column;">
                <label class="filter-label" style="opacity: 0;">&nbsp;</label>
                <button id="filtro-status-star" class="btn-star ${filtros.seguidosStatus === 'seguidos' ? 'active' : ''}" title="Filtrar apenas seguidos" style="font-size: 1.5rem; background: transparent; border: none; cursor: pointer; height: 46px; display: flex; align-items: center;">
                    <i class="${filtros.seguidosStatus === 'seguidos' ? 'ph-fill ph-star' : 'ph ph-star'}"></i>
                </button>
            </div>

            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-magnifying-glass"></i> Busca Rápida</label>
                <input type="text" class="form-input" id="filtro-nome" placeholder="Nome ou termo..." value="${filtros.nome || ''}">
            </div>

            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-buildings"></i> Hospitais Vinculados</label>
                <div id="filter-instituicao-container"></div>
            </div>
            
            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-calendar"></i> Ano</label>
                <input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" class="form-input" id="filtro-ano" placeholder="Ex: 2026" value="${filtros.ano || ''}">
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
                <label class="filter-label"><i class="ph ph-stethoscope"></i> Programas</label>
                <div id="filter-programa-container"></div>
            </div>
        `;

        const extraTagsHTML = `
            <div id="filtros-tags-container" style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1.5rem;">
                <div id="chips-instituicao" class="searchable-select-chips" style="margin: 0; display: contents;"></div>
                <div id="chips-programa" class="searchable-select-chips" style="margin: 0; display: contents;"></div>
            </div>
        `;

        return `
            ${PageUtils.renderFilterCard(filtrosHTML, 'Filtro de Certames', extraTagsHTML)}
            
            <div id="certames-list-container">
                <div class="desktop-only border rounded-xl bg-white">

                    ${UIStates.tableSkeleton(5, 5)}
                </div>
                <div class="mobile-only mt-4">
                    ${UIStates.cardSkeleton(3)}
                </div>
            </div>
        `;
    },

    /**
     * Renderiza a listagem de certames (vários formatos).
     * @param {Array} certames - Lista filtrada de certames.
     * @param {Object} context - { instituicoesMap, seguidos, datasMap, isSyncing }
     */
    renderList(certames, context) {
        if ((!certames || certames.length === 0) && !context.isSyncing) {
            return UIStates.emptyState({
                title: 'Nenhum certame encontrado',
                message: 'Tente ajustar seus filtros ou pesquisar por outro termo.',
                icon: 'ph ph-calendar-blank',
                cta: `<button class="btn btn-primary btn-sm" onclick="app.router.currentPage.abrirModalCriacaoCertame()">+ Novo Certame</button>`
            });
        }

        const syncPlaceholderDesktop = context.isSyncing ? `
            <tr class="sync-row">
                <td colspan="5">${UIStates.tableSkeleton(1, 5)}</td>
            </tr>
        ` : '';

        const syncPlaceholderMobile = context.isSyncing ? `
            <div class="mt-4">${UIStates.cardSkeleton(1)}</div>
        ` : '';

        return `
            ${this._renderDesktopGrid(certames, context, syncPlaceholderDesktop)}
            ${this._renderMobileCards(certames, context, syncPlaceholderMobile)}
        `;
    },

    _renderDesktopGrid(certames, context, syncPlaceholder = '') {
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
                            ${syncPlaceholder}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    _renderDesktopRow(c, context) {
        const inst = context.instituicoesMap.get(c.id_link || c.instituicaoId);
        const isSeguindo = context.seguidos.has(c.id);
        const { ultimo, proximo } = context.datasMap.get(c.id) || { ultimo: null, proximo: null };

        const displayNome = c.nome || `${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}`;

        return `
            <tr class="clickable-row" data-id="${c.id}">
                <td>
                    <div class="certame-nome-cell" style="display: flex; align-items: center; gap: 0.5rem; font-weight: 600;">
                        <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                            ${isSeguindo ? '★' : '☆'}
                        </button>
                        <span>${PageUtils.escapeHtml(displayNome)}</span>
                        ${c.isUnificado ? `
                            <span class="badge" style="background-color: var(--primary-light); color: var(--primary); font-size: 0.6rem; padding: 2px 4px;">UNIFICADO</span>
                        ` : ''}
                        ${c.createdAt && (new Date() - new Date(c.createdAt)) < 7 * 24 * 60 * 60 * 1000 ? `
                            <span class="badge criar" style="font-size: 0.6rem; padding: 2px 4px;">NOVO</span>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <div class="text-muted" style="font-size: 0.85rem; line-height: 1.2;">
                        ${c.isUnificado && c.instituicoesIds ? `
                            <div class="font-bold text-xs uppercase" style="opacity: 0.7; margin-bottom: 2px;">${c.instituicoesIds.length} Instituições</div>
                            ${c.instituicoesIds.slice(0, 3).map(id => context.instituicoesMap.get(id)?.sigla || '???').join(', ')}
                            ${c.instituicoesIds.length > 3 ? '...' : ''}
                        ` : (inst ? PageUtils.escapeHtml(inst.nome) : 'Desconhecida')}
                    </div>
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

    _renderMobileCards(certames, context, syncPlaceholder = '') {
        return `
            <div class="mobile-cards-container mobile-only">
                ${certames.map(c => this._renderMobileCard(c, context)).join('')}
                ${syncPlaceholder}
            </div>
        `;
    },

    _renderMobileCard(c, context) {
        const inst = context.instituicoesMap.get(c.id_link || c.instituicaoId);
        const isSeguindo = context.seguidos.has(c.id);
        const { ultimo, proximo } = context.datasMap.get(c.id) || { ultimo: null, proximo: null };

        return `
            <div class="mobile-card clickable-row ${isSeguindo ? 'border-amber-200 bg-amber-50/20' : ''}" data-id="${c.id}">
                <div class="mobile-card-certame-header">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}">
                            ${isSeguindo ? '★' : '☆'}
                        </button>
                        <div class="mobile-card-title">
                            ${c.nome || `${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}`}
                            ${c.isUnificado ? `
                                <span class="badge" style="background-color: var(--primary-light); color: var(--primary); font-size: 0.55rem; padding: 1px 3px; vertical-align: middle;">UNIFICADO</span>
                            ` : ''}
                            ${c.createdAt && (new Date() - new Date(c.createdAt)) < 7 * 24 * 60 * 60 * 1000 ? `
                                <span class="badge criar" style="font-size: 0.55rem; padding: 1px 3px; margin-left: 4px; vertical-align: middle;">NOVO</span>
                            ` : ''}
                        </div>
                    </div>
                    <div class="kebab-menu" onclick="event.stopPropagation()">
                        <button class="kebab-trigger">⋮</button>
                        <div class="kebab-content horizontal">
                            <button class="kebab-item btn-editar-certame" data-id="${c.id}">✏️</button>
                            <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}">🗑️</button>
                        </div>
                    </div>
                </div>
                
                <div class="mobile-card-subtitle">
                    ${c.isUnificado && c.instituicoesIds ? `
                        ${c.instituicoesIds.length} Instituições: ${c.instituicoesIds.slice(0, 4).map(id => context.instituicoesMap.get(id)?.sigla || '???').join(', ')}${c.instituicoesIds.length > 4 ? '...' : ''}
                    ` : (inst ? PageUtils.escapeHtml(inst.nome) : 'Instituição Desconhecida')}
                </div>
                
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
