import { ProgramasDAO } from '../db/ProgramasDAO.js';
import { VotacaoService } from '../db/VotacaoService.js';
import { VotacoesDAO } from '../db/VotacoesDAO.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';
import { formatarCadeiaPreRequisito } from '../utils/formatters.js';

export class ProgramasPage {
    constructor() {
        this.programas = [];
        this.filtro = '';
    }

    async mount(container) {
        container.innerHTML = '<div class="text-center">Carregando...</div>';

        try {
            this.programas = await ProgramasDAO.listarTodos();
            this.render(container);
            this.bindEvents();
        } catch (error) {
            container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro: ${error.message}</p></div>`;
        }
    }

    unmount() {
        modal.close();
    }

    render(container) {
        const acessoDireto = this.programas.filter(p => p.acessoDireto);
        const comPreRequisito = this.programas.filter(p => !p.acessoDireto && p.preRequisitoId);

        const filtrar = (lista) => {
            if (!this.filtro) return lista;
            return lista.filter(p => p.especialidade.toLowerCase().includes(this.filtro.toLowerCase()));
        };

        const agruparPorPreRequisito = (programas) => {
            const grupos = {};
            programas.forEach(p => {
                const preReq = this.programas.find(pr => pr.id === p.preRequisitoId);
                const chave = preReq ? preReq.especialidade : 'Outros';
                if (!grupos[chave]) grupos[chave] = [];
                grupos[chave].push(p);
            });
            return grupos;
        };

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">🩺 Programas de Residência</h1>
                <button class="btn btn-primary" id="btn-novo-programa">+ Novo Programa</button>
            </div>
            
            <div class="filters">
                <div class="filter-group">
                    <label class="filter-label">Filtrar por nome</label>
                    <input type="text" class="filter-input" id="filtro-nome" placeholder="Digite para filtrar..." value="${this.escapeHtml(this.filtro)}">
                </div>
            </div>

            <div class="tabs">
                <button class="tab active" data-tab="acesso-direto">Acesso Direto</button>
                <button class="tab" data-tab="pre-requisito">Com Pré-requisito</button>
            </div>

            <div id="tab-acesso-direto" class="tab-content">
                ${filtrar(acessoDireto).length === 0
                ? '<div class="empty-state"><p class="text-muted">Nenhum programa de acesso direto.</p></div>'
                : `<div class="grid-3">
                        ${filtrar(acessoDireto).map(p => `
                            <div class="card" data-id="${p.id}">
                                <div class="card-header">
                                    <h3 class="card-title">${this.escapeHtml(p.especialidade)}</h3>
                                    <span class="badge badge-success">Acesso Direto</span>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-sm btn-secondary btn-editar">✏️ Editar</button>
                                    <button class="btn btn-sm btn-danger btn-excluir">🗑️ Excluir</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>`
            }
            </div>

            <div id="tab-pre-requisito" class="tab-content hidden">
                ${filtrar(comPreRequisito).length === 0
                ? '<div class="empty-state"><p class="text-muted">Nenhum programa com pré-requisito.</p></div>'
                : (() => {
                    const grupos = agruparPorPreRequisito(filtrar(comPreRequisito));
                    return Object.entries(grupos).map(([preReq, programas]) => `
                            <div class="card mb-4">
                                <h3 class="card-section-title">Pré-requisito: ${this.escapeHtml(preReq)}</h3>
                                <div class="grid-3">
                                    ${programas.map(p => {
                        const cadeia = formatarCadeiaPreRequisito(p.id, this.programas);
                        return `
                                            <div class="card" data-id="${p.id}">
                                                <div class="card-header">
                                                    <h3 class="card-title">${this.escapeHtml(p.especialidade)}</h3>
                                                </div>
                                                <div class="card-body">
                                                    <p class="text-sm text-muted">${this.escapeHtml(cadeia)}</p>
                                                </div>
                                                <div class="card-actions">
                                                    <button class="btn btn-sm btn-secondary btn-editar">✏️ Editar</button>
                                                    <button class="btn btn-sm btn-danger btn-excluir">🗑️ Excluir</button>
                                                </div>
                                            </div>
                                        `;
                    }).join('')}
                                </div>
                            </div>
                        `).join('');
                })()
            }
            </div>
        `;
    }

    bindEvents() {
        document.getElementById('btn-novo-programa')?.addEventListener('click', () => this.abrirModalCriacao());

        document.getElementById('filtro-nome')?.addEventListener('input', (e) => {
            this.filtro = e.target.value;
            this.render(document.getElementById('app-content'));
            this.bindEvents();
        });

        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
                tab.classList.add('active');
                document.getElementById(`tab-${tab.dataset.tab}`).classList.remove('hidden');
            });
        });

        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.abrirModalEdicao(id);
            });
        });

        document.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.proporExclusao(id);
            });
        });
    }

    abrirModalCriacao() {
        modal.open('Novo Programa', `
            <form id="form-programa">
                <div class="form-group">
                    <label class="form-label">Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" required>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" name="acessoDireto" checked> Acesso Direto
                    </label>
                </div>
                <div class="form-group" id="pre-req-group" style="display: none;">
                    <label class="form-label">Pré-requisito (opcional)</label>
                    <select class="form-select" name="preRequisitoId">
                        <option value="">Selecione...</option>
                        ${this.programas.map(p => `<option value="${p.id}">${this.escapeHtml(p.especialidade)}</option>`).join('')}
                    </select>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        const checkbox = document.querySelector('input[name="acessoDireto"]');
        const preReqGroup = document.getElementById('pre-req-group');
        checkbox?.addEventListener('change', () => {
            preReqGroup.style.display = checkbox.checked ? 'none' : 'block';
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacao());
    }

    async salvarCriacao() {
        const form = document.getElementById('form-programa');
        const formData = new FormData(form);
        const especialidade = formData.get('especialidade')?.trim();
        const acessoDireto = formData.get('acessoDireto') === 'on';
        const preRequisitoId = formData.get('preRequisitoId') || null;

        if (!especialidade) {
            Toast.error('Especialidade é obrigatória');
            return;
        }

        if (!acessoDireto && !preRequisitoId) {
            Toast.error('Programas sem acesso direto devem ter pré-requisito');
            return;
        }

        try {
            // Verificar duplicidade no banco
            const existeNoBanco = await ProgramasDAO.buscarPorEspecialidade(especialidade);
            if (existeNoBanco) {
                Toast.error(`Já existe um programa com a especialidade "${especialidade}".`);
                return;
            }

            // Verificar duplicidade em votações pendentes
            const votacoesPendentes = await VotacoesDAO.listarPorStatus('pendente');
            const duplicadaPendente = votacoesPendentes.find(v =>
                v.entidade === 'programas' &&
                v.operacao === 'criar' &&
                v.dadosNovos?.especialidade?.toLowerCase() === especialidade.toLowerCase()
            );

            if (duplicadaPendente) {
                Toast.error(`Já existe uma proposta pendente para "${especialidade}".`);
                return;
            }
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'criar', {
                especialidade,
                acessoDireto,
                preRequisitoId: acessoDireto ? null : preRequisitoId
            }, null, usuarioId);

            Toast.success('Proposta enviada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEdicao(id) {
        const programa = this.programas.find(p => p.id === id);
        if (!programa) return;

        modal.open('Editar Programa', `
            <form id="form-programa-edit">
                <div class="form-group">
                    <label class="form-label">Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" value="${this.escapeHtml(programa.especialidade)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">
                        <input type="checkbox" name="acessoDireto" ${programa.acessoDireto ? 'checked' : ''}> Acesso Direto
                    </label>
                </div>
                <div class="form-group" id="pre-req-group-edit" style="display: ${programa.acessoDireto ? 'none' : 'block'};">
                    <label class="form-label">Pré-requisito (opcional)</label>
                    <select class="form-select" name="preRequisitoId">
                        <option value="">Selecione...</option>
                        ${this.programas.filter(p => p.id !== id).map(p => `
                            <option value="${p.id}" ${p.id === programa.preRequisitoId ? 'selected' : ''}>
                                ${this.escapeHtml(p.especialidade)}
                            </option>
                        `).join('')}
                    </select>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        const checkbox = document.querySelector('input[name="acessoDireto"]');
        const preReqGroup = document.getElementById('pre-req-group-edit');
        checkbox?.addEventListener('change', () => {
            preReqGroup.style.display = checkbox.checked ? 'none' : 'block';
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicao(id));
    }

    async salvarEdicao(id) {
        const form = document.getElementById('form-programa-edit');
        const formData = new FormData(form);
        const especialidade = formData.get('especialidade')?.trim();
        const acessoDireto = formData.get('acessoDireto') === 'on';
        const preRequisitoId = formData.get('preRequisitoId') || null;

        if (!especialidade) {
            Toast.error('Especialidade é obrigatória');
            return;
        }

        try {
            // Verificar duplicidade no banco (ignorando o próprio registro)
            const existeNoBanco = await ProgramasDAO.buscarPorEspecialidade(especialidade);
            if (existeNoBanco && existeNoBanco.id !== id) {
                Toast.error(`Já existe outro programa com a especialidade "${especialidade}".`);
                return;
            }

            // Verificar duplicidade em votações pendentes
            const votacoesPendentes = await VotacoesDAO.listarPorStatus('pendente');
            const duplicadaPendente = votacoesPendentes.find(v =>
                v.entidade === 'programas' &&
                v.uid !== id && // Ignorar se for a própria votação (se o ID for o mesmo)
                (v.operacao === 'criar' || v.operacao === 'editar') &&
                v.dadosNovos?.especialidade?.toLowerCase() === especialidade.toLowerCase()
            );

            if (duplicadaPendente && duplicadaPendente.entidadeId !== id) {
                Toast.error(`Já existe uma proposta pendente que utiliza o nome "${especialidade}".`);
                return;
            }
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'editar', {
                especialidade,
                acessoDireto,
                preRequisitoId: acessoDireto ? null : preRequisitoId
            }, id, usuarioId);

            Toast.success('Proposta de edição enviada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async proporExclusao(id) {
        if (!confirm('Tem certeza que deseja propor a exclusão deste programa?')) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'deletar', null, id, usuarioId);
            Toast.success('Proposta de exclusão enviada! Aguardando votação.');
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
