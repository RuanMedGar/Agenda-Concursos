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
     * Resolve o apelido de um usuário a partir do seu ID (chave pública).
     * @param {string} id 
     * @returns {string} Apelido ou ID truncado.
     */
    getNickname(id) {
        if (!id) return 'Visitante';
        const perfil = this.perfis.find(p => p.id === id || p._id === id);
        if (perfil?.nickname) return perfil.nickname;

        // Se for um ID de node longo (P2P), trunca para não quebrar o layout
        if (id.length > 20) {
            return `${id.substring(0, 8)}...${id.substring(id.length - 8)}`;
        }
        return id;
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
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const horaAtual = new Date().getTime();
        const SEIS_HORAS_MS = 6 * 60 * 60 * 1000;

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
            } else if (v.status === 'pendente') {
                const idCertame = this._getCertameIdRelacionado(v);
                const isSeguido = idCertame && this.seguidos && this.seguidos.includes(idCertame);
                if (isSeguido) temSeguidos = true;
                else temComunidade = true;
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
        if (!abas.includes(this.abaAtiva)) {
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
                    if (v.status === 'pendente' && isSeguido) {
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
                    contentHTML += minhasCriadas.map(v => this.renderVotacaoCard(v)).join('');
                }

                if (minhasParticipadas.length > 0) {
                    if (minhasCriadas.length > 0) {
                        contentHTML += `<div class="divider-text mt-8 mb-4 text-center border-b border-gray-100 pb-2">
                                            <span class="text-xs uppercase font-bold text-muted tracking-wide" style="display:inline-block; transform:translateY(12px); background:var(--background, #f1f5f9); padding: 0 10px;">— Participações em Andamento e Recentes —</span>
                                        </div>`;
                    }
                    contentHTML += minhasParticipadas.map(v => this.renderVotacaoCard(v)).join('');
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
                contentHTML = syncPlaceholder + votacoesFiltradas.map(v => this.renderVotacaoCard(v)).join('');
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
     * Cria o HTML para um card individual de votacao.
     * @param {Object} votacao - Dados da votacao vindos do banco.
     * @returns {string} 
     */
    renderVotacaoCard(votacao) {
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const isOwner = votacao.criadoPor === usuarioId;
        const votoUsuario = (votacao.votos || []).find(v => v.usuarioId === usuarioId);
        const podeVotar = votacao.status === 'pendente' && !votoUsuario;

        const diffHTML = this.renderDiff(votacao);

        let badgeClass = '';
        let badgeText = '';
        if (votacao.operacao === 'criar') { badgeClass = 'criar'; badgeText = 'Novo Registro'; }
        else if (votacao.operacao === 'editar') { badgeClass = 'editar'; badgeText = 'Alteração'; }
        else if (votacao.operacao === 'deletar') { badgeClass = 'deletar'; badgeText = 'Exclusão'; }
        else { badgeClass = 'criar'; badgeText = 'Votação'; }

        // Metas exatas baseadas na operacao
        let meta = 0.5;
        if (votacao.operacao === 'editar') meta = 0.3333; // 1/3
        if (votacao.operacao === 'deletar') meta = 0.6666; // 2/3

        const totalVotos = (votacao.votos || []).length;
        const totalSim = (votacao.votos || []).filter(v => v.voto === 'sim').length;
        const totalNao = (votacao.votos || []).filter(v => v.voto === 'nao').length;
        
        const quorumMinimo = VOTACAO_MINIMO_VOTOS; // Garantindo acesso ao valor para o cálculo da barra
        const escalaBarra = Math.max(quorumMinimo, totalVotos);
        
        const percentSim = escalaBarra > 0 ? (totalSim / escalaBarra) * 100 : 0;
        const percentNao = escalaBarra > 0 ? (totalNao / escalaBarra) * 100 : 0;

        const shareBtn = `<button class="btn-share-votation" style="background:transparent; border:none; cursor:pointer; color:var(--text-muted); padding:0 0 0 8px;" title="Copiar link da votação" data-id="${votacao.id || votacao._id}"><i class="ph ph-share-network" style="font-size: 1.25rem;"></i></button>`;
        const cancelBtn = (isOwner && votacao.status === 'pendente' && totalVotos === 0) ? `
            <button class="btn-cancel-votation" style="background:transparent; border:none; cursor:pointer; color:var(--danger, #ef4444); padding:0 0 0 8px;" title="Cancelar minha proposta (mover para o Tombstone)" data-id="${votacao.id || votacao._id}">
                <i class="ph ph-x" style="font-size: 1.25rem;"></i>
            </button>` : '';

        const timerHtml = votacao.status === 'pendente' ? `
            <div style="display: flex; align-items: center;">
                <div class="timer-info countdown-timer-wrap" data-expires="${votacao.expiresAt}" data-created="${votacao.createdAt}">
                    <span class="timer-text">Calculando...</span>
                    <div class="timer-bar-wrap"><div class="timer-bar-fill"></div></div>
                </div>
                ${shareBtn}
                ${cancelBtn}
            </div>
        ` : `
            <div style="display: flex; align-items: center;">
                <div class="timer-info">
                    <span class="timer-text" style="color:var(--text-muted)">Encerrada</span>
                </div>
                ${shareBtn}
            </div>
        `;

        // Narrativa de votos
        // Quorum absoluto para atingir a meta (deve ser estritamente maior que meta)
        const calcularFaltantes = (total, alvo) => {
            // Formula para "X tal que X/total > alvo" => X = floor(total * alvo) + 1
            const necessario = Math.floor(total * alvo) + 1;
            return necessario;
        };

        const quorumParaVencerSim = calcularFaltantes(Math.max(quorumMinimo, totalVotos), meta);
        const quorumParaVencerNao = calcularFaltantes(Math.max(quorumMinimo, totalVotos), 1 - meta);
        
        const faltamSim = Math.max(0, quorumParaVencerSim - totalSim);
        const faltamNao = Math.max(0, quorumParaVencerNao - totalNao);

        let narrative = `Aguardando votos... (Mínimo de ${quorumMinimo} na rede)`;
        
        if (totalVotos < quorumMinimo) {
            const f = quorumMinimo - totalVotos;
            narrative = `Aguardando quórum mínimo. Faltam <strong>${f} voto${f > 1 ? 's' : ''}</strong> para a rede processar esta proposta.`;
        } else if (faltamSim < faltamNao) {
            narrative = `Vencendo para APROVAR! Falta${faltamSim > 1 ? 'm' : ''} <strong>${faltamSim} voto${faltamSim > 1 ? 's' : ''}</strong> de "Sim" para consolidar.`;
        } else if (faltamNao < faltamSim) {
            narrative = `Rejeição liderando! Falta${faltamNao > 1 ? 'm' : ''} <strong>${faltamNao} voto${faltamNao > 1 ? 's' : ''}</strong> de "Não" para bloquear.`;
        } else {
            narrative = `Equilibrado. Faltam <strong>${faltamSim} voto${faltamSim > 1 ? 's' : ''}</strong> para desempatar rumo ao alvo de ${Math.round(meta * 100)}%.`;
        }

        if (votacao.status === 'cancelada') narrative = `Esta proposta foi ⛔ <strong>CANCELADA</strong> pelo autor.`;
        else if (votacao.status !== 'pendente') narrative = `Votação concluída com sucesso! Status final: ${votacao.status.toUpperCase()}`;

        // Motivo conciso para o feedback de quem já votou
        let motivoAguardando = '';
        if (totalVotos < quorumMinimo) {
            motivoAguardando = `Faltam ${quorumMinimo - totalVotos} votos para o quórum mínimo.`;
        } else {
            motivoAguardando = `Aguardando consolidação da maioria (alvo ${Math.round(meta * 100)}%).`;
        }

        const proposerInfo = `${votacao.autorEmoji ? votacao.autorEmoji + ' ' : ''}${PageUtils.escapeHtml(votacao.autorNome || this.getNickname(votacao.criadoPor))}`;

        return `
            <div class="votacao-card ${votacao.status}" data-id="${votacao.id || votacao._id}">
                <div class="votacao-header">
                    <div style="display: flex; gap: 0.5rem; align-items: center;">
                        <span class="badge ${badgeClass}">${badgeText}</span>
                        ${votacao.status !== 'pendente' ? `<span class="badge ${votacao.status === 'aprovada' ? 'criar' : (votacao.status === 'cancelada' ? 'cancelada' : 'deletar')}" style="margin-left:5px;">${votacao.status.toUpperCase()}</span>` : ''}
                    </div>
                    ${timerHtml}
                </div>
                
                <div class="votacao-body">
                    <h3>${this.getTituloOperacao(votacao)}</h3>
                    <p class="proposer-info">Proposto por <strong>${proposerInfo}</strong></p>
                    
                    ${votacao.justificativa ? `
                    <div class="justificativa-box">
                        <strong>Motivo: </strong>"${PageUtils.escapeHtml(votacao.justificativa)}"
                    </div>
                    ` : ''}
                    
                    ${diffHTML}
                    ${votacao.operacao === 'deletar' && votacao.entidade === 'etapas'
                ? '<p class="text-warning text-xs mt-2" style="color:#b91c1c;">⚠️ Atenção: Esta exclusão é em cascata e afetará subetapas.</p>'
                : ''}
                </div>

                <div class="voting-console mt-4">
                    ${votacao.status === 'pendente' ? `
                    <div class="voting-stats">
                        <span>Quórum Atual: ${totalVotos} voto${totalVotos === 1 ? '' : 's'}</span>
                        <span>Meta p/ Aprovar: ${votacao.operacao === 'criar' ? '> 50%' : votacao.operacao === 'editar' ? '> 33% (1/3)' : '> 66% (2/3)'}</span>
                    </div>

                    <div class="voting-narrative">
                        ${narrative}
                    </div>

                    <div class="voting-bar-container mt-2">
                        ${votacao.operacao === 'criar' ? `
                            <div class="voting-bar-target ${meta === 0.5 ? 'unico' : 'sim-target'}" style="left: ${meta * 100}%;"></div>
                            ${meta !== 0.5 ? `<div class="voting-bar-target nao-target" style="right: ${meta * 100}%;"></div>` : ''}
                        ` : `
                            <div class="voting-bar-target sim-target" style="left: ${meta * 100}%;"></div>
                            <div class="voting-bar-target nao-target" style="right: ${meta * 100}%;"></div>
                        `}
                        
                        <div class="voting-bar-fill sim" style="width: ${percentSim}%;"></div>
                        <div class="voting-bar-fill nao" style="width: ${percentNao}%;"></div>
                    </div>
                    ` : ''}

                    ${votacao.status !== 'pendente' ? `
                    <div class="voting-feedback ${votacao.status === 'aprovada' ? 'sim' : 'nao'} mt-3" style="background:#f1f5f9; color:#475569; flex-direction: column; gap: 0.25rem;">
                        <div>🔒 Votação encerrada consolidada com ${percentSim.toFixed(0)}% de aprovação.</div>
                    </div>
                    ` : podeVotar ? `
                    <div class="voting-actions mt-3">
                        <button class="btn btn-sim btn-votar-sim" data-voto="sim">👍 ${votacao.operacao === 'deletar' ? 'Votar para excluir' : 'Aprovar (Sim)'}</button>
                        <button class="btn btn-nao btn-votar-nao" data-voto="nao">👎 ${votacao.operacao === 'deletar' ? 'Bloquear Exclusão' : 'Rejeitar (Não)'}</button>
                    </div>
                    ` : votoUsuario ? `
                    <div class="voting-feedback ${votoUsuario.voto === 'sim' ? 'sim' : 'nao'} mt-3 btn-desfazer-voto" data-voto="${votoUsuario.voto}">
                        <div class="feedback-content">
                           <span>${votoUsuario.voto === 'sim' ? '✅ Você votou "Aprovar"' : '❌ Você votou "Rejeitar"'} nesta proposta.</span>
                           <div class="feedback-reason">⏳ ${motivoAguardando}</div>
                        </div>
                        <div class="undo-text">🔙 Retirar Voto (Desfazer)</div>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    /**
     * Desvia a renderizacao do diff baseado na acao proposta (CRUD).
     * @param {Object} votacao 
     * @returns {string} 
     */
    renderDiff(votacao) {
        if (votacao.operacao === 'criar') {
            return this.renderCampos(votacao.dadosNovos, 'Propriedades do novo registro', 'criar');
        }

        if (votacao.operacao === 'deletar') {
            return this.renderCampos(votacao.dadosAntigos, 'Dados que serão removidos do sistema', 'deletar');
        }

        if (votacao.operacao === 'editar') {
            return this.renderDiffEdit(votacao.dadosAntigos, votacao.dadosNovos);
        }

        if (votacao.operacao === 'batch_criar') {
            return this.renderDiffBatch(votacao, votacao.status === 'pendente' && !(votacao.votos || []).some(v => v.usuarioId === (localStorage.getItem('usuarioId') || 'Visitante')));
        }

        return '';
    }

    /**
     * Renderiza o layout do Super-Card (Batch) na tela de votações.
     * @param {Object} batch 
     * @param {boolean} podeVotar 
     * @returns {string} HTML
     */
    renderDiffBatch(votacao, podeVotar = false) {
        const batch = votacao.dadosNovos;
        if (!batch) return '<p class="text-muted">Lote sem dados estruturados.</p>';

        const votacaoId = votacao.id || votacao.uid;
        const totalVagas = (batch.vagas || []).reduce((acc, v) => acc + (parseInt(v.quantidade) || 0), 0);

        let html = `
            <div class="batch-super-card">
                ${podeVotar ? `
                <div class="granular-help">
                    <i class="ph ph-info"></i> <strong>Poder de Veto Individual:</strong> Você pode desmarcar itens específicos que considerar incorretos. A rede decidirá o consenso para cada item individualmente.
                </div>
                ` : ''}
                <div class="batch-summary-header">
                    <div class="batch-summary-item">
                        <div class="batch-summary-label">Especialidades</div>
                        <div class="batch-summary-value primary">${batch.programas?.length || 0}</div>
                    </div>
                    <div class="batch-summary-item">
                        <div class="batch-summary-label">Vagas Totais</div>
                        <div class="batch-summary-value success">${totalVagas}</div>
                    </div>
                    <div class="batch-summary-item">
                        <div class="batch-summary-label">Etapas</div>
                        <div class="batch-summary-value warning">${batch.cronograma?.length || 0}</div>
                    </div>
                </div>

                <div class="batch-diff-container">
        `;

        // Instituição
        if (batch.instituicao) {
            html += `
            <div class="batch-section-card">
                <h4 class="batch-section-title">
                    <i class="ph-bold ph-buildings" style="color: var(--primary);"></i> Instituição Promotora
                </h4>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div class="batch-inst-name">${PageUtils.escapeHtml(batch.instituicao.nome)}</div>
                    <div class="batch-inst-sigla">${PageUtils.escapeHtml(batch.instituicao.sigla || '-')}</div>
                </div>
            </div>`;
        }

        // Programas & Vagas
        if (batch.programas && batch.programas.length > 0) {
            html += `
            <div class="batch-section">
                <h4 class="batch-section-title">
                    <i class="ph-bold ph-stethoscope" style="color: var(--primary);"></i> Especialidades e Vagas
                </h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${batch.programas.map(p => {
                const isSelected = this._votosGranularesLocais[votacaoId]?.[p.id] !== false;
                const vagas = (batch.vagas || []).filter(v => v.programa === p.nome);
                const vagasHtml = vagas.length > 0 ? vagas.map(v => {
                    const isVagaSelected = this._votosGranularesLocais[votacaoId]?.[v.id] !== false;
                    const cbVaga = podeVotar ? `
                        <label class="batch-switch xs mr-1">
                            <input type="checkbox" class="cb-subvoto" data-id="${v.id}" ${isVagaSelected ? 'checked' : ''}>
                            <span class="batch-switch-slider"></span>
                        </label>` : '';
                    return `<span class="batch-vaga-badge ${!isVagaSelected ? 'is-unchecked' : ''}">${cbVaga} ${v.quantidade}v - ${v.perfil || 'AC'}</span>`;
                }).join('') : '<span class="text-xs text-muted">Sem vagas</span>';

                const toggle = podeVotar ? `
                    <label class="batch-switch">
                        <input type="checkbox" class="cb-subvoto" data-id="${p.id}" ${isSelected ? 'checked' : ''}>
                        <span class="batch-switch-slider"></span>
                    </label>` : '<i class="ph ph-check-circle text-success" style="font-size: 1.2rem;"></i>';

                return `
                            <div class="batch-item-row ${!isSelected ? 'is-unchecked' : ''}">
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    ${toggle}
                                    <span style="font-weight: 600; color: var(--text-color);">${PageUtils.escapeHtml(p.nome)}</span>
                                </div>
                                <div style="display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end;">${vagasHtml}</div>
                            </div>
                        `;
            }).join('')}
                </div>
            </div>`;
        }

        // Agrupamento do Cronograma por Etapa
        const cronoAgrupado = {};
        (batch.cronograma || []).forEach(c => {
            if (!cronoAgrupado[c.etapa]) cronoAgrupado[c.etapa] = [];
            cronoAgrupado[c.etapa].push(c);
        });

        // Cronograma
        if (Object.keys(cronoAgrupado).length > 0) {
            html += `
            <div class="batch-section">
                <h4 class="batch-section-title">
                    <i class="ph-bold ph-calendar" style="color: var(--warning);"></i> Cronograma e Etapas
                </h4>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    ${Object.entries(cronoAgrupado).map(([etapa, subetapas]) => {
                const todosSubIds = subetapas.map(s => s.id);
                const algumaDesmarcada = todosSubIds.some(id => this._votosGranularesLocais[votacaoId]?.[id] === false);

                return `
                            <div class="batch-etapa-group ${algumaDesmarcada ? 'is-partial' : ''}">
                                <div class="batch-etapa-header">
                                    ${podeVotar ? `
                                    <label class="batch-switch xs">
                                        <input type="checkbox" class="cb-subvoto-group" ${!algumaDesmarcada ? 'checked' : ''}>
                                        <span class="batch-switch-slider"></span>
                                    </label>` : ''}
                                    <i class="ph ph-calendar-blank"></i> ${PageUtils.escapeHtml(etapa)}
                                </div>
                                <div class="batch-etapa-children">
                                    ${subetapas.map(c => {
                    const isSelected = this._votosGranularesLocais[votacaoId]?.[c.id] !== false;
                    const toggle = podeVotar ? `
                                            <label class="batch-switch">
                                                <input type="checkbox" class="cb-subvoto" data-id="${c.id}" ${isSelected ? 'checked' : ''}>
                                                <span class="batch-switch-slider"></span>
                                            </label>` : '<i class="ph ph-check-circle" style="color: var(--warning); font-size: 1.2rem;"></i>';
                    return `
                                            <div class="batch-cron-row ${!isSelected ? 'is-unchecked' : ''}">
                                                ${toggle}
                                                <div>
                                                    <div class="batch-cron-name">${PageUtils.escapeHtml(c.subetapa)}</div>
                                                    <div class="batch-cron-meta">
                                                        ${c.perfil && c.perfil !== 'Geral' && c.perfil !== 'Comum a todos' ? `<span class="batch-cron-perfil">${PageUtils.escapeHtml(c.perfil)}</span>` : ''}

                                                    </div>
                                                </div>
                                                <div class="batch-cron-dates">
                                                    <div style="display: flex; align-items: center; gap: 6px;"><i class="ph ph-calendar-check" style="color: var(--success);"></i> ${formatarData(c.dataInicio)}</div>
                                                    <div style="display: flex; align-items: center; gap: 6px;"><i class="ph ph-calendar-x" style="color: var(--danger);"></i> ${formatarData(c.dataFim)}</div>
                                                </div>
                                            </div>
                                        `;
                }).join('')}
                                </div>
                            </div>
                        `;
            }).join('')}
                </div>
            </div>`;
        }

        html += '</div></div>';

        if (podeVotar) {
            html += `<div class="batch-p2p-alert">
                <i class="ph-fill ph-warning-circle" style="font-size: 1.5rem;"></i>
                <p style="margin: 0; line-height: 1.5;"><strong>Votação Granular Ativa:</strong> O status final de cada item dependerá dos votos individuais. Edite acima o que você deseja que entre ou não no sistema.</p>
            </div>`;
        }

        return html;
    }

    /**
     * Renderiza uma lista simples de chave:valor para criacao ou delecao.
     * @param {Object} dados 
     * @param {string} titulo 
     */
    renderCampos(dados, titulo, operacao = 'criar') {
        if (!dados) return '';

        const ignore = ['id', '_id', 'type', 'createdAt', 'updatedAt'];
        const campos = Object.entries(dados).filter(([key, v]) =>
            v !== null && v !== undefined && !ignore.includes(key)
        );

        if (campos.length === 0) return '<p class="text-muted">Sem metadados adicionais.</p>';

        const isDeletar = operacao === 'deletar';

        return `
            <div class="diff-container ${!isDeletar ? 'diff-added' : 'diff-deleted-wrap'}">
                ${campos.map(([campo, valor]) => {
            let val = this.formatarValor(campo, valor);
            if (!isDeletar && typeof val === 'string' && !val.includes('<span') && !val.includes('<div') && val.trim() !== '') {
                val = '+ ' + val;
            }
            return `
                    <div class="diff-row">
                        <div class="diff-label">${this.getLabel(campo)}</div>
                        <div class="diff-value ${isDeletar ? 'diff-old' : 'diff-new'}">${val}</div>
                    </div>`;
        }).join('')}
            </div>
        `;
    }

    /**
     * Cria uma visualizacao comparativa de De → Para para edicoes.
     * @param {Object} antigos 
     * @param {Object} novos 
     */
    renderDiffEdit(antigos, novos) {
        if (!antigos || !novos) return '';

        const todasChaves = new Set([...Object.keys(antigos), ...Object.keys(novos)]);
        const diffs = [];
        const ignore = ['id', '_id', 'type', 'createdAt', 'updatedAt', 'votos', 'totalSim', 'totalNao', 'status'];

        todasChaves.forEach(campo => {
            if (ignore.includes(campo)) return;

            const antigo = antigos[campo];
            const novo = novos[campo];

            // Se o campo não está nos novos dados, significa que ele não está sendo alterado (edição parcial)
            if (novo === undefined) return;

            if (JSON.stringify(antigo) !== JSON.stringify(novo)) {
                diffs.push({
                    campo,
                    antigo: this.formatarValor(campo, antigo),
                    novo: this.formatarValor(campo, novo)
                });
            }
        });

        if (diffs.length === 0) return '<p class="text-muted">Proposta sem alterações efetivas detectadas.</p>';

        return `
            <div class="diff-container">
                ${diffs.map(d => `
                    <div class="diff-row">
                        <div class="diff-label">${this.getLabel(d.campo)}</div>
                        <div class="diff-value">
                            <span class="diff-old">${d.antigo}</span>
                            <span class="diff-new">${d.novo}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Traduz uma chave tecnica de atributo para um label human-readable.
     * @param {string} campo 
     */
    getLabel(campo) {
        const labels = {
            'nome': 'Nome',
            'sigla': 'Sigla',
            'instituicaoId': 'Instituição',
            'dataInicio': 'Início da Etapa',
            'dataFim': 'Término da Etapa',
            'dataHoraUnica': 'Etapa marcada para:',
            'acessoDireto': 'Acesso Direto',
            'vagas': 'Vagas Ofertadas',
            'distribuicaoVagas': 'Divisão de Cotas/Perfis',
            'programaId': 'Especialidade / Programa',
            'certameId': 'Processo Seletivo Relacionado',
            'etapaPaiId': 'Sub-etapa de:',
            'preRequisitoId': 'Pré-requisito',
            'preRequisitosIds': 'Pré-requisitos',
            'perfil': 'Perfil',
            'ano': 'Ano Letivo',
            'semestre': 'Semestre',
            'especialidade': 'Especialidade',
            'areaAtuacao': 'Área de Atuação',
            'tipo': 'Categoria do Programa',
            'cor': 'Cor',
            'descricao': 'Descrição',
            'observacoes': 'Observações',
            'site': 'Site Oficial',
            'ativo': 'Status de Ativação'
        };
        return labels[campo] || campo;
    }

    /**
     * Traduz IDs tecnicos para nomes legiveis e aplica formatacoes de data.
     * @param {string} campo - Nome do atributo.
     * @param {any} valor - Valor bruto do banco.
     */
    formatarValor(campo, valor) {
        if (valor === null || valor === undefined || valor === '') return '<span class="text-xs italic text-gray-500">(vazio)</span>';

        switch (campo) {
            case 'etapas':
                let tipoReg = 'das Etapas'; // This variable is not used elsewhere in the provided snippet, but keeping it as per instruction.
                break;
            case 'dataInicio':
            case 'dataFim':
                return formatarData(valor);
            case 'dataHoraUnica':
                return formatarDataHora(valor);
            case 'preRequisitoId':
                if (valor === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                const prog = this.programas.find(p => p.id === valor || p.id == valor);
                return prog ? formatarCadeiaPreRequisito(prog.id, this.programas) : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'preRequisitosIds':
                if (!Array.isArray(valor)) {
                    if (valor === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                    return String(valor);
                }
                return valor.map(id => {
                    if (id === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                    const p = this.programas.find(pr => pr.id === id || pr.id == id);
                    return p ? p.especialidade : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(id)}</span>`;
                }).join(' ou ');
            case 'programaId':
                const programa = this.programas.find(p => p.id === valor || p.id == valor);
                return programa ? programa.especialidade : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'certameId':
                const certame = this.certames.find(c => c.id === valor || c.id == valor);
                if (certame) {
                    const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);
                    return `${inst?.nome || '???'} - ${formatarSemestre(certame.ano, certame.semestre)}`;
                }
                return `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'etapaPaiId':
                return `<span class="text-xs italic text-gray-500">ID Etapa ${this._truncateId(valor)}</span>`;
            case 'instituicaoId':
                const inst = this.instituicoes.find(i => i.id === valor || i.id == valor);
                return inst ? inst.nome : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'acessoDireto':
                return valor ? 'Habilitado' : 'Não Habilitado';
            case 'vagas':
                return `${valor} vaga(s)`;
            case 'distribuicaoVagas':
                if (typeof valor !== 'object') return String(valor);
                return `
    <div class="text-xs space-y-1 bg-black/20 p-2 rounded mt-1">
        ${Object.entries(valor).map(([id, qtd]) => {
                    if (id === 'ampla') return `<div><strong>Ampla Concorrência:</strong> ${qtd}</div>`;
                    const perf = this.perfis.find(p => p.id === id);
                    return `<div><strong>${perf ? perf.nome : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(id)}</span>`}:</strong> ${qtd}</div>`;
                }).join('')
                    }
                    </div>
    `;
            case 'perfil':
                if (Array.isArray(valor)) return valor.join(', ');
                return String(valor);
            default:
                return String(valor);
        }
    }

    /**
     * Gera um titulo amigavel para a acao.
     * @param {Object} votacao 
     */
    getTituloOperacao(votacao) {
        const acoes = {
            'criar': 'Nova Inclusão de',
            'editar': 'Solicitação de Ajuste em',
            'deletar': 'Remoção de',
            'batch_criar': 'Importação em Lote de'
        };
        const entidades = {
            'instituicoes': 'Instituição',
            'certames': 'Certame',
            'etapas': 'Marco do Cronograma',
            'programas': 'Programa de Residência',
            'certame_programas': 'Oferta de Vagas',
            'perfis': 'Perfil',
            'lote': 'Dados Estruturados'
        };

        const acao = acoes[votacao.operacao] || 'Operação em';
        const entidade = entidades[votacao.entidade] || votacao.entidade;

        return `${acao} ${entidade} `;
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

        // Botoes de voto (Sim/Nao)
        document.querySelectorAll('.btn-votar-sim, .btn-votar-nao').forEach(btn => {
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

                    // Se estiver na aba pendente, remove o card com animação
                    if (this.abaAtiva === 'pendente') {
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
        document.querySelectorAll('.btn-desfazer-voto').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const targetBtn = e.currentTarget;
                const card = targetBtn.closest('.votacao-card');
                const votacaoId = card.dataset.id;

                targetBtn.classList.add('btn-loading');
                const textEl = targetBtn.querySelector('.feedback-text');
                const originalText = textEl.innerHTML;
                textEl.innerHTML = `⏳ Desfazendo...`;

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.desfazerVoto(votacaoId, usuarioId);
                    Toast.success('Vote retirado com sucesso.');

                    if (this.abaAtiva === 'minhas') {
                        card.style.opacity = '0';
                        card.style.transform = 'scale(0.95)';
                        setTimeout(() => card.remove(), 300);
                    } else {
                        // Força re-render para mostrar botões de voto novamente
                        this.render(this.container);
                        this.bindEvents();
                    }
                } catch (error) {
                    Toast.error(error.message);
                    targetBtn.classList.remove('btn-loading');
                    textEl.innerHTML = originalText;
                }
            });
        });

        // Botão de compartilhar votação
        document.querySelectorAll('.btn-share-votation').forEach(btn => {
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
        document.querySelectorAll('.btn-cancel-votation').forEach(btn => {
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
                    this.refresh();
                } catch (error) {
                    Toast.error(error.message);
                    targetBtn.innerHTML = '<i class="ph ph-x" style="font-size: 1.25rem;"></i>';
                    targetBtn.style.opacity = '1';
                    targetBtn.style.pointerEvents = 'auto';
                }
            });
        });

        // Ouvinte de Mudança para Voto Granular (Persistência Visual e Local)
        document.querySelectorAll('.cb-subvoto').forEach(cb => {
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
        document.querySelectorAll('.cb-subvoto-group').forEach(groupCb => {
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

    /**
     * Renderiza o contexto (qual item está sendo alterado) para dar sentido ao diff.
     */
    renderContextoRegistro(votacao) {
        const dados = votacao.dadosAntigos || votacao.dadosNovos;
        if (!dados) return '';

        let html = '';

        // Contexto de Instituição (quando a entidade é a própria instituição)
        if (votacao.entidade === 'instituicoes') {
            const inst = this.instituicoes.find(i => i.id === votacao.entidadeId || i.id == votacao.entidadeId) || dados;
            html += `<div class="mt-1 text-[10px] text-muted"><strong>🏢 Instituição:</strong> ${PageUtils.escapeHtml(inst.nome || inst.sigla || '???')}</div>`;
        }

        // Contexto de Programa (quando a entidade é o próprio programa)
        if (votacao.entidade === 'programas') {
            const prog = this.programas.find(p => p.id === votacao.entidadeId || p.id == votacao.entidadeId) || dados;
            html += `<div class="mt-1 text-[10px] text-muted"><strong>🩺 Programa:</strong> ${PageUtils.escapeHtml(prog.especialidade || '???')}</div>`;
        }

        // Contexto de Certame (quando o registro pertence a um certame)
        if (dados.certameId) {
            const cert = this.certames.find(c => c.id === dados.certameId);
            if (cert) {
                const inst = this.instituicoes.find(i => i.id === cert.instituicaoId);
                html += `<div class="mt-1 text-[10px] text-muted"><strong>📍 Certame:</strong> ${inst ? inst.nome : '???'} (${formatarSemestre(cert.ano, cert.semestre)})</div>`;
            }
        }

        // Contexto de Programa/Especialidade
        if (dados.programaId) {
            const prog = this.programas.find(p => p.id === dados.programaId);
            if (prog) {
                html += `<div class="mt-0.5 text-[10px] text-muted"><strong>🩺 Especialidade:</strong> ${prog.especialidade}</div>`;
            }
        }

        // Contexto de Nome (para Etapas e Perfis)
        if (votacao.operacao === 'editar' && (votacao.entidade === 'etapas' || votacao.entidade === 'perfis')) {
            html += `<div class="mt-0.5 text-[10px] text-muted"><strong>🏷️ Registro:</strong> ${PageUtils.escapeHtml(dados.nome || 'Sem nome')}</div>`;
        }

        return html ? `<div class="context-box border-l-2 border-primary/30 pl-2 bg-white/5 rounded-r mt-2">${html}</div>` : '';
    }

    /**
     * Helper para truncar IDs longos que não puderam ser resolvidos.
     * @private
     */
    _truncateId(id) {
        const s = String(id);
        if (s.length <= 12) return s;
        return `${s.substring(0, 5)}...${s.substring(s.length - 5)} `;
    }

}

