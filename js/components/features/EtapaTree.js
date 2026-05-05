/**
 * @file EtapaTree.js
 * @description Componente visual responsavel por renderizar a hierarquia de etapas de um certame.
 * Implementa uma estrutura de arvore recursiva para exibir etapas e suas subetapas,
 * incluindo informacoes de prazos e acoes de gerenciamento.
 */

import { formatarData, formatarDataHora } from '../../utils/formatters.js';
import { PageUtils } from '../../utils/pageUtils.js';


/**
 * @class EtapaTree
 * @description Gerador de interface para a arvore de cronograma.
 */
export class EtapaTree {
    /**
     * @param {Function} onEdit - Callback para edição.
     * @param {Function} onDelete - Callback para exclusão.
     * @param {Function} onCreateSubstage - Callback para criar subetapa.
     * @param {Set} etapasConcluidas - IDs das etapas marcadas como concluídas na agenda.
     */
    constructor(onEdit, onDelete, onCreateSubstage, etapasConcluidas = new Set()) {
        this.onEdit = onEdit;
        this.onDelete = onDelete;
        this.onCreateSubstage = onCreateSubstage;
        this.etapasConcluidas = etapasConcluidas;
    }

    /**
     * Renderiza o container principal da arvore.
     * @param {Array<Object>} arvore - Lista de etapas (raízes) a renderizar.
     */
    render(arvore) {
        if (!arvore || arvore.length === 0) {
            return '<div class="empty-state-simple">Nenhuma etapa encontrada para os filtros selecionados.</div>';
        }
        return `<div class="etapa-tree">${arvore.map(no => this.renderNo(no, 0)).join('')}</div>`;
    }

    renderNo(no, profundidade) {
        const isExpirada = this.isExpirada(no);
        const isConcluida = this.etapasConcluidas.has(no.id || no._id);
        const tempoHTML = this.renderTempo(no);

        // Renderiza filhos recursivamente se existirem
        const filhosHTML = no.filhos && no.filhos.length > 0
            ? `<div class="etapa-children">${no.filhos.map(filho => this.renderNo(filho, profundidade + 1)).join('')}</div>`
            : '';

        return `
            <div class="etapa-node ${isExpirada ? 'expired' : ''} ${isConcluida ? 'completed' : ''}">
                <div class="etapa-item">
                    <div class="etapa-content">
                        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                            ${isConcluida ? '<span class="status-icon-check" title="Concluída na Agenda">✓</span>' : ''}
                            <div class="etapa-name">${this.escapeHtml(no.nome)}</div>
                            ${no.perfil ? (Array.isArray(no.perfil) ? no.perfil.map(p => `<span class="etapa-badge-perfil">${this.escapeHtml(p)}</span>`).join('') : `<span class="etapa-badge-perfil">${this.escapeHtml(no.perfil)}</span>`) : ''}
                            ${isExpirada ? '<span class="badge-expired">Expirada</span>' : ''}
                        </div>
                        ${no.descricao ? `<div class="etapa-desc">${this.escapeHtml(no.descricao)}</div>` : ''}
                        ${tempoHTML}
                    </div>
                    <div class="etapa-actions">
                        <div class="kebab-menu etapa-kebab">
                            <button class="kebab-trigger">⋮</button>
                            <div class="kebab-content horizontal">
                                <button class="kebab-item btn-add-subetapa" data-id="${no.id || no._id}" title="Adicionar Subetapa">➕</button>
                                <button class="kebab-item" data-action="edit" data-id="${no.id || no._id}" title="Editar">✏️</button>
                                <button class="kebab-item text-danger" data-action="delete" data-id="${no.id || no._id}" title="Excluir">🗑️</button>
                            </div>
                        </div>
                    </div>
                </div>
                ${filhosHTML}
            </div>
        `;
    }

    /**
     * Formata os campos de data da etapa em uma linha informativa.
     * @param {Object} etapa - Objeto com campos de data.
     * @returns {string} HTML contendo badges de tempo.
     */
    renderTempo(etapa) {
        const partes = [];

        // Proteção contra variação de camelCase no banco
        const horaUnica = etapa.dataHoraUnica || etapa.datahoraunica || etapa.data_hora_unica || etapa.hora_unica;
        const dtInicio = etapa.dataInicio || etapa.data_inicio;
        const dtFim = etapa.dataFim || etapa.data_fim;

        // Exibicao para eventos pontuais (Ex: Prova Objetiva)
        if (horaUnica) {
            partes.push(`📅 ${formatarDataHora(horaUnica)}`);
        }

        // Exibicao para periodos (Ex: Inscricoes)
        if (dtInicio && dtFim) {
            partes.push(`📅 ${formatarData(dtInicio)} → ${formatarData(dtFim)}`);
        } else if (dtInicio) {
            partes.push(`📅 Início: ${formatarData(dtInicio)}`);
        } else if (dtFim) {
            partes.push(`📅 Fim: ${formatarData(dtFim)}`);
        }

        // Se nao houver nenhuma data definida ou valida, nao renderiza o container
        if (partes.length === 0) return '';

        return `<div class="etapa-time" style="font-weight: 500; display: block; margin-top: 0.35rem; color: #64748b;">${partes.join(' | ')}</div>`;
    }

    /**
     * Verifica se a etapa já passou da data/período (Expirada).
     */
    isExpirada(no) {
        const agora = new Date();
        agora.setHours(0, 0, 0, 0);

        const horaUnica = no.dataHoraUnica || no.data_hora_unica || no.datahoraunica || no.hora_unica;
        const dtFim = no.dataFim || no.data_fim;

        if (horaUnica) {
            return new Date(horaUnica) < agora;
        }

        if (dtFim) {
            const d = new Date(dtFim);
            d.setHours(23, 59, 59, 999);
            return d < agora;
        }

        return false;
    }

    /**
     * Sanitiza texto para evitar injecao de HTML.
     * @param {string} text 
     * @returns {string}
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Vincula ouvintes de eventos aos botoes gerados dinamicamente no container informado.
     * Deve ser chamado apos a injecao do HTML no DOM.
     * @param {HTMLElement} container - O elemento pai que contem o HTML da arvore.
     */
    bindEvents(container) {
        // Kebab menus específicos da árvore
        PageUtils.bindKebabEvents(container);

        // Eventos de Edicao
        container.querySelectorAll('[data-action="edit"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation(); // Evita bolhamento para containers pais
                const id = btn.dataset.id;
                if (this.onEdit) this.onEdit(id);
            });
        });

        // Eventos de Exclusao
        container.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (this.onDelete) this.onDelete(id);
            });
        });

        // Eventos de Criar Subetapa
        container.querySelectorAll('.btn-add-subetapa').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (this.onCreateSubstage) this.onCreateSubstage(id);
            });
        });

    }

    /**
     * Filtra recursivamente uma árvore de etapas baseado em critérios de visibilidade.
     * @static
     * @param {Array} etapas - Árvore de etapas.
     * @param {Object} criterios - { ocultarExpiradas, ocultarConcluidas, ocultarNaoUteis, perfisUsuario, etapasConcluidas }
     */
    static filter(etapas, criterios) {
        const { ocultarExpiradas, ocultarConcluidas, ocultarNaoUteis, perfisUsuario, etapasConcluidas } = criterios;
        const setPerfis = new Set(perfisUsuario || []);
        const helper = new EtapaTree();

        const filtrarRecursivo = (lista) => {
            return lista
                .filter(e => {
                    // 1. Filtro de Perfil (se ativo)
                    if (ocultarNaoUteis && e.perfil) {
                        const perfilEtapa = Array.isArray(e.perfil) ? e.perfil : [e.perfil];
                        if (perfilEtapa.length > 0) {
                            const match = perfilEtapa.some(p => setPerfis.has(p));
                            if (!match) return false;
                        }
                    }

                    // 2. Filtro de Expiradas (se ativo)
                    if (ocultarExpiradas && helper.isExpirada(e)) {
                        return false;
                    }

                    // 3. Filtro de Concluídas (se ativo)
                    if (ocultarConcluidas && etapasConcluidas.has(e.id || e._id)) {
                        return false;
                    }

                    return true;
                })
                .map(e => ({
                    ...e,
                    filhos: e.filhos ? filtrarRecursivo(e.filhos) : []
                }));
        };

        return filtrarRecursivo(etapas);
    }
}

