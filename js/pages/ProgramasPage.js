/**
 * @file ProgramasPage.js
 * @description Modulo responsavel pela gestao visual dos programas de residencia medica.
 */

import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { VotacoesDAO } from '../db/daos/VotacoesDAO.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { PageUtils } from '../utils/pageUtils.js';
import { modal } from '../components/ui/Modal.js';
import { Toast } from '../components/ui/Toast.js';
import { SearchableSelect } from '../components/ui/SearchableSelect.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL } from '../utils/constants.js';
import { UIStates } from '../utils/uiStates.js';

/**
 * @class ProgramasPage
 * @description Controlador da interface de Programas.
 */
export class ProgramasPage {
    constructor() {
        this.programas = [];
        this.filtro = '';
        this.filtroPreReq = [];
        this._isSyncing = false;
    }

    async mount(container, params = {}) {
        this.container = container;
        
        // Se vier algum filtro via URL, seta antes do render
        if (params.busca) this.filtro = params.busca;
        if (params.prereq) this.filtroPreReq = Array.isArray(params.prereq) ? params.prereq : [params.prereq];

        // Layout Shell imediato
        this.render(this.container);

        try {
            this.programas = await ProgramasDAO.listarTodos();
            this.renderFilters(); // Inicializa os filtros com dados reais
            this.renderList();
            this.bindEvents();

            this.unsubscribe = FireproofService.subscribe((updates) => {
                if (!updates || updates.some(d => d.type === 'programas')) {
                    this.refresh();
                }
            });

            // Listeners de Sync P2P
            this._onSyncStart = () => {
                this._isSyncing = true;
                const title = this.container?.querySelector('.page-title');
                if (title && !title.querySelector('.sync-spinner')) {
                    title.insertAdjacentHTML('beforeend', ' <i class="ph ph-circle-notch animate-spin sync-spinner" style="font-size: 0.8em; opacity: 0.5; margin-left: 8px;"></i>');
                }
            };
            this._onSyncEnd = () => {
                this._isSyncing = false;
                this.container?.querySelector('.sync-spinner')?.remove();
            };
            window.addEventListener('sync-started', this._onSyncStart);
            window.addEventListener('sync-finished', this._onSyncEnd);

        } catch (error) {
            PageUtils.renderState(this.container, 'error', `Erro crítico: ${error.message}`);
        }
    }

    unmount() {
        if (this.unsubscribe) this.unsubscribe();
        window.removeEventListener('sync-started', this._onSyncStart);
        window.removeEventListener('sync-finished', this._onSyncEnd);
    }

    async refresh() {
        if (!this.container) return;
        try {
            this.programas = await ProgramasDAO.listarTodos();
            if (this.container.querySelector('.filters-card')) {
                this.renderList();
            } else {
                this.render(this.container);
                this.bindEvents();
            }
        } catch (e) {
            console.warn('Erro ao atualizar programas em background:', e);
        }
    }

    render(container) {
        // Configura FAB para Novo Programa
        PageUtils.setupFAB(true, () => this.abrirModalCriacao(), 'ph ph-plus', 'Novo Programa');

        const filtrosHTML = `
            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-magnifying-glass"></i> Especialidade</label>
                <input type="text" class="form-input" id="filtro-nome" placeholder="Buscar texto..." value="${PageUtils.escapeHtml(this.filtro)}">
            </div>
            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-stethoscope"></i> Pré-requisitos</label>
                <div id="filter-prereq-container"></div>
            </div>
        `;
        const extraTagsHTML = `
            <div id="filtros-tags-container" style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 1.5rem;">
                <div id="chips-prereq" class="searchable-select-chips" style="margin: 0; display: contents;"></div>
            </div>
        `;

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title font-heading flex items-center gap-3">
                    🩺 Programas de Residência
                </h1>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="btn btn-primary" id="btn-novo-programa">+ Novo Programa</button>
                </div>
            </div>

            ${PageUtils.renderFilterCard(filtrosHTML, 'Filtro de Programas', extraTagsHTML)}
            
            <div id="programas-lista-container">
                <div class="desktop-only border rounded-xl overflow-hidden bg-white">
                    ${UIStates.tableSkeleton(5, 3)}
                </div>
                <div class="mobile-only mt-4">
                    ${UIStates.cardSkeleton(3)}
                </div>
            </div>
        `;
        PageUtils.bindFilterEvents(container);

        // Se já tivermos dados (ex: refresh), renderiza logo
        if (this.programas.length > 0) {
            this.renderFilters();
            this.renderList();
        }
    }

    /**
     * Inicializa os componentes de filtro que dependem de dados carregados (SearchableSelect).
     */
    renderFilters() {
        const preReqContainer = document.getElementById('filter-prereq-container');
        if (!preReqContainer) return;

        const mapOptions = this.programas.map(p => ({ id: p.id, label: p.especialidade }));
        mapOptions.unshift({ id: QUALQUER_ESPECIALIDADE_ID, label: QUALQUER_ESPECIALIDADE_LABEL });

        new SearchableSelect(preReqContainer, {
            name: 'filtro-prereq-busca',
            placeholder: 'Filtrar por pré-requisitos...',
            options: mapOptions,
            selectedIds: this.filtroPreReq || [],
            multiple: true,
            emptyMessage: "Nenhum programa correspondente encontrado.",
            chipsContainerId: 'chips-prereq',
            onChange: (vals) => {
                this.filtroPreReq = vals;
                this.renderList();
            }
        });
    }

    renderList() {
        const listaContainer = document.getElementById('programas-lista-container');
        if (!listaContainer) return;

        const filtrar = (lista) => {
            return lista.filter(p => {
                if (this.filtro && this.filtro.length >= 3) {
                    if (!p.especialidade.toLowerCase().includes(this.filtro.toLowerCase())) return false;
                }

                if (this.filtroPreReq && this.filtroPreReq.length > 0) {
                    const pReqIds = p.preRequisitosIds || (p.preRequisitoId ? [p.preRequisitoId] : []);
                    const matched = this.filtroPreReq.some(reqId => pReqIds.includes(reqId));
                    if (!matched) return false;
                }

                return true;
            }).sort((a, b) => a.especialidade.localeCompare(b.especialidade));
        };

        const acessoDireto = filtrar(this.programas.filter(p => p.acessoDireto && p.tipo !== 'area-atuacao'));
        const comPreRequisito = filtrar(this.programas.filter(p => !p.acessoDireto && p.tipo !== 'area-atuacao' && (p.preRequisitoId || (p.preRequisitosIds && p.preRequisitosIds.length > 0))));
        const areasAtuacao = filtrar(this.programas.filter(p => p.tipo === 'area-atuacao'));

        if (acessoDireto.length === 0 && comPreRequisito.length === 0 && areasAtuacao.length === 0 && !this._isSyncing) {
            listaContainer.innerHTML = UIStates.emptyState({
                title: 'Nenhum programa encontrado',
                message: 'Tente ajustar seus filtros para encontrar a especialidade desejada.',
                icon: 'ph ph-stethoscope',
                cta: `<button class="btn btn-primary btn-sm" onclick="app.router.currentPage.abrirModalCriacao()">+ Novo Programa</button>`
            });
            return;
        }

        const resolverPreReq = (p) => {
            if (p.preRequisitosIds && p.preRequisitosIds.length > 0) {
                return p.preRequisitosIds.map(id => {
                    if (id === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                    const pr = this.programas.find(pr => pr.id == id);
                    return pr ? pr.especialidade : '—';
                }).join(', ');
            }
            if (p.preRequisitoId) {
                if (p.preRequisitoId === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                const pr = this.programas.find(pr => pr.id == p.preRequisitoId);
                return pr ? pr.especialidade : '—';
            }
            return '—';
        };

        const renderizarTabela = (lista, opcoes = {}) => {
            if (lista.length === 0 && !this._isSyncing) return '<p class="text-sm text-muted italic ml-4">Nenhum programa nesta categoria.</p>';

            const syncPlaceholderDesktop = (this._isSyncing && lista.length > 0) ? `
                <tr class="sync-row">
                    <td colspan="${opcoes.preReq ? '3' : '2'}">${UIStates.tableSkeleton(1, 2)}</td>
                </tr>
            ` : (this._isSyncing && lista.length === 0) ? UIStates.tableSkeleton(2, 2) : '';

            const syncPlaceholderMobile = (this._isSyncing && lista.length > 0) ? `
                <div class="mt-4">${UIStates.cardSkeleton(1)}</div>
            ` : (this._isSyncing && lista.length === 0) ? UIStates.cardSkeleton(2) : '';

            // 🖥️ Layout Desktop (Tabela)
            const desktopHtml = `
                <div class="table-container desktop-only">
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Especialidade</th>
                                    ${opcoes.preReq ? '<th>Pré-requisito</th>' : ''}
                                    <th style="width: 140px; text-align: right;">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${lista.map(p => `
                                    <tr data-id="${p.id}">
                                        <td><strong>${PageUtils.escapeHtml(p.especialidade)}</strong></td>
                                        ${opcoes.preReq ? `<td>${PageUtils.escapeHtml(resolverPreReq(p))}</td>` : ''}
                                        <td style="text-align: right;" onclick="event.stopPropagation()">
                                            <div class="kebab-menu">
                                                <button class="kebab-trigger">⋮</button>
                                                <div class="kebab-content horizontal">
                                                    <button class="kebab-item btn-editar" data-id="${p.id}" title="Editar">✏️</button>
                                                    <button class="kebab-item text-danger btn-excluir" data-id="${p.id}" title="Excluir">🗑️</button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                                ${syncPlaceholderDesktop}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            // 📱 Layout Mobile (Cards)
            const mobileHtml = `
                <div class="mobile-cards-container mobile-only">
                    ${lista.map(p => `
                        <div class="mobile-card" data-id="${p.id}">
                            <div class="kebab-menu">
                                <button class="kebab-trigger">⋮</button>
                                <div class="kebab-content horizontal">
                                    <button class="kebab-item btn-editar" data-id="${p.id}">✏️</button>
                                    <button class="kebab-item text-danger btn-excluir" data-id="${p.id}">🗑️</button>
                                </div>
                            </div>
                            <h3 class="mobile-card-title" style="margin-bottom: ${opcoes.preReq ? '0.5rem' : '0'}">${PageUtils.escapeHtml(p.especialidade)}</h3>
                            
                            ${opcoes.preReq ? `
                                <div class="mobile-card-info">
                                    <div class="mobile-card-info-item">
                                        <i class="ph ph-link" style="font-size: 0.8rem; opacity: 0.7;"></i>
                                        <span class="text-xs font-semibold text-muted">${PageUtils.escapeHtml(resolverPreReq(p))}</span>
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                    ${syncPlaceholderMobile}
                </div>
            `;

            return desktopHtml + mobileHtml;
        };

        listaContainer.innerHTML = `
            <section class="mb-10">
                <h2 class="section-title flex items-center gap-2" style="margin-bottom: 1.25rem;">
                    <i class="ph ph-check-circle text-success"></i> Acesso Direto <span class="badge badge-success">${acessoDireto.length}</span>
                </h2>
                ${renderizarTabela(acessoDireto)}
            </section>

            <section class="mb-10">
                <h2 class="section-title flex items-center gap-2" style="margin-bottom: 1.25rem;">
                    <i class="ph ph-link text-info"></i> Com Pré-requisito <span class="badge badge-info">${comPreRequisito.length}</span>
                </h2>
                ${renderizarTabela(comPreRequisito, { preReq: true })}
            </section>

            <section class="mb-10">
                <h2 class="section-title flex items-center gap-2" style="margin-bottom: 1.25rem;">
                    <i class="ph ph-list-checks text-warning"></i> Área de Atuação <span class="badge badge-warning">${areasAtuacao.length}</span>
                </h2>
                ${renderizarTabela(areasAtuacao, { preReq: true })}
            </section>
        `;

        this.bindActionEvents();
    }

    bindEvents() {
        document.getElementById('btn-novo-programa')?.addEventListener('click', () => this.abrirModalCriacao());

        let debounceTimer;
        document.getElementById('filtro-nome')?.addEventListener('input', (e) => {
            this.filtro = e.target.value;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                this.renderList();
            }, 150);
        });

        this.bindActionEvents();
    }

    bindActionEvents() {
        // Kebab menus (Centralizado no PageUtils)
        PageUtils.bindKebabEvents(this.container);

        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id || e.target.closest('tr')?.dataset.id;
                if (id) this.abrirModalEdicao(id);
            });
        });

        document.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id || e.target.closest('tr')?.dataset.id;
                if (id) this.proporExclusao(id);
            });
        });

        // Clique na linha inteira para ver editais vinculados
        const listaContainer = document.getElementById('programas-lista-container');
        listaContainer?.querySelectorAll('tr[data-id], .mobile-card[data-id]').forEach(el => {
            el.style.cursor = 'pointer';
            el.addEventListener('click', (e) => {
                if (e.target.closest('.kebab-menu') || e.target.closest('button') || e.target.closest('a')) return;
                const id = el.dataset.id;
                window.location.hash = `#/certames?programa=${id}`;
            });
        });
    }

    abrirModalCriacao() {
        modal.open('Novo Programa', `
            <form id="form-programa">
                <div class="form-group">
                    <label class="form-label">Nome da Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" required placeholder="Ex: Neurocirurgia">
                </div>
                <!-- ... resto do form ... -->
                <div class="form-group">
                    <label class="form-label">Tipo de Programa *</label>
                    <div class="button-group" style="margin-top: 0.5rem;">
                        <label>
                            <input type="radio" name="tipoPrograma" value="acesso-direto" checked> <span>Acesso Direto</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoPrograma" value="pre-requisito"> <span>Pré-requisito</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoPrograma" value="area-atuacao"> <span>Área de Atuação</span>
                        </label>
                    </div>
                </div>
                <div class="form-group" id="pre-req-group" style="display: none;">
                    <label class="form-label">Especialidade Base (Pré-requisito/Área)</label>
                    <div id="searchable-select-container"></div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar Proposta</button>`);

        // Setup Searchable Select
        const searchableContainer = document.getElementById('searchable-select-container');
        if (searchableContainer) {
            const options = [
                { id: QUALQUER_ESPECIALIDADE_ID, label: QUALQUER_ESPECIALIDADE_LABEL },
                ...this.programas.map(p => ({ id: p.id, label: p.especialidade }))
            ];
            new SearchableSelect(searchableContainer, {
                options,
                name: 'preRequisitosIds',
                multiple: true,
                placeholder: 'Buscar especialidade...'
            });
        }

        // Logica para exibir/ocultar seletor de pre-requisito
        const radios = document.querySelectorAll('input[name="tipoPrograma"]');
        const preReqGroup = document.getElementById('pre-req-group');

        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'acesso-direto') {
                    preReqGroup.style.display = 'none';
                } else {
                    preReqGroup.style.display = 'block';
                }
            });
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacao());
    }

    async salvarCriacao() {
        const form = document.getElementById('form-programa');
        const formData = new FormData(form);
        const especialidade = formData.get('especialidade')?.trim();
        const tipoPrograma = formData.get('tipoPrograma');
        const justificativa = formData.get('justificativa')?.trim();

        if (!especialidade || !justificativa || justificativa.length < 5) {
            Toast.error('Preencha os campos obrigatórios corretamente');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            // O Searchable Select unificado joga tudo em preRequisitosIds
            // Mantendo null o preRequisitoId por retrocompatibilidade com o passado
            await VotacaoService.propor('programas', 'criar', {
                especialidade,
                acessoDireto: tipoPrograma === 'acesso-direto',
                tipo: tipoPrograma,
                preRequisitoId: null,
                preRequisitosIds: tipoPrograma !== 'acesso-direto' ? formData.getAll('preRequisitosIds') : []
            }, null, usuarioId, justificativa);

            Toast.success('Criação registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEdicao(id) {
        const programa = this.programas.find(p => p.id === id || p.id == id);
        if (!programa) return;

        const tipoAtual = programa.tipo || (programa.acessoDireto ? 'acesso-direto' : 'pre-requisito');

        modal.open('Editar Programa', `
            <form id="form-programa-edit">
                <div class="form-group">
                    <label class="form-label">Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" value="${PageUtils.escapeHtml(programa.especialidade)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Tipo de Programa *</label>
                    <div class="button-group" style="margin-top: 0.5rem;">
                        <label>
                            <input type="radio" name="tipoPrograma" value="acesso-direto" ${tipoAtual === 'acesso-direto' ? 'checked' : ''}> <span>Acesso Direto</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoPrograma" value="pre-requisito" ${tipoAtual === 'pre-requisito' ? 'checked' : ''}> <span>Pré-requisito</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoPrograma" value="area-atuacao" ${tipoAtual === 'area-atuacao' ? 'checked' : ''}> <span>Área de Atuação</span>
                        </label>
                    </div>
                </div>
                <div class="form-group" id="pre-req-group-edit" style="display: ${tipoAtual === 'acesso-direto' ? 'none' : 'block'};">
                    <label class="form-label">Especialidade Base (Pré-requisito/Área)</label>
                    <div id="searchable-select-container-edit"></div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar Alterações</button>`);

        // Montar os preRequisitosIds atuais considerando tambem o preRequisitoId legado   
        let currentSelected = Array.isArray(programa.preRequisitosIds) ? [...programa.preRequisitosIds] : [];
        if (programa.preRequisitoId && !currentSelected.includes(programa.preRequisitoId)) {
            currentSelected.push(programa.preRequisitoId);
        }

        const searchableContainerEdit = document.getElementById('searchable-select-container-edit');
        if (searchableContainerEdit) {
            const options = [
                { id: QUALQUER_ESPECIALIDADE_ID, label: QUALQUER_ESPECIALIDADE_LABEL },
                ...this.programas.filter(p => p.id != id).map(p => ({ id: p.id, label: p.especialidade }))
            ];
            new SearchableSelect(searchableContainerEdit, {
                options,
                selectedIds: currentSelected.map(String),
                name: 'preRequisitosIds',
                multiple: true,
                placeholder: 'Buscar especialidade...'
            });
        }

        const radios = document.querySelectorAll('input[name="tipoPrograma"]');
        const preReqGroup = document.getElementById('pre-req-group-edit');

        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'acesso-direto') {
                    preReqGroup.style.display = 'none';
                } else {
                    preReqGroup.style.display = 'block';
                }
            });
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicao(id));
    }

    async salvarEdicao(id) {
        const form = document.getElementById('form-programa-edit');
        const formData = new FormData(form);
        const justificativa = formData.get('justificativa')?.trim();
        if (!justificativa || justificativa.length < 5) {
            Toast.error('Justificativa obrigatória');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'editar', {
                especialidade: formData.get('especialidade').trim(),
                acessoDireto: formData.get('tipoPrograma') === 'acesso-direto',
                tipo: formData.get('tipoPrograma'),
                preRequisitoId: null, // migrado para ids abaixo
                preRequisitosIds: formData.get('tipoPrograma') !== 'acesso-direto' ? formData.getAll('preRequisitosIds') : []
            }, id, usuarioId, justificativa);

            Toast.success('Edição registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async proporExclusao(id) {
        const justificativa = await modal.confirmJustification('Remover Especialidade', 'Confirma a proposta de remoção?');
        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'deletar', null, id, usuarioId, justificativa);
            Toast.success('Proposta de exclusão enviada!');
        } catch (error) {
            Toast.error(error.message);
        }
    }


}
