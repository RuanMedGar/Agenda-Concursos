import { VotacoesDAO } from '../db/VotacoesDAO.js';
import { InstituicoesDAO } from '../db/InstituicoesDAO.js';
import { CertamesDAO } from '../db/CertamesDAO.js';
import { EtapasDAO } from '../db/EtapasDAO.js';
import { ProgramasDAO } from '../db/ProgramasDAO.js';
import { VotacaoService } from '../db/VotacaoService.js';
import { Toast } from '../components/Toast.js';
import { formatarData, formatarDataHora, formatarCadeiaPreRequisito, formatarSemestre } from '../utils/formatters.js';

export class VotacoesPage {
    constructor() {
        this.votacoes = [];
        this.instituicoes = [];
        this.certames = [];
        this.programas = [];
        this.abas = ['pendente', 'aprovada', 'rejeitada', 'expirada'];
        this.abaAtiva = 'pendente';
    }

    async mount(container) {
        this.container = container;
        container.innerHTML = '<div class="text-center">Carregando...</div>';

        try {
            await VotacoesDAO.expirarVencidas();
            [this.votacoes, this.instituicoes, this.certames, this.programas] = await Promise.all([
                VotacoesDAO.listarTodas(),
                InstituicoesDAO.listarTodas(),
                CertamesDAO.listarTodos(),
                ProgramasDAO.listarTodos()
            ]);

            this.render(container);
            this.bindEvents();
            this.iniciarTimers();
        } catch (error) {
            container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro: ${error.message}</p></div>`;
        }
    }

    unmount() {
        this.pararTimers();
    }

    iniciarTimers() {
        this.pararTimers();
        this.timerInterval = setInterval(() => {
            document.querySelectorAll('.countdown-timer').forEach(span => {
                const expiresAt = span.dataset.expires;
                if (expiresAt) {
                    span.textContent = this.formatarTempoRestante(expiresAt);
                }
            });
        }, 1000);
    }

    pararTimers() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    render(container) {
        const votacoesFiltradas = this.votacoes.filter(v => v.status === this.abaAtiva);

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">🗳️ Votações</h1>
            </div>
            
            <div class="tabs">
                ${this.abas.map(aba => `
                    <button class="tab ${aba === this.abaAtiva ? 'active' : ''}" data-aba="${aba}">
                        ${aba.charAt(0).toUpperCase() + aba.slice(1)}s
                        ${aba === 'pendente' ? this.contarPendentes() : ''}
                    </button>
                `).join('')}
            </div>

            ${votacoesFiltradas.length === 0
                ? '<div class="empty-state"><div class="empty-state-icon">🗳️</div><div class="empty-state-title">Nenhuma votação nesta aba</div></div>'
                : votacoesFiltradas.map(v => this.renderVotacaoCard(v)).join('')
            }
        `;
    }

    contarPendentes() {
        const count = this.votacoes.filter(v => v.status === 'pendente').length;
        return count > 0 ? `<span class="badge badge-warning">${count}</span>` : '';
    }

    renderVotacaoCard(votacao) {
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const votoUsuario = votacao.votos.find(v => v.usuarioId === usuarioId);
        const podeVotar = votacao.status === 'pendente' && !votoUsuario;

        const diffHTML = this.renderDiff(votacao);
        const statusClass = votacao.status === 'aprovada' ? 'approved' :
            votacao.status === 'rejeitada' ? 'rejected' :
                votacao.status === 'expirada' ? 'expired' : 'pending';

        const totalVotos = votacao.votos.length;
        const percentual = totalVotos > 0 ? (votacao.totalSim / totalVotos) * 100 : 0;

        return `
            <div class="card vote-card ${statusClass}" data-id="${votacao.id}">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">${this.getTituloOperacao(votacao)}</h3>
                        <p class="text-muted text-sm">
                            ${this.escapeHtml(votacao.criadoPor)} • ${this.formatarTempoRelativo(votacao.createdAt)}
                        </p>
                    </div>
                    <span class="vote-status ${votacao.status}">${votacao.status}</span>
                </div>
                
                <div class="card-body">
                    <p><strong>Entidade:</strong> ${votacao.entidade}</p>
                    <p><strong>Operação:</strong> ${votacao.operacao}</p>
                    ${diffHTML}
                    ${votacao.operacao === 'deletar' && votacao.entidade === 'etapas'
                ? '<p class="text-warning mt-2">⚠️ Esta ação deletará também todas as subetapas.</p>'
                : ''}
                </div>

                ${votacao.status === 'pendente' ? `
                    <div class="vote-info">
                        <div class="vote-counts">
                            <span class="vote-count sim">✅ ${votacao.totalSim}</span>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${percentual}%"></div>
                            </div>
                            <span class="vote-count nao">❌ ${votacao.totalNao}</span>
                        </div>
                        <div class="vote-expiration mt-2 text-center">
                            <p class="text-xs text-muted mb-1">Expira em:</p>
                            <span class="countdown-timer font-bold text-sm" data-expires="${votacao.expiresAt}">
                                ${this.formatarTempoRestante(votacao.expiresAt)}
                            </span>
                        </div>
                        <div class="card-actions">
                            ${podeVotar ? `
                                <button class="btn btn-sm btn-success btn-votar-sim" data-voto="sim">Votar Sim</button>
                                <button class="btn btn-sm btn-danger btn-votar-nao" data-voto="nao">Votar Não</button>
                            ` : votoUsuario ? `
                                <span class="text-muted text-sm">Você votou: ${votoUsuario.voto === 'sim' ? '✅ Sim' : '❌ Não'}</span>
                            ` : ''}
                        </div>
                    </div>
                ` : `
                    <div class="vote-info">
                        <div class="vote-counts">
                            <span class="vote-count sim">✅ ${votacao.totalSim}</span>
                            <span class="vote-count nao">❌ ${votacao.totalNao}</span>
                        </div>
                    </div>
                `}
            </div>
        `;
    }

    renderDiff(votacao) {
        if (votacao.operacao === 'criar') {
            return this.renderCampos(votacao.dadosNovos, 'Novos dados');
        }

        if (votacao.operacao === 'deletar') {
            return this.renderCampos(votacao.dadosAntigos, 'Dados atuais (serão deletados)');
        }

        if (votacao.operacao === 'editar') {
            return this.renderDiffEdit(votacao.dadosAntigos, votacao.dadosNovos);
        }

        return '';
    }

    renderCampos(dados, titulo) {
        if (!dados) return '';

        const campos = Object.entries(dados).filter(([_, v]) => v !== null && v !== undefined);
        if (campos.length === 0) return '<p class="text-muted">Sem dados</p>';

        return `
            <div class="diff-view">
                <p class="font-semibold mb-2">${titulo}:</p>
                ${campos.map(([campo, valor]) => `
                    <div class="diff-item">
                        <span class="field">${campo}:</span>
                        <span class="new-value">${this.formatarValor(campo, valor)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderDiffEdit(antigos, novos) {
        if (!antigos || !novos) return '';

        const todasChaves = new Set([...Object.keys(antigos), ...Object.keys(novos)]);
        const diffs = [];

        todasChaves.forEach(campo => {
            const antigo = antigos[campo];
            const novo = novos[campo];

            if (JSON.stringify(antigo) !== JSON.stringify(novo)) {
                diffs.push({
                    campo,
                    antigo: this.formatarValor(campo, antigo),
                    novo: this.formatarValor(campo, novo)
                });
            }
        });

        if (diffs.length === 0) return '<p class="text-muted">Nenhuma alteração</p>';

        return `
            <div class="diff-view">
                <p class="font-semibold mb-2">Alterações:</p>
                ${diffs.map(d => `
                    <div class="diff-item">
                        <span class="field">${d.campo}:</span>
                        <span class="old-value">${d.antigo}</span>
                        <span class="arrow">→</span>
                        <span class="new-value">${d.novo}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    formatarValor(campo, valor) {
        if (valor === null || valor === undefined || valor === '') return '—';

        switch (campo) {
            case 'dataInicio':
            case 'dataFim':
                return formatarData(valor);
            case 'dataHoraUnica':
                return formatarDataHora(valor);
            case 'preRequisitoId':
                const prog = this.programas.find(p => p.id === valor);
                return prog ? formatarCadeiaPreRequisito(prog.id, this.programas) : `ID ${valor}`;
            case 'programaId':
                const programa = this.programas.find(p => p.id === valor);
                return programa ? programa.especialidade : `ID ${valor}`;
            case 'certameId':
                const certame = this.certames.find(c => c.id === valor);
                if (certame) {
                    const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);
                    return `${inst?.nome || '???'} - ${formatarSemestre(certame.ano, certame.semestre)}`;
                }
                return `ID ${valor}`;
            case 'etapaPaiId':
                return `Etapa ID ${valor}`;
            case 'instituicaoId':
                const inst = this.instituicoes.find(i => i.id === valor);
                return inst ? inst.nome : `ID ${valor}`;
            case 'acessoDireto':
                return valor ? 'Sim' : 'Não';
            case 'vagas':
                return `${valor} vaga(s)`;
            default:
                return String(valor);
        }
    }

    getTituloOperacao(votacao) {
        const acao = votacao.operacao === 'criar' ? 'Criar' :
            votacao.operacao === 'editar' ? 'Editar' : 'Excluir';
        const entidade = votacao.entidade.replace('_', ' ');
        return `${acao} ${entidade}`;
    }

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

    bindEvents() {
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.abaAtiva = tab.dataset.aba;
                this.render(document.getElementById('app-content'));
                this.bindEvents();
            });
        });

        document.querySelectorAll('.btn-votar-sim, .btn-votar-nao').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.card');
                const votacaoId = card.dataset.id;
                const voto = btn.dataset.voto;

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.votar(votacaoId, usuarioId, voto);
                    Toast.success(`Voto registrado! Votação ${voto === 'sim' ? 'aprovada' : 'registrada'}.`);
                    // Não recarrega tudo. O usuário pode trocar de aba ou o sistema atualizar os badges.
                    // Opcional: remover o card localmente se já não for mais pendente
                    if (this.abaAtiva === 'pendente') card.remove();
                } catch (error) {
                    Toast.error(error.message);
                }
            });
        });
    }

    formatarTempoRestante(expiresAt) {
        const now = new Date();
        const end = new Date(expiresAt);
        const diff = end - now;

        if (diff <= 0) return 'Expirando...';

        const seconds = Math.floor((diff / 1000) % 60);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days > 0) return `${days}d ${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)}m`;
        if (hours > 0) return `${this.formatarTempo(hours)}h ${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)}s`;
        if (minutes > 0) return `${this.formatarTempo(minutes)}m ${this.formatarTempo(seconds)}s`;
        return `${seconds}s`;
    }

    formatarTempo(n) {
        return n.toString().padStart(2, '0');
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
