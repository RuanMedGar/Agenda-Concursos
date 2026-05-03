/**
 * @file VotacoesPage.js
 * @description Pagina central de governanca da aplicacao.
 * Gerencia o ciclo de vida das votacoes (votos, aprovacoes, expiracoes) e exibe 
 * a diferenca (diff) entre os dados atuais e as propostas recebidas da rede P2P.
 */

import { VotacoesDAO } from '../db/daos/VotacoesDAO.js';
import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { CertamesDAO } from '../db/daos/CertamesDAO.js';
import { EtapasDAO } from '../db/daos/EtapasDAO.js';
import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { PerfisDAO } from '../db/daos/PerfisDAO.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { PageUtils } from '../utils/pageUtils.js';
import { Toast } from '../components/ui/Toast.js';
import { formatarData, formatarDataHora, formatarCadeiaPreRequisito, formatarSemestre } from '../utils/formatters.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL, VOTACAO_MINIMO_VOTOS } from '../utils/constants.js';
import { UIStates } from '../utils/uiStates.js';
import { VotacaoCard } from '../components/features/VotacaoCard.js';

/**
 * @class VotacoesPage
 * @description Controlador da interface de votacao distribuida.
 */
export class VotacoesPage {
    constructor() {
        /** @type {Array<Object>} Lista de propostas de alteracao registradas */
        this.votacoes = [];
        /** @type {Array<Object>} Cache de instituicoes para resolucao de nomes nos diffs */
        this.instituicoes = [];
        /** @type {Array<Object>} Cache de certames */
        this.certames = [];
        /** @type {Array<Object>} Cache de programas */
        this.programas = [];
        /** @type {Array<Object>} Cache de perfis */
        this.perfis = [];

        /** @type {string} Aba selecionada atualmente */
        this.abaAtiva = 'minhas';

        /** @type {Object} Armazena temporariamente votos granulares locais antes de confirmar */
        this._votosGranularesLocais = {};

        /** @type {boolean} Flag para sincronização ativa P2P. */
        this._isSyncing = false;

        /** @type {boolean} Flag que indica se a primeira carga de dados foi concluída */
        this._dadosCarregados = false;
    }

    /**
     * Ciclo de vida: Inicializacao da pagina.
     * @async
     * @param {HTMLElement} container 
     */
    async mount(container, params = {}) {
        this.container = container;

        // Renderiza estrutura Shell
        this.render(container);

        try {
            await this._carregarDados();

            // Se houver um ID, tenta localizar a votação para definir a aba inicial
            if (params.id) {
                const v = this.votacoes.find(item => item.id === params.id || item._id === params.id);
                if (v) {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    const jaVotou = (v.votos || []).some(voto => voto.usuarioId === usuarioId);
                    const isAutor = v.criadoPor === usuarioId;
                    const dataFim = new Date(v.updatedAt || v.expiresAt).getTime();
                    const recente = (new Date().getTime() - dataFim) <= 6 * 60 * 60 * 1000;

                    if (isAutor || jaVotou) {
                        if (v.status === 'pendente' || recente) {
                            this.abaAtiva = 'minhas';
                        } else {
                            this.abaAtiva = v.status;
                        }
                    } else if (v.status === 'pendente') {
                        let idCertame = null;
                        if (v.entidade === 'certames') idCertame = v.entidadeId;
                        else {
                            const dados = v.dadosAntigos || v.dadosNovos;
                            idCertame = dados?.certameId || null;
                        }

                        if (idCertame && this.seguidos && this.seguidos.includes(idCertame)) {
                            this.abaAtiva = 'seguidos';
                        } else {
                            this.abaAtiva = 'pendente';
                        }
                    } else {
                        this.abaAtiva = v.status;
                    }
                }
            }

            this.render(container);
            this.bindEvents();
            this.iniciarTimers();

            // Rola até a votação se o ID estiver presente
            if (params.id) {
                setTimeout(() => {
                    const el = document.querySelector(`[data-id="${params.id}"]`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        el.classList.add('highlight-votation');
                        setTimeout(() => el.classList.remove('highlight-votation'), 3000);
                    }
                }, 500);
            }

            // Auto-refresh reativo nativo
            // Auto-refresh reativo: só atualiza se houver mudanças em votações ou perfis (usados nos nomes)
            this.unsubscribe = FireproofService.subscribe((updates) => {
                const relevantTypes = ['votacoes', 'perfis', 'instituicoes', 'certames', 'programas'];
                const hasChanges = !updates || updates.some(doc => relevantTypes.includes(doc.type));
                if (hasChanges) this.refresh();
            });

            // Eventos de P2P Sync
            this._onSyncStart = () => {
                this._isSyncing = true;
                // Adiciona indicador discreto no título em vez de dar refresh na página toda
                const title = this.container?.querySelector('.page-title');
                if (title && !title.querySelector('.sync-spinner')) {
                    title.insertAdjacentHTML('beforeend', ' <i class="ph ph-circle-notch animate-spin sync-spinner" style="font-size: 0.8em; opacity: 0.5; margin-left: 8px;"></i>');
                }
            };
            this._onSyncEnd = () => {
                this._isSyncing = false;
                // Remove o spinner manualmente para evitar re-render total se nada mudou
                this.container?.querySelector('.sync-spinner')?.remove();
            };
            window.addEventListener('sync-started', this._onSyncStart);
            window.addEventListener('sync-finished', this._onSyncEnd);

        } catch (error) {
            PageUtils.renderState(this.container, 'error', `Falha na sincronização: ${error.message}`);
        }
    }

    /**
     * Carrega dados necessários para a página.
     * @private
     */
    async _carregarDados() {
        // Garante que votacoes que passaram do tempo limite sejam marcadas como expiradas antes de listar
        await VotacaoService.finalizarExpiradas();

        const [resVotacoes, resInstituicoes, resCertames, resProgramas, resSeguidos, resPerfis] = await Promise.all([
            VotacoesDAO.listarTodas(),
            InstituicoesDAO.listarTodas(),
            CertamesDAO.listarTodos(),
            ProgramasDAO.listarTodos(),
            import('../db/services/StorageService.js').then(m => m.StorageService.listarSeguidos()),
            FireproofService.query('type', { key: 'perfis' })
        ]);

        this.votacoes = resVotacoes;
        this.instituicoes = resInstituicoes;
        this.certames = resCertames;
        this.programas = resProgramas;
        this.seguidos = resSeguidos;
        this.perfis = resPerfis.rows.map(r => {
            const d = r.doc;
            if (!d.id) d.id = d._id;
            return d;
        });

        this._dadosCarregados = true;
    }

    /**
     * Ciclo de vida: Finalizacao da pagina.
     */
    unmount() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        this.pararTimers(); // Essencial para evitar vazamento de memoria e erros de UI
    }

    /**
     * Atualiza a página preservando a aba ativa.
     */
    async refresh() {
        if (!this.container) return;
        try {
            await this._carregarDados();
            this.render(this.container);
            this.bindEvents();
            this.iniciarTimers();
        } catch (e) {
            console.warn('Erro ao atualizar tela de votações:', e);
        }
    }


    /**
     * Inicia o contador regressivo visual para votacoes pendentes.
     */
    iniciarTimers() {
        this.pararTimers();
        this.timerInterval = setInterval(() => {
            document.querySelectorAll('.countdown-timer-wrap').forEach(wrap => {
                const expiresAt = wrap.dataset.expires;
                if (!expiresAt) return;

                const span = wrap.querySelector('.timer-text');
                const fill = wrap.querySelector('.timer-bar-fill');

                if (span) span.textContent = this.formatarTempoRestante(expiresAt);

                if (fill) {
                    const dataFim = new Date(expiresAt).getTime();
                    const dataInicio = wrap.dataset.created ? new Date(wrap.dataset.created).getTime() : dataFim - 24 * 60 * 60 * 1000;
                    const horaAtual = new Date().getTime();

                    const duration = dataFim - dataInicio;
                    const remaining = dataFim - horaAtual;

                    let percent = (remaining / duration) * 100;
                    if (percent < 0) percent = 0;
                    if (percent > 100) percent = 100;

                    fill.style.width = `${percent}%`;

                    // Cleanup e Aplicacao de classes CSS
                    span.classList.remove('safe', 'warning', 'danger');
                    fill.classList.remove('safe', 'warning', 'danger');

                    if (remaining > 6 * 60 * 60 * 1000) {
                        span.classList.add('safe');
                        fill.classList.add('safe');
                    } else if (remaining > 1 * 60 * 60 * 1000) {
                        span.classList.add('warning');
                        fill.classList.add('warning');
                    } else {
                        span.classList.add('danger');
                        fill.classList.add('danger');
                    }
                }
            });
        }, 1000); // Atualiza a cada segundo
    }

    /**
     * Interrompe o intervalo de atualizacao dos timers.
     */
    pararTimers() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    render(container) {
        const existingTabs = container.querySelector('.tabs');
        const prevScrollLeft = existingTabs ? existingTabs.scrollLeft : 0;

        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const horaAtual = new Date().getTime();
        const SEIS_HORAS_MS = 6 * 60 * 60 * 1000;
        const QUINZE_DIAS_MS = 15 * 24 * 60 * 60 * 1000;

        let minhasCriadas = [];
        let minhasParticipadas = [];
        let votacoesFiltradas = [];
        let temSeguidos = false;
        let temComunidade = false;

        // Pré-processamento: Varrer para separar "Minhas" primeiro e saber se devemos renderizar a aba
        this.votacoes.forEach(v => {
            const isAutor = v.criadoPor === usuarioId;
            const jaVotou = (v.votos || []).some(voto => voto.usuarioId === usuarioId);
            const dataFim = new Date(v.updatedAt || v.expiresAt).getTime();
            const recente = (horaAtual - dataFim) <= SEIS_HORAS_MS;

            const taEmMinhas = (isAutor || jaVotou) && (v.status === 'pendente' || recente);

            if (taEmMinhas) {
                if (isAutor) minhasCriadas.push(v);
                else minhasParticipadas.push(v);
            } else {
                const idCertame = this._getCertameIdRelacionado(v);
                const isSeguido = idCertame && this.seguidos && this.seguidos.includes(idCertame);
                const recente15d = (horaAtual - dataFim) <= QUINZE_DIAS_MS;

                if (isSeguido && (v.status === 'pendente' || recente15d)) {
                    temSeguidos = true;
                } else if (v.status === 'pendente' && !isSeguido) {
                    temComunidade = true;
                }
            }
        });

        const temMinhas = minhasCriadas.length > 0 || minhasParticipadas.length > 0;

        // Construir abas dinamicamente
        const abas = [];
        if (temMinhas) {
            abas.push('minhas');
        }
        if (temSeguidos) {
            abas.push('seguidos');
        }
        // Só exibe a aba Comunidade se houver votações ativas específicas para ela
        if (temComunidade) {
            abas.push('pendente');
        }
        abas.push('aprovada', 'rejeitada');

        // Define a aba ativa padrão caso não haja nenhuma compatível ou estejamos chegando do zero
        // Só fazemos isso se os dados já tiverem sido carregados para evitar mutação precoce
        if (this._dadosCarregados && !abas.includes(this.abaAtiva)) {
            this.abaAtiva = abas[0];
        }

        // Segunda varredura: Preencher `votacoesFiltradas` para as abas gerais, 
        // caso o usuário nao esteja na tela de 'minhas'.
        if (this.abaAtiva !== 'minhas') {
            this.votacoes.forEach(v => {
                const isAutor = v.criadoPor === usuarioId;
                const jaVotou = (v.votos || []).some(voto => voto.usuarioId === usuarioId);
                const dataFim = new Date(v.updatedAt || v.expiresAt).getTime();
                const recente = (horaAtual - dataFim) <= SEIS_HORAS_MS;
                const taEmMinhas = (isAutor || jaVotou) && (v.status === 'pendente' || recente);

                if (taEmMinhas) return; // Se está em "Minhas", não flutua para outras abas (comunidade)

                const idCertame = this._getCertameIdRelacionado(v);
                const isSeguido = idCertame && this.seguidos && this.seguidos.includes(idCertame);

                if (this.abaAtiva === 'seguidos') {
                    const recente15d = (horaAtual - dataFim) <= QUINZE_DIAS_MS;
                    if (isSeguido && (v.status === 'pendente' || recente15d)) {
                        votacoesFiltradas.push(v);
                    }
                } else if (this.abaAtiva === 'pendente') {
                    if (v.status === 'pendente' && !isSeguido) {
                        votacoesFiltradas.push(v);
                    }
                } else if (v.status === this.abaAtiva) {
                    votacoesFiltradas.push(v);
                }
            });
        }

        const sortVotacoes = (a, b) => {
            if (a.status === 'pendente' && b.status !== 'pendente') return -1;
            if (a.status !== 'pendente' && b.status === 'pendente') return 1;

            if (a.status === 'pendente' && b.status === 'pendente') {
                // 1. Prioridade por tipo de operação (editar > criar > deletar)
                const opPeso = { 'editar': 1, 'criar': 2, 'deletar': 3 };
                const pesoA = opPeso[a.operacao] || 99;
                const pesoB = opPeso[b.operacao] || 99;

                if (pesoA !== pesoB) {
                    return pesoA - pesoB;
                }

                // 2. Desempate por proximidade de expiração (quanto mais perto do fim das 24h, mais para cima na lista)
                const expA = new Date(a.expiresAt).getTime();
                const expB = new Date(b.expiresAt).getTime();
                return expA - expB;
            }

            // Para propostas resolvidas, ordenar pelas mais recentemente concluídas
            const d1 = new Date(a.updatedAt || a.expiresAt).getTime();
            const d2 = new Date(b.updatedAt || b.expiresAt).getTime();
            return d2 - d1;
        };

        if (this.abaAtiva === 'minhas') {
            minhasCriadas.sort(sortVotacoes);
            minhasParticipadas.sort(sortVotacoes);
        } else {
            votacoesFiltradas.sort(sortVotacoes);
        }

        let contentHTML = '';
        const syncPlaceholder = this._isSyncing ? `<div class="mt-4">${UIStates.cardSkeleton(1)}</div>` : '';

        if (this.abaAtiva === 'minhas') {
            if (!temMinhas && !this._isSyncing) {
                contentHTML = UIStates.emptyState({
                    title: 'Nenhuma votação recente',
                    message: 'Você ainda não criou ou participou de votações recentes.',
                    icon: 'ph ph-user-circle'
                });
            } else {
                contentHTML = syncPlaceholder;
                if (minhasCriadas.length > 0) {
                    contentHTML += minhasCriadas.map(v => new VotacaoCard(this).render(v)).join('');
                }

                if (minhasParticipadas.length > 0) {
                    if (minhasCriadas.length > 0) {
                        contentHTML += `<div class="divider-text mt-8 mb-4 text-center border-b border-gray-100 pb-2">
                                            <span class="text-xs uppercase font-bold text-muted tracking-wide" style="display:inline-block; transform:translateY(12px); background:var(--background, #f1f5f9); padding: 0 10px;">— Participações em Andamento e Recentes —</span>
                                        </div>`;
                    }
                    contentHTML += minhasParticipadas.map(v => new VotacaoCard(this).render(v)).join('');
                }
            }
        } else {
            if (votacoesFiltradas.length === 0 && !this._isSyncing) {
                contentHTML = UIStates.emptyState({
                    title: 'Aba vazia',
                    message: 'Não há propostas registradas nesta categoria no momento.',
                    icon: 'ph ph-info'
                });
            } else {
                contentHTML = syncPlaceholder + votacoesFiltradas.map(v => new VotacaoCard(this).render(v)).join('');
            }
        }

        if (this.votacoes.length === 0 && this._isSyncing) {
            contentHTML = UIStates.cardSkeleton(3);
        }

        container.innerHTML = `
            <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                <h1 class="page-title" data-help="consenso" data-placement="bottom">🗳️ Votações</h1>
            </div>
            
            <div class="tabs" style="overflow-x: auto; white-space: nowrap; padding-bottom: 5px;">
                ${abas.map(aba => {
            let count = '';
            if (aba === 'minhas' && temMinhas) {
                const countPendentes = [...minhasCriadas, ...minhasParticipadas].filter(v => v.status === 'pendente').length;
                if (countPendentes > 0) count = `<span class="badge badge-info" style="margin-left: 0.5rem; position: static;">${countPendentes}</span>`;
            } else if (aba === 'seguidos') {
                count = this.contarPendentesSeguidos();
            } else if (aba === 'pendente') {
                count = this.contarNaoVotados('geral');
            }

            let label = aba.charAt(0).toUpperCase() + aba.slice(1);
            if (aba === 'minhas') label = '👑 Minhas Votações';
            else if (aba === 'seguidos') label = '⭐ Seguidos';
            else if (aba === 'pendente') label = 'Comunidade';
            else label += 's';

            return `
                        <button class="tab ${aba === this.abaAtiva ? 'active' : ''}" data-aba="${aba}">
                            ${label}
                            ${count}
                        </button>
                    `;
        }).join('')}
            </div>

            ${contentHTML}
        `;

        const newTabs = container.querySelector('.tabs');
        if (newTabs && prevScrollLeft > 0) {
            newTabs.scrollLeft = prevScrollLeft;
        }
    }

    /**
     * Helper para identificar o ID do certame relacionado a uma votação.
     * @private
     */
    _getCertameIdRelacionado(votacao) {
        if (votacao.entidade === 'certames') return votacao.entidadeId;
        const dados = votacao.dadosAntigos || votacao.dadosNovos;
        return dados?.certameId || null;
    }

    /**
     * Retorna um badge com a contagem de propostas pendentes onde o usuário ainda NÃO votou na aba geral.
     */
    contarNaoVotados(tipo = 'geral') {
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const count = this.votacoes.filter(v => {
            if (v.status !== 'pendente') return false;
            const isAutor = v.criadoPor === usuarioId;
            const jaVotou = (v.votos || []).some(voto => voto.usuarioId === usuarioId);
            if (isAutor || jaVotou) return false;

            const idCertame = this._getCertameIdRelacionado(v);
            const isSeguido = idCertame && this.seguidos && this.seguidos.includes(idCertame);

            if (tipo === 'geral') return !isSeguido;
            return false;
        }).length;

        return count > 0 ? `<span class="pending-badge" style="margin-left: 0.5rem; position: static;">${count}</span>` : '';
    }

    contarPendentesSeguidos() {
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const count = this.votacoes.filter(v => {
            if (v.status !== 'pendente') return false;
            const isAutor = v.criadoPor === usuarioId;
            const jaVotou = (v.votos || []).some(voto => voto.usuarioId === usuarioId);
            if (isAutor || jaVotou) return false;

            const idCertame = this._getCertameIdRelacionado(v);
            return idCertame && this.seguidos && this.seguidos.includes(idCertame);
        }).length;
        return count > 0 ? `<span class="badge badge-warning" style="margin-left: 0.5rem;">${count}</span>` : '';
    }

    /**
     * Formata datas de criacao para o estilo "há X tempo".
     * @param {Date|string} date 
     */
    formatarTempoRelativo(date) {
        if (!date) return '';
        const d = new Date(date);
        const now = new Date();
        const diff = now - d;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `há ${days} dia${days > 1 ? 's' : ''} `;
        if (hours > 0) return `há ${hours} hora${hours > 1 ? 's' : ''} `;
        if (minutes > 0) return `há ${minutes} minuto${minutes > 1 ? 's' : ''} `;
        return 'agora mesmo';
    }

    /**
     * Vincula ouvintes para troca de abas e botoes de voto.
     */
    bindEvents() {
        // Navegacao entre abas (Simula SPA interno)
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.abaAtiva = tab.dataset.aba;
                this.render(this.container);
                this.bindEvents();
            });
        });

        this.bindVotacaoCardEvents(this.container);

        // Habilita navegação por swipe horizontal (mobile)
        PageUtils.bindSwipeTabs(this.container, (novaAba) => {
            this.abaAtiva = novaAba;
            this.render(this.container);
            this.bindEvents();
        });

        // Centraliza a aba ativa no scroll horizontal
        PageUtils.scrollActiveTabIntoView(this.container);
    }

    /**
     * Vincula eventos específicos dos cards de votação (votos, desfazer, compartilhar, cancelar).
     * @param {HTMLElement} container 
     * @param {Function} [onRefresh] Callback opcional para quando algo muda.
     */
    bindVotacaoCardEvents(container, onRefresh = null) {
        if (!container) return;

        // Botoes de voto (Sim/Nao)
        container.querySelectorAll('.btn-votar-sim, .btn-votar-nao').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const targetBtn = e.currentTarget;
                const card = targetBtn.closest('.votacao-card');
                const votacaoId = card.dataset.id;
                const voto = targetBtn.dataset.voto;

                // Animação de Carregamento Preventiva
                const parentActions = targetBtn.closest('.voting-actions');
                const allBtns = parentActions.querySelectorAll('.btn');
                allBtns.forEach(b => b.classList.add('btn-loading'));
                targetBtn.innerHTML = `⏳ Processando...`;

                // Coleta votos granulares do Batch apenas se o voto principal for 'sim'
                // Se for 'nao', o sistema assume rejeição total e não envia o mapa granular (fallthrough no service)
                let subVotos = null;
                if (voto === 'sim' && card.querySelector('.batch-diff-container')) {
                    subVotos = {};
                    card.querySelectorAll('.cb-subvoto').forEach(cb => {
                        subVotos[cb.dataset.id] = cb.checked ? 'sim' : 'nao';
                    });
                }

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    // Executa a votacao via service que propaga pela rede
                    await VotacaoService.votar(votacaoId, usuarioId, voto, subVotos);
                    Toast.success(`Voto por "${voto.toUpperCase()}" computado com sucesso!`);

                    if (onRefresh) {
                        onRefresh();
                    } else if (this.abaAtiva === 'pendente') {
                        card.style.opacity = '0';
                        card.style.transform = 'scale(0.95)';
                        setTimeout(() => card.remove(), 300);
                    } else {
                        // Se estiver em outra aba, apenas atualiza a tela para mostrar o novo estado do voto
                        this.refresh();
                    }
                } catch (error) {
                    Toast.error(error.message);
                } finally {
                    // Restaura estado dos botões se o card ainda estiver no DOM
                    if (card && card.isConnected) {
                        allBtns.forEach(b => b.classList.remove('btn-loading'));
                        targetBtn.innerHTML = targetBtn.dataset.originalText || (voto === 'sim' ? '👍 Aprovar (Sim)' : '👎 Rejeitar (Não)');
                    }
                }
            });
        });

        // Clique para desfazer voto
        container.querySelectorAll('.btn-desfazer-voto').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const targetBtn = e.currentTarget;
                const card = targetBtn.closest('.votacao-card');
                const votacaoId = card.dataset.id;

                targetBtn.classList.add('btn-loading');
                const textEl = targetBtn.querySelector('.undo-text');
                const originalText = textEl ? textEl.innerHTML : 'Retirar Voto';
                if (textEl) textEl.innerHTML = `⏳ Desfazendo...`;

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.desfazerVoto(votacaoId, usuarioId);
                    Toast.success('Vote retirado com sucesso.');

                    if (onRefresh) {
                        onRefresh();
                    } else if (this.abaAtiva === 'minhas') {
                        card.style.opacity = '0';
                        card.style.transform = 'scale(0.95)';
                        setTimeout(() => card.remove(), 300);
                    } else {
                        // Força re-render para mostrar botões de voto novamente
                        this.refresh();
                    }
                } catch (error) {
                    Toast.error(error.message);
                    targetBtn.classList.remove('btn-loading');
                    if (textEl) textEl.innerHTML = originalText;
                }
            });
        });

        // Botão de compartilhar votação
        container.querySelectorAll('.btn-share-votation').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const url = `${window.location.origin}${window.location.pathname}#/votacoes?id=${id}`;

                navigator.clipboard.writeText(url).then(() => {
                    Toast.success('Link da proposta copiado! 🔗');

                    // Feedback visual temporário no botão
                    const icon = btn.querySelector('i');
                    if (icon) {
                        icon.className = 'ph ph-check-circle';
                        icon.style.color = 'var(--success)';
                        setTimeout(() => {
                            icon.className = 'ph ph-share-network';
                            icon.style.color = '';
                        }, 2000);
                    }
                }).catch(err => {
                    console.error('Erro ao copiar link:', err);
                    Toast.error('Não foi possível copiar o link.');
                });
            });
        });

        // Botão de cancelar proposta (Apenas autor)
        container.querySelectorAll('.btn-cancel-votation').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const targetBtn = e.currentTarget;
                const votacaoId = targetBtn.dataset.id;

                if (!confirm('Tem certeza que deseja cancelar esta proposta? Esta ação não pode ser desfeita.')) {
                    return;
                }

                targetBtn.innerHTML = '⏳';
                targetBtn.style.opacity = '0.5';
                targetBtn.style.pointerEvents = 'none';

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.cancelarProposta(votacaoId, usuarioId);
                    if (onRefresh) {
                        onRefresh();
                    } else {
                        this.refresh();
                    }
                } catch (error) {
                    Toast.error(error.message);
                    targetBtn.innerHTML = '<i class="ph ph-x" style="font-size: 1.25rem;"></i>';
                    targetBtn.style.opacity = '1';
                    targetBtn.style.pointerEvents = 'auto';
                }
            });
        });

        // Ouvinte de Mudança para Voto Granular (Persistência Visual e Local)
        container.querySelectorAll('.cb-subvoto').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const votacaoCard = cb.closest('.votacao-card');
                const votacaoId = votacaoCard.dataset.id;
                const itemId = cb.dataset.id;

                if (!this._votosGranularesLocais[votacaoId]) {
                    this._votosGranularesLocais[votacaoId] = {};
                }
                this._votosGranularesLocais[votacaoId][itemId] = cb.checked;

                // Lógica de Cascata: Se mudar uma Especialidade (big), muda todas as suas Vagas (small)
                const itemRow = cb.closest('.batch-item-row');
                const isBigToggleInRow = itemRow && !cb.closest('.batch-vaga-badge');

                if (isBigToggleInRow) {
                    itemRow.querySelectorAll('.batch-vaga-badge .cb-subvoto').forEach(subCb => {
                        subCb.checked = cb.checked;
                        const subId = subCb.dataset.id;
                        this._votosGranularesLocais[votacaoId][subId] = cb.checked;

                        const subContainer = subCb.closest('.batch-vaga-badge');
                        if (subContainer) {
                            subContainer.classList.toggle('is-unchecked', !cb.checked);
                        }
                    });
                }

                // Lógica de Sincronia de Grupo no Cronograma
                const etapaGroup = cb.closest('.batch-etapa-group');
                if (etapaGroup) {
                    const groupTitleCb = etapaGroup.querySelector('.cb-subvoto-group');
                    if (groupTitleCb) {
                        const subCbs = Array.from(etapaGroup.querySelectorAll('.cb-subvoto'));
                        const todasMarcadas = subCbs.every(s => s.checked);
                        groupTitleCb.checked = todasMarcadas;
                    }
                }

                // Atualização visual imediata do container do próprio checkbox
                const container = cb.closest('.batch-vaga-badge, .batch-item-row, .batch-cron-row');

                if (container) {
                    container.classList.toggle('is-unchecked', !cb.checked);
                }
            });
        });

        // Ouvinte para Master Switches de Grupo (Cronograma)
        container.querySelectorAll('.cb-subvoto-group').forEach(groupCb => {
            groupCb.addEventListener('change', () => {
                const votacaoCard = groupCb.closest('.votacao-card');
                const votacaoId = votacaoCard.dataset.id;
                const etapaGroup = groupCb.closest('.batch-etapa-group');

                if (etapaGroup) {
                    etapaGroup.querySelectorAll('.cb-subvoto').forEach(cb => {
                        cb.checked = groupCb.checked;
                        const itemId = cb.dataset.id;

                        if (!this._votosGranularesLocais[votacaoId]) {
                            this._votosGranularesLocais[votacaoId] = {};
                        }
                        this._votosGranularesLocais[votacaoId][itemId] = groupCb.checked;

                        const container = cb.closest('.batch-cron-row');
                        if (container) {
                            container.classList.toggle('is-unchecked', !groupCb.checked);
                        }
                    });
                }
            });
        });
    }
    /**
     * Calcula o texto do cronometro de expiracao.
     * @param {string} expiresAt - ISO Date string.
     */
    formatarTempoRestante(expiresAt) {
        const now = new Date();
        const end = new Date(expiresAt);
        const diff = end - now;

        if (diff <= 0) return 'Expirado';

        const seconds = Math.floor((diff / 1000) % 60);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days > 0) return `${days}d ${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)} m`;
        if (hours > 0) return `${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)} s`;
        if (minutes > 0) return `${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)} s`;
        return `${seconds} s`;
    }

    /**
     * Padroniza numeros com zero a esquerda.
     * @param {number} n 
     */
    formatarTempo(n) {
        return n.toString().padStart(2, '0');
    }


}

