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
import { Toast } from '../components/Toast.js';
import { formatarData, formatarDataHora, formatarCadeiaPreRequisito, formatarSemestre } from '../utils/formatters.js';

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
    }

    /**
     * Ciclo de vida: Inicializacao da pagina.
     * @async
     * @param {HTMLElement} container 
     */
    async mount(container, params = {}) {
        this.container = container;
        container.innerHTML = '<div class="text-center">Sincronizando votações com a rede...</div>';

        try {
            await this._carregarDados();

            // Se houver um ID, tenta localizar a votação para definir a aba inicial
            if (params.id) {
                const v = this.votacoes.find(item => item.id === params.id || item._id === params.id);
                if (v) {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    const jaVotou = v.votos.some(voto => voto.usuarioId === usuarioId);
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
            this.unsubscribe = FireproofService.subscribe(() => this.refresh());
        } catch (error) {
            container.innerHTML = `<div class="empty-state"><p class="text-danger">Falha na sincronização: ${error.message}</p></div>`;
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
            document.querySelectorAll('.countdown-timer').forEach(span => {
                const expiresAt = span.dataset.expires;
                if (expiresAt) {
                    span.textContent = this.formatarTempoRestante(expiresAt);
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
            const jaVotou = v.votos.some(voto => voto.usuarioId === usuarioId);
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
        // Só exibe a aba Comunidade se houver votações ativas para ela, ou se o banco inteiro estiver vazio (fallback)
        if (temComunidade || this.votacoes.length === 0) {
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
                const jaVotou = v.votos.some(voto => voto.usuarioId === usuarioId);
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
        if (this.abaAtiva === 'minhas') {
            if (!temMinhas) {
                contentHTML = '<div class="empty-state"><div class="empty-state-icon">👤</div><div class="empty-state-title">Nenhuma votação recente ou em andamento vinculada a você.</div></div>';
            } else {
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
            if (votacoesFiltradas.length === 0) {
                contentHTML = '<div class="empty-state"><div class="empty-state-icon">🗳️</div><div class="empty-state-title">Nenhuma votação nesta categoria</div></div>';
            } else {
                contentHTML = votacoesFiltradas.map(v => this.renderVotacaoCard(v)).join('');
            }
        }

        container.innerHTML = `
            <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                <h1 class="page-title">🗳️ Votações</h1>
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
            const jaVotou = v.votos.some(voto => voto.usuarioId === usuarioId);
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
            const jaVotou = v.votos.some(voto => voto.usuarioId === usuarioId);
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
        // Determina se o usuario logado ja registrou seu voto nesta proposta
        const votoUsuario = votacao.votos.find(v => v.usuarioId === usuarioId);
        const podeVotar = votacao.status === 'pendente' && !votoUsuario;

        // Gera a visualizacao das mudancas propostas
        const diffHTML = this.renderDiff(votacao);

        // Atribui classe CSS baseada no resultado final ou estado atual
        const statusClass = votacao.status === 'aprovada' ? 'approved' :
            votacao.status === 'rejeitada' ? 'rejected' :
                votacao.status === 'expirada' ? 'expired' : 'pending';

        const totalVotos = votacao.votos.length;
        const percentual = totalVotos > 0 ? (votacao.totalSim / totalVotos) * 100 : 0;

        return `
            <div class="card vote-card ${statusClass}" data-id="${votacao.id}">
                <div class="card-header">
                    <div style="flex: 1; min-width: 0;">
                        <h3 class="card-title text-truncate">${this.getTituloOperacao(votacao)}</h3>
                        <p class="text-muted text-xs text-break">
                            Proposta enviada por: <strong class="text-primary">${votacao.autorEmoji ? votacao.autorEmoji + ' ' : ''}${this.escapeHtml(votacao.autorNome || this.getNickname(votacao.criadoPor))}</strong> • ${this.formatarTempoRelativo(votacao.createdAt)}
                        </p>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;">
                    <span class="vote-status ${votacao.status}">${votacao.status.toUpperCase()}</span>
                    <button class="btn-share-votation" title="Copiar link da proposta" data-id="${votacao.id || votacao._id}">
                        <i class="ph ph-share-network"></i>
                    </button>
                </div>
            </div>
                
                <div class="card-body" style="padding-top: 0.25rem;">
                    ${this.renderContextoRegistro(votacao)}

                    ${votacao.justificativa ? `
                        <p class="text-xs italic mt-2" style="color: var(--neutral); border-left: 2px solid var(--border); padding-left: 0.5rem;">
                            "${this.escapeHtml(votacao.justificativa)}"
                        </p>
                    ` : ''}
                    
                    ${diffHTML}
                    ${votacao.operacao === 'deletar' && votacao.entidade === 'etapas'
                ? '<p class="text-warning text-xs mt-2">⚠️ Atenção: Esta exclusão é em cascata (afetará subetapas).</p>'
                : ''}
                </div>

                ${votacao.status === 'pendente' ? `
                    <div class="vote-info">
                        <div class="vote-counts">
                            <span class="vote-count sim" title="Aprovações">✅ ${votacao.totalSim}</span>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${percentual}%"></div>
                            </div>
                            <span class="vote-count nao" title="Rejeições">❌ ${votacao.totalNao}</span>
                        </div>
                        <div class="vote-expiration mt-2 text-center">
                            <p class="text-xs text-muted mb-1">Tempo restante para decisão:</p>
                            <span class="countdown-timer font-bold text-sm" data-expires="${votacao.expiresAt}">
                                ${this.formatarTempoRestante(votacao.expiresAt)}
                            </span>
                        </div>
                        <div class="card-actions mt-2">
                            ${podeVotar ? `
                                <button class="btn btn-sm btn-success btn-votar-sim" data-voto="sim">Votar Sim</button>
                                <button class="btn btn-sm btn-danger btn-votar-nao" data-voto="nao">Votar Não</button>
                            ` : votoUsuario ? `
                                <span class="text-muted text-sm">Seu voto: <strong>${votoUsuario.voto === 'sim' ? 'SIM ✅' : 'NÃO ❌'}</strong></span>
                            ` : ''}
                        </div>
                    </div>
                ` : `
                    <div class="vote-info">
                        <div class="vote-counts">
                            <span class="vote-count sim">✅ ${votacao.totalSim} (Sim)</span>
                            <span class="vote-count nao">❌ ${votacao.totalNao} (Não)</span>
                        </div>
                    </div>
                `}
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
            return this.renderCampos(votacao.dadosNovos, 'Propriedades do novo registro');
        }

        if (votacao.operacao === 'deletar') {
            return this.renderCampos(votacao.dadosAntigos, 'Dados que serão removidos do sistema');
        }

        if (votacao.operacao === 'editar') {
            return this.renderDiffEdit(votacao.dadosAntigos, votacao.dadosNovos);
        }

        return '';
    }

    /**
     * Renderiza uma lista simples de chave:valor para criacao ou delecao.
     * @param {Object} dados 
     * @param {string} titulo 
     */
    renderCampos(dados, titulo) {
        if (!dados) return '';

        // Filtra campos internos que nao fazem sentido para o usuario final
        const ignore = ['id', '_id', 'type', 'createdAt', 'updatedAt'];
        const campos = Object.entries(dados).filter(([key, v]) =>
            v !== null && v !== undefined && !ignore.includes(key)
        );

        if (campos.length === 0) return '<p class="text-muted">Sem metadados adicionais.</p>';

        return `
            <div class="diff-view mt-3">
                <p class="font-semibold mb-2 text-xs text-gray-400 uppercase letter-spacing-wide">${titulo}:</p>
                <div class="diff-grid rounded-lg border border-white/10 overflow-hidden">
                    ${campos.map(([campo, valor]) => `
                        <div class="diff-row flex flex-col sm:flex-row border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors p-2">
                            <span class="text-[10px] uppercase font-bold text-gray-400 sm:w-1/3 mb-1 sm:mb-0">${this.getLabel(campo)}</span>
                            <span class="text-xs text-break sm:flex-1" style="color: var(--text-color);">${this.formatarValor(campo, valor)}</span>
                        </div>
                    `).join('')}
                </div>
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
            <div class="diff-view mt-3">
                <p class="font-semibold mb-2 text-xs text-gray-400 uppercase letter-spacing-wide">Mudanças sugeridas:</p>
                <div class="diff-grid rounded-lg border border-white/10 overflow-hidden">
                    ${diffs.map(d => `
                        <div class="diff-row border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors p-2 text-xs">
                            <div class="text-[10px] uppercase font-bold text-gray-400 mb-1">${this.getLabel(d.campo)}</div>
                            <div class="flex items-center gap-2">
                                <span class="text-gray-500 line-through text-xs text-break flex-1">${d.antigo}</span>
                                <i class="ph ph-arrow-right text-[10px] text-gray-600"></i>
                                <span class="font-bold text-success text-xs text-break flex-1">${d.novo}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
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
            case 'dataInicio':
            case 'dataFim':
                return formatarData(valor);
            case 'dataHoraUnica':
                return formatarDataHora(valor);
            case 'preRequisitoId':
                const prog = this.programas.find(p => p.id === valor || p.id == valor);
                return prog ? formatarCadeiaPreRequisito(prog.id, this.programas) : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'preRequisitosIds':
                if (!Array.isArray(valor)) return String(valor);
                return valor.map(id => {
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
                }).join('')}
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
            'deletar': 'Remoção de'
        };
        const entidades = {
            'instituicoes': 'Instituição',
            'certames': 'Certame',
            'etapas': 'Marco do Cronograma',
            'programas': 'Programa de Residência',
            'certame_programas': 'Oferta de Vagas',
            'perfis': 'Perfil'
        };

        const acao = acoes[votacao.operacao] || 'Operação em';
        const entidade = entidades[votacao.entidade] || votacao.entidade;

        return `${acao} ${entidade}`;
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

        if (days > 0) return `há ${days} dia${days > 1 ? 's' : ''}`;
        if (hours > 0) return `há ${hours} hora${hours > 1 ? 's' : ''}`;
        if (minutes > 0) return `há ${minutes} minuto${minutes > 1 ? 's' : ''}`;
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
                const card = e.target.closest('.card');
                const votacaoId = card.dataset.id;
                const voto = btn.dataset.voto;

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    // Executa a votacao via service que propaga pela rede
                    await VotacaoService.votar(votacaoId, usuarioId, voto);
                    Toast.success(`Voto por "${voto.toUpperCase()}" computado com sucesso!`);

                    // Remove visualmente o card se o usuario ja votou, mantendo a lista limpa
                    if (this.abaAtiva === 'pendente') card.remove();
                } catch (error) {
                    Toast.error(error.message);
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

        if (days > 0) return `${days}d ${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)}m`;
        if (hours > 0) return `${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)}s`;
        if (minutes > 0) return `${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)}s`;
        return `${seconds}s`;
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
            html += `<div class="mt-1 text-[10px] text-muted"><strong>🏢 Instituição:</strong> ${this.escapeHtml(inst.nome || inst.sigla || '???')}</div>`;
        }

        // Contexto de Programa (quando a entidade é o próprio programa)
        if (votacao.entidade === 'programas') {
            const prog = this.programas.find(p => p.id === votacao.entidadeId || p.id == votacao.entidadeId) || dados;
            html += `<div class="mt-1 text-[10px] text-muted"><strong>🩺 Programa:</strong> ${this.escapeHtml(prog.especialidade || '???')}</div>`;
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
            html += `<div class="mt-0.5 text-[10px] text-muted"><strong>🏷️ Registro:</strong> ${this.escapeHtml(dados.nome || 'Sem nome')}</div>`;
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
        return `${s.substring(0, 5)}...${s.substring(s.length - 5)}`;
    }

    /**
     * Escapa caracteres especiais para evitar XSS.
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

