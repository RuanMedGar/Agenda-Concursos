import { InstituicoesDAO } from '../../../db/daos/InstituicoesDAO.js';
import { CertamesDAO } from '../../../db/daos/CertamesDAO.js';
import { PageUtils } from '../../../utils/pageUtils.js';
import { UIStates } from '../../../utils/uiStates.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';
import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';
import { SearchableSelect } from '../../ui/SearchableSelect.js';

/**
 * @class InstituicaoDetailView
 * @description View de detalhes para uma Instituição, exibindo certames vinculados e gerenciamento bidirecional.
 */
export class InstituicaoDetailView {
    constructor(parent = null) {
        this.parent = parent;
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
                cta: '<button class="btn btn-primary btn-sm" id="btn-vincular-certame">+ Vincular Certame</button>'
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
                            ${instituicao.site ? `<span class="flex items-center gap-1"><i class="ph ph-globe"></i> <a href="${PageUtils.escapeHtml(instituicao.site)}" target="_blank" class="text-primary hover:underline font-medium">Site Oficial</a></span>` : ''}
                        </div>
                    </div>
                    <div class="flex items-center gap-1">
                        <button class="btn-share-inst" title="Copiar link da instituição" data-id="${instituicao.id}" style="padding: 0.5rem; background: transparent; border: none; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; transition: color 0.2s;">
                            <i class="ph ph-share-network"></i>
                        </button>
                        <div class="kebab-menu">
                            <button class="kebab-trigger text-2xl px-2">⋮</button>
                            <div class="kebab-content horizontal">
                                <button class="kebab-item btn-editar-inst" title="Editar Instituição">✏️</button>
                                <button class="kebab-item text-danger btn-excluir-inst" title="Excluir Instituição">🗑️</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="flex justify-between items-center mb-4">
                <h2 class="text-lg font-bold m-0 flex items-center gap-2">
                    <i class="ph ph-file-text text-primary"></i> Processos Seletivos (${certames.length})
                </h2>
                ${certames.length > 0 ? `<button class="btn btn-primary btn-sm flex items-center gap-1" id="btn-vincular-certame-topo"><i class="ph ph-link"></i> Vincular Processo</button>` : ''}
            </div>

            ${certamesHtml}
        `;
    }

    bindEvents() {
        // Ativa menus de 3 pontinhos
        PageUtils.bindKebabEvents(this.container);

        const btnVincular = this.container.querySelector('#btn-vincular-certame') || this.container.querySelector('#btn-vincular-certame-topo');
        if (btnVincular) {
            btnVincular.addEventListener('click', () => {
                this.abrirModalVincularCertame();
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
            btnEditar.addEventListener('click', () => {
                if (this.parent) {
                    this.parent.abrirModalEdicao(this.instituicaoId, this.instituicao);
                }
            });
        }

        const btnExcluir = this.container.querySelector('.btn-excluir-inst');
        if (btnExcluir) {
            btnExcluir.addEventListener('click', () => {
                if (this.parent) {
                    this.parent.proporExclusao(this.instituicaoId);
                }
            });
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

    /**
     * Abre um modal para selecionar um certame existente e vinculá-lo a esta instituição.
     */
    async abrirModalVincularCertame() {
        try {
            const todosCertames = await CertamesDAO.listarTodos();
            
            // Filtra certames que já estão vinculados a esta instituição
            const disponiveis = todosCertames.filter(c => {
                const vinculadoPorId = c.instituicaoId === this.instituicaoId;
                const vinculadoPorArray = c.instituicoesIds && c.instituicoesIds.includes(this.instituicaoId);
                return !vinculadoPorId && !vinculadoPorArray;
            });

            if (disponiveis.length === 0) {
                Toast.info('Não há novos certames disponíveis para vinculação.');
                return;
            }

            const footer = `
                <button class="btn btn-secondary" id="vincular-cancelar">Cancelar</button>
                <button class="btn btn-primary" id="btn-confirmar-vinculo">Propor Vinculação</button>
            `;

            modal.open('Vincular Processo Seletivo', `
                <p class="text-muted mb-4" style="font-size: 0.9rem;">Busque e selecione um processo seletivo existente para vincular à <strong>${PageUtils.escapeHtml(this.instituicao.nome)}</strong>.</p>
                
                <div class="form-group">
                    <label class="form-label">Selecionar Processo Seletivo</label>
                    <div id="searchable-certame-container"></div>
                </div>

                <div class="form-group mt-4 pt-3 border-t border-white/10">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea id="justificativa-vincular" class="form-textarea" placeholder="Explique por que esta instituição participa deste processo..." required maxlength="140" style="min-height: 80px;"></textarea>
                </div>
            `, footer, {
                '#vincular-cancelar': () => modal.close(),
                '#btn-confirmar-vinculo': () => this.confirmarVinculacao()
            });

            // Inicializa o componente de busca com labels enriquecidos (Nome + Sigla + Processo)
            const todasInsts = await InstituicoesDAO.listarTodas();
            const instMap = {};
            todasInsts.forEach(i => {
                instMap[i.id] = { nome: i.nome, sigla: i.sigla };
            });

            const searchContainer = document.getElementById('searchable-certame-container');
            const options = disponiveis.map(c => {
                const info = instMap[c.instituicaoId] || { nome: '', sigla: '' };
                const partes = [];
                if (c.nome) partes.push(c.nome);
                if (info.nome) partes.push(info.nome);
                if (info.sigla) partes.push(info.sigla);
                if (partes.length === 0) partes.push('Edital');

                return {
                    id: c.id,
                    label: `${partes.join(' - ')} (${c.ano}.${c.semestre})${c.isUnificado ? ' [Unificado]' : ''}`
                };
            });

            console.log('[InstituicaoDetailView] Opções disponíveis para vinculação:', options);

            new SearchableSelect(searchContainer, {
                options,
                multiple: false,
                placeholder: 'Busque por nome, sigla ou ano...',
                name: 'certame_vincular',
                emptyMessage: 'Nenhum edital disponível encontrado para este termo...',
                onChange: (selectedIds) => {
                    this._certameSelecionadoId = selectedIds[0] || null;
                }
            });

            setTimeout(() => {
                searchContainer.querySelector('input')?.focus();
            }, 100);
        } catch (error) {
            Toast.error('Erro ao carregar certames: ' + error.message);
        }
    }

    /**
     * Submete a proposta de vinculação para a rede.
     */
    async confirmarVinculacao() {
        const idCertame = this._certameSelecionadoId;
        const justificativa = document.getElementById('justificativa-vincular').value;

        if (!idCertame) {
            Toast.error('Selecione um processo seletivo na lista acima.');
            return;
        }

        if (!justificativa || justificativa.length < 5) {
            Toast.error('Justificativa é obrigatória (mín. 5 caracteres).');
            return;
        }

        const btn = document.getElementById('btn-confirmar-vinculo');
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Enviando...';

        try {
            const certame = await CertamesDAO.buscarPorId(idCertame);
            if (!certame) throw new Error('Certame não encontrado no banco.');

            // Prepara a lista atualizada de instituições
            let instituicoesIds = certame.instituicoesIds ? [...certame.instituicoesIds] : [];
            
            // Migra o campo legado se necessário
            if (certame.instituicaoId && !instituicoesIds.includes(certame.instituicaoId)) {
                instituicoesIds.push(certame.instituicaoId);
            }
            
            // Adiciona a nova instituição
            if (!instituicoesIds.includes(this.instituicaoId)) {
                instituicoesIds.push(this.instituicaoId);
            }

            // Remove o campo legado instituicaoId se houver múltiplos, ou mantém por compatibilidade
            // Aqui optamos por manter e usar instituicoesIds como fonte da verdade
            const dadosNovos = {
                ...certame,
                instituicoesIds,
                updatedAt: new Date().toISOString()
            };

            await VotacaoService.propor(
                'certames',
                'editar',
                dadosNovos,
                idCertame,
                localStorage.getItem('usuarioId') || 'Visitante',
                justificativa
            );

            Toast.success('Proposta de vinculação enviada com sucesso para a rede!');
            modal.close();
        } catch (error) {
            Toast.error('Erro ao enviar proposta: ' + error.message);
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    // Métodos de edição e exclusão agora são delegados ao parent (InstituicoesPage)
}
