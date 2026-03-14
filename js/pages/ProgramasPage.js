/**
 * @file ProgramasPage.js
 * @description Modulo responsavel pela gestao visual dos programas de residencia medica.
 */

import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { VotacoesDAO } from '../db/daos/VotacoesDAO.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';
import { SearchableSelect } from '../components/SearchableSelect.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL } from '../utils/constants.js';

/**
 * @class ProgramasPage
 * @description Controlador da interface de Programas.
 */
export class ProgramasPage {
    constructor() {
        this.programas = [];
        this.filtro = '';
    }

    async mount(container) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center">Carregando catálogo de especialidades...</div>';

        try {
            this.programas = await ProgramasDAO.listarTodos();
            this.render(this.container);
            this.bindEvents();

            this.unsubscribe = FireproofService.subscribe(() => this.refresh());
        } catch (error) {
            this.container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro crítico: ${error.message}</p></div>`;
        }
    }

    unmount() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        modal.close();
        // Limpa FAB
        window.dispatchEvent(new CustomEvent('update-fab', { detail: { show: false } }));
    }

    async refresh() {
        if (!this.container) return;
        try {
            this.programas = await ProgramasDAO.listarTodos();
            if (this.container.querySelector('.filters')) {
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
        window.dispatchEvent(new CustomEvent('update-fab', {
            detail: {
                show: true,
                action: () => this.abrirModalCriacao(),
                icon: 'ph ph-plus',
                title: 'Novo Programa'
            }
        }));

        if (!container.querySelector('.page-header')) {
            container.innerHTML = `
                <div class="page-header">
                    <h1 class="page-title">🩺 Programas de Residência</h1>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-primary" id="btn-novo-programa">+ Novo Programa</button>
                    </div>
                </div>
                
                <div class="filters">
                    <div class="filter-group">
                        <label class="filter-label">Filtrar por nome da especialidade</label>
                        <input type="text" class="filter-input" id="filtro-nome" placeholder="Ex: Cardiologia..." value="${this.escapeHtml(this.filtro)}">
                    </div>
                </div>
                
                <div id="programas-lista-container">
                    <div class="text-center p-10">Carregando lista...</div>
                </div>
            `;
        }

        this.renderList();
    }

    renderList() {
        const listaContainer = document.getElementById('programas-lista-container');
        if (!listaContainer) return;

        // Classifica os programas em 3 categorias
        const acessoDireto = this.programas
            .filter(p => p.acessoDireto && p.tipo !== 'area-atuacao')
            .sort((a, b) => a.especialidade.localeCompare(b.especialidade, 'pt-BR'));

        const comPreRequisito = this.programas
            .filter(p => !p.acessoDireto && p.tipo !== 'area-atuacao' && (p.preRequisitoId || (p.preRequisitosIds && p.preRequisitosIds.length > 0)))
            .sort((a, b) => a.especialidade.localeCompare(b.especialidade, 'pt-BR'));

        const areasAtuacao = this.programas
            .filter(p => p.tipo === 'area-atuacao')
            .sort((a, b) => a.especialidade.localeCompare(b.especialidade, 'pt-BR'));

        const filtrar = (lista) => {
            if (!this.filtro || this.filtro.length < 3) return lista;
            return lista.filter(p => p.especialidade.toLowerCase().includes(this.filtro.toLowerCase()));
        };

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
            if (lista.length === 0) return '<p class="text-sm text-muted italic ml-4">Nenhum programa nesta categoria.</p>';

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
                                        <td><strong>${this.escapeHtml(p.especialidade)}</strong></td>
                                        ${opcoes.preReq ? `<td>${this.escapeHtml(resolverPreReq(p))}</td>` : ''}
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
                                    <button class="kebab-item btn-editar" data-id="${p.id}" title="Editar">✏️</button>
                                    <button class="kebab-item text-danger btn-excluir" data-id="${p.id}" title="Excluir">🗑️</button>
                                </div>
                            </div>
                            <h3 class="mobile-card-title" style="margin-bottom: ${opcoes.preReq ? '0.5rem' : '0'}">${this.escapeHtml(p.especialidade)}</h3>
                            
                            ${opcoes.preReq ? `
                                <div class="mobile-card-info">
                                    <div class="mobile-card-info-item">
                                        <i class="ph ph-link" style="font-size: 0.8rem; opacity: 0.7;"></i>
                                        <span class="text-xs font-semibold text-muted">${this.escapeHtml(resolverPreReq(p))}</span>
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            `;

            return desktopHtml + mobileHtml;
        };

        listaContainer.innerHTML = `
            <section class="mb-10">
                <h2 class="section-title" style="margin-bottom: 1.25rem;">🟢 Acesso Direto <span class="badge badge-success">${filtrar(acessoDireto).length}</span></h2>
                ${renderizarTabela(filtrar(acessoDireto))}
            </section>

            <section class="mb-10">
                <h2 class="section-title" style="margin-bottom: 1.25rem;">🔗 Com Pré-requisito <span class="badge badge-info">${filtrar(comPreRequisito).length}</span></h2>
                ${renderizarTabela(filtrar(comPreRequisito), { preReq: true })}
            </section>

            <section class="mb-10">
                <h2 class="section-title" style="margin-bottom: 1.25rem;">📋 Área de Atuação <span class="badge badge-warning">${filtrar(areasAtuacao).length}</span></h2>
                ${renderizarTabela(filtrar(areasAtuacao), { preReq: true })}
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
        // Kebab menus
        document.querySelectorAll('.kebab-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const menu = trigger.parentElement;

                document.querySelectorAll('.kebab-menu.active').forEach(m => {
                    if (m !== menu) m.classList.remove('active');
                });

                menu.classList.toggle('active');
            });
        });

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

        // Fecha kebabs ao clicar fora
        document.addEventListener('click', () => {
            document.querySelectorAll('.kebab-menu.active').forEach(m => m.classList.remove('active'));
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
                    <input type="text" class="form-input" name="especialidade" value="${this.escapeHtml(programa.especialidade)}" required>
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

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
