/**
 * @file IntegridadeService.js
 * @description Servico central para verificacao de integridade referencial 
 * e validacao semantica de dados colididos no sistema P2P.
 */

import { InstituicoesDAO } from '../daos/InstituicoesDAO.js';
import { CertamesDAO } from '../daos/CertamesDAO.js';
import { EtapasDAO } from '../daos/EtapasDAO.js';
import { ProgramasDAO } from '../daos/ProgramasDAO.js';
import { CertameProgramasDAO } from '../daos/CertameProgramasDAO.js';
import { PerfisDAO } from '../daos/PerfisDAO.js';
import { verificarCiclo } from '../../utils/validators.js';
import { DOC_PAYLOAD_LIMIT_BYTES } from '../../utils/constants.js';
import { SchemaValidation } from '../../utils/schemaValidation.js';

/** @type {Map<string, {badVotes: number, supernodes: number, responders: Set}>} Controle de auditoria em curso */
const auditTracker = new Map();


export const IntegridadeService = {
    /**
     * Verifica se uma entidade pode ser deletada ou se a operacao deve ser bloqueada.
     * @param {string} entidade - Nome da entidade ('instituicoes', 'programas', 'certames', etc).
     * @param {string} id - ID da entidade.
     * @returns {Promise<{pode: boolean, motivo?: string, dependentes?: Array}>}
     */
    async checarIntegridadeDelecao(entidade, id) {
        console.log(`[IntegridadeService] Verificando integridade para deleção: ${entidade} (${id})`);

        try {
            switch (entidade) {
                case 'instituicoes':
                    return await this._checarInstituicao(id);
                case 'programas':
                    return await this._checarPrograma(id);
                case 'perfis':
                    return await this._checarPerfil(id);
                case 'certames':
                    return { pode: true, acao: 'cascata' }; // Certames deletam etapas e vagas em cascata
                case 'etapas':
                    return { pode: true, acao: 'cascata' }; // Etapas deletam subetapas em cascata
                default:
                    return { pode: true };
            }
        } catch (error) {
            console.error(`[IntegridadeService] Erro na verificação:`, error);
            return { pode: true };
        }
    },

    /**
     * Valida os dados de uma proposta para evitar colisões semânticas e spam.
     * @param {string} entidade 
     * @param {string} operacao 
     * @param {Object} dados 
     * @returns {Promise<{valido: boolean, motivo?: string}>}
     */
    async validarDados(entidade, operacao, dados, entidadeId = null) {
        if (!dados) return { valido: true };

        // 1. Verificação de Tamanho (Proteção contra Flooding/Spam)
        const size = JSON.stringify(dados).length;
        if (size > DOC_PAYLOAD_LIMIT_BYTES) { // 50KB limit per doc
            return { valido: false, motivo: 'Payload muito grande (possível tentativa de spam).' };
        }

        // 2. Verificação de Integridade Estrutural (Schema)
        if (operacao === 'criar' || operacao === 'editar') {
            let isSchemaValid = true;
            switch (entidade) {
                case 'instituicoes': isSchemaValid = SchemaValidation.isValidInstituicao(dados); break;
                case 'programas': isSchemaValid = SchemaValidation.isValidPrograma(dados); break;
                case 'certames': isSchemaValid = SchemaValidation.isValidCertame(dados); break;
                case 'vagas': 
                    // Migração Automática: se a vaga não tem instituicaoId, busca no certame pai
                    if (!dados.instituicaoId && dados.certameId) {
                        const certame = await CertamesDAO.buscarPorId(dados.certameId);
                        if (certame) {
                            // Pega o ID da instituição única (legado) ou a primeira do array (unificado)
                            dados.instituicaoId = certame.instituicaoId || (certame.instituicoesIds && certame.instituicoesIds[0]);
                        }
                    }
                    isSchemaValid = SchemaValidation.isValidVaga(dados); 
                    break;
                case 'etapas': isSchemaValid = SchemaValidation.isValidEtapa(dados); break;
            }

            if (!isSchemaValid) {
                return { valido: false, motivo: `Dados inválidos: O objeto ${entidade} não segue a estrutura esperada.` };
            }

            // [Auto-Cura] Se os dados foram mutados (migrados) durante a validação, 
            // devemos garantir que a versão nova seja persistida se estivermos em um fluxo de escrita.
            // Nota: O SchemaValidation.isValidCertame muta o objeto para o novo formato.
        }

        // 3. Verificação de Unicidade Semântica (Colisões)
        if (operacao === 'criar' || operacao === 'editar') {
            try {
                switch (entidade) {
                    case 'instituicoes':
                        return await this._validarInstituicaoUnica(dados, entidadeId);
                    case 'programas':
                        return await this._validarProgramaUnico(dados, entidadeId);
                    case 'certames':
                        return await this._validarCertameUnico(dados, entidadeId);
                }
            } catch (error) {
                console.error(`[IntegridadeService] Erro ao validar colisão:`, error);
                return { valido: true }; // Falha silenciosa para não travar o app
            }
        }

        return { valido: true };
    },

    /**
     * Valida um documento recebido via sincronização P2P (Filtro Zero).
     * @param {Object} doc - O documento completo a ser validado.
     * @returns {Promise<{valido: boolean, motivo?: string}>}
     */
    async validarSyncDoc(doc) {
        if (!doc) return { valido: true };

        // Normalização: Garante que o ID correto da aplicação esteja presente
        if (!doc.id && doc._id) doc.id = doc._id;

        // Ignora documentos internos do Fireproof ou CouchDB (metadados)
        if (doc._id && doc._id.startsWith('_')) return { valido: true };

        // Se não tem tipo, é suspeito mas pode ser legado. 
        if (!doc.type) return { valido: true };

        // Reutiliza a lógica central de validação (Schema + Tamanho + Unicidade)
        return await this.validarDados(doc.type, 'criar', doc, doc.id);
    },

    /**
     * Processa um voto de auditoria vindo da rede (Onda 4).
     * @param {Object} data 
     * @param {string} peerId 
     */
    async processarResultadoAuditoria(data, peerId) {
        const { docId, isValid, isSupernode } = data;
        if (isValid) return; // Silencioso se o peer achar que está tudo bem

        let report = auditTracker.get(docId) || { badVotes: 0, supernodes: 0, responders: new Set() };
        if (report.responders.has(peerId)) return;

        report.responders.add(peerId);
        report.badVotes++;
        if (isSupernode) report.supernodes++;

        auditTracker.set(docId, report);

        // Algoritmo de Consenso de Cura: 
        // 3 votos ruins OU 1 Supernode + 2 normais.
        if (report.badVotes >= 3 || (report.supernodes >= 1 && report.badVotes >= 2)) {
            console.error(`[Sistema Imune] 🧬 CONSENSO DE INFECÇÃO: Executando extirpação para ${docId}`);
            await this.executarCura(docId);
            auditTracker.delete(docId); // Limpa após curar
        }
    },

    /**
     * Executa a remoção física do vírus/spam.
     * @param {string} docId 
     */
    async executarCura(docId) {
        try {
            const { FireproofService } = await import('./FireproofService.js');
            // Remove dos índices via Tombstone (Fireproof Nativo)
            await FireproofService.del(docId);

            window.dispatchEvent(new CustomEvent('p2p-healed', {
                detail: { docId, timestamp: Date.now() }
            }));
        } catch (e) {
            console.error(`[Cura] Falha ao curar doc ${docId}:`, e);
        }
    },



    /**
     * BLOQUEIA se houver certames vinculados.
     */
    async _checarInstituicao(id) {
        const certames = await CertamesDAO.listarPorInstituicao(id);
        if (certames.length > 0) {
            return {
                pode: false,
                motivo: 'Não é possível excluir a instituição pois ela possui certames (editais) vinculados.',
                dependentes: certames.map(c => `${c.ano}.${c.semestre}`)
            };
        }
        return { pode: true };
    },

    /**
     * BLOQUEIA se for pré-requisito de outro ou se estiver em uso em vagas de editais.
     */
    async _checarPrograma(id) {
        const dependentes = await ProgramasDAO.buscarDependentes(id);
        if (dependentes.length > 0) {
            return {
                pode: false,
                motivo: 'Este programa é pré-requisito para outras especialidades cadastradas.',
                dependentes: dependentes.map(p => p.especialidade)
            };
        }

        const emUso = await CertameProgramasDAO.buscarPorPrograma(id);
        if (emUso.length > 0) {
            const certamesIds = [...new Set(emUso.map(o => o.certameId))];
            const certames = await Promise.all(certamesIds.map(cid => CertamesDAO.buscarPorId(cid)));

            return {
                pode: false,
                motivo: 'Este programa está sendo ofertado em editais ativos/históricos.',
                dependentes: certames.filter(c => c).map(c => `Certame ${c.ano}.${c.semestre}`)
            };
        }
        return { pode: true };
    },

    /**
     * BLOQUEIA se houver vagas alocadas ou etapas específicas para este perfil no certame.
     */
    async _checarPerfil(id) {
        const perfil = await PerfisDAO.buscarPorId(id);
        if (!perfil) return { pode: true };

        const certameId = perfil.certameId;
        const nomePerfil = perfil.nome;

        const ofertas = await CertameProgramasDAO.buscarPorCertame(certameId);
        const emUsoVagas = ofertas.some(o =>
            o.distribuicaoVagas &&
            o.distribuicaoVagas[id] > 0
        );

        if (emUsoVagas) {
            return {
                pode: false,
                motivo: 'Existem vagas reservadas para este perfil em programas deste certame.'
            };
        }

        const etapas = await EtapasDAO.buscarPorCertame(certameId);
        const emUsoEtapas = etapas.some(e => {
            if (!e.perfil) return false;
            if (Array.isArray(e.perfil)) return e.perfil.includes(nomePerfil);
            return e.perfil === nomePerfil;
        });

        if (emUsoEtapas) {
            return {
                pode: false,
                motivo: 'Existem etapas no cronograma vinculadas especificamente a este perfil.'
            };
        }

        return { pode: true };
    },

    async _validarInstituicaoUnica(dados, entidadeId) {
        if (!dados.sigla) return { valido: true };
        const existe = await InstituicoesDAO.buscarPorSigla(dados.sigla);
        if (existe) {
            const existeId = existe.id;
            if (existeId !== entidadeId && existeId !== dados.id) {
                return { valido: false, motivo: `Colisão de dados: Já existe uma instituição com a sigla ${dados.sigla}.` };
            }
        }
        return { valido: true };
    },

    async _validarProgramaUnico(dados, entidadeId) {
        if (!dados.especialidade) return { valido: true };

        // 1. Unicidade de Nome
        const existe = await ProgramasDAO.buscarPorEspecialidade(dados.especialidade);
        if (existe) {
            if (existe.id !== entidadeId && existe.id !== dados.id) {
                return { valido: false, motivo: `Colisão de dados: Já existe um programa com a especialidade ${dados.especialidade}.` };
            }
        }

        // 2. Detecção de Ciclo (Pré-requisitos)
        if (dados.preRequisitosIds && dados.preRequisitosIds.length > 0) {
            const todos = await ProgramasDAO.listarTodos();
            const temCiclo = verificarCiclo(dados.id, dados.preRequisitosIds, todos);
            if (temCiclo) {
                return { valido: false, motivo: 'Erro lógico: A adição deste pré-requisito criaria uma dependência circular.' };
            }
        }

        return { valido: true };
    },

    async _validarCertameUnico(dados, entidadeId) {
        // Unicidade:
        // 1. Unificado: Chave é (NOME + ANO + SEMESTRE)
        // 2. Individual: Chave é (INSTITUICAO + ANO + SEMESTRE)
        if (!dados.ano || !dados.semestre) return { valido: true };

        let duplicado = null;

        if (dados.isUnificado && dados.nome) {
            const certames = await CertamesDAO.listarPorNome(dados.nome);
            duplicado = certames.find(c =>
                c.ano == dados.ano &&
                c.semestre == dados.semestre &&
                c.id !== entidadeId &&
                c.id !== dados.id
            );
        } else {
            // Para certames individuais, usamos instituicaoId (ou o primeiro do array instituicoesIds)
            const instId = dados.instituicaoId || (dados.instituicoesIds && dados.instituicoesIds[0]);
            if (!instId) return { valido: true };

            const certames = await CertamesDAO.listarPorInstituicao(instId);
            duplicado = certames.find(c =>
                c.ano == dados.ano &&
                c.semestre == dados.semestre &&
                c.id !== entidadeId &&
                c.id !== dados.id
            );
        }

        if (duplicado) {
            const desc = dados.isUnificado ? `unificado "${dados.nome}"` : `para a instituição ${dados.instituicaoId || dados.instituicoesIds[0]}`;
            return { valido: false, motivo: `Colisão de dados: O certame ${desc} para ${dados.ano}.${dados.semestre} já existe.` };
        }
        return { valido: true };
    }
};
