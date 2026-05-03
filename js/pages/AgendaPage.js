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
import { PageUtils } from '../utils/pageUtils.js';
import { Toast } from '../components/ui/Toast.js';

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
        PageUtils.renderState(this.container, 'loading', 'Carregando sua agenda...');

        try {
            await this._carregarDados();
            this.render(this.container);
        } catch (error) {
            console.error('[AgendaPage] Erro ao carregar dados:', error);
            PageUtils.renderState(this.container, 'error', `Erro ao carregar agenda: ${error.message}`);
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

        const existingTabs = container.querySelector('.tabs');
        const prevScrollLeft = existingTabs ? existingTabs.scrollLeft : 0;

        const grupos = this._processarDadosPorCertame();

        container.innerHTML = `
            <style>
                .status-expirado .card-status-bar { background-color: var(--gray-500) !important; }
                .status-expirado .time-badge { background-color: var(--gray-200) !important; color: var(--gray-700) !important; }
                .status-expirado { opacity: 0.8; }
                .certame-agenda-group { margin-bottom: 2rem; }
            </style>

            <div class="page-header">
                <h1 class="page-title">📅 Minha Agenda</h1>
            </div>

            <div class="tabs mb-6" style="overflow-x: auto; white-space: nowrap; padding-bottom: 5px;">
                <button class="tab ${this.abaAtiva === 'proximas' ? 'active' : ''}" data-aba="proximas">
                    <i class="ph-bold ph-calendar mr-2"></i> Próximas
                </button>
                <button class="tab ${this.abaAtiva === 'pendente' ? 'active' : ''}" data-aba="pendente">
                    <i class="ph-bold ph-hourglass-high mr-2"></i> Pendentes
                </button>
                <button class="tab ${this.abaAtiva === 'concluida' ? 'active' : ''}" data-aba="concluida">
                    <i class="ph-bold ph-check-circle mr-2"></i> Concluídas
                </button>
                <button class="tab ${this.abaAtiva === 'expirada' ? 'active' : ''}" data-aba="expirada">
                    <i class="ph-bold ph-clock-counter-clockwise mr-2"></i> Expiradas
                </button>
            </div>


            <div class="agenda-container space-y-8">
                ${grupos.length === 0
                ? `<div class="empty-state text-center text-muted p-8">Nenhuma etapa encontrada nesta aba.</div>`
                : grupos.map(grupo => this.renderCertameGrupo(grupo)).join('')}
            </div>
        `;

        const newTabs = container.querySelector('.tabs');
        if (newTabs && prevScrollLeft > 0) {
            newTabs.scrollLeft = prevScrollLeft;
        }

        this.bindEvents();
    }

    _processarDadosPorCertame() {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        const agora = new Date();

        const grupos = [];

        this.seguidos.forEach(certameId => {
            const certame = this.certames.find(c => c.id === certameId);
            if (!certame) return;

            const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);
            const perfisDoUsuario = this.perfisUsuarioPorCertame.get(certameId) || new Set();

            const etapas = this.todasEtapas.filter(e => {
                if (e.certameId !== certameId) return false;
                // Visível se não tem perfil, se o perfil for 'Geral' ou 'Comum a todos', ou se o usuário selecionou o perfil
                if (e.perfil && e.perfil !== 'Geral' && e.perfil !== 'Comum a todos' && !perfisDoUsuario.has(e.perfil)) return false;

                return true;
            });


            const etapasDoGrupo = [];

            etapas.forEach(e => {
                const id = e.id || e._id;
                const concluida = this.etapasConcluidas.has(id);
                
                const horaUnica = e.dataHoraUnica || e.data_hora_unica || e.datahoraunica || e.hora_unica;
                const dtInicio = e.dataInicio || e.data_inicio;
                const dtFim = e.dataFim || e.data_fim;

                // 1. Ignorar eventos sem NENHUMA data definida
                if (!horaUnica && !dtInicio && !dtFim) return;

                let jaIniciou = false;
                let jaPassou = false;

                if (horaUnica) {
                    const dUnica = new Date(horaUnica);
                    jaIniciou = dUnica <= agora;
                    jaPassou = dUnica < agora;
                } else {
                    if (dtInicio) {
                        const dInicio = new Date(dtInicio);
                        jaIniciou = dInicio <= agora;
                    } else {
                        jaIniciou = true; // Se tem fim mas não tem início, assume-se iniciado
                    }

                    if (dtFim) {
                        const dFim = new Date(dtFim);
                        dFim.setHours(23, 59, 59, 999);
                        jaPassou = dFim < agora;
                    } else {
                        jaPassou = false;
                    }
                }

                let abaItem = null;

                if (jaPassou) {
                    abaItem = 'expirada';
                } else if (!jaIniciou) {
                    if (!concluida) abaItem = 'proximas';
                } else { // vigente
                    if (concluida) {
                        abaItem = 'concluida';
                    } else {
                        abaItem = 'pendente';
                    }
                }
                if (abaItem === this.abaAtiva) {
                    const info = this._getEtapaDateInfo(e);
                    const diasFaltando = info.dataRelativa ? Math.ceil((info.dataRelativa - hoje) / (1000 * 60 * 60 * 24)) : 0;

                    // Restrição: Apenas os próximos 60 dias para a aba "Próximas"
                    if (this.abaAtiva === 'proximas' && diasFaltando > 60) return;

                    etapasDoGrupo.push({
                        ...e,
                        ...info,
                        diasFaltando,
                        concluida
                    });
                }
            });



            if (etapasDoGrupo.length > 0) {
                etapasDoGrupo.sort((a, b) => {
                    if (this.abaAtiva === 'expirada') {
                        return (b.dataRelativa || 0) - (a.dataRelativa || 0);
                    }
                    return a.diasFaltando - b.diasFaltando;
                });

                grupos.push({
                    certame,
                    instituicao: inst,
                    etapas: etapasDoGrupo
                });
            }
        });

        return grupos.sort((a, b) => {
            if (a.certame.ano !== b.certame.ano) return b.certame.ano - a.certame.ano;
            return b.certame.semestre - a.certame.semestre;
        });
    }


    _etapaJaPassou(etapa) {
        const agora = new Date();
        const horaUnica = etapa.dataHoraUnica || etapa.data_hora_unica || etapa.datahoraunica || etapa.hora_unica;
        if (horaUnica) {
            return new Date(horaUnica) < agora;
        }
        const dtFim = etapa.dataFim || etapa.data_fim;
        if (dtFim) {
            const fim = new Date(dtFim);
            fim.setHours(23, 59, 59, 999);
            return fim < agora;
        }
        return false;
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

    renderCertameGrupo(grupo) {
        const { certame, instituicao, etapas } = grupo;
        const instNome = instituicao?.sigla || (instituicao ? PageUtils.escapeHtml(instituicao.nome) : 'Instituição');

        return `
            <div class="certame-agenda-group" style="background: var(--bg-card); border-radius: 12px; padding: 1.5rem; border: 1px solid var(--border-color);">
                <div class="group-header" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; border-bottom: 2px solid var(--border-color); padding-bottom: 0.5rem;">
                    <h2 style="font-size: 1.25rem; font-weight: 700; color: var(--text-color); margin: 0;">
                        <i class="ph-bold ph-buildings" style="color: var(--primary);"></i> ${instNome} ${certame.ano}.${certame.semestre}
                    </h2>
                    <a href="#/certames?id=${certame.id}" class="btn btn-outline btn-sm" style="padding: 0.25rem 0.5rem; font-size: 0.875rem;">
                        <i class="ph-bold ph-eye"></i> Ver Certame
                    </a>
                </div>
                <div class="group-cards" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem;">
                    ${etapas.map(etapa => this.renderAgendaItemCompact(certame, instituicao, etapa)).join('')}
                </div>
            </div>
        `;
    }

    renderAgendaItemCompact(certame, instituicao, etapa) {
        const { diasFaltando, tipoData, concluida } = etapa;

        let statusClass = '';
        let labelDias = '';

        if (this.abaAtiva === 'expirada') {
            statusClass = 'status-expirado';
            labelDias = '<i class="ph-fill ph-clock-counter-clockwise"></i> Expirada';
        } else if (concluida) {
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
            <div class="agenda-card ${statusClass} ${concluida ? 'concluida' : ''}" data-etapa-id="${etapa.id || etapa._id}" style="margin-bottom: 0;">
                <div class="card-status-bar"></div>
                <div class="card-body" style="padding: 1rem;">
                    <h3 class="etapa-title" style="font-size: 1rem; font-weight: 600; margin-bottom: 0.5rem;">
                        ${PageUtils.escapeHtml(etapa.nome)}
                        ${etapa.perfil ? (Array.isArray(etapa.perfil) ? etapa.perfil.map(p => `<span class="perfil-badge">${PageUtils.escapeHtml(p)}</span>`).join(' ') : `<span class="perfil-badge">${PageUtils.escapeHtml(etapa.perfil)}</span>`) : ''}
                    </h3>
                    <div class="etapa-date" style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 1rem;">
                        <i class="ph-bold ph-calendar-blank"></i> ${this._formatarDataEtapa(etapa)}
                    </div>
                    
                    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.875rem;">
                        <div class="time-badge" style="padding: 0.25rem 0.5rem; border-radius: 4px; font-weight: 500;">
                            ${labelDias}
                        </div>
                        <div class="card-actions" style="margin-top: 0;">
                            ${concluida
                ? `<button class="btn btn-revert btn-uncheck-etapa" title="Reverter conclusão" style="padding: 0.25rem 0.5rem; font-size: 0.875rem;">
                                     <i class="ph-bold ph-arrow-counter-clockwise"></i> Reverter
                                   </button>`
                : this.abaAtiva === 'proximas'
                    ? ''
                    : (() => {
                        const jaIniciou = this._etapaJaIniciou(etapa);
                        return `<button class="btn btn-success btn-check-etapa ${!jaIniciou ? 'opacity-50 cursor-not-allowed' : ''}" 
                                             ${!jaIniciou ? 'disabled' : ''} 
                                             title="${jaIniciou ? 'Marcar como realizada' : 'Esta etapa ainda não iniciou'}"
                                             style="padding: 0.25rem 0.5rem; font-size: 0.875rem;">
                                             <i class="ph-bold ph-check"></i> Concluir
                                           </button>`;
                    })()
            }
                        </div>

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
        this.container.querySelectorAll('.tab').forEach(tab => {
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

        // Habilita navegação por swipe horizontal (mobile)
        PageUtils.bindSwipeTabs(this.container, (novaAba) => {
            this.abaAtiva = novaAba;
            this.render(this.container);
        });

        // Centraliza a aba ativa no scroll horizontal
        PageUtils.scrollActiveTabIntoView(this.container);
    }


}
