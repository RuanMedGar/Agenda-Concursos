import { InstituicoesDAO } from '../../../db/daos/InstituicoesDAO.js';
import { CertamesDAO } from '../../../db/daos/CertamesDAO.js';
import { PageUtils } from '../../../utils/pageUtils.js';
import { UIStates } from '../../../utils/uiStates.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';
import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';

/**
 * @class InstituicaoDetailView
 * @description View de detalhes para uma Instituição, exibindo certames vinculados e gerenciamento bidirecional.
 */
export class InstituicaoDetailView {
    constructor() {
        this.container = null;
        this.instituicaoId = null;
        this.instituicao = null;
        this.certames = [];
    }

    async mount(container, params) {
        this.container = container;
        this.instituicaoId = params.id;
        
        if (!this.instituicaoId) {
            PageUtils.renderState(this.container, 'error', 'ID da Instituição não fornecido na URL.');
            return;
        }

        this.renderSkeleton();

        try {
            await this.loadData();
            this.render();
            this.bindEvents();
        } catch (error) {
            PageUtils.renderState(this.container, 'error', `Erro ao carregar detalhes da instituição: ${error.message}`);
        }
    }

    unmount() {}

    async loadData() {
        this.instituicao = await InstituicoesDAO.buscarPorId(this.instituicaoId);
        if (!this.instituicao) throw new Error("Instituição não encontrada no banco de dados.");
        
        const todosCertames = await CertamesDAO.listarTodos();
        this.certames = todosCertames.filter(c => 
            c.instituicaoId === this.instituicaoId || 
            (c.instituicoesIds && c.instituicoesIds.includes(this.instituicaoId))
        ).sort((a, b) => b.ano - a.ano || b.semestre - a.semestre);
    }

    renderSkeleton() {
        this.container.innerHTML = `
            <div class="page-header" style="margin-bottom: 1rem;">
                <a href="#/instituicoes" class="btn-back"><i class="ph ph-arrow-left"></i> Voltar</a>
            </div>
            ${UIStates.cardSkeleton(1)}
            <div class="mt-6">${UIStates.tableSkeleton(3, 4)}</div>
        `;
    }

    render() {
        const { instituicao, certames } = this;
        
        const localizacao = (instituicao.cidade || instituicao.uf) 
            ? `${instituicao.cidade || ''}${instituicao.cidade && instituicao.uf ? ', ' : ''}${instituicao.uf || ''}`
            : 'Localização não definida';

        let certamesHtml = '';
        if (certames.length === 0) {
            certamesHtml = UIStates.emptyState({
                title: 'Nenhum Processo Seletivo',
                message: 'Esta instituição ainda não possui certames ou editais vinculados na plataforma.',
                icon: 'ph ph-file-text',
                cta: '<button class="btn btn-primary btn-sm" id="btn-novo-certame">+ Adicionar Certame</button>'
            });
        } else {
            certamesHtml = `
                <div class="table-container">
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Processo / Edital</th>
                                    <th>Ano.Semestre</th>
                                    <th>Status</th>
                                    <th style="width: 100px; text-align: right;">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${certames.map(c => `
                                    <tr class="cursor-pointer certame-row" data-id="${c.id}" style="transition: background-color 0.2s;">
                                        <td>
                                            <div style="font-weight: 600;">${PageUtils.escapeHtml(c.nome || 'Edital Padrão')}</div>
                                            ${c.isUnificado ? `<span class="badge mt-1" style="background-color: var(--primary-light); color: var(--primary); font-size: 0.65rem;">UNIFICADO</span>` : ''}
                                        </td>
                                        <td>${c.ano}.${c.semestre}</td>
                                        <td>
                                            <span class="badge ${c.status === 'inscricoes_abertas' ? 'bg-success text-white' : 'bg-gray-200 text-gray-700'}">
                                                ${PageUtils.escapeHtml(c.status || 'Ativo')}
                                            </span>
                                        </td>
                                        <td style="text-align: right;" onclick="event.stopPropagation()">
                                            <a href="#/certames?id=${c.id}" class="btn btn-ghost btn-sm text-primary">Acessar <i class="ph ph-arrow-right"></i></a>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        this.container.innerHTML = `
            <div class="page-header" style="margin-bottom: 1rem;">
                <a href="#/instituicoes" class="btn-back flex items-center gap-2 text-muted font-medium no-underline hover:text-primary transition-colors">
                    <i class="ph ph-arrow-left"></i> Voltar para Instituições
                </a>
            </div>

            <div class="card" style="margin-bottom: 2rem;">
                <div class="card-header flex justify-between items-start" style="border-bottom: none; padding-bottom: 1rem;">
                    <div>
                        <h1 class="page-title m-0 text-2xl font-bold flex items-center gap-2">
                            <i class="ph ph-buildings text-primary"></i>
                            ${PageUtils.escapeHtml(instituicao.nome)}
                            ${instituicao.sigla ? `<span class="badge ml-2" style="background-color: var(--slate-100); color: var(--slate-600); font-size: 0.8rem;">${PageUtils.escapeHtml(instituicao.sigla)}</span>` : ''}
                        </h1>
                        <div class="text-muted text-sm mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                            <span class="flex items-center gap-1"><i class="ph ph-map-pin"></i> ${PageUtils.escapeHtml(localizacao)}</span>
                            ${instituicao.esfera ? `<span class="flex items-center gap-1 capitalize"><i class="ph ph-bank"></i> ${PageUtils.escapeHtml(instituicao.esfera)}</span>` : ''}
                            ${instituicao.site ? `<span class="flex items-center gap-1"><i class="ph ph-globe"></i> <a href="${PageUtils.escapeHtml(instituicao.site)}" target="_blank" class="text-primary hover:underline font-medium">Site Oficial</a></span>` : ''}
                        </div>
                    </div>
                    <div class="flex items-center gap-1">
                        <button class="btn-share-inst" title="Copiar link da instituição" data-id="${instituicao.id}" style="padding: 0.5rem; background: transparent; border: none; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; transition: color 0.2s;">
                            <i class="ph ph-share-network"></i>
                        </button>
                        <div class="kebab-menu">
                            <button class="kebab-trigger text-2xl px-2">⋮</button>
                            <div class="kebab-content">
                                <button class="kebab-item btn-editar-inst">✏️ Editar Instituição</button>
                                <button class="kebab-item text-danger btn-excluir-inst">🗑️ Excluir Instituição</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="flex justify-between items-center mb-4">
                <h2 class="text-lg font-bold m-0 flex items-center gap-2">
                    <i class="ph ph-file-text text-primary"></i> Processos Seletivos (${certames.length})
                </h2>
                ${certames.length > 0 ? `<button class="btn btn-primary btn-sm flex items-center gap-1" id="btn-novo-certame-topo"><i class="ph ph-plus"></i> Novo Processo</button>` : ''}
            </div>

            ${certamesHtml}
        `;
    }

    bindEvents() {
        const btnNovoCertame = this.container.querySelector('#btn-novo-certame') || this.container.querySelector('#btn-novo-certame-topo');
        if (btnNovoCertame) {
            btnNovoCertame.addEventListener('click', () => {
                this.abrirModalNovoCertame();
            });
        }

        const rows = this.container.querySelectorAll('.certame-row');
        rows.forEach(row => {
            row.addEventListener('click', () => {
                window.location.hash = `#/certames?id=${row.dataset.id}`;
            });
            // Hover effect handler via JS ou CSS (neste caso, deixamos a cargo da transição definida no HTML)
        });

        const btnEditar = this.container.querySelector('.btn-editar-inst');
        if (btnEditar) {
            btnEditar.addEventListener('click', () => this.editarInstituicao());
        }

        const btnExcluir = this.container.querySelector('.btn-excluir-inst');
        if (btnExcluir) {
            btnExcluir.addEventListener('click', () => this.excluirInstituicao());
        }

        const btnShare = this.container.querySelector('.btn-share-inst');
        if (btnShare) {
            btnShare.addEventListener('click', () => {
                const url = window.location.href;
                navigator.clipboard.writeText(url).then(() => {
                    Toast.success('Link da instituição copiado para a área de transferência!');
                }).catch(err => {
                    Toast.error('Erro ao copiar link: ' + err.message);
                });
            });
        }
    }

    async abrirModalNovoCertame() {
        try {
            const todasInsts = await InstituicoesDAO.listarTodas();
            const module = await import('../forms/CertameForm.js');
            const { CertameForm } = module;
            
            // Abre o modal nativo passando a lista de autocomplete
            CertameForm.openCreate(todasInsts);

            // Aguarda o modal renderizar e utiliza o método nativo do formulário para adicionar a tag
            setTimeout(() => {
                if (this.instituicao) {
                    CertameForm._addInstituicaoTag(this.instituicao);
                }
            }, 100);
        } catch (error) {
            Toast.error('Erro ao abrir formulário: ' + error.message);
        }
    }

    editarInstituicao() {
        import('../forms/InstituicaoForm.js').then(module => {
            const { InstituicaoForm } = module;
            const formObj = new InstituicaoForm(this.instituicao);
            modal.show({
                title: 'Editar Instituição',
                body: formObj.render(),
                buttons: [
                    { label: 'Cancelar', className: 'btn-secondary', onClick: () => modal.close() },
                    { label: 'Propor Alteração', className: 'btn-primary', onClick: () => formObj.submit() }
                ],
                onRender: () => formObj.bindEvents()
            });
        });
    }

    excluirInstituicao() {
        if (this.certames.length > 0) {
            Toast.error('Atenção: Não é possível excluir uma instituição que possui processos seletivos vinculados. Remova ou desvincule os certames primeiro.');
            return;
        }

        modal.show({
            title: 'Excluir Instituição',
            body: `<p>Tem certeza que deseja propor a exclusão de <strong>${PageUtils.escapeHtml(this.instituicao.nome)}</strong>?</p>
                   <textarea id="justificativa-exclusao" class="form-input mt-4" placeholder="Justifique o motivo da exclusão para os demais pares na rede..." rows="3"></textarea>`,
            buttons: [
                { label: 'Cancelar', className: 'btn-secondary', onClick: () => modal.close() },
                { 
                    label: 'Propor Exclusão', 
                    className: 'btn-primary text-danger', 
                    onClick: async () => {
                        const justify = document.getElementById('justificativa-exclusao').value;
                        if (!justify || justify.length < 5) {
                            Toast.error('Justificativa é obrigatória (mín. 5 caracteres).');
                            return;
                        }
                        try {
                            const btn = document.querySelector('.modal-footer .btn-primary');
                            if(btn) btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Enviando...';

                            await VotacaoService.propor(
                                'instituicoes',
                                'deletar',
                                null,
                                this.instituicao.id,
                                localStorage.getItem('usuarioId') || 'Visitante',
                                justify
                            );
                            Toast.success('Proposta de exclusão enviada com sucesso para a rede.');
                            modal.close();
                            window.location.hash = '#/instituicoes';
                        } catch (err) {
                            Toast.error('Erro ao enviar proposta: ' + err.message);
                            const btn = document.querySelector('.modal-footer .btn-primary');
                            if(btn) btn.innerHTML = 'Propor Exclusão';
                        }
                    }
                }
            ]
        });
    }
}
