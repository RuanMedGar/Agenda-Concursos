/**
 * @file AgendaPage.js
 * @description Página "Minha Agenda" para acompanhamento de certames favoritos.
 * Exibe a próxima etapa pendente para cada certame seguido.
 */

import { CertamesDAO } from '../db/daos/CertamesDAO.js';
import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { FireproofService } from '../db/FireproofService.js';
import { StorageService } from '../db/StorageService.js';
import { formatarData, formatarDataHora } from '../utils/formatters.js';
import { Toast } from '../components/Toast.js';

export class AgendaPage {
    constructor() {
        this.certames = [];
        this.instituicoes = [];
        this.seguidos = [];
        this.etapasConcluidas = [];
        this.todasEtapas = [];
        this.perfisUsuarioPorCertame = new Map(); // certameId -> Set(perfis)
    }

    /**
     * Ciclo de vida: Montagem da página.
     * @param {HTMLElement} container 
     */
    async mount(container) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center">Carregando sua agenda...</div>';

        try {
            await this._carregarDados();
            this.render(this.container);
        } catch (error) {
            console.error('[AgendaPage] Erro ao carregar dados:', error);
            this.container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro ao carregar agenda: ${error.message}</p></div>`;
        }
    }

    unmount() {
        // Limpeza se necessário
    }

    /**
     * Carrega todos os dados necessários para a visão de agenda.
     * @private
     */
    async _carregarDados() {
        const [certames, instituicoes, todasEtapasDoc, seguidos, concluidas] = await Promise.all([
            CertamesDAO.listarTodos(),
            InstituicoesDAO.listarTodas(),
            FireproofService.query('type', { key: 'etapas' }),
            StorageService.listarSeguidos(),
            StorageService.listarEtapasConcluidas()
        ]);

        this.certames = certames;
        this.instituicoes = instituicoes;
        this.seguidos = seguidos;
        this.etapasConcluidas = new Set(concluidas);

        let etapasDocs = todasEtapasDoc.rows.map(r => r.doc);
        // Fallback se o índice não estiver pronto
        if (etapasDocs.length === 0) {
            const all = await FireproofService.query('_id');
            etapasDocs = all.rows.map(r => r.doc).filter(d => d.type === 'etapas');
        }
        this.todasEtapas = etapasDocs;

        // Carregar perfis do usuário para cada certame seguido
        await Promise.all(this.seguidos.map(async id => {
            const ps = await StorageService.listarPerfisUsuario(id);
            this.perfisUsuarioPorCertame.set(id, new Set(ps));
        }));
    }

    /**
     * Renderiza o conteúdo da página.
     * @param {HTMLElement} container 
     */
    render(container) {
        if (this.seguidos.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📅</div>
                    <div class="empty-state-title">Nenhum certame favorito marcado</div>
                    <p class="text-muted">Explore a lista de certames e use a estrela para adicionar à sua agenda.</p>
                    <a href="#/certames" class="btn btn-primary mt-4">Ver Certames</a>
                </div>
            `;
            return;
        }

        const agendaItens = this._processarAgenda();

        container.innerHTML = `
            <div class="agenda-container">
                <div class="agenda-items">
                    ${agendaItens.length === 0
                ? '<p class="text-center text-muted">Você não possui etapas pendentes para seus certames favoritos.</p>'
                : agendaItens.map(item => this.renderAgendaItem(item)).join('')}
                </div>
            </div>
        `;

        this.bindEvents();
    }

    /**
     * Identifica a próxima etapa de cada certame seguido.
     * @private
     */
    _processarAgenda() {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const itens = [];

        this.seguidos.forEach(certameId => {
            const certame = this.certames.find(c => c.id === certameId);
            if (!certame) return;

            const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);

            // Filtra etapas deste certame que não foram concluídas E que correspondem ao perfil do usuário
            const perfisDoUsuario = this.perfisUsuarioPorCertame.get(certameId) || new Set();

            const etapas = this.todasEtapas.filter(e => {
                const id = e.id || e._id;
                if (e.certameId !== certameId) return false;
                if (this.etapasConcluidas.has(id)) return false;

                // Se a etapa tem um perfil definido, o usuário deve ter esse perfil selecionado
                // Se a etapa NÃO tem perfil, ela é visível para todos.
                if (e.perfil && !perfisDoUsuario.has(e.perfil)) return false;

                return true;
            });

            if (etapas.length === 0) return;

            // Encontra a etapa mais próxima
            // Ordena etapas por data (menor data >= hoje)
            const proximas = etapas.map(e => {
                const info = this._getEtapaDateInfo(e);
                return { ...e, ...info };
            })
                .filter(e => e.dataRelativa && e.dataRelativa >= hoje)
                .sort((a, b) => a.dataRelativa - b.dataRelativa);

            if (proximas.length > 0) {
                const proxima = proximas[0];
                const diasFaltando = Math.ceil((proxima.dataRelativa - hoje) / (1000 * 60 * 60 * 24));

                itens.push({
                    certame,
                    instituicao: inst,
                    etapa: proxima,
                    diasFaltando,
                    tipoData: proxima.tipoData
                });
            }
        });

        // Ordena a agenda global pelo que está mais perto de acontecer
        return itens.sort((a, b) => a.diasFaltando - b.diasFaltando);
    }

    /**
     * Pega a data mais relevante de uma etapa e o tipo desta data.
     * @private
     */
    _getEtapaDateInfo(etapa) {
        if (etapa.dataHoraUnica) return { dataRelativa: new Date(etapa.dataHoraUnica), tipoData: 'unica' };

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const dInicio = etapa.dataInicio ? new Date(etapa.dataInicio) : null;
        const dFim = etapa.dataFim ? new Date(etapa.dataFim) : null;

        if (dInicio && dInicio >= hoje) return { dataRelativa: dInicio, tipoData: 'inicio' };
        if (dFim && dFim >= hoje) return { dataRelativa: dFim, tipoData: 'fim' };

        return { dataRelativa: null, tipoData: null };
    }

    /**
     * Renderiza o HTML para um item da agenda (um certame + sua próxima etapa).
     */
    renderAgendaItem(item) {
        const { certame, instituicao, etapa, diasFaltando, tipoData } = item;
        const statusClass = diasFaltando === 0 ? 'hoje' : diasFaltando <= 3 ? 'perigo' : 'tranquilo';

        let labelDias = '';
        const sufixo = tipoData === 'inicio' ? ' (Início)' : tipoData === 'fim' ? ' (Fim)' : '';

        if (diasFaltando === 0) {
            labelDias = `É HOJE!${sufixo}`;
        } else if (diasFaltando === 1) {
            labelDias = `Amanhã${sufixo}`;
        } else {
            labelDias = `Faltam ${diasFaltando} dias${sufixo}`;
        }

        return `
            <div class="agenda-card" data-etapa-id="${etapa.id || etapa._id}">
                <div class="agenda-card-header">
                    <div class="inst-info">
                        <span class="inst-nome">${this.escapeHtml(instituicao?.nome || 'Instituição')}</span>
                        ${instituicao?.sigla ? `<span class="inst-sigla">(${this.escapeHtml(instituicao.sigla)})</span>` : ''}
                    </div>
                    <div class="certame-ano">${certame.ano}/${certame.semestre}º</div>
                </div>
                
                <div class="agenda-card-body">
                    <div class="etapa-info">
                        <div class="etapa-nome">
                            ${this.escapeHtml(etapa.nome)}
                            ${etapa.perfil ? (Array.isArray(etapa.perfil) ? etapa.perfil.map(p => `<span class="badge-perfil-local">${this.escapeHtml(p)}</span>`).join(' ') : `<span class="badge-perfil-local">${this.escapeHtml(etapa.perfil)}</span>`) : ''}
                        </div>
                        <div class="etapa-data">${this._formatarDataEtapa(etapa)}</div>
                    </div>
                    <div class="agenda-status ${statusClass}">
                        ${labelDias}
                    </div>
                </div>

                <div class="agenda-card-actions">
                    <button class="btn-check-etapa" title="Marcar como realizada">
                        <span class="icon-check">✓</span>
                        Concluir Etapa
                    </button>
                    <a href="#/certames" class="btn-ver-detalhes" onclick="localStorage.setItem('certame_scroll_id', '${certame.id}'); location.hash = '#/certames'; return false;">
                        Ver detalhes
                    </a>
                </div>
            </div>
        `;
    }

    _formatarDataEtapa(etapa) {
        if (etapa.dataHoraUnica) return formatarDataHora(etapa.dataHoraUnica);
        if (etapa.dataInicio && etapa.dataFim) return `${formatarData(etapa.dataInicio)} até ${formatarData(etapa.dataFim)}`;
        if (etapa.dataInicio) return `Início em ${formatarData(etapa.dataInicio)}`;
        if (etapa.dataFim) return `Fim em ${formatarData(etapa.dataFim)}`;
        return 'Data não definida';
    }

    bindEvents() {
        this.container.querySelectorAll('.btn-check-etapa').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.agenda-card');
                const etapaId = card.dataset.etapaId;

                try {
                    btn.disabled = true;
                    btn.innerHTML = '⌛ Processando...';

                    await StorageService.marcarEtapaConcluida(etapaId);

                    card.classList.add('removing');
                    setTimeout(async () => {
                        await this._carregarDados();
                        this.render(this.container);
                        Toast.success('Etapa concluída!');
                    }, 300);

                } catch (error) {
                    btn.disabled = false;
                    btn.innerHTML = '✓ Concluir Etapa';
                    Toast.error('Erro ao salvar progresso.');
                }
            });
        });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
