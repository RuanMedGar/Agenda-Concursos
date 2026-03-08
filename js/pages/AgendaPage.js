/**
 * @file AgendaPage.js
 * @description Página "Minha Agenda" para acompanhamento de certames favoritos.
 * Exibe a próxima etapa pendente para cada certame seguido.
 */

import { CertamesDAO } from '../db/daos/CertamesDAO.js';
import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { StorageService } from '../db/services/StorageService.js';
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
        this.abaAtiva = 'pendente';
    }

    /**
     * Ciclo de vida: Montagem da página.
     * @param {HTMLElement} container 
     */
    async mount(container, params = {}) {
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

        const data = this.abaAtiva === 'pendente' ? this._processarAgenda() : this._processarConcluidas();

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">📅 Minha Agenda</h1>
            </div>

            <div class="agenda-tabs mb-6">
                <div class="agenda-tab ${this.abaAtiva === 'pendente' ? 'active' : ''}" data-aba="pendente">
                    <i class="ph-bold ph-hourglass-high mr-2"></i> Pendentes
                </div>
                <div class="agenda-tab ${this.abaAtiva === 'concluido' ? 'active' : ''}" data-aba="concluido">
                    <i class="ph-bold ph-check-circle mr-2"></i> Concluídas
                </div>
            </div>

            <div class="agenda-container space-y-6">
                ${data.length === 0
                ? `<div class="empty-state text-center text-muted p-8">Nenhuma etapa ${this.abaAtiva === 'pendente' ? 'pendente' : 'concluída'} encontrada.</div>`
                : data.map(item => this.renderAgendaItem(item)).join('')}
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
     * Identifica as etapas concluídas de cada certame seguido.
     * @private
     */
    _processarConcluidas() {
        const itens = [];

        this.seguidos.forEach(certameId => {
            const certame = this.certames.find(c => c.id === certameId);
            if (!certame) return;

            const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);

            const etapas = this.todasEtapas.filter(e => {
                const id = e.id || e._id;
                return e.certameId === certameId && this.etapasConcluidas.has(id);
            });

            etapas.forEach(e => {
                const info = this._getEtapaDateInfo(e);
                itens.push({
                    certame,
                    instituicao: inst,
                    etapa: e,
                    dataRelativa: info.dataRelativa,
                    tipoData: info.tipoData,
                    concluida: true
                });
            });
        });

        // Ordena por data (mais recentes primeiro)
        return itens.sort((a, b) => (b.dataRelativa || 0) - (a.dataRelativa || 0));
    }

    /**
     * Pega a data mais relevante de uma etapa e o tipo desta data.
     * @private
     */
    _getEtapaDateInfo(etapa) {
        const horaUnica = etapa.dataHoraUnica || etapa.data_hora_unica || etapa.datahoraunica || etapa.hora_unica;
        if (horaUnica) return { dataRelativa: new Date(horaUnica), tipoData: 'unica' };

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        const dInicio = (etapa.dataInicio || etapa.data_inicio) ? new Date(etapa.dataInicio || etapa.data_inicio) : null;
        const dFim = (etapa.dataFim || etapa.data_fim) ? new Date(etapa.dataFim || etapa.data_fim) : null;

        if (dInicio && dInicio >= hoje) return { dataRelativa: dInicio, tipoData: 'inicio' };
        if (dFim && dFim >= hoje) return { dataRelativa: dFim, tipoData: 'fim' };

        return { dataRelativa: null, tipoData: null };
    }

    /**
     * Verifica se uma etapa já iniciou com base no horário atual.
     * @private
     * @param {Object} etapa 
     * @returns {boolean}
     */
    _etapaJaIniciou(etapa) {
        const agora = new Date();
        const horaUnica = etapa.dataHoraUnica || etapa.data_hora_unica || etapa.datahoraunica || etapa.hora_unica;

        if (horaUnica) {
            return new Date(horaUnica) <= agora;
        }

        const dtInicio = etapa.dataInicio || etapa.data_inicio;
        if (dtInicio) {
            const inicio = new Date(dtInicio);
            // Se for apenas data sem hora, consideramos o início do dia (00:00:00)
            return inicio <= agora;
        }

        // Se não tem data definida, assume-se que pode ser concluída
        return true;
    }

    /**
     * Renderiza o HTML para um item da agenda (um certame + sua próxima etapa).
     */
    renderAgendaItem(item) {
        const { certame, instituicao, etapa, diasFaltando, tipoData, concluida } = item;

        let statusClass = '';
        let labelDias = '';

        if (concluida) {
            statusClass = 'status-concluido';
            labelDias = '<i class="ph-fill ph-check-circle"></i> Concluída';
        } else {
            statusClass = diasFaltando === 0 ? 'status-danger' : diasFaltando <= 3 ? 'status-warning' : 'status-tranquilo';
            const sufixo = tipoData === 'inicio' ? ' para iniciar' : tipoData === 'fim' ? ' para encerrar' : '';

            if (diasFaltando === 0) {
                labelDias = `<i class="ph-fill ph-warning-circle"></i> É HOJE!${sufixo}`;
            } else if (diasFaltando === 1) {
                labelDias = `<i class="ph-bold ph-clock"></i> Amanhã${sufixo}`;
            } else if (diasFaltando <= 3) {
                labelDias = `<i class="ph-bold ph-clock"></i> Faltam ${diasFaltando} dias${sufixo}`;
            } else {
                labelDias = `<i class="ph-bold ph-calendar"></i> Faltam ${diasFaltando} dias${sufixo}`;
            }
        }

        return `
            <div class="agenda-card ${statusClass} ${concluida ? 'concluida' : ''}" data-etapa-id="${etapa.id || etapa._id}">
                <div class="card-status-bar"></div>
                <div class="card-header">
                    <div class="inst-badge ${concluida ? '!bg-slate-200 !text-slate-600' : ''}">
                        <i class="ph-bold ph-buildings"></i> ${instituicao?.sigla || (instituicao ? this.escapeHtml(instituicao.nome) : 'Instituição')} ${certame.ano}.${certame.semestre}
                    </div>
                    <div class="time-badge">
                        ${labelDias}
                    </div>
                </div>
                
                <div class="card-body">
                    <h3 class="etapa-title">
                        ${this.escapeHtml(etapa.nome)}
                        ${etapa.perfil ? (Array.isArray(etapa.perfil) ? etapa.perfil.map(p => `<span class="perfil-badge">${this.escapeHtml(p)}</span>`).join(' ') : `<span class="perfil-badge">${this.escapeHtml(etapa.perfil)}</span>`) : ''}
                    </h3>
                    <div class="etapa-date">
                        <i class="ph-bold ph-calendar-blank"></i> ${this._formatarDataEtapa(etapa)}
                    </div>
                    
                    <div class="card-actions">
                        ${concluida
                ? `<button class="btn btn-revert btn-uncheck-etapa" title="Reverter conclusão">
                                 <i class="ph-bold ph-arrow-counter-clockwise"></i> Reverter
                               </button>`
                : (() => {
                    const jaIniciou = this._etapaJaIniciou(etapa);
                    return `<button class="btn btn-success btn-check-etapa ${!jaIniciou ? 'opacity-50 cursor-not-allowed' : ''}" 
                                     ${!jaIniciou ? 'disabled' : ''} 
                                     title="${jaIniciou ? 'Marcar como realizada' : 'Esta etapa ainda não iniciou'}">
                                     <i class="ph-bold ph-check"></i> Concluir
                                   </button>`;
                })()
            }
                        <a href="#/certames?id=${certame.id}" class="btn btn-outline btn-ver-detalhes">
                            <i class="ph-bold ph-eye"></i> Detalhes
                        </a>
                    </div>
                </div>
            </div>
        `;
    }

    _formatarDataEtapa(etapa) {
        const horaUnica = etapa.dataHoraUnica || etapa.data_hora_unica || etapa.datahoraunica || etapa.hora_unica;
        const dtInicio = etapa.dataInicio || etapa.data_inicio;
        const dtFim = etapa.dataFim || etapa.data_fim;

        if (horaUnica) return formatarDataHora(horaUnica);
        if (dtInicio && dtFim) return `${formatarData(dtInicio)} até ${formatarData(dtFim)}`;
        if (dtInicio) return `Início em ${formatarData(dtInicio)}`;
        if (dtFim) return `Fim em ${formatarData(dtFim)}`;
        return 'Data não definida';
    }

    bindEvents() {
        // Alternância de abas
        this.container.querySelectorAll('.agenda-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.abaAtiva = tab.dataset.aba;
                this.render(this.container);
            });
        });

        // Botão de concluir etapa
        this.container.querySelectorAll('.btn-check-etapa').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.agenda-card');
                const etapaId = card.dataset.etapaId;

                // Segurança extra: verificar se a etapa realmente pode ser concluída
                const etapa = this.todasEtapas.find(et => (et.id || et._id) === etapaId);
                if (etapa && !this._etapaJaIniciou(etapa)) {
                    Toast.error('Esta etapa ainda não iniciou e não pode ser concluída.');
                    return;
                }

                try {
                    btn.disabled = true;
                    btn.innerHTML = '⌛...';

                    await StorageService.marcarEtapaConcluida(etapaId);

                    card.classList.add('removing');
                    setTimeout(async () => {
                        await this._carregarDados();
                        this.render(this.container);
                        Toast.success('Etapa concluída!');
                    }, 300);

                } catch (error) {
                    btn.disabled = false;
                    btn.innerHTML = '✓ Concluir';
                    Toast.error('Erro ao salvar progresso.');
                }
            });
        });

        // Botão de reverter conclusão
        this.container.querySelectorAll('.btn-uncheck-etapa').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.agenda-card');
                const etapaId = card.dataset.etapaId;

                try {
                    btn.disabled = true;
                    btn.innerHTML = '⌛...';

                    await StorageService.desmarcarEtapaConcluida(etapaId);

                    card.classList.add('removing');
                    setTimeout(async () => {
                        await this._carregarDados();
                        this.render(this.container);
                        Toast.success('Etapa movida para pendentes.');
                    }, 300);

                } catch (error) {
                    btn.disabled = false;
                    btn.innerHTML = '↺ Reverter';
                    Toast.error('Erro ao reverter status.');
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
