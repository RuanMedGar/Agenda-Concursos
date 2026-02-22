/**
 * @file ProgramasPage.js
 * @description Modulo responsavel pela gestao visual dos programas de residencia medica.
 * Organiza as especialidades em duas categorias principais: Acesso Direto e 
 * Com Pre-requisito, permitindo a criacao e edicao de dependencias entre elas.
 */

import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { VotacaoService } from '../db/VotacaoService.js';
import { VotacoesDAO } from '../db/daos/VotacoesDAO.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';
import { formatarCadeiaPreRequisito } from '../utils/formatters.js';

/**
 * @class ProgramasPage
 * @description Controlador da interface de Programas.
 */
export class ProgramasPage {
    constructor() {
        /** @type {Array<Object>} Cache local dos programas para renderizacao e filtros. */
        this.programas = [];
        /** @type {string} Termo de busca para filtragem dinamica. */
        this.filtro = '';
    }

    /**
     * Inicializa a pagina carregando os programas e renderizando o layout inicial.
     * @async
     * @param {HTMLElement} container - Local de injecao do HTML.
     */
    async mount(container) {
        container.innerHTML = '<div class="text-center">Carregando catálogo de especialidades...</div>';

        try {
            this.programas = await ProgramasDAO.listarTodos();
            this.render(container);
            this.bindEvents();
        } catch (error) {
            container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro crítico: ${error.message}</p></div>`;
        }
    }

    /**
     * Termina processos da pagina, como fechar modais residuais.
     */
    unmount() {
        modal.close();
    }

    /**
     * Renderiza a interface da pagina, incluindo abas e listas filtradas.
     * @param {HTMLElement} container 
     */
    render(container) {
        // Divide os programas em grupos logicos baseados nas regras de acesso
        const acessoDireto = this.programas.filter(p => p.acessoDireto);
        const comPreRequisito = this.programas.filter(p => !p.acessoDireto && (p.preRequisitoId || (p.preRequisitosIds && p.preRequisitosIds.length > 0)));

        /**
         * Funcao auxiliar para filtrar listas baseado no input de busca do usuario.
         * @param {Array} lista 
         */
        const filtrar = (lista) => {
            if (!this.filtro) return lista;
            return lista.filter(p => p.especialidade.toLowerCase().includes(this.filtro.toLowerCase()));
        };

        /**
         * Agrupa programas que exigem pre-requisito pelo nome da especialidade "pai".
         * Melhora a leitura visual ao categorizar sub-especialidades.
         * @param {Array} programas 
         */
        const agruparPorPreRequisito = (programas) => {
            const grupos = {};
            programas.forEach(p => {
                let chaves = [];
                if (p.tipo === 'area-atuacao' && p.preRequisitosIds && p.preRequisitosIds.length > 0) {
                    chaves = p.preRequisitosIds.map(id => {
                        const pr = this.programas.find(pr => pr.id == id);
                        return pr ? pr.especialidade : 'Desconhecido';
                    });
                } else {
                    const preReq = this.programas.find(pr => pr.id == p.preRequisitoId);
                    chaves = [preReq ? preReq.especialidade : 'Desconhecido'];
                }
                const chave = chaves.join(' / ');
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
                    <label class="filter-label">Filtrar por nome da especialidade</label>
                    <input type="text" class="filter-input" id="filtro-nome" placeholder="Ex: Cardiologia..." value="${this.escapeHtml(this.filtro)}">
                </div>
            </div>

            <div class="tabs">
                <button class="tab active" data-tab="acesso-direto">Acesso Direto</button>
                <button class="tab" data-tab="pre-requisito">Com Pré-requisito</button>
            </div>

            <div id="tab-acesso-direto" class="tab-content">
                ${filtrar(acessoDireto).length === 0
                ? '<div class="empty-state"><p class="text-muted">Nenhum programa encontrado para o filtro aplicado.</p></div>'
                : `<div class="grid-3">
                        ${filtrar(acessoDireto).map(p => `
                            <div class="card" data-id="${p.id}">
                                <div class="card-header">
                                    <h3 class="card-title">${this.escapeHtml(p.especialidade)}</h3>
                                    <span class="badge badge-success">Direto</span>
                                </div>
                                <div class="card-actions">
                                    <button class="btn btn-sm btn-secondary btn-editar" title="Editar Programa">✏️ Editar</button>
                                    <button class="btn btn-sm btn-danger btn-excluir" title="Excluir Programa">🗑️ Excluir</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>`
            }
            </div>

            <div id="tab-pre-requisito" class="tab-content hidden">
                ${filtrar(comPreRequisito).length === 0
                ? '<div class="empty-state"><p class="text-muted">Nenhum programa com pré-requisito encontrado.</p></div>'
                : (() => {
                    const grupos = agruparPorPreRequisito(filtrar(comPreRequisito));
                    return Object.entries(grupos).map(([preReq, programas]) => `
                            <div class="card mb-4">
                                <h3 class="card-section-title">Nível superior: ${this.escapeHtml(preReq)}</h3>
                                <div class="grid-3">
                                    ${programas.map(p => {
                        const cadeia = formatarCadeiaPreRequisito(p.id, this.programas);
                        return `
                                            <div class="card" data-id="${p.id}">
                                                <div class="card-header">
                                                    <h3 class="card-title">${this.escapeHtml(p.especialidade)}</h3>
                                                    ${p.tipo === 'area-atuacao' ? '<span class="badge badge-warning text-xs">Área de Atuação</span>' : ''}
                                                </div>
                                                <div class="card-body">
                                                    <p class="text-sm text-muted">Cadeia: ${this.escapeHtml(cadeia)}</p>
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

    /**
     * Configura ouvintes de interacao para filtros, abas e acoes nos cards.
     */
    bindEvents() {
        // Novo programa
        document.getElementById('btn-novo-programa')?.addEventListener('click', () => this.abrirModalCriacao());

        // Filtro dinamico (Search as you type)
        document.getElementById('filtro-nome')?.addEventListener('input', (e) => {
            this.filtro = e.target.value;
            this.render(document.getElementById('app-content'));
            this.bindEvents();
        });

        // Alternancia de abas
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
                tab.classList.add('active');
                document.getElementById(`tab-${tab.dataset.tab}`).classList.remove('hidden');
            });
        });

        // Edicao
        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.abrirModalEdicao(id);
            });
        });

        // Exclusao
        document.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.proporExclusao(id);
            });
        });
    }

    /**
     * Interface: Modal para cadastro de novo programa.
     */
    abrirModalCriacao() {
        modal.open('Novo Programa', `
            <form id="form-programa">
                <div class="form-group">
                    <label class="form-label">Nome da Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" required placeholder="Ex: Neurocirurgia">
                </div>
                <div class="form-group">
                    <label class="form-label">Tipo de Programa *</label>
                    <div style="display: flex; gap: 1rem; align-items: center; margin-top: 0.5rem; flex-wrap: wrap;">
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="acesso-direto" checked> Acesso Direto
                        </label>
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="pre-requisito"> Pré-requisito
                        </label>
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="area-atuacao"> Área de Atuação / Ano Adicional
                        </label>
                    </div>
                </div>
                <div class="form-group" id="pre-req-group" style="display: none;">
                    <label class="form-label">Especialidade Base (Pré-requisito)</label>
                    <div id="pre-req-single">
                        <select class="form-select" name="preRequisitoId">
                            <option value="">Selecione a especialidade base...</option>
                            ${this.programas.map(p => `<option value="${p.id}">${this.escapeHtml(p.especialidade)}</option>`).join('')}
                        </select>
                    </div>
                    <div id="pre-req-multiple" style="display: none; max-height: 12rem; overflow-y: auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; padding: 0.5rem;">
                        ${this.programas.length === 0 ? '<p class="text-xs text-muted">Nenhum programa cadastrado.</p>' : this.programas.map(p => `
                            <label style="display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0; cursor: pointer;">
                                <input type="checkbox" name="preRequisitosIds" value="${p.id}"> ${this.escapeHtml(p.especialidade)}
                            </label>
                        `).join('')}
                    </div>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar Proposta</button>`);

        // Logica para exibir/ocultar seletor de pre-requisito baseado no tipo escolhido
        const radios = document.querySelectorAll('input[name="tipoPrograma"]');
        const preReqGroup = document.getElementById('pre-req-group');
        const preReqSingle = document.getElementById('pre-req-single');
        const preReqMultiple = document.getElementById('pre-req-multiple');

        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'acesso-direto') {
                    preReqGroup.style.display = 'none';
                } else if (radio.value === 'pre-requisito') {
                    preReqGroup.style.display = 'block';
                    preReqSingle.style.display = 'block';
                    preReqMultiple.style.display = 'none';
                } else {
                    preReqGroup.style.display = 'block';
                    preReqSingle.style.display = 'none';
                    preReqMultiple.style.display = 'block';
                }
            });
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacao());
    }

    /**
     * Valida e registra proposta de criacao de programa.
     * @async
     */
    async salvarCriacao() {
        const form = document.getElementById('form-programa');
        const formData = new FormData(form);
        const especialidade = formData.get('especialidade')?.trim();
        const tipoPrograma = formData.get('tipoPrograma');
        const acessoDireto = tipoPrograma === 'acesso-direto';
        const preRequisitoId = tipoPrograma === 'pre-requisito' ? (formData.get('preRequisitoId') || null) : null;

        let preRequisitosIds = tipoPrograma === 'area-atuacao' ? formData.getAll('preRequisitosIds') : null;
        if (preRequisitosIds && preRequisitosIds.length === 0) preRequisitosIds = null;

        // Regras de validacao
        if (!especialidade) {
            Toast.error('Especialidade é obrigatória');
            return;
        }

        if (tipoPrograma === 'pre-requisito' && !preRequisitoId) {
            Toast.error('Programas do tipo Pré-requisito exigem a escolha de uma especialidade base.');
            return;
        }

        if (tipoPrograma === 'area-atuacao' && !preRequisitosIds) {
            Toast.error('Áreas de Atuação exigem a seleção de pelo menos uma especialidade base.');
            return;
        }

        try {
            // Evita duplicidade local antes de propagar para a rede
            const existeNoBanco = await ProgramasDAO.buscarPorEspecialidade(especialidade);
            if (existeNoBanco) {
                Toast.error(`O programa "${especialidade}" já existe no banco de dados.`);
                return;
            }

            // Evita propor algo que ja esta sendo votado
            const votacoesPendentes = await VotacoesDAO.listarPorStatus('pendente');
            const duplicadaPendente = votacoesPendentes.find(v =>
                v.entidade === 'programas' &&
                v.operacao === 'criar' &&
                v.dadosNovos?.especialidade?.toLowerCase() === especialidade.toLowerCase()
            );

            if (duplicadaPendente) {
                Toast.error(`Já existe uma proposta de criação pendente para "${especialidade}".`);
                return;
            }

            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'criar', {
                especialidade,
                acessoDireto,
                tipo: tipoPrograma,
                preRequisitoId: preRequisitoId,
                preRequisitosIds: preRequisitosIds
            }, null, usuarioId);

            Toast.success('Criação registrada! Aguardando consenso da rede.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Interface: Modal para edicao de programa existente.
     * @param {string|number} id 
     */
    async abrirModalEdicao(id) {
        const programa = this.programas.find(p => p.id === id || p.id == id);
        if (!programa) return;

        // Recupera o tipo: se nao existir legado, determina baseado no acessoDireto legado
        const tipoAtual = programa.tipo || (programa.acessoDireto ? 'acesso-direto' : 'pre-requisito');

        modal.open('Editar Programa', `
            <form id="form-programa-edit">
                <div class="form-group">
                    <label class="form-label">Especialidade *</label>
                    <input type="text" class="form-input" name="especialidade" value="${this.escapeHtml(programa.especialidade)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Tipo de Programa *</label>
                    <div style="display: flex; gap: 1rem; align-items: center; margin-top: 0.5rem; flex-wrap: wrap;">
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="acesso-direto" ${tipoAtual === 'acesso-direto' ? 'checked' : ''}> Acesso Direto
                        </label>
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="pre-requisito" ${tipoAtual === 'pre-requisito' ? 'checked' : ''}> Pré-requisito
                        </label>
                        <label style="display: flex; align-items: center; gap: 0.25rem;">
                            <input type="radio" name="tipoPrograma" value="area-atuacao" ${tipoAtual === 'area-atuacao' ? 'checked' : ''}> Área de Atuação / Ano Adicional
                        </label>
                    </div>
                </div>
                <div class="form-group" id="pre-req-group-edit" style="display: ${tipoAtual === 'acesso-direto' ? 'none' : 'block'};">
                    <label class="form-label">Pré-requisito</label>
                    <div id="pre-req-single-edit" style="display: ${tipoAtual === 'pre-requisito' ? 'block' : 'none'};">
                        <select class="form-select" name="preRequisitoId">
                            <option value="">Selecione...</option>
                            ${this.programas.filter(p => p.id !== id).map(p => `
                                <option value="${p.id}" ${p.id == programa.preRequisitoId ? 'selected' : ''}>
                                    ${this.escapeHtml(p.especialidade)}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    <div id="pre-req-multiple-edit" style="display: ${tipoAtual === 'area-atuacao' ? 'block' : 'none'}; max-height: 12rem; overflow-y: auto; border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; padding: 0.5rem;">
                        ${this.programas.filter(p => p.id !== id).map(p => {
            const isChecked = programa.preRequisitosIds && (programa.preRequisitosIds.includes(String(p.id)) || programa.preRequisitosIds.includes(Number(p.id)));
            return `
                            <label style="display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0; cursor: pointer;">
                                <input type="checkbox" name="preRequisitosIds" value="${p.id}" ${isChecked ? 'checked' : ''}> ${this.escapeHtml(p.especialidade)}
                            </label>
                        `;
        }).join('')}
                    </div>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar Alterações</button>`);

        const radios = document.querySelectorAll('input[name="tipoPrograma"]');
        const preReqGroup = document.getElementById('pre-req-group-edit');
        const preReqSingle = document.getElementById('pre-req-single-edit');
        const preReqMultiple = document.getElementById('pre-req-multiple-edit');

        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.value === 'acesso-direto') {
                    preReqGroup.style.display = 'none';
                } else if (radio.value === 'pre-requisito') {
                    preReqGroup.style.display = 'block';
                    preReqSingle.style.display = 'block';
                    preReqMultiple.style.display = 'none';
                } else {
                    preReqGroup.style.display = 'block';
                    preReqSingle.style.display = 'none';
                    preReqMultiple.style.display = 'block';
                }
            });
        });

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicao(id));
    }

    /**
     * Valida e registra proposta de edicao, conferindo possiveis conflitos.
     * @async
     * @param {string|number} id 
     */
    async salvarEdicao(id) {
        const form = document.getElementById('form-programa-edit');
        const formData = new FormData(form);
        const especialidade = formData.get('especialidade')?.trim();
        const tipoPrograma = formData.get('tipoPrograma');
        const acessoDireto = tipoPrograma === 'acesso-direto';
        const preRequisitoId = tipoPrograma === 'pre-requisito' ? (formData.get('preRequisitoId') || null) : null;
        let preRequisitosIds = tipoPrograma === 'area-atuacao' ? formData.getAll('preRequisitosIds') : null;
        if (preRequisitosIds && preRequisitosIds.length === 0) preRequisitosIds = null;

        if (!especialidade) {
            Toast.error('Especialidade é obrigatória');
            return;
        }

        if (tipoPrograma === 'pre-requisito' && !preRequisitoId) {
            Toast.error('Programas do tipo Pré-requisito exigem a escolha de uma especialidade base.');
            return;
        }

        if (tipoPrograma === 'area-atuacao' && !preRequisitosIds) {
            Toast.error('Áreas de Atuação exigem a seleção de pelo menos uma especialidade base.');
            return;
        }

        try {
            // Verifica duplicidade ignorando a si mesmo
            const existeNoBanco = await ProgramasDAO.buscarPorEspecialidade(especialidade);
            if (existeNoBanco && existeNoBanco.id !== id) {
                Toast.error(`Já existe outro programa cadastrado como "${especialidade}".`);
                return;
            }

            // Verifica conflitos com outras propostas pendentes
            const votacoesPendentes = await VotacoesDAO.listarPorStatus('pendente');
            const duplicadaPendente = votacoesPendentes.find(v =>
                v.entidade === 'programas' &&
                v.uid !== id &&
                (v.operacao === 'criar' || v.operacao === 'editar') &&
                v.dadosNovos?.especialidade?.toLowerCase() === especialidade.toLowerCase()
            );

            if (duplicadaPendente && duplicadaPendente.entidadeId !== id) {
                Toast.error(`Há outro ajuste pendente utilizando o nome "${especialidade}".`);
                return;
            }

            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'editar', {
                especialidade,
                acessoDireto,
                tipo: tipoPrograma,
                preRequisitoId: preRequisitoId,
                preRequisitosIds: preRequisitosIds
            }, id, usuarioId);

            Toast.success('Edição registrada para votação!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Conduz o processo de proposta de remocao de programa.
     * @async
     * @param {string|number} id 
     */
    async proporExclusao(id) {
        if (!confirm('Tem certeza que deseja propor a exclusão deste programa? Programas vinculados a certames ou que sirvam de pré-requisito impedirão a execução automática.')) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('programas', 'deletar', null, id, usuarioId);
            Toast.success('Proposta de exclusão enviada com sucesso!');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Auxiliar de seguranca para renderizacao de texto.
     * @param {string} text 
     * @returns {string}
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

