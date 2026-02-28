/**
 * @file EtapaTree.js
 * @description Componente visual responsavel por renderizar a hierarquia de etapas de um certame.
 * Implementa uma estrutura de arvore recursiva para exibir etapas e suas subetapas,
 * incluindo informacoes de prazos e acoes de gerenciamento.
 */

import { formatarData, formatarDataHora } from '../utils/formatters.js';

/**
 * @class EtapaTree
 * @description Gerador de interface para a arvore de cronograma.
 */
export class EtapaTree {
    /**
     * @param {Function} onEdit - Callback disparado ao clicar no botao de edicao.
     * @param {Function} onDelete - Callback disparado ao clicar no botao de exclusao.
     */
    constructor(onEdit, onDelete, onCreateSubstage) {
        /** @type {Function} */
        this.onEdit = onEdit;
        /** @type {Function} */
        this.onDelete = onDelete;
        /** @type {Function} */
        this.onCreateSubstage = onCreateSubstage;
    }

    /**
     * Renderiza o container principal da arvore.
     * @param {Array<Object>} raizes - Array de etapas de nivel superior (raizes).
     * @returns {string} Fragmento HTML da arvore completa ou estado vazio.
     */
    render(raizes) {
        // Verifica se ha dados para exibir
        if (!raizes || raizes.length === 0) {
            return `
                <div class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <div class="empty-state-title">Nenhuma etapa cadastrada</div>
                    <p class="text-muted">Clique em "+ Nova Etapa" para adicionar os marcos do cronograma.</p>
                </div>
            `;
        }

        // Inicia a renderizacao recursiva a partir das raizes
        return `<div class="etapa-tree">${raizes.map(raiz => this.renderNo(raiz, 0)).join('')}</div>`;
    }

    renderNo(no, profundidade) {
        // Detecta se a etapa já foi concluída
        const isConcluida = this.isNoConcluido(no);
        // Obtem a representacao textual do tempo (datas/prazos)
        const tempoHTML = this.renderTempo(no);

        // Renderiza filhos recursivamente se existirem
        const filhosHTML = no.filhos && no.filhos.length > 0
            ? `<div class="etapa-children">${no.filhos.map(filho => this.renderNo(filho, profundidade + 1)).join('')}</div>`
            : '';

        /**
         * Retorna a estrutura do no com classes para CSS e indentacao baseada na profundidade.
         */
        return `
            <div class="etapa-node ${isConcluida ? 'completed' : ''}" style="margin-left: ${profundidade * 1.5}rem;">
                <div class="etapa-item">
                    <div class="etapa-content">
                        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                            <div class="etapa-name">${this.escapeHtml(no.nome)}</div>
                            ${no.perfil ? (Array.isArray(no.perfil) ? no.perfil.map(p => `<span class="etapa-badge-perfil">${this.escapeHtml(p)}</span>`).join('') : `<span class="etapa-badge-perfil">${this.escapeHtml(no.perfil)}</span>`) : ''}
                        </div>
                        ${no.descricao ? `<div class="etapa-desc">${this.escapeHtml(no.descricao)}</div>` : ''}
                        ${tempoHTML}
                    </div>
                    <div class="etapa-actions">
                        ${isConcluida ? '' : `
                        <div class="kebab-menu">
                            <button class="kebab-trigger">⋮</button>
                            <div class="kebab-content horizontal">
                                <button class="kebab-item btn-add-subetapa" data-id="${no.id}" title="Adicionar Subetapa">➕</button>
                                <button class="kebab-item" data-action="edit" data-id="${no.id}" title="Editar">✏️</button>
                                <button class="kebab-item text-danger" data-action="delete" data-id="${no.id}" title="Excluir">🗑️</button>
                            </div>
                        </div>
                        `}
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
        if (horaUnica && horaUnica.trim() !== '') {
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

        return `<div class="etapa-time" style="font-weight: 500; display: inline-block; margin-top: 0.25rem;">${partes.join(' | ')}</div>`;
    }

    isNoConcluido(no) {
        const agora = new Date();
        agora.setHours(0, 0, 0, 0);

        const horaUnica = no.dataHoraUnica || no.data_hora_unica || no.datahoraunica || no.hora_unica;
        const dtFim = no.dataFim || no.data_fim;

        if (horaUnica) {
            return new Date(horaUnica) < agora;
        }

        if (dtFim) {
            return new Date(dtFim) < agora;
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
        // Kebab menus
        container.querySelectorAll('.kebab-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const menu = trigger.parentElement;

                container.querySelectorAll('.kebab-menu.active').forEach(m => {
                    if (m !== menu) m.classList.remove('active');
                });

                menu.classList.toggle('active');
            });
        });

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

        // Fecha kebabs ao clicar fora
        document.addEventListener('click', () => {
            container.querySelectorAll('.kebab-menu.active').forEach(m => m.classList.remove('active'));
        });
    }
}

