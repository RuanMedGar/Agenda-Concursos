import { db } from './ResidenciaDB.js';
import { VotacoesDAO } from './VotacoesDAO.js';
import { InstituicoesDAO } from './InstituicoesDAO.js';
import { CertamesDAO } from './CertamesDAO.js';
import { EtapasDAO } from './EtapasDAO.js';
import { ProgramasDAO } from './ProgramasDAO.js';
import { CertameProgramasDAO } from './CertameProgramasDAO.js';
import { NetworkService } from './NetworkService.js';
import { Toast } from '../components/Toast.js';

const CONFIG_VOTACAO = {
    minimoVotos: 2,
    percentualAprovacao: 0.5,
    segundosExpiracao: 60 // 1 minuto por padrão
};

export const VotacaoService = {
    async init() {
        NetworkService.setupHandlers({
            onProposal: (data) => this.receberPropostaDaRede(data),
            onVote: (data) => this.receberVotoDaRede(data),
            onSyncReq: (data, peerId) => this.enviarEstadoParaPeer(peerId),
            onSyncRes: (data) => this.processarSincronizacao(data)
        });
        await NetworkService.init();
        await VotacoesDAO.limparAntigas();
    },

    async propor(entidade, operacao, dadosNovos, entidadeId = null, criadoPor, opcoes = {}) {
        let dadosAntigos = null;

        if (operacao === 'editar' || operacao === 'deletar') {
            if (!entidadeId) throw new Error('entidadeId é necessário para editar/deletar');
            dadosAntigos = await this._buscarEntidade(entidade, entidadeId);
            if (!dadosAntigos) throw new Error('Entidade não encontrada');
        }

        if (operacao === 'deletar' && entidade === 'programas') {
            const dependentes = await ProgramasDAO.buscarDependentes(entidadeId);
            if (dependentes.length > 0) {
                throw new Error('Não é possível deletar: este programa é pré-requisito de outros.');
            }
            const emUso = await ProgramasDAO.buscarEmUsoEmCertames(entidadeId);
            if (emUso) {
                throw new Error('Não é possível deletar: este programa está em uso em certames.');
            }
        }

        // Se for criação, geramos o ID agora para ser consistente em todos os peers
        if (operacao === 'criar' && (!dadosNovos || !dadosNovos.id)) {
            const uuid = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).substr(2);
            if (dadosNovos) dadosNovos.id = uuid;
            entidadeId = uuid;
        }

        const uuidVotacao = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).substr(2);
        const votacao = {
            id: uuidVotacao,
            uid: uuidVotacao,
            entidade,
            operacao,
            entidadeId,
            dadosNovos: operacao === 'criar' || operacao === 'editar' ? dadosNovos : null,
            dadosAntigos: operacao === 'editar' || operacao === 'deletar' ? dadosAntigos : null,
            status: 'pendente',
            votos: [{ usuarioId: criadoPor, voto: 'sim', data: new Date() }],
            totalSim: 1,
            totalNao: 0,
            minimoVotos: opcoes.minimoVotos ?? CONFIG_VOTACAO.minimoVotos,
            percentualAprovacao: opcoes.percentualAprovacao ?? CONFIG_VOTACAO.percentualAprovacao,
            criadoPor,
            createdAt: new Date(),
            updatedAt: new Date(),
            expiresAt: new Date(Date.now() + (opcoes.segundosExpiracao ?? CONFIG_VOTACAO.segundosExpiracao) * 1000)
        };

        const id = await VotacoesDAO.criar(votacao);

        // Broadcast para a rede
        NetworkService.broadcastProposal(votacao);
        window.dispatchEvent(new CustomEvent('votacaoChanged'));

        return { ...votacao, id };
    },

    async _buscarEntidade(entidade, id) {
        switch (entidade) {
            case 'instituicoes': return await InstituicoesDAO.buscarPorId(id);
            case 'certames': return await CertamesDAO.buscarPorId(id);
            case 'etapas': return await EtapasDAO.buscarPorId(id);
            case 'programas': return await ProgramasDAO.buscarPorId(id);
            case 'certame_programas': return await CertameProgramasDAO.buscarPorId(id);
            default: throw new Error(`Entidade desconhecida: ${entidade}`);
        }
    },

    async votar(votacaoId, usuarioId, voto) {
        await VotacoesDAO.expirarVencidas();
        await VotacoesDAO.limparAntigas();

        const votacao = await VotacoesDAO.buscarPorId(votacaoId);
        if (!votacao) throw new Error('Votação não encontrada');
        if (votacao.status !== 'pendente') throw new Error('Votação não está pendente');

        const votoExistente = votacao.votos.find(v => v.usuarioId === usuarioId);
        if (votoExistente) throw new Error('Você já votou nesta proposta');

        await this._registrarVotoLocal(votacao, usuarioId, voto);

        // Broadcast do voto
        NetworkService.broadcastVote({ uid: votacao.uid, usuarioId, voto });
        window.dispatchEvent(new CustomEvent('votacaoChanged'));

        return votacao;
    },

    async _registrarVotoLocal(votacao, usuarioId, voto) {
        votacao.votos.push({ usuarioId, voto, data: new Date() });
        if (voto === 'sim') votacao.totalSim++;
        else votacao.totalNao++;

        votacao.updatedAt = new Date();
        const resultado = this._avaliarResultado(votacao);

        if (votacao.status !== 'pendente') return;

        votacao.status = resultado;
        await VotacoesDAO.atualizar(votacao);

        if (resultado === 'aprovada') {
            try {
                await this._aplicarOperacao(votacao);
                Toast.success(`Proposta aprovada e aplicada: ${votacao.entidade}`);
            } catch (err) {
                console.error('Erro ao aplicar operação aprovada:', err);
                Toast.error('Erro ao aplicar proposta aprovada');
            }
        }
    },

    _avaliarResultado(votacao) {
        const { votos, totalSim, totalNao, minimoVotos, percentualAprovacao } = votacao;

        if (votos.length < minimoVotos) return 'pendente';

        const total = votos.length;
        const percentual = totalSim / total;

        if (percentual >= percentualAprovacao) return 'aprovada';

        const votosRestantes = minimoVotos - total;
        const maxSimPossivel = totalSim + votosRestantes;
        if (maxSimPossivel / minimoVotos < percentualAprovacao) return 'rejeitada';

        return 'rejeitada';
    },

    async _aplicarOperacao(votacao) {
        const { entidade, operacao, entidadeId, dadosNovos } = votacao;

        // Verificar se a entidadeId ainda existe para edições/deleções
        if (entidadeId && (operacao === 'editar' || operacao === 'deletar')) {
            const existe = await this._buscarEntidade(entidade, entidadeId);
            if (!existe && operacao === 'editar') {
                console.warn(`Entidade ${entidadeId} não encontrada para edição. Ignorando.`);
                return;
            }
        }

        // Evitar aplicar criação se já existe (idempotência por ID)
        if (operacao === 'criar' && entidadeId) {
            const existe = await this._buscarEntidade(entidade, entidadeId);
            if (existe) {
                console.log(`Entidade ${entidade} com ID ${entidadeId} já existe. Ignorando criação.`);
                return;
            }
        }

        // Validação de unicidade por conteúdo (especialidade/sigla)
        if (operacao === 'criar' && entidade === 'programas') {
            const existeEspec = await ProgramasDAO.buscarPorEspecialidade(dadosNovos.especialidade);
            if (existeEspec) {
                console.warn(`Programa "${dadosNovos.especialidade}" já existe. Abortando aplicação.`);
                return;
            }
        }

        if (operacao === 'criar' && entidade === 'instituicoes' && dadosNovos.sigla) {
            const existeSigla = await InstituicoesDAO.buscarPorSigla(dadosNovos.sigla);
            if (existeSigla) {
                console.warn(`Instituição com sigla "${dadosNovos.sigla}" já existe. Abortando aplicação.`);
                return;
            }
        }

        if (entidade === 'etapas' && operacao === 'deletar') {
            await this._deletarEtapaComDescendentes(entidadeId, dadosNovos.certameId);
            return;
        }

        switch (entidade) {
            case 'instituicoes':
                if (operacao === 'criar') await InstituicoesDAO.criar(dadosNovos);
                else if (operacao === 'editar') await InstituicoesDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await InstituicoesDAO.deletar(entidadeId);
                break;
            case 'certames':
                if (operacao === 'criar') await CertamesDAO.criar(dadosNovos);
                else if (operacao === 'editar') await CertamesDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await CertamesDAO.deletar(entidadeId);
                break;
            case 'etapas':
                if (operacao === 'criar') await EtapasDAO.criar(dadosNovos);
                else if (operacao === 'editar') await EtapasDAO.atualizar(entidadeId, dadosNovos);
                break;
            case 'programas':
                if (operacao === 'criar') await ProgramasDAO.criar(dadosNovos);
                else if (operacao === 'editar') await ProgramasDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await ProgramasDAO.deletar(entidadeId);
                break;
            case 'certame_programas':
                if (operacao === 'criar') await CertameProgramasDAO.criar(dadosNovos);
                else if (operacao === 'editar') await CertameProgramasDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await CertameProgramasDAO.deletar(entidadeId);
                break;
        }
    },

    async _deletarEtapaComDescendentes(etapaId, certameId) {
        const todas = await EtapasDAO.listarPorCertame(certameId);
        const descendentes = [];
        const profundidadeMap = new Map();

        const findDescendentes = (id) => {
            todas.filter(e => e.etapaPaiId === id).forEach(filho => {
                descendentes.push(filho);
                findDescendentes(filho.id);
            });
        };

        findDescendentes(etapaId);

        const calcularProfundidade = (id, profundidade) => {
            const filhos = descendentes.filter(e => e.etapaPaiId === id);
            let maxProf = profundidade;
            filhos.forEach(filho => {
                const profFilho = calcularProfundidade(filho.id, profundidade + 1);
                if (profFilho > maxProf) maxProf = profFilho;
            });
            profundidadeMap.set(id, maxProf);
            return maxProf;
        };

        calcularProfundidade(etapaId, 0);
        descendentes.forEach(d => calcularProfundidade(d.id, 1));

        const ordenados = [...descendentes, { id: etapaId }].sort((a, b) => {
            return (profundidadeMap.get(b.id) || 0) - (profundidadeMap.get(a.id) || 0);
        });

        const tx = await db.transaction(['etapas'], 'readwrite');
        const store = tx.objectStore('etapas');

        for (const etapa of ordenados) {
            await new Promise((resolve, reject) => {
                const req = store.delete(etapa.id);
                req.onsuccess = resolve;
                req.onerror = reject;
            });
        }
    },

    // Handlers de Rede
    async receberPropostaDaRede(votacao) {
        const existe = await VotacoesDAO.buscarPorUid(votacao.uid);
        if (existe) return;

        console.log('📥 Nova proposta recebida via rede:', votacao.uid);
        await VotacoesDAO.criar(votacao);

        // Se a proposta já vier aprovada (sync tardio), aplicamos
        if (votacao.status === 'aprovada') {
            await this._aplicarOperacao(votacao);
        }

        Toast.info(`Nova proposta de ${votacao.criadoPor}: ${votacao.entidade}`);
        window.dispatchEvent(new CustomEvent('votacaoChanged'));
    },

    async receberVotoDaRede({ uid, usuarioId, voto }) {
        const votacao = await VotacoesDAO.buscarPorUid(uid);
        if (!votacao || votacao.status !== 'pendente') return;

        const votoExistente = votacao.votos.find(v => v.usuarioId === usuarioId);
        if (votoExistente) return;

        console.log(`🗳️ Voto recebido via rede para ${uid}: ${voto} de ${usuarioId}`);
        await this._registrarVotoLocal(votacao, usuarioId, voto);
        window.dispatchEvent(new CustomEvent('votacaoChanged'));
    },

    async enviarEstadoParaPeer(peerId) {
        const todas = await VotacoesDAO.listarTodas();
        if (todas.length > 0) {
            console.log(`📤 Enviando estado (${todas.length} votações) para peer ${peerId}`);
            NetworkService.sendSyncData(todas, peerId);
        }
    },

    async processarSincronizacao(votacoes) {
        console.log(`📥 Processando sincronização: ${votacoes.length} votações`);
        let novas = 0;
        for (const v of votacoes) {
            const existe = await VotacoesDAO.buscarPorUid(v.uid);
            if (!existe) {
                await VotacoesDAO.criar(v);

                // CRITICAL: Se a votação já chegou aprovada, precisamos aplicar no banco local
                if (v.status === 'aprovada') {
                    try {
                        await this._aplicarOperacao(v);
                    } catch (err) {
                        console.warn(`Erro ao aplicar sincronização para ${v.uid}:`, err);
                    }
                }
                novas++;
            }
        }
        if (novas > 0) {
            Toast.success(`${novas} novas votações sincronizadas!`);
            window.dispatchEvent(new CustomEvent('votacaoChanged'));
        }
    }
};
