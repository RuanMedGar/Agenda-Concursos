/**
 * @file VotacaoService.js
 * @description Servico central responsavel pela gestao do ciclo de vida das votacoes no sistema.
 * Este servico coordena a criacao de propostas, o registro de votos, a avaliacao de resultados
 * e a aplicacao de operacoes no banco de dados local apos aprovacao.
 * Tambem atua como ponte entre a persistencia local (DAOs) e a camada de rede (NetworkService)
 * para garantir o consenso distribuido entre os peers.
 */

import { VotacoesDAO } from '../daos/VotacoesDAO.js';
import { InstituicoesDAO } from '../daos/InstituicoesDAO.js';
import { CertamesDAO } from '../daos/CertamesDAO.js';
import { EtapasDAO } from '../daos/EtapasDAO.js';
import { ProgramasDAO } from '../daos/ProgramasDAO.js';
import { CertameProgramasDAO } from '../daos/CertameProgramasDAO.js';
import { PerfisDAO } from '../daos/PerfisDAO.js';
import { NetworkService, peerCount } from './NetworkService.js';
import { FireproofService } from './FireproofService.js';
import { IntegridadeService } from './IntegridadeService.js';
import { Toast } from '../../components/ui/Toast.js';
import {
    VOTACAO_MINIMO_VOTOS,
    VOTACAO_EXPIRACAO_SEGUNDOS,
    VOTACAO_QUORUM_CRIAR,
    VOTACAO_QUORUM_EDITAR,
    VOTACAO_QUORUM_DELETAR,
    VOTACAO_ANTI_SPAM_LIMIT,
    VOTACAO_ANTI_SPAM_WINDOW_MS
} from '../../utils/constants.js';



/**
 * Configuracoes padrão para o sistema de votacao vindas de js/utils/constants.js.
 */
const CONFIG_VOTACAO = {
    minimoVotos: VOTACAO_MINIMO_VOTOS,
    percentuais: {
        criar: VOTACAO_QUORUM_CRIAR,
        editar: VOTACAO_QUORUM_EDITAR,
        deletar: VOTACAO_QUORUM_DELETAR,
        batch_criar: VOTACAO_QUORUM_CRIAR
    },
    segundosExpiracao: VOTACAO_EXPIRACAO_SEGUNDOS
};


/**
 * @namespace VotacaoService
 * @description Objeto que encapsula toda a lógica de negócio relacionada a votações e sincronização de estado.
 */
const _lastActivity = {
    propostas: [],
    votos: []
};

function _isRateLimited(type) {
    const now = Date.now();
    _lastActivity[type] = _lastActivity[type].filter(t => now - t < VOTACAO_ANTI_SPAM_WINDOW_MS);
    return _lastActivity[type].length >= VOTACAO_ANTI_SPAM_LIMIT;
}


function _recordActivity(type) {
    _lastActivity[type].push(Date.now());
}

export const VotacaoService = {
    /**
     * Inicializa o servico de votacao.
     * Configura os handlers de rede para tratar propostas, votos e sincronizacao recebidos de outros peers.
     * Inicia a conexao de rede e realiza uma limpeza preventiva de votacoes antigas no IndexedDB.
     * @async
     * @returns {Promise<void>}
     */
    async init() {
        // console.log('🚀 Inicializando VotacaoService...');

        // Configura os callbacks que o NetworkService chamará ao receber dados via P2P
        NetworkService.setupHandlers({
            onProposal: (data) => this.receberPropostaDaRede(data),
            onVote: (data, peerId) => this.receberVotoDaRede(data, peerId),
            onSyncReq: (data, peerId) => this.enviarEstadoParaPeer(peerId, data),
            onSyncRes: (data, peerId) => this.processarSincronizacao(data, peerId),
            onProposalCancel: (data) => this.receberCancelamentoDaRede(data)
        });

        // REATIVIDADE CAR: Escuta mudanças vindas da sincronização binária
        // Se uma votação chegar via CAR e já estiver aprovada, precisamos agir.
        FireproofService.subscribe(async (updates) => {
            if (!Array.isArray(updates)) return;
            for (const doc of updates) {
                if (doc.type === 'votacoes' && (doc.status === 'aprovada' || doc.status === 'rejeitada')) {
                   try {
                       if (doc.status === 'aprovada') {
                           await this._aplicarOperacao(doc);
                       }
                   } catch (e) {
                       console.warn('[VotacaoService] Falha ao aplicar operação via CAR:', e.message);
                   }
                }
            }
        });

        // Tenta estabelecer conexão com a rede P2P
        await NetworkService.init();

        // Processa votações que expiraram enquanto o app estava fechado
        try {
            await this.finalizarExpiradas();
        } catch (e) {
            console.warn('[VotacaoService] Falha ao varrer votações expiradas (índice incompleto localmente). Ignorando nesta sessão:', e.message);
        }

        // Remove votações muito antigas para manter o banco limpo
        try {
            await VotacoesDAO.limparAntigas();
        } catch (e) {
            console.warn('[VotacaoService] Falha ao limpar votações antigas (índice incompleto localmente). Ignorando nesta sessão:', e.message);
        }
    },

    /**
     * Propoe uma nova alteracao no sistema (Criar, Editar ou Deletar).
     * @async
     * @param {string} entidade - O nome da tabela/coleção (ex: 'instituicoes', 'programas').
     * @param {string} operacao - O tipo de acao ('criar', 'editar', 'deletar').
     * @param {Object|null} dadosNovos - Os novos dados para a entidade (relevante para criar/editar).
     * @param {string|null} entidadeId - ID da entidade existente (relevante para editar/deletar).
     * @param {string} criadoPor - Identificador do usuario/peer que criou a proposta.
     * @param {string|null} justificativa - Motivo da proposta.
     * @param {Object} [opcoes={}] - Configuracoes customizadas para esta votacao (minimoVotos, etc).
     * @throws {Error} Se faltar o ID para edicao/delecao ou se as regras de integridade de programas forem violadas.
     * @returns {Promise<Object>} A proposta de votacao criada e persistida.
     */
    async propor(entidade, operacao, dadosNovos, entidadeId = null, criadoPor, justificativa = null, opcoes = {}) {
        // Anti-spam local
        if (_isRateLimited('propostas')) {
            throw new Error('Você está enviando propostas muito rápido. Aguarde um momento.');
        }

        // Regra: Justificativa eh obrigatoria para qualquer proposta
        if (!justificativa || justificativa.trim().length < 5) {
            throw new Error('Uma justificativa detalhada (mínimo 5 caracteres) é obrigatória para enviar uma proposta.');
        }

        // Regra: Máximo de 140 caracteres
        if (justificativa.trim().length > 140) {
            throw new Error('A justificativa deve ter no máximo 140 caracteres.');
        }

        let dadosAntigos = null;

        // Validacoes iniciais baseadas no tipo de operacao
        if (operacao === 'editar' || operacao === 'deletar') {
            if (!entidadeId) throw new Error('entidadeId é necessário para editar/deletar');

            // Busca o estado atual para que os outros votantes saibam o que está sendo alterado/removido
            dadosAntigos = await this._buscarEntidade(entidade, entidadeId);
            if (!dadosAntigos) throw new Error('Entidade não encontrada');
        }

        // Regras de integridade referencial antes de propor deleção
        if (operacao === 'deletar') {
            const integridade = await IntegridadeService.checarIntegridadeDelecao(entidade, entidadeId);
            if (!integridade.pode) {
                let msg = integridade.motivo;
                if (integridade.dependentes && integridade.dependentes.length > 0) {
                    msg += `\nImpacto: ${integridade.dependentes.join(', ')}`;
                }
                throw new Error(msg);
            }
        }

        // 3. Validação de Colisão/Integridade Semântica (P2P Security - Etapa 5)
        const validacao = await IntegridadeService.validarDados(entidade, operacao, dadosNovos, entidadeId);
        if (!validacao.valido) {
            throw new Error(validacao.motivo);
        }

        // Padronizacao de ID para novas entidades
        // Geramos o ID no proponente para que todos os peers usem a mesma chave primaria
        if (operacao === 'criar' && (!dadosNovos || !dadosNovos.id)) {
            const uuid = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).substr(2);
            if (dadosNovos) dadosNovos.id = uuid;
            entidadeId = uuid;
        }

        // Calcula o percentual necessário baseado na operação
        const percentualAprovacaoBase = CONFIG_VOTACAO.percentuais[operacao] || 0.5;

        const nomeAutor = localStorage.getItem('userDisplayName') || 'Membro da Rede';
        const emojiAutor = localStorage.getItem('userEmoji') || '👤';

        // Criacao do objeto de votacao propriamente dito
        const uuidVotacao = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).substr(2);
        let votacao = {
            id: uuidVotacao,          // ID para o IndexedDB
            uid: uuidVotacao,         // Unique ID usado na rede
            entidade,
            operacao,
            entidadeId,
            dadosNovos: (operacao === 'criar' || operacao === 'editar' || operacao === 'batch_criar') ? dadosNovos : null,
            dadosAntigos: operacao === 'editar' || operacao === 'deletar' ? dadosAntigos : null,
            status: 'pendente',
            justificativa,
            // O proponente ja inicia votando 'sim' automaticamente
            votos: [{
                usuarioId: criadoPor,
                voto: 'sim',
                justificativa: 'Proponente',
                nome: nomeAutor,
                emoji: emojiAutor,
                data: new Date().toISOString()
            }],
            totalSim: 1,
            totalNao: 0,
            minimoVotos: opcoes.minimoVotos ?? CONFIG_VOTACAO.minimoVotos,
            percentualAprovacao: opcoes.percentualAprovacao ?? percentualAprovacaoBase,
            criadoPor,
            autorNome: nomeAutor,
            autorEmoji: emojiAutor,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            // Calcula o momento em que a votacao deixara de ser valida
            expiresAt: new Date(Date.now() + (opcoes.segundosExpiracao ?? CONFIG_VOTACAO.segundosExpiracao) * 1000).toISOString()
        };

        // 4. Purga quaisquer campos que vazaram como 'undefined' para garantir segurança na persistência do Fireproof/IPLD
        votacao = JSON.parse(JSON.stringify(votacao));

        // Salva a proposta no banco de dados local
        const id = await VotacoesDAO.criar(votacao);

        _recordActivity('propostas');

        // Notifica o restante da rede sobre a nova proposta
        // Se estivermos sozinhos, tentamos uma reconexão rápida antes de desistir
        if (peerCount === 0) {
            console.warn('[VotacaoService] Sem peers online. Tentando restabelecer rede...');
            NetworkService.reconnect();
        }
        NetworkService.broadcastProposal(votacao);

        return { ...votacao, id };
    },

    /**
     * Propoe a criacao de um lote completo de dados (Instituicao, Programas, Vagas, Cronograma).
     * @async
     * @param {Object} draftJSON 
     * @param {string} criadoPor 
     * @param {string} justificativa 
     * @returns {Promise<Object>}
     */
    async proporLote(draftJSON, criadoPor, justificativa) {
        // 1. Higienização e Clonagem Profunda para evitar side-effects
        const raw = JSON.parse(JSON.stringify(draftJSON));

        const cleanBatch = {
            isUnificado: raw.isUnificado || false,
            nome: raw.nome || null,
            instituicoes: (raw.instituicoes || []).map(inst => ({
                nome: inst.nome || '',
                sigla: inst.sigla || null,
                id: inst.id || inst.matchedId || inst.bancoId || (inst.isNovo ? (crypto.randomUUID?.() || Date.now().toString(36)) : null),
                isNovo: inst.isNovo || false
            })),
            certame: {
                id: raw.certame?.id || (crypto.randomUUID?.() || Date.now().toString(36)),
                ano: raw.certame?.ano || new Date().getFullYear().toString(),
                semestre: raw.certame?.semestre || "1"
            },
            programas: (raw.programas || []).map(p => ({
                id: p.id || p._id || p.matchedId || (crypto.randomUUID?.() || Math.random().toString(36).substr(2)),
                nome: p.nome || '',
                tipo: p.tipo || 'Acesso Direto',
                matchedId: p.matchedId || null
            })),
            vagas: (raw.vagas || []).map(v => ({
                id: v.id || v._id || (crypto.randomUUID?.() || Math.random().toString(36).substr(2)),
                instituicao: v.instituicao || '',
                programa: v.programa || '',
                quantidade: parseInt(v.quantidade) || 0,
                perfil: v.perfil || 'Ampla'
            })),
            cronograma: (raw.cronograma || []).map(c => ({
                id: c.id || c._id || (crypto.randomUUID?.() || Math.random().toString(36).substr(2)),
                etapa: c.etapa || '',
                instituicoes: c.instituicoes || [],
                subetapa: c.subetapa || '',
                perfil: c.perfil || null,
                dataInicio: c.dataInicio || null,
                dataFim: c.dataFim || null
            }))
        };

        // 2. Transforma estritamente eventuais undefined que escaparam em null, padroniza as arrays
        const stringified = JSON.stringify(cleanBatch);
        const sanitizedBatch = JSON.parse(stringified);

        // Para lotes, não dependemos do "ID da entidade Principal" ser único para atualizar as coisas. O Tracking ID do Lote serve de Key.
        return await this.propor(
            'lote',             // pseudo-entidade
            'batch_criar',      // operação especial capturada no merge final
            sanitizedBatch,
            crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).substr(2), // entidadeId do wrapper (apenas pra tracking da rede)
            criadoPor,
            justificativa
        );
    },

    /**
     * Metodo auxiliar interno para buscar uma entidade qualquer por seu ID.
     * @private
     * @param {string} entidade - Nome da entidade.
     * @param {string} id - ID da entidade.
     * @returns {Promise<Object|null>}
     */
    async _buscarEntidade(entidade, id) {
        switch (entidade) {
            case 'instituicoes': return await InstituicoesDAO.buscarPorId(id);
            case 'certames': return await CertamesDAO.buscarPorId(id);
            case 'etapas': return await EtapasDAO.buscarPorId(id);
            case 'programas': return await ProgramasDAO.buscarPorId(id);
            case 'certame_programas': return await CertameProgramasDAO.buscarPorId(id);
            case 'perfis': return await PerfisDAO.buscarPorId(id);
            case 'lote': return null; // Pseudo-entidade para agrupamento, não existe no DB direto
            default: throw new Error(`Entidade desconhecida: ${entidade}`);
        }
    },

    /**
     * Registra um voto do usuario atual em uma proposta existente.
     * @async
     * @param {string} votacaoId - O ID (UID) da votacao.
     * @param {string} usuarioId - O ID do usuario/peer que esta votando.
     * @param {string} voto - 'sim' ou 'nao'.
     * @throws {Error} Se a votacao nao existir, nao estiver pendente ou se o usuario ja tiver votado.
     * @returns {Promise<Object>} O objeto de votacao atualizado.
     */
    async votar(votacaoId, usuarioId, voto, subVotos = null) {
        // Anti-spam local
        if (_isRateLimited('votos')) {
            throw new Error('Você está votando muito rápido. Aguarde um momento.');
        }

        // Tarefas de manutencao agendadas no momento do voto
        await this.finalizarExpiradas();
        await VotacoesDAO.limparAntigas();

        const votacao = await VotacoesDAO.buscarPorId(votacaoId);
        if (!votacao) throw new Error('Votação não encontrada');

        // CRITICAL: Máquina de Estados Imutável
        // Se a votação já atingiu um estado terminal, não podemos aceitar novos votos.
        if (votacao.status === 'aprovada' || votacao.status === 'rejeitada' || votacao.status === 'expirada') {
            throw new Error(`Esta votação já foi finalizada como ${votacao.status.toUpperCase()} e não aceita novos votos.`);
        }

        if (votacao.status !== 'pendente') throw new Error('Votação não está pendente');

        // Checagem de voto duplicado (idempotencia por usuario)
        const votoExistente = votacao.votos.find(v => v.usuarioId === usuarioId);
        if (votoExistente) throw new Error('Você já votou nesta proposta');

        const nomeVotante = localStorage.getItem('userDisplayName') || 'Membro da Rede';
        const emojiVotante = localStorage.getItem('userEmoji') || '👤';

        // Processa o voto localmente e verifica condicoes de vitoria (aprovacao/rejeicao)
        await this._registrarVotoLocal(votacao, usuarioId, voto, { nome: nomeVotante, emoji: emojiVotante, subVotos });

        _recordActivity('votos');

        // Comunica o voto para os outros peers
        if (peerCount === 0) {
            console.warn('[VotacaoService] Sem peers online. Tentando restabelecer rede...');
            NetworkService.reconnect();
        }
        NetworkService.broadcastVote({
            uid: votacao.uid,
            usuarioId,
            voto,
            nome: nomeVotante,
            emoji: emojiVotante,
            subVotos
        });

        return votacao;
    },

    /**
     * Remove um voto do usuario atual em uma proposta existente.
     * @async
     * @param {string} votacaoId - O ID (UID) da votacao.
     * @param {string} usuarioId - O ID do usuario/peer que esta retirando o voto.
     * @throws {Error} Se a votacao ja foi finalizada.
     */
    async desfazerVoto(votacaoId, usuarioId) {
        if (_isRateLimited('votos')) {
            throw new Error('Muitas requisições. Aguarde um momento.');
        }

        const votacao = await VotacoesDAO.buscarPorId(votacaoId);
        if (!votacao) throw new Error('Votação não encontrada');

        if (votacao.status !== 'pendente') {
            throw new Error(`Esta votação já está resolvda e não aceita mais mudanças.`);
        }

        const votoExistente = votacao.votos.find(v => v.usuarioId === usuarioId);
        if (!votoExistente) throw new Error('Você não votou nesta proposta.');

        await this._registrarRetiradaLocal(votacao, usuarioId);

        _recordActivity('votos');

        if (peerCount === 0) {
            NetworkService.reconnect();
        }

        const nomeVotante = localStorage.getItem('userDisplayName') || 'Membro da Rede';
        const emojiVotante = localStorage.getItem('userEmoji') || '👤';

        NetworkService.broadcastVote({
            uid: votacao.uid,
            usuarioId,
            voto: 'retirar',
            nome: nomeVotante,
            emoji: emojiVotante
        });

        return votacao;
    },

    /**
     * Permite que o criador de uma proposta a cancele se ainda estiver pendente.
     * @async
     * @param {string} votacaoId 
     * @param {string} usuarioId 
     */
    async cancelarProposta(votacaoId, usuarioId) {
        const votacao = await VotacoesDAO.buscarPorId(votacaoId);
        if (!votacao) throw new Error('Votação não encontrada');

        if (votacao.status !== 'pendente') {
            throw new Error(`Esta votação já está finalizada como ${votacao.status} e não pode ser cancelada.`);
        }

        if (votacao.criadoPor !== usuarioId) {
            throw new Error('Apenas o criador da proposta pode cancelá-la.');
        }

        votacao.status = 'cancelada';
        votacao.updatedAt = new Date().toISOString();

        await VotacoesDAO.atualizar(votacao);

        // Notifica a rede
        NetworkService.broadcastProposalCancel({ uid: votacao.uid, canceladoPor: usuarioId });

        Toast.success('Proposta cancelada com sucesso.');
        return votacao;
    },

    /**
     * Processa a logica de adicao de um voto e transicao de status da votacao.
     * @private
     * @async
     * @param {Object} votacao - A instancia da votacao a ser alterada.
     * @param {string} usuarioId - Identificador do votante.
     * @param {string} voto - Valor do voto ('sim'/'nao').
     */
    async _registrarVotoLocal(votacao, usuarioId, voto, metadados = {}) {
        // Adiciona à lista de votos
        votacao.votos.push({
            usuarioId,
            voto,
            nome: metadados.nome || 'Membro da Rede',
            emoji: metadados.emoji || '👤',
            subVotos: metadados.subVotos || null,
            data: new Date().toISOString()
        });

        // Atualiza contadores
        if (voto === 'sim') votacao.totalSim++;
        else votacao.totalNao++;

        votacao.updatedAt = new Date().toISOString();

        // Verifica se a votacao deve mudar para 'aprovada' ou 'rejeitada'
        const resultado = this._avaliarResultado(votacao);

        // Se o resultado for conclusivo (aprovado/rejeitado) e a votação AINDA estiver pendente
        if (resultado !== 'pendente' && votacao.status === 'pendente') {
            console.log(`[VotacaoService] 🏁 Votação ${votacao.id} finalizada como: ${resultado.toUpperCase()}`);
            votacao.status = resultado;
        }

        // Persiste as alteracoes no IndexedDB (incluindo novos votos mesmo que continue pendente)
        await VotacoesDAO.atualizar(votacao);

        // Se for aprovada, executamos a acao de escrita final no banco de dados operacional
        if (votacao.status === 'aprovada') {
            try {
                await this._aplicarOperacao(votacao);
                const autorMsg = votacao.autorNome ? `${votacao.autorEmoji} ${votacao.autorNome}` : votacao.criadoPor.substring(0, 8);
                Toast.success(`Proposta de ${autorMsg} aprovada e aplicada!`);
            } catch (err) {
                console.error('Erro ao aplicar operação aprovada:', err);
                Toast.error('Erro ao aplicar proposta aprovada');
            }
        }
    },

    /**
     * Remove o voto localmente caso o usuario desista (seja possivel na base local de regras).
     */
    async _registrarRetiradaLocal(votacao, usuarioId) {
        const idx = votacao.votos.findIndex(v => v.usuarioId === usuarioId);
        if (idx > -1) {
            const votoRemovido = votacao.votos[idx];
            votacao.votos.splice(idx, 1);
            if (votoRemovido.voto === 'sim') votacao.totalSim--;
            else votacao.totalNao--;

            votacao.updatedAt = new Date().toISOString();
            await VotacoesDAO.atualizar(votacao);
        }
    },

    /**
     * Algoritmo de avaliacao de resultado baseado nas regras de quorum e maioria.
     * @private
     * @param {Object} votacao - O estado da votacao.
     * @returns {string} 'pendente', 'aprovada' ou 'rejeitada'.
     */
    /**
     * Algoritmo de avaliacao de resultado baseado nas regras de quorum e maioria.
     * @private
     * @param {Object} votacao - O estado da votacao.
     * @param {boolean} forcarFinal - Se true, decide por maioria simples (usado na expiracao).
     * @returns {string} 'pendente', 'aprovada' ou 'rejeitada'.
     */
    _avaliarResultado(votacao, forcarFinal = false) {
        const { votos, totalSim, totalNao, minimoVotos, percentualAprovacao } = votacao;
        const totalAtual = votos.length;

        // No momento da expiração, ganha maioria simples
        if (forcarFinal) {
            if (totalSim > totalNao) return 'aprovada';
            return 'rejeitada';
        }

        // Se ainda não atingiu o mínimo, a votação permanece pendente
        if (totalAtual < minimoVotos) {
            return 'pendente';
        }

        const percentualSim = totalSim / totalAtual;
        const percentualNao = totalNao / totalAtual;

        // Se ultrapassou o percentual de aprovação: APROVADA
        if (percentualSim > percentualAprovacao) {
            return 'aprovada';
        }

        // Se ultrapassou o percentual de rejeição: REJEITADA
        if (percentualNao > percentualAprovacao) {
            return 'rejeitada';
        }

        return 'pendente';
    },

    /**
     * Varre o banco de dados em busca de votacoes expiradas e processa seu resultado final.
     * @async
     */
    async finalizarExpiradas() {
        const pendentes = await VotacoesDAO.listarPorStatus('pendente');
        const agora = new Date();

        for (const v of pendentes) {
            if (new Date(v.expiresAt) < agora) {
                console.log(`⏳ Finalizando votação expirada: ${v.uid}`);
                const resultado = this._avaliarResultado(v, true); // Força maioria simples

                v.status = resultado;
                v.updatedAt = new Date().toISOString();

                await VotacoesDAO.atualizar(v);

                if (resultado === 'aprovada') {
                    await this._aplicarOperacao(v);
                }
            }
        }
    },

    /**
     * Executa a alteracao real no banco de dados apos uma proposta ser aprovada.
     * Implementa garantias de idempotencia para evitar duplicacoes em ambiente distribuido.
     * @private
     * @async
     * @param {Object} votacao - Proposta aprovada com todos os seus metadados.
     */
    async _aplicarOperacao(votacao) {
        const { entidade, operacao, entidadeId, dadosNovos } = votacao;

        // 1. Verificacao de existencia para edicoes e delecoes
        // Se a entidade já sumiu, a operação de editar ou deletar é considerada concluída (idempotência).
        if (entidadeId && (operacao === 'editar' || operacao === 'deletar')) {
            const existe = await this._buscarEntidade(entidade, entidadeId);
            if (!existe) {
                console.log(`[VotacaoService] Entidade ${entidadeId} já não existe. Operação '${operacao}' considerada concluída.`);
                return;
            }
        }

        // 2. Idempotencia para criacao (Check por ID)
        // Se o registro ja existe com este ID, ignoramos a criacao para evitar erro de chave duplicada no DB.
        if (operacao === 'criar' && entidadeId) {
            const existe = await this._buscarEntidade(entidade, entidadeId);
            if (existe) {
                console.log(`Entidade ${entidade} com ID ${entidadeId} já existe. Ignorando criação.`);
                return;
            }
        }

        // 3. Validacoes de unicidade de negocio (Check por conteudo)
        // Evita duplicacoes logicas (ex: dois programas com mesmo nome, mesmo que com IDs diferentes)
        if (operacao === 'criar' && entidade === 'programas') {
            const existeEspec = await ProgramasDAO.buscarPorEspecialidade(dadosNovos.especialidade);
            if (existeEspec) {
                console.warn(`Programa "${dadosNovos.especialidade}" já existe por nome. Abortando.`);
                return;
            }
        }

        if (operacao === 'criar' && entidade === 'instituicoes' && dadosNovos.sigla) {
            const existeSigla = await InstituicoesDAO.buscarPorSigla(dadosNovos.sigla);
            if (existeSigla) {
                console.warn(`Instituição com sigla "${dadosNovos.sigla}" já existe. Abortando.`);
                return;
            }
        }
        // --- LÓGICA ESPECIAL PARA BATCH (Issue 10) ---
        if (operacao === 'batch_criar') {
            return await this._aplicarBatchComplexo(votacao);
        }
        // ---------------------------------------------

        // Roteamento para o DAO correspondente para persistencia final
        switch (entidade) {
            case 'instituicoes':
                if (operacao === 'criar') await InstituicoesDAO.criar(dadosNovos);
                else if (operacao === 'editar') await InstituicoesDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await InstituicoesDAO.deletar(entidadeId);
                break;
            case 'certames':
                if (operacao === 'criar') await CertamesDAO.criar(dadosNovos);
                else if (operacao === 'editar') await CertamesDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') {
                    // Cascade: Deletar todas as etapas vinculadas a este certame
                    const etapas = await EtapasDAO.buscarPorCertame(entidadeId);
                    for (const e of etapas) {
                        await EtapasDAO.deletar(e.id);
                    }
                    // Cascade: Deletar ofertas de programas (vagas)
                    const ofertas = await CertameProgramasDAO.buscarPorCertame(entidadeId);
                    for (const o of ofertas) {
                        await CertameProgramasDAO.deletar(o.id);
                    }
                    await CertamesDAO.deletar(entidadeId);
                }
                break;
            case 'etapas':
                if (operacao === 'criar') await EtapasDAO.criar(dadosNovos);
                else if (operacao === 'editar') await EtapasDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') {
                    // Cascade: Deletar a etapa e todos os seus descendentes recursivamente
                    const dados = votacao.dadosAntigos || (await EtapasDAO.buscarPorId(entidadeId));
                    if (dados && dados.certameId) {
                        await this._deletarEtapaComDescendentes(entidadeId, dados.certameId);
                    } else {
                        await EtapasDAO.deletar(entidadeId);
                    }
                }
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
            case 'perfis':
                if (operacao === 'criar') await PerfisDAO.criar(dadosNovos);
                else if (operacao === 'editar') await PerfisDAO.atualizar(entidadeId, dadosNovos);
                else if (operacao === 'deletar') await PerfisDAO.deletar(entidadeId);
                break;
        }
    },

    /**
     * Aplica as inserções complexas de um lote aprovado ("Draft mode"), lidando com reduções parciais se houver rejeição granular.
     * @private
     * @async
     * @param {Object} votacao O objeto de votação contendo os dados do lote em `dadosNovos`.
     */
    async _aplicarBatchComplexo(votacao) {
        try {
            // Limpeza profunda inicial para remover undefineds nativos do JSON e do VotacaoService
            const rawBatch = JSON.parse(JSON.stringify(votacao.dadosNovos));
            const batch = this._sanitizeUndefined(rawBatch);

            console.log('🔄 Processando Batch P2P com Resolução Granular:', batch);

            const itensRejeitados = new Set();
            const todosIds = [];
            if (batch.programas) batch.programas.forEach(p => p.id && todosIds.push(p.id));
            if (batch.vagas) batch.vagas.forEach(v => v.id && todosIds.push(v.id));
            if (batch.cronograma) batch.cronograma.forEach(c => c.id && todosIds.push(c.id));

            // Aplica algoritmo 'Reduce' de votos granulares (Issue 10)
            for (const subId of todosIds) {
                if (!subId) continue;
                let subSim = 0;
                let subNao = 0;

                votacao.votos.forEach(votoObj => {
                    const subEscolha = votoObj.subVotos && votoObj.subVotos[subId];
                    if (subEscolha === 'nao') subNao++;
                    else if (subEscolha === 'sim') subSim++;
                    else {
                        if (votoObj.voto === 'sim') subSim++;
                        else subNao++;
                    }
                });

                const totalSub = subSim + subNao;
                if (totalSub > 0) {
                    const percSim = subSim / totalSub;
                    if (percSim < votacao.percentualAprovacao) {
                        itensRejeitados.add(subId);
                        console.log(`❌ Item Lote ${subId} perdeu quorum e foi rejeitado (Sim: ${subSim}, Nao: ${subNao})`);
                    }
                } else itensRejeitados.add(subId);
            }

            // Filtra os itens aprovados
            if (batch.programas) batch.programas = batch.programas.filter(p => !itensRejeitados.has(p.id));
            if (batch.vagas) batch.vagas = batch.vagas.filter(v => !itensRejeitados.has(v.id));
            if (batch.cronograma) batch.cronograma = batch.cronograma.filter(c => !itensRejeitados.has(c.id));

            // 1. Instituições
            const instituicoesIds = [];
            for (const inst of (batch.instituicoes || [])) {
                let instId = inst.id || inst.matchedId || inst.bancoId;
                if (inst.isNovo || !instId) {
                    instId = instId || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2, 5));
                    await InstituicoesDAO.criar({
                        id: instId,
                        nome: inst.nome || 'Instituição Não Identificada',
                        sigla: inst.sigla || 'UNKN',
                        esfera: 'estadual'
                    });
                }
                instituicoesIds.push(instId);
            }

            if ((!batch.programas || batch.programas.length === 0) && (!batch.cronograma || batch.cronograma.length === 0)) {
                console.log('⚠️ Todos os itens do lote foram rejeitados granularmente. Abortando certame vazio.');
                return;
            }

            const fallbackCertameId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36);
            const certameId = batch.certame?.id || fallbackCertameId;

            await CertamesDAO.criar({
                id: certameId,
                isUnificado: batch.isUnificado || false,
                nome: batch.nome || null,
                instituicoesIds: instituicoesIds.length > 0 ? instituicoesIds : ['unknown_inst'],
                ano: (batch.certame?.ano || new Date().getFullYear()).toString(),
                semestre: (batch.certame?.semestre || "1").toString(),
                status: 'inscricoes_abertas'
            });

            // --- NOVO: Extrair e criar perfis (Única vez por Certame) ---
            // Para evitar AC duplicada e garantir unicidade, vamos criar um mapa de nomes para IDs
            const perfisMapeados = {}; // { 'ac': 'ampla', 'ppi': 'id_gerado', ... }

            for (const v of (batch.vagas || [])) {
                // Limpa e padroniza a string digitada
                const nomeBruto = (v.perfil && v.perfil.trim()) ? v.perfil.trim() : 'Ampla Concorrência';

                // Cria uma chave única para deduplicação em memória (espaços viram _, sem acentos, lowercase)
                const key = nomeBruto.toLowerCase()
                    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-z0-9]/g, ''); // Letras e números apenas para a chave

                // Se for Ampla ou variante, mapeia direto
                if (key.includes('ampla') || key === 'ac' || key === 'geral') {
                    perfisMapeados[key] = 'ampla';
                    // Padroniza a string visual se por acaso ainda for usada
                    v.perfil = 'Ampla Concorrência';
                } else if (!perfisMapeados[key]) {
                    // Perfil novo descoberto (ex: ppi, pcd) - Criar com ID determinístico baseado no certame
                    const idPerfil = `perf_${certameId}_${key}`;
                    perfisMapeados[key] = idPerfil;

                    // Grava no banco apenas 1x (idempotente por ser ID estável)
                    await PerfisDAO.criar({
                        id: idPerfil,
                        certameId: certameId,
                        nome: nomeBruto.toUpperCase(),
                        descricao: 'Extraído automaticamente do edital'
                    });
                }
            }

            // 2. Programas e Vagas
            for (const p of (batch.programas || [])) {
                let progId = p.matchedId || p.id || p.bancoId;

                if (p.isNovo || !progId) {
                    progId = progId || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36));
                    await ProgramasDAO.criar({
                        id: progId,
                        especialidade: p.nome || 'Especialidade Não Definida',
                        tipo: p.tipo || 'Acesso Direto'
                    });
                }

                // Agrupa vagas deste programa por Instituição (sigla)
                const vagasProg = (batch.vagas || []).filter(v => v.programa === p.nome);
                const ofertasPorInst = {};
                
                vagasProg.forEach(v => {
                    const instSigla = v.instituicao || 'UNKN';
                    if (!ofertasPorInst[instSigla]) ofertasPorInst[instSigla] = [];
                    ofertasPorInst[instSigla].push(v);
                });

                // Cria uma oferta separada (rel_certame_programa) para cada hospital
                for (const [sigla, vagasOferta] of Object.entries(ofertasPorInst)) {
                    // Descobre o instId definitivo associado à sigla
                    const instRef = (batch.instituicoes || []).find(i => i.sigla === sigla);
                    const instId = instRef ? (instRef.id || instRef.matchedId || instRef.bancoId) : null;

                    const distribuicao = {};
                    vagasOferta.forEach(v => {
                        const nomeStr = (v.perfil && v.perfil.trim()) ? v.perfil.trim() : 'Ampla Concorrência';
                        const keyOriginal = nomeStr.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
                        const finalKey = perfisMapeados[keyOriginal] || 'ampla';
                        const qtd = parseInt(v.quantidade);
                        if (!isNaN(qtd)) {
                            distribuicao[finalKey] = (distribuicao[finalKey] || 0) + qtd;
                        }
                    });

                    await CertameProgramasDAO.criar({
                        id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36),
                        certameId: certameId || null,
                        programaId: progId || null,
                        instituicaoId: instId || instituicoesIds[0] || null, // Fallback para a primeria instituição se nulo
                        distribuicaoVagas: distribuicao || {}
                    });
                }
            }

            // 3. Cronograma com Aninhamento (Etapas e Subetapas)
            // Agrupar subetapas por etapa principal
            const grupos = {};
            for (const c of (batch.cronograma || [])) {
                const etapaNome = c.etapa || 'Geral';
                if (!grupos[etapaNome]) grupos[etapaNome] = [];
                grupos[etapaNome].push(c);
            }

            for (const [nomeEtapa, subetapas] of Object.entries(grupos)) {
                // Criar Etapa Pai (Root)
                const etapaPaiId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'parent_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
                await EtapasDAO.criar({
                    id: etapaPaiId,
                    certameId: certameId,
                    tipo: nomeEtapa,
                    nome: nomeEtapa,
                    etapaPaiId: null, // Raiz
                    perfil: null,
                    instituicoesIds: [],
                    dataInicio: null,
                    dataFim: null
                });

                // Criar Subetapas vinculadas
                for (const sub of subetapas) {
                    // Mapear siglas de instituições para seus respectivos IDs finais
                    const instIdsEtapa = (sub.instituicoes || [])
                        .map(sigla => {
                            const ref = (batch.instituicoes || []).find(i => i.sigla === sigla);
                            return ref ? (ref.id || ref.matchedId || ref.bancoId) : null;
                        })
                        .filter(id => id);

                    await EtapasDAO.criar({
                        id: sub.id || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36)),
                        certameId: certameId,
                        tipo: nomeEtapa,
                        nome: sub.subetapa || 'Evento',
                        etapaPaiId: etapaPaiId,
                        perfil: sub.perfil || null,
                        instituicoesIds: instIdsEtapa.length > 0 ? instIdsEtapa : [],
                        dataInicio: sub.dataInicio || null,
                        dataFim: sub.dataFim || null
                    });
                }
            }

            console.log('✅ Batch P2P executado com sucesso e Commitado no motor offline-first');
        } catch (err) {
            console.error('❌ Erro gravíssimo na Deserialização P2P do Batch:', err);
        }
    },

    /**
     * Remove uma etapa e todas as suas subetapas de forma recursiva.
     * @private
     * @async
     * @param {string} etapaId - ID da etapa raiz a ser removida.
     * @param {string} certameId - Contexto do certame (usado para otimizar busca).
     */
    async _deletarEtapaComDescendentes(etapaId, certameId) {
        // Busca todas as etapas do certame para construir a arvore em memoria
        const todas = await EtapasDAO.buscarPorCertame(certameId);
        const descendentes = [];
        const profundidadeMap = new Map();

        // Funcao recursiva para identificar quem morre
        const findDescendentes = (id) => {
            todas.filter(e => e.etapaPaiId === id).forEach(filho => {
                descendentes.push(filho);
                findDescendentes(filho.id);
            });
        };

        findDescendentes(etapaId);

        // Calcula profundidade para garantir que deletamos da folha para a raiz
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

        // Ordena: os itens mais profundos (folhas) vem primeiro
        const ordenados = [...descendentes, { id: etapaId }].sort((a, b) => {
            return (profundidadeMap.get(b.id) || 0) - (profundidadeMap.get(a.id) || 0);
        });

        // Executa as delecoes
        for (const etapa of ordenados) {
            await EtapasDAO.deletar(etapa.id);
        }
    },

    // =========================================================================
    // HANDLERS DE REDE (Invocados pelo NetworkService ao receber mensagens P2P)
    // =========================================================================

    /**
     * Tratamento de uma nova proposta vinda de outro peer.
     * @async
     * @param {Object} votacao - O objeto de votacao recebido.
     */
    async receberPropostaDaRede(votacao) {
        // 1. Guarda estrutural: valida o schema do envelope da proposta ANTES de qualquer acesso ao banco.
        // Mensagens brutas enviadas via _senders sem uid/status/votos causam crash IPLD no VotacoesDAO.criar().
        const { SchemaValidation } = await import('../../utils/schemaValidation.js');
        if (!SchemaValidation.isValidProposal(votacao)) {
            console.warn(`[VotacaoService] 🛡️ Proposta da rede descartada: envelope inválido (uid=${votacao?.uid}, entidade=${votacao?.entidade})`);
            return;
        }

        // 2. Verifica se já conhecemos esta votação (uid único)
        const existe = await VotacoesDAO.buscarPorUid(votacao.uid);
        if (existe) return;

        // 3. Validação semântica dos dados da proposta (schema do conteúdo)
        const v = await IntegridadeService.validarDados(votacao.entidade, votacao.operacao, votacao.dadosNovos, votacao.entidadeId);
        if (!v.valido) {
            console.warn(`[VotacaoService] 🛡️ Proposta da rede rejeitada por integridade: ${v.motivo}`, votacao);
            return;
        }

        console.log('📥 Nova proposta recebida via rede:', votacao.uid);

        // Salva no banco local
        await VotacoesDAO.criar(votacao);

        // Caso especial: Sincronia tardia.
        // Se o peer nos enviou uma votacao que Ja esta marcada como 'aprovada' no estado dele,
        // precisamos aplicar a operacao localmente para que os bancos fiquem iguais.
        if (votacao.status === 'aprovada') {
            await this._aplicarOperacao(votacao);
        }

        // Feedback visual e atualizacao de IU
        const autorMsg = votacao.autorNome ? `${votacao.autorEmoji} ${votacao.autorNome}` : votacao.criadoPor;
        Toast.info(`Nova proposta de ${autorMsg}: ${votacao.entidade}`);
    },

    /**
     * Processa um cancelamento de proposta vindo de outro peer.
     * @async
     * @param {Object} payload { uid, canceladoPor }
     */
    async receberCancelamentoDaRede({ uid, canceladoPor }) {
        const votacao = await VotacoesDAO.buscarPorUid(uid);
        if (!votacao) return;

        if (votacao.status === 'pendente') {
            console.log(`[P2P] 🚫 Proposta ${uid} cancelada pelo autor.`);
            votacao.status = 'cancelada';
            votacao.updatedAt = new Date().toISOString();
            await VotacoesDAO.atualizar(votacao);

            // Avisa o usuário local (opcional, mas bom para feedback)
            const autorMsg = votacao.autorNome ? `${votacao.autorEmoji} ${votacao.autorNome}` : canceladoPor.substring(0, 8);
            Toast.info(`A proposta de ${autorMsg} foi retirada.`);
        }
    },

    /**
     * Tratamento de um voto vindo de outro peer.
     * @async
     * @param {Object} payload - Contem uid da votacao, usuarioId, o voto ('sim'/'nao'), nome e emoji.
     */
    async receberVotoDaRede({ uid, usuarioId, voto, nome, emoji, subVotos }, peerId) {
        // Resolve o UUID real do sistema a partir do trysteroId (peerId da sessão)
        // Se o peer já tiver enviado seu usuarioId via nick_sync, usamos ele.
        // Caso contrário, o usuarioId enviado no payload já é o UUID correto.
        const idResolvido = peerId
            ? (NetworkService.getUsuarioId(peerId) || usuarioId)
            : usuarioId;

        const votacao = await VotacoesDAO.buscarPorUid(uid);

        if (!votacao) return;

        if (votacao.status === 'aprovada' || votacao.status === 'rejeitada' || votacao.status === 'expirada') {
            console.log(`[VotacaoService] Ignorando voto tardio de ${idResolvido} para votação já finalizada: ${uid}`);
            return;
        }

        if (votacao.status !== 'pendente') return;

        if (voto === 'retirar') {
            console.log(`🗳️ Retirada de voto recebida via rede para ${uid} de ${nome || idResolvido}`);
            await this._registrarRetiradaLocal(votacao, idResolvido);
            return;
        }

        const votoExistente = votacao.votos.find(v => v.usuarioId === idResolvido);
        if (votoExistente) return;

        console.log(`🗳️ Voto recebido via rede para ${uid}: ${voto} de ${nome || idResolvido}`);

        // Notificação humanizada de voto vindo da rede
        const votanteMsg = nome ? `${emoji} ${nome}` : idResolvido.substring(0, 8);
        Toast.info(`Novo voto por "${voto.toUpperCase()}" de ${votanteMsg}`);

        await this._registrarVotoLocal(votacao, idResolvido, voto, { nome, emoji, subVotos });
    },

    /**
     * Responde a uma solicitacao de sincronizacao enviando todas as votacoes conhecidas.
     * @async
     * @param {string} peerId - ID do peer solicitante.
     */
    async enviarEstadoParaPeer(peerId, data = {}) {
        // Checagem de segurança (Corrida): O peer ainda está na malha?
        const { peersMap } = await import('./NetworkService.js');
        if (!peersMap[peerId]) {
            console.log(`[VotacaoService] ⚡ Peer ${peerId} desconectou antes do envio do estado. Abortando.`);
            return;
        }

        const remoteRoot = data?.root;
        const FireproofService = await import('./FireproofService.js').then(m => m.FireproofService);

        // Se o peer nos enviou a raiz dele na requisição, nos conectamos a ela proativamente
        if (remoteRoot) {
            await FireproofService.connectRemote(remoteRoot);
        }

        const root = await FireproofService.getRootCID();
        // PURA CAR: Não enviamos o array JSON de votações. 
        // Apenas a Raiz (Root CID) é enviada e o receptor puxa os deltas via CAR.
        console.log(`📤 Sincronização Oedipa (Raiz: ${root}) enviada para peer ${peerId}`);
        NetworkService.sendSyncData({ root }, peerId);
    },

    async processarSincronizacao(payload, peerId) {
        // PURA CAR: Ignoramos 'payload.votacoes' se existir (Legado).
        // Focamos apenas na Raiz (Root CID).
        const remoteRoot = payload.root;
        if (!remoteRoot) return;

        const { QuarantineService } = await import('./QuarantineService.js');
        const activePeers = Object.keys(NetworkService.peersMap).length + 1;
        
        // No modelo Puro CAR, a validação de inconsistência (hasInconsistency) agora 
        // é delegada ao FireproofService.importFromCAR. 
        // O processarSincronizacao apenas inicia a negociação da raiz.
        if (!QuarantineService.shouldImportSync(peerId, remoteRoot, payload, activePeers, false)) {
            const { nick } = NetworkService.resolverUsuario(peerId);
            window.Toast?.info(`Nova raiz de ${nick} retida (Aguardando terceiros).`);
            return;
        }

        console.log(`📥 Negociando sincronização binária com ${peerId.slice(0, 8)}: ${remoteRoot}`);

        // 1. Reconciliação de Raiz do Fireproof (CRDT Nível de Bloco)
        if (remoteRoot) {
            const FireproofService = await import('./FireproofService.js').then(m => m.FireproofService);
            await FireproofService.connectRemote(remoteRoot, peerId);
        }
    },

    /**
     * Lista todas as votações que ainda estão aguardando decisão.
     * @returns {Promise<Array>}
     */
    async listarPendentes() {
        return await VotacoesDAO.listarPorStatus('pendente');
    },

    /**
     * Helper para limpar objetos profundamente, removendo chaves com valor undefined
     * e convertendo falsy values dependendo do caso, para evitar o erro do CBOR/IPLD
     * ao enviar os dados localmente (Fireproof) ou via Rede (Trystero)
     * @param {Object|Array} obj 
     * @returns {Object|Array}
     */
    _sanitizeUndefined(obj) {
        if (obj === undefined) return null;
        if (obj === null) return null;

        if (obj instanceof Date) {
            return obj.toISOString();
        }

        if (Array.isArray(obj)) {
            return obj.map(v => this._sanitizeUndefined(v));
        } else if (typeof obj === 'object') {
            const newObj = {};
            for (const key in obj) {
                const val = obj[key];
                if (val !== undefined) {
                    newObj[key] = this._sanitizeUndefined(val);
                }
            }
            return newObj;
        }
        return obj;
    }
};

