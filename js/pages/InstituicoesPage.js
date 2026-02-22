/**
 * @file InstituicoesPage.js
 * @description Pagina de gerenciamento de Instituicoes.
 * Permite listar, criar, editar e propor a exclusao de instituicoes de ensino 
 * que oferecem programas de residencia medica. Faz uso do VotacaoService para 
 * registrar alteracoes de forma distribuida.
 */

import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { VotacaoService } from '../db/VotacaoService.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';

/**
 * @class InstituicoesPage
 * @description Controlador da view de Instituicoes.
 */
export class InstituicoesPage {
    constructor() {
        /** @type {Array<Object>} Lista local de instituicoes carregadas do banco. */
        this.instituicoes = [];
    }

    /**
     * Ciclo de vida: Montagem da pagina no container especificado.
     * @async
     * @param {HTMLElement} container 
     */
    async mount(container) {
        container.innerHTML = '<div class="text-center">Carregando instituicoes...</div>';

        try {
            // Busca dados atualizados do IndexedDB
            this.instituicoes = await InstituicoesDAO.listarTodas();

            // Renderiza o HTML base e vincula eventos de interacao
            this.render(container);
            this.bindEvents();
        } catch (error) {
            container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro ao carregar: ${error.message}</p></div>`;
        }
    }

    /**
     * Ciclo de vida: Limpeza ao sair da pagina.
     */
    unmount() {
        modal.close();
    }

    /**
     * Constroi a estrutura HTML da pagina.
     * @param {HTMLElement} container 
     */
    render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">🏢 Instituições</h1>
                <button class="btn btn-primary" id="btn-nova-instituicao">+ Nova Instituição</button>
            </div>
            
            ${this.instituicoes.length === 0
                ? '<div class="empty-state"><div class="empty-state-icon">🏢</div><div class="empty-state-title">Nenhuma instituição cadastrada</div></div>'
                : `<div class="grid-2">
                    ${this.instituicoes.map(inst => `
                        <div class="card" data-id="${inst.id}">
                            <div class="card-header">
                                <h3 class="card-title">${this.escapeHtml(inst.nome)}</h3>
                            </div>
                            <div class="card-body">
                                ${inst.sigla ? `<p><strong>Sigla:</strong> ${this.escapeHtml(inst.sigla)}</p>` : ''}
                                ${inst.uf ? `<p><strong>UF:</strong> ${this.escapeHtml(inst.uf)}</p>` : ''}
                                ${inst.cidade ? `<p><strong>Cidade:</strong> ${this.escapeHtml(inst.cidade)}</p>` : ''}
                                ${inst.site ? `<p><strong>Site:</strong> <a href="${this.escapeHtml(inst.site)}" target="_blank" class="text-primary">Link</a></p>` : ''}
                            </div>
                            <div class="card-actions mt-4">
                                <button class="btn btn-sm btn-secondary btn-editar" title="Editar dados">✏️ Editar</button>
                                <button class="btn btn-sm btn-danger btn-excluir" title="Propor exclusão">🗑️ Excluir</button>
                            </div>
                        </div>
                    `).join('')}
                </div>`
            }
        `;
    }

    /**
     * Atribui ouvintes de clique aos botoes funcionais da pagina.
     */
    bindEvents() {
        // Evento para abrir formulário de criação
        document.getElementById('btn-nova-instituicao')?.addEventListener('click', () => this.abrirModalCriacao());

        // Delega eventos de edição para cada card
        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.abrirModalEdicao(id);
            });
        });

        // Delega eventos de exclusão (proposta)
        document.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.proporExclusao(id);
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
                        <label class="form-label">Sigla (opcional)</label>
                        <input type="text" class="form-input" name="sigla" placeholder="USP">
                    </div>
                    <div class="form-group">
                        <label class="form-label">UF (opcional)</label>
                        <input type="text" class="form-input" name="uf" maxlength="2" placeholder="SP">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Cidade (opcional)</label>
                    <input type="text" class="form-input" name="cidade" placeholder="São Paulo">
                </div>
                <div class="form-group">
                    <label class="form-label">Site (opcional)</label>
                    <input type="url" class="form-input" name="site" placeholder="https://...">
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

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';

            // Registra a proposta na rede P2P
            await VotacaoService.propor('instituicoes', 'criar', {
                nome: dados.nome.trim(),
                sigla: dados.sigla?.trim() || null,
                uf: dados.uf?.trim().toUpperCase() || null,
                cidade: dados.cidade?.trim() || null,
                site: dados.site?.trim() || null
            }, null, usuarioId);

            Toast.success('Proposta enviada! Aguardando votação da rede.');
            modal.close();
            // A pagina sera atualizada automaticamente quando o consenso for atingido e o evento emitido
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Interface: Modal para edicao de instituicao existente.
     * @param {string|number} id - ID da instituicao no banco local.
     */
    async abrirModalEdicao(id) {
        const instituicao = this.instituicoes.find(i => i.id === id || i.id == id);
        if (!instituicao) return;

        modal.open('Editar Instituição', `
            <form id="form-instituicao-edit">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" value="${this.escapeHtml(instituicao.nome)}" required>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Sigla (opcional)</label>
                        <input type="text" class="form-input" name="sigla" value="${this.escapeHtml(instituicao.sigla || '')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">UF (opcional)</label>
                        <input type="text" class="form-input" name="uf" value="${this.escapeHtml(instituicao.uf || '')}" maxlength="2">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Cidade (opcional)</label>
                    <input type="text" class="form-input" name="cidade" value="${this.escapeHtml(instituicao.cidade || '')}">
                </div>
                <div class="form-group">
                    <label class="form-label">Site (opcional)</label>
                    <input type="url" class="form-input" name="site" value="${this.escapeHtml(instituicao.site || '')}">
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

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('instituicoes', 'editar', {
                nome: dados.nome.trim(),
                sigla: dados.sigla?.trim() || null,
                uf: dados.uf?.trim().toUpperCase() || null,
                cidade: dados.cidade?.trim() || null,
                site: dados.site?.trim() || null
            }, id, usuarioId);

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
        if (!confirm('Tem certeza que deseja propor a exclusão desta instituição? Esta ação requer aprovação da rede.')) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('instituicoes', 'deletar', null, id, usuarioId);
            Toast.success('Proposta de exclusão enviada! Os dados sumirão após o consenso.');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Sanitizador de string para evitar XSS ao injetar no HTML.
     * @param {string} text 
     * @returns {string} Texto escapado.
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

