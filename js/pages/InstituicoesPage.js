/**
 * @file InstituicoesPage.js
 * @description Pagina de gerenciamento de Instituicoes.
 * Permite listar, criar, editar e propor a exclusao de instituicoes de ensino 
 * que oferecem programas de residencia medica. Faz uso do VotacaoService para 
 * registrar alteracoes de forma distribuida.
 */

import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { PageUtils } from '../utils/pageUtils.js';
import { modal } from '../components/ui/Modal.js';
import { Toast } from '../components/ui/Toast.js';
import { UIStates } from '../utils/uiStates.js';

/**
 * @class InstituicoesPage
 * @description Controlador da view de Instituicoes.
 */
export class InstituicoesPage {
    constructor() {
        /** @type {Array<Object>} Lista local de instituicoes carregadas do banco. */
        this.instituicoes = [];
        /** @type {string} Termo de busca para filtragem dinamica. */
        this.filtro = '';
        /** @type {boolean} Flag para sincronização ativa P2P. */
        this._isSyncing = false;
    }

    /**
     * Ciclo de vida: Montagem da pagina no container especificado.
     * @async
     * @param {HTMLElement} container 
     * @param {Object} params - Parâmetros da URL
     */
    async mount(container, params = {}) {
        this.container = container;
        
        // Se a URL contiver um ID, delega a renderização para a visão de detalhes
        if (params.id) {
            import('../components/features/views/InstituicaoDetailView.js').then(async (module) => {
                const { InstituicaoDetailView } = module;
                this.detailView = new InstituicaoDetailView(this);
                await this.detailView.mount(this.container, params);
            });
            return; // Interrompe a execução da lista
        }

        // Renderiza a estrutura básica IMEDIATAMENTE (Layout Shell)
        this.render(this.container);

        try {
            // Busca dados 
            this.instituicoes = await InstituicoesDAO.listarTodas();
            this.renderList();
            this.bindEvents();

            // Configura auto-refresh apenas para mudanças em instituições
            this.unsubscribe = FireproofService.subscribe((updates) => {
                if (!updates || updates.some(d => d.type === 'instituicoes')) {
                    this.refresh();
                }
            });

            // Eventos de P2P Sync (Vindos do FireproofService)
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
            PageUtils.renderState(this.container, 'error', `Erro ao carregar: ${error.message}`);
        }
    }

    /**
     * Ciclo de vida: Limpeza ao sair da pagina.
     */
    unmount() {
        if (this.detailView && this.detailView.unmount) {
            this.detailView.unmount();
        }
        if (this.unsubscribe) this.unsubscribe();
        window.removeEventListener('sync-started', this._onSyncStart);
        window.removeEventListener('sync-finished', this._onSyncEnd);
    }

    /**
     * Recarrega os dados e atualiza a interface mantendo filtros se possivel.
     * @async
     */
    async refresh() {
        if (!this.container) return;
        try {
            this.instituicoes = await InstituicoesDAO.listarTodas();
            this.renderList();
        } catch (e) {
            console.warn('Erro ao atualizar lista de instituições em background:', e);
        }
    }

    /**
     * Constroi a estrutura HTML base da pagina.
     * @param {HTMLElement} container 
     */
    render(container) {
        // Configura FAB para Nova Instituição
        PageUtils.setupFAB(true, () => this.abrirModalCriacao(), 'ph ph-plus', 'Nova Instituição');

        // Se a estrutura base não existe, cria
        const filtrosHTML = `
            <div class="filter-group">
                <label class="filter-label"><i class="ph ph-magnifying-glass"></i> Nome ou sigla</label>
                <input type="text" class="form-input" id="filtro-inst" placeholder="Ex: USP, Unicamp..." value="${PageUtils.escapeHtml(this.filtro)}">
            </div>
        `;

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title font-heading flex items-center gap-3">
                    🏢 Instituições
                </h1>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="btn btn-primary" id="btn-nova-instituicao">+ Nova Instituição</button>
                </div>
            </div>

            ${PageUtils.renderFilterCard(filtrosHTML, 'Filtro de Instituições')}
            
            <div id="instituicoes-lista-container">
                <!-- Inicia com Skeleton de Tabela (Desktop) -->
                <div class="desktop-only border rounded-xl overflow-hidden bg-white">
                    ${UIStates.tableSkeleton(5, 4)}
                </div>
                <!-- Skeleton de Cards (Mobile) -->
                <div class="mobile-only mt-4">
                    ${UIStates.cardSkeleton(3)}
                </div>
            </div>
        `;
        PageUtils.bindFilterEvents(container);

        this.renderList();
    }

    /**
     * Atualiza apenas a tabela de resultados.
     */
    renderList() {
        const listaContainer = document.getElementById('instituicoes-lista-container');
        if (!listaContainer) return;

        const filtradas = this.instituicoes.filter(i => {
            if (!this.filtro || this.filtro.length < 3) return true;
            const f = this.filtro.toLowerCase();
            return i.nome.toLowerCase().includes(f) || (i.sigla && i.sigla.toLowerCase().includes(f));
        }).sort((a, b) => a.nome.localeCompare(b.nome));

        if (filtradas.length === 0 && !this._isSyncing) {
            listaContainer.innerHTML = UIStates.emptyState({
                title: 'Nenhuma instituição encontrada',
                message: 'Ainda não há instituições registradas ou o filtro não retornou resultados.',
                icon: 'ph ph-buildings',
                cta: `<button class="btn btn-primary btn-sm" onclick="app.router.currentPage.abrirModalCriacao()">+ Nova Instituição</button>`
            });
            return;
        }

        const syncPlaceholderDesktop = this._isSyncing ? `
            <tr class="sync-row">
                <td colspan="5">${UIStates.tableSkeleton(1, 4)}</td>
            </tr>
        ` : '';

        const syncPlaceholderMobile = this._isSyncing ? `
            <div class="mt-4">${UIStates.cardSkeleton(1)}</div>
        ` : '';

        const desktopHtml = `
            <div class="table-container desktop-only">
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Instituição</th>
                                <th>Sigla</th>
                                <th>Localização</th>
                                <th>Site</th>
                                <th style="width: 140px; text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtradas.map(inst => `
                                <tr data-id="${inst.id}">
                                    <td><strong>${PageUtils.escapeHtml(inst.nome)}</strong></td>
                                    <td>${inst.sigla ? PageUtils.escapeHtml(inst.sigla) : '—'}</td>
                                    <td>${(inst.cidade || inst.uf) ? `${PageUtils.escapeHtml(inst.cidade || '')}${inst.cidade && inst.uf ? ', ' : ''}${PageUtils.escapeHtml(inst.uf || '')}` : '—'}</td>
                                    <td>${inst.site ? `<a href="${PageUtils.escapeHtml(inst.site)}" target="_blank" class="text-primary">Link</a>` : '—'}</td>
                                    <td style="text-align: right;" onclick="event.stopPropagation()">
                                        <div class="kebab-menu">
                                            <button class="kebab-trigger">⋮</button>
                                            <div class="kebab-content horizontal">
                                                <button class="kebab-item btn-editar" data-id="${inst.id}" title="Editar">✏️</button>
                                                <button class="kebab-item text-danger btn-excluir" data-id="${inst.id}" title="Excluir">🗑️</button>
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

        const mobileHtml = `
            <div class="mobile-cards-container mobile-only">
                ${filtradas.map(inst => `
                    <div class="mobile-card" data-id="${inst.id}">
                        <div class="kebab-menu">
                            <button class="kebab-trigger">⋮</button>
                            <div class="kebab-content horizontal">
                                <button class="kebab-item btn-editar" data-id="${inst.id}">✏️</button>
                                <button class="kebab-item text-danger btn-excluir" data-id="${inst.id}">🗑️</button>
                            </div>
                        </div>
                        ${inst.sigla ? `<span class="mobile-card-tag text-primary">${PageUtils.escapeHtml(inst.sigla)}</span>` : ''}
                        <h3 class="mobile-card-title">${PageUtils.escapeHtml(inst.nome)}</h3>
                        
                        <div class="mobile-card-info">
                            <div class="mobile-card-info-item">
                                <i class="ph ph-map-pin"></i>
                                <span>${(inst.cidade || inst.uf) ? `${PageUtils.escapeHtml(inst.cidade || '')}${inst.cidade && inst.uf ? ', ' : ''}${PageUtils.escapeHtml(inst.uf || '')}` : 'Localização não definida'}</span>
                            </div>
                            ${inst.site ? `
                                <div class="mobile-card-info-item">
                                    <i class="ph ph-globe"></i>
                                    <a href="${PageUtils.escapeHtml(inst.site)}" target="_blank" class="text-primary font-bold">Acessar Site Institucional</a>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `).join('')}
                ${syncPlaceholderMobile}
            </div>
        `;

        listaContainer.innerHTML = desktopHtml + mobileHtml;

        this.bindActionEvents();
    }

    /**
     * Atribui ouvintes de clique aos botoes funcionais da pagina.
     */
    bindEvents() {
        // Evento para abrir formulário de criação
        document.getElementById('btn-nova-instituicao')?.addEventListener('click', () => this.abrirModalCriacao());

        // Filtro dinâmico com debounce de 150ms
        let debounceTimer;
        document.getElementById('filtro-inst')?.addEventListener('input', (e) => {
            this.filtro = e.target.value;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                this.renderList();
            }, 150);
        });

        this.bindActionEvents();
    }

    /**
     * Vincula eventos que dependem da renderização da lista.
     */
    bindActionEvents() {
        // Kebab menus (Centralizado no PageUtils)
        PageUtils.bindKebabEvents(this.container);

        // Delega eventos de edição para cada linha da tabela
        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id || e.target.closest('tr')?.dataset.id;
                if (id) this.abrirModalEdicao(id);
            });
        });

        // Delega eventos de exclusão (proposta)
        document.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id || e.target.closest('tr')?.dataset.id;
                if (id) this.proporExclusao(id);
            });
        });

        // Clique na linha inteira para abrir a visualização bidirecional de detalhes
        const listaContainer = document.getElementById('instituicoes-lista-container');
        listaContainer?.querySelectorAll('tr[data-id], .mobile-card[data-id]').forEach(el => {
            el.style.cursor = 'pointer';
            el.addEventListener('click', (e) => {
                // Não redireciona se clicou nos botões de ação ou links
                if (e.target.closest('.kebab-menu') || e.target.closest('button') || e.target.closest('a')) return;
                const id = el.dataset.id;
                window.location.hash = `#/instituicoes?id=${id}`;
            });
        });


    }

    /**
     * Interface: Modal para nova instituicao.
     */
    abrirModalCriacao() {
        modal.open('Nova Instituição', `
            <form id="form-instituicao">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" required placeholder="Ex: Universidade de São Paulo">
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Sigla</label>
                        <input type="text" class="form-input" name="sigla" placeholder="USP">
                    </div>
                    <div class="form-group">
                        <label class="form-label">UF</label>
                        <input type="text" class="form-input" name="uf" maxlength="2" placeholder="SP">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Cidade</label>
                    <input type="text" class="form-input" name="cidade" placeholder="São Paulo">
                </div>
                <div class="form-group">
                    <label class="form-label">Site</label>
                    <input type="url" class="form-input" name="site" placeholder="https://...">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo desta inclusão..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacao());
    }

    /**
     * Captura os dados do formulario e submete ao VotacaoService.
     * @async
     */
    async salvarCriacao() {
        const form = document.getElementById('form-instituicao');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        // Validacao simples de frontend
        if (!dados.nome?.trim()) {
            Toast.error('Nome é obrigatório');
            return;
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';

            // Registra a proposta na rede P2P
            await VotacaoService.propor('instituicoes', 'criar', {
                nome: dados.nome.trim(),
                sigla: dados.sigla?.trim() || null,
                uf: dados.uf?.trim().toUpperCase() || null,
                cidade: dados.cidade?.trim() || null,
                site: dados.site?.trim() || null
            }, null, usuarioId, dados.justificativa.trim());

            Toast.success('Proposta enviada! Aguardando votação da rede.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Interface: Modal para edicao de instituicao existente.
     * @param {string|number} id 
     */
    async abrirModalEdicao(id, instPreCarregada = null) {
        let instituicao = instPreCarregada || this.instituicoes.find(i => i.id === id || i.id == id);
        
        // Se não estiver na lista (ex: acesso direto via Detalhes), busca no banco
        if (!instituicao) {
            instituicao = await InstituicoesDAO.buscarPorId(id);
        }
        
        if (!instituicao) return;

        modal.open('Editar Instituição', `
            <form id="form-instituicao-edit">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" value="${PageUtils.escapeHtml(instituicao.nome)}" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Sigla (opcional)</label>
                        <input type="text" class="form-input" name="sigla" value="${PageUtils.escapeHtml(instituicao.sigla || '')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">UF</label>
                        <input type="text" class="form-input" name="uf" value="${PageUtils.escapeHtml(instituicao.uf || '')}" maxlength="2">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Cidade</label>
                    <input type="text" class="form-input" name="cidade" value="${PageUtils.escapeHtml(instituicao.cidade || '')}">
                </div>
                <div class="form-group">
                    <label class="form-label">Site</label>
                    <input type="url" class="form-input" name="site" value="${PageUtils.escapeHtml(instituicao.site || '')}">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar Alterações</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicao(id));
    }

    /**
     * Submete proposta de edicao.
     * @async
     * @param {string|number} id 
     */
    async salvarEdicao(id) {
        const form = document.getElementById('form-instituicao-edit');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome?.trim()) {
            Toast.error('Nome é obrigatório');
            return;
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('instituicoes', 'editar', {
                nome: dados.nome.trim(),
                sigla: dados.sigla?.trim() || null,
                uf: dados.uf?.trim().toUpperCase() || null,
                cidade: dados.cidade?.trim() || null,
                site: dados.site?.trim() || null
            }, id, usuarioId, dados.justificativa.trim());

            Toast.success('Proposta de edição enviada para análise da rede.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Abre confirmacao para propor a delecao de uma instituicao.
     * @async
     * @param {string|number} id 
     */
    async proporExclusao(id) {
        const justificativa = await modal.confirmJustification(
            'Confirmar Exclusão',
            'Você está prestes a propor a exclusão definitiva desta instituição. Esta ação requer aprovação da rede.'
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('instituicoes', 'deletar', null, id, usuarioId, justificativa);
            Toast.success('Proposta de exclusão enviada!');
        } catch (error) {
            Toast.error(error.message);
        }
    }


}
