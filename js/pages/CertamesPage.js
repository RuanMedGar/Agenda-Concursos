/**
 * INDEX - CertamesPage.js (>1500 lines)
 * -----------------------------------------
 * 1. Imports & Core: 1-37
 * 2. Lifecycle (Mount/Unmount): 39-211
 * 3. Rendering (List/Details): 213-591
 * 4. Event Binding: 593-836
 * 5. CRUD Certames (Modals/Actions): 838-1110
 * 6. CRUD Etapas (Modals/Actions): 1112-1459
 * 7. Programas Specifics: 1461-1649
 * 8. Validation/Filtering/Utils: 1650-1935
 * -----------------------------------------
 * @Avaliated: Necessita refatorar para modularizar CRUDs (Etapas/Certames) em serviços isolados.
 */

import { CertamesDAO } from '../db/daos/CertamesDAO.js';
import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { EtapasDAO } from '../db/daos/EtapasDAO.js';
import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { CertameProgramasDAO } from '../db/daos/CertameProgramasDAO.js';
import { PerfisDAO } from '../db/daos/PerfisDAO.js';
import { VotacoesDAO } from '../db/daos/VotacoesDAO.js';
import { VotacoesPage } from './VotacoesPage.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { FireproofService } from '../db/services/FireproofService.js';
import { EtapaTree } from '../components/EtapaTree.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';
import { StorageService } from '../db/services/StorageService.js';
import { formatarSemestre, formatarData, formatarDataHora, formatarCadeiaPreRequisito } from '../utils/formatters.js';
import { SearchableSelect } from '../components/SearchableSelect.js';
import { PageUtils } from '../utils/pageUtils.js';

// Novas extrações (Módulo 7.1)
import { CertameForm } from '../components/forms/CertameForm.js';
import { EtapaForm } from '../components/forms/EtapaForm.js';
import { VagasForm } from '../components/forms/VagasForm.js';
import { PerfilForm } from '../components/forms/PerfilForm.js';
import { CertameDetailView } from '../components/views/CertameDetailView.js';
import { CertameListView } from '../components/views/CertameListView.js';

export class CertamesPage {
    constructor() {
        this.certames = [];
        this.instituicoes = [];
        this.programas = [];
        this.filtros = { instituicaoSearch: '', programaSearch: '', ano: '', semestre: '', seguidosStatus: 'todos' };
        this.seguidos = new Set();
        this.selectedCertameId = null;
        this.mostrarConcluidas = false; // Manter por compatibilidade se necessário, mas usar filtrosCronograma
        this.filtrosCronograma = {
            ocultarExpiradas: false,
            ocultarConcluidas: false,
            ocultarNaoUteis: false
        };
        this.etapasConcluidasGlobal = new Set();
        this.votacoesRenderer = new VotacoesPage();

        // Maps para otimização de renderização (Bulk Fetch)
        this.instituicoesMap = new Map();
        this.programasMap = new Map();
        this.etapasPorCertame = new Map();
        this.ofertasPorCertame = new Map();
        this.totalVagasPorCertame = new Map();
        this.perfisPorCertame = new Map();
        this.datasCertames = new Map();

        this.renderLock = false;
        this.pendingRender = false;
    }

    async mount(container, params = {}) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center">Carregando...</div>';

        try {
            await this._carregarDados();

            // Se houver um ID nos parametros, abre direto o detalhe
            if (params.id) {
                this.selectedCertameId = params.id;
                await this.renderCertameDetails(params.id);
            } else {
                await this.render(this.container);
                this.bindEvents();
            }

            this.unsubscribe = FireproofService.subscribe(() => this.refresh());
        } catch (error) {
            this.container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro: ${error.message}</p></div>`;
        }
    }

    async _carregarDados() {
        const [votacoesPendentes, todasEtapas, todasOfertas, todasPerfis, certames, instituicoes, programas, listaSeguidos, concluidas] = await Promise.all([
            VotacaoService.listarPendentes(),
            FireproofService.query('type', { key: 'etapas' }),
            FireproofService.query('type', { key: 'rel_certame_programa' }),
            FireproofService.query('type', { key: 'perfis' }),
            CertamesDAO.listarTodos(),
            InstituicoesDAO.listarTodas(),
            ProgramasDAO.listarTodos(),
            StorageService.listarSeguidos(),
            StorageService.listarEtapasConcluidas()
        ]);

        this.votacoesPendentes = votacoesPendentes;
        this.certames = certames;
        this.instituicoes = instituicoes;
        this.programas = programas;
        this.seguidos = new Set(listaSeguidos);
        this.etapasConcluidasGlobal = new Set(concluidas);

        this.votacoesRenderer.certames = certames;
        this.votacoesRenderer.instituicoes = instituicoes;
        this.votacoesRenderer.programas = programas;

        this.todasEtapasFlat = todasEtapas.rows.map(r => {
            const doc = r.doc;
            if (!doc.id) doc.id = doc._id;
            return doc;
        });

        // Fallback para Etapas se o índice 'type' estiver vazio
        if (this.todasEtapasFlat.length === 0) {
            const all = await FireproofService.query('_id');
            this.todasEtapasFlat = all.rows.map(r => r.doc).filter(d => d.type === 'etapas');
            this.todasEtapasFlat.forEach(d => { if (!d.id) d.id = d._id; });
        }

        console.log(`[CertamesPage] Dados carregados: ${certames.length} certames, ${instituicoes.length} instituições, ${programas.length} programas`);

        // Indexação de Mapas para O(1)
        this.instituicoesMap.clear();
        this.instituicoes.forEach(i => this.instituicoesMap.set(i.id, i));

        this.programasMap.clear();
        this.programas.forEach(p => this.programasMap.set(p.id, p));

        const etapasAgrupadas = new Map();
        this.todasEtapasFlat.forEach(e => {
            if (!etapasAgrupadas.has(e.certameId)) etapasAgrupadas.set(e.certameId, []);
            etapasAgrupadas.get(e.certameId).push(e);
        });

        this.datasCertames.clear();
        for (const [certameId, lista] of etapasAgrupadas) {
            this.etapasPorCertame.set(certameId, this._montarArvoreLocal(lista));
            this.datasCertames.set(certameId, this._calcularDatasLocais(lista));
        }

        // Agrupa Perfis
        this.perfisPorCertame.clear();

        // Inicializa todos com Ampla Concorrência (Perfil Padrão)
        this.certames.forEach(c => {
            this.perfisPorCertame.set(c.id, [
                { id: 'ampla', nome: 'Ampla Concorrência', certameId: c.id, virtual: true }
            ]);
        });

        let perfisDocs = todasPerfis.rows.map(r => r.doc);
        if (perfisDocs.length === 0) {
            const all = await FireproofService.query('_id');
            perfisDocs = all.rows.map(r => r.doc).filter(d => d.type === 'perfis');
        }
        perfisDocs.forEach(p => {
            if (!p.id) p.id = p._id;
            if (!this.perfisPorCertame.has(p.certameId)) {
                this.perfisPorCertame.set(p.certameId, [{ id: 'ampla', nome: 'Ampla Concorrência', certameId: p.certameId, virtual: true }]);
            }
            this.perfisPorCertame.get(p.certameId).push(p);
        });

        // Processa Ofertas e Total de Vagas por Certame (In-Memory)
        this.ofertasPorCertame.clear();
        this.totalVagasPorCertame.clear();
        let ofertasDocs = todasOfertas.rows.map(r => r.doc);

        // Fallback para Ofertas se o índice 'type' estiver vazio
        if (ofertasDocs.length === 0) {
            const all = await FireproofService.query('_id');
            ofertasDocs = all.rows.map(r => r.doc).filter(d => d.type === 'rel_certame_programa');
        }

        ofertasDocs = ofertasDocs.map(d => {
            if (!d.id) d.id = d._id;
            return d;
        });

        ofertasDocs.forEach(o => {
            if (!this.ofertasPorCertame.has(o.certameId)) this.ofertasPorCertame.set(o.certameId, []);
            this.ofertasPorCertame.get(o.certameId).push(o);

            // Soma vagas (pode ser breakdown agora)
            let qtd = 0;
            if (o.distribuicaoVagas && typeof o.distribuicaoVagas === 'object') {
                qtd = Object.values(o.distribuicaoVagas).reduce((a, b) => a + Number(b), 0);
            } else {
                qtd = Number(o.vagas || 0);
            }
            this.totalVagasPorCertame.set(o.certameId, (this.totalVagasPorCertame.get(o.certameId) || 0) + qtd);
        });
    }

    /**
     * Auxiliar síncrono para montar árvore de etapas em memória.
     * @private
     */
    _montarArvoreLocal(etapas) {
        const mapa = new Map();
        const raizes = [];

        etapas.forEach(etapa => {
            mapa.set(etapa.id, { ...etapa, filhos: [] });
        });

        etapas.forEach(etapa => {
            const no = mapa.get(etapa.id);
            if (!etapa.etapaPaiId) {
                raizes.push(no);
            } else {
                const pai = mapa.get(etapa.etapaPaiId);
                if (pai) pai.filhos.push(no);
                else raizes.push(no); // Orfão vira raiz
            }
        });

        const ordenar = (no) => {
            no.filhos.sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
            no.filhos.forEach(ordenar);
        };

        raizes.sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
        raizes.forEach(ordenar);
        return raizes;
    }

    unmount() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        modal.close();
        PageUtils.setupFAB(false);
    }

    async refresh() {
        if (!this.container) return;
        try {
            await this._carregarDados();
            await this.render(this.container);
            this.bindEvents();
        } catch (e) {
            console.warn('Erro ao atualizar certames em background:', e);
        }
    }

    async render(container) {
        if (this.selectedCertameId) {
            await this.renderCertameDetails(this.selectedCertameId);
            return;
        }

        // Configura FAB para Lista de Certames
        PageUtils.setupFAB(true, () => this.abrirModalCriacaoCertame(), 'ph ph-plus', 'Novo Certame');

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1 class="page-title">📅 Lista de Certames</h1>
                    <p class="page-subtitle">Acompanhe editais, datas e especialidades disponíveis.</p>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn btn-outline" id="btn-import-batch" style="display: flex; align-items: center; gap: 0.25rem;">
                        <i class="ph ph-magic-wand"></i> Importar Lote (IA)
                    </button>
                    <button class="btn btn-primary" id="btn-novo-certame">+ Novo Certame</button>
                </div>
            </div>
            ${CertameListView.renderContainer(this.filtros)}
        `;

        await this.renderList();

        // Inicializa SearchableSelect para Instituição
        const searchContainer = document.getElementById('filter-instituicao-container');
        if (searchContainer) {
            new SearchableSelect(searchContainer, {
                name: 'filtro-instituicao-busca',
                placeholder: 'Todas as bancas...',
                options: this.instituicoes.map(i => ({ id: i.id, label: i.sigla || i.nome })),
                selectedIds: this.filtros.instituicaoSearch ? [this.filtros.instituicaoSearch] : [],
                multiple: false,
                onChange: (vals) => {
                    this.filtros.instituicaoSearch = vals[0] || '';
                    this.renderList();
                }
            });
        }
    }

    /**
     * Auxiliar síncrono para calcular datas de uma lista de etapas já filtrada.
     * @private
     */
    _calcularDatasLocais(etapas) {
        if (!etapas || !etapas.length) return { ultimo: null, proximo: null };

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        let ultimo = null;
        let proximo = null;

        etapas.forEach(e => {
            const horaUnica = e.dataHoraUnica || e.data_hora_unica || e.datahoraunica || e.hora_unica;
            const dtInicio = e.dataInicio || e.data_inicio;
            const dtFim = e.dataFim || e.data_fim;

            const datas = [dtInicio, dtFim, horaUnica]
                .filter(d => d)
                .map(d => new Date(d));

            datas.forEach(d => {
                const dt = new Date(d);
                dt.setHours(0, 0, 0, 0);

                if (dt <= hoje) {
                    if (!ultimo || dt > ultimo.data) {
                        ultimo = { data: dt, nome: e.nome };
                    }
                } else {
                    if (!proximo || dt < proximo.data) {
                        proximo = { data: dt, nome: e.nome };
                    }
                }
            });
        });

        return { ultimo, proximo };
    }

    _calcularDatas(certameId) {
        return this.datasCertames.get(certameId) || { ultimo: null, proximo: null };
    }

    async renderList() {
        const certamesFiltrados = this.filtrarESortearCertames();
        const container = document.getElementById('certames-list-container');
        if (!container) return;

        container.innerHTML = CertameListView.renderList(certamesFiltrados, {
            instituicoesMap: this.instituicoesMap,
            seguidos: this.seguidos,
            datasMap: this.datasCertames
        });

        this.bindListEvents();
    }

    filtrarESortearCertames() {
        const search = this.filtros.instituicaoSearch;
        const instPorId = this.instituicoes.find(i => i.id === search);

        let idsInstituicoesCompativeis = null;
        if (instPorId) {
            idsInstituicoesCompativeis = [instPorId.id];
        } else if (search.length >= 2) {
            idsInstituicoesCompativeis = this.instituicoes
                .filter(i => {
                    const termo = search.toLowerCase();
                    return (i.nome && i.nome.toLowerCase().includes(termo)) || (i.sigla && i.sigla.toLowerCase().includes(termo));
                })
                .map(i => i.id);
        }

        let filtrados = this.certames.filter(c => {
            if (idsInstituicoesCompativeis !== null && !idsInstituicoesCompativeis.includes(c.instituicaoId)) return false;

            if (this.filtros.programaSearch.length >= 2) {
                const ofertas = this.ofertasPorCertame.get(c.id) || [];
                const temPrograma = ofertas.some(o => {
                    const prog = this.programasMap.get(o.programaId);
                    return prog && prog.especialidade.toLowerCase().includes(this.filtros.programaSearch.toLowerCase());
                });
                if (!temPrograma) return false;
            }

            if (this.filtros.ano && c.ano != this.filtros.ano) return false;
            if (this.filtros.semestre && c.semestre != this.filtros.semestre) return false;

            if (this.filtros.seguidosStatus === 'seguidos' && !this.seguidos.has(c.id)) return false;
            if (this.filtros.seguidosStatus === 'nao-seguidos' && this.seguidos.has(c.id)) return false;

            return true;
        });

        // Ordenação: Favoritos primeiro, depois por Ano/Semestre (mais recente)
        return filtrados.sort((a, b) => {
            const aSeg = this.seguidos.has(a.id) ? 0 : 1;
            const bSeg = this.seguidos.has(b.id) ? 0 : 1;
            if (aSeg !== bSeg) return aSeg - bSeg;

            if (a.ano !== b.ano) return b.ano - a.ano;
            return b.semestre - a.semestre;
        });
    }

    async renderCertameDetails(id) {
        const certame = this.certames.find(c => c.id === id);
        if (!certame) {
            this.selectedCertameId = null;
            this.render(this.container);
            return;
        }

        // Configura FAB para Detalhes (Nova Etapa)
        PageUtils.setupFAB(true, () => this.abrirModalCriacaoEtapa(id), 'ph ph-calendar-plus', 'Nova Etapa');

        const inst = this.instituicoesMap.get(certame.instituicaoId);
        const etapas = this.etapasPorCertame.get(certame.id) || [];
        const ofertas = this.ofertasPorCertame.get(certame.id) || [];
        const perfis = this.perfisPorCertame.get(certame.id) || [];
        const etapasTree = this.etapasPorCertame.get(certame.id) || [];
        const etapasFlat = this.todasEtapasFlat.filter(e => e.certameId === certame.id);
        const totalVagas = this.totalVagasPorCertame.get(certame.id) || 0;
        const isSeguindo = this.seguidos.has(certame.id);

        // Prepara perfis para renderizacao sync da configuracao
        this._perfisAtuais = await StorageService.listarPerfisUsuario(certame.id);
        this._vagaAtiva = await StorageService.buscarVagaUsuario(certame.id);

        this.container.innerHTML = CertameDetailView.render({
            certame,
            inst,
            etapas: etapasTree,
            ofertas,
            perfis,
            totalVagas,
            isSeguindo,
            perfisUsuario: this._perfisAtuais,
            vagaAtiva: this._vagaAtiva,
            programas: this.programas,
            votacoesHtml: this.renderVotacoesRelacionadas(certame.id),
            filtrosCronograma: this.filtrosCronograma,
            etapasConcluidasGlobal: this.etapasConcluidasGlobal,
            etapasFiltradas: EtapaTree.filter(etapasTree, {
                ...this.filtrosCronograma,
                perfisUsuario: this._perfisAtuais,
                etapasConcluidas: this.etapasConcluidasGlobal
            }),
            callbacks: {
                onEditEtapa: (etapaId) => EtapaForm.openEdit(certame.id, etapasFlat.find(e => e.id === etapaId), perfis, etapasFlat),
                onDeleteEtapa: (etapaId) => EtapaForm.proposeDelete(certame.id, etapaId),
                onAddSubetapa: (etapaId) => EtapaForm.openCreate(certame.id, etapaId, perfis, etapasFlat)
            }
        });

        this.bindDetailEvents(certame.id);
    }

    bindEvents() {
        document.getElementById('btn-novo-certame')?.addEventListener('click', () => this.abrirModalCriacaoCertame());
        document.getElementById('btn-import-batch')?.addEventListener('click', () => {
            window.location.hash = '#/import-batch';
        });

        let debounceTimer;
        const updateFilters = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
                this.filtros.instituicaoSearch = document.getElementById('filtro-instituicao-busca')?.value || '';
                this.filtros.programaSearch = document.getElementById('filtro-programa-busca')?.value || '';
                this.filtros.ano = document.getElementById('filtro-ano')?.value || '';
                this.filtros.semestre = document.getElementById('filtro-semestre')?.value || '';
                this.filtros.seguidosStatus = document.getElementById('filtro-seguidos')?.value || 'todos';
                await this.renderList();
            }, 150);
        };

        ['filtro-instituicao-busca', 'filtro-programa-busca', 'filtro-ano', 'filtro-semestre', 'filtro-seguidos'].forEach(id => {
            document.getElementById(id)?.addEventListener('input', updateFilters);
            document.getElementById(id)?.addEventListener('change', updateFilters);
        });

        this.bindListEvents(); // Update to new list events
    }

    bindListEvents() {
        // Toggle Estrela na lista
        document.querySelectorAll('.btn-star').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (this.seguidos.has(id)) {
                    await StorageService.deixarDeSeguirCertame(id);
                    this.seguidos.delete(id);
                } else {
                    await StorageService.seguirCertame(id);
                    this.seguidos.add(id);
                }
                this.renderList();
            });
        });

        // Click na linha para abrir detalhamento
        document.querySelectorAll('.clickable-row').forEach(row => {
            row.addEventListener('click', () => {
                window.location.hash = `#/certames?id=${row.dataset.id}`;
            });
        });

        // Ações de Editar/Excluir via kebab na tabela
        document.querySelectorAll('.btn-editar-certame').forEach(btn => {
            btn.addEventListener('click', () => this.abrirModalEdicaoCertame(btn.dataset.id));
        });

        document.querySelectorAll('.btn-excluir-certame').forEach(btn => {
            btn.addEventListener('click', () => this.proporExclusaoCertame(btn.dataset.id));
        });

        PageUtils.bindKebabEvents();
    }

    bindDetailEvents(certameId) {
        document.getElementById('btn-detail-nova-etapa')?.addEventListener('click', () => this.abrirModalCriacaoEtapa(certameId));
        document.getElementById('btn-detail-ofertar')?.addEventListener('click', () => this.abrirModalOfertarPrograma(certameId));
        document.querySelector('.btn-editar-certame-detail')?.addEventListener('click', () => this.abrirModalEdicaoCertame(certameId));
        document.querySelector('.btn-excluir-certame-detail')?.addEventListener('click', () => this.proporExclusaoCertame(certameId));

        // Filtros do cronograma
        const toggleFilter = (filterKey) => {
            this.filtrosCronograma[filterKey] = !this.filtrosCronograma[filterKey];
            this.renderCertameDetails(certameId);
        };
        document.getElementById('btn-filter-expiradas')?.addEventListener('click', () => toggleFilter('ocultarExpiradas'));
        document.getElementById('btn-filter-concluidas')?.addEventListener('click', () => toggleFilter('ocultarConcluidas'));
        document.getElementById('btn-filter-perfil')?.addEventListener('click', () => toggleFilter('ocultarNaoUteis'));

        // Seleção de vaga inscrita
        const saveVagaAction = async () => {
            const programaId = document.getElementById('select-vaga-usuario')?.value;
            const perfilId = document.getElementById('select-vaga-usuario-perfil')?.value;
            try {
                const vaga = programaId ? { programaId, perfilId } : null;
                await StorageService.salvarVagaUsuario(certameId, vaga);
                this._vagaAtiva = vaga;
                Toast.success('Informação salva localmente (privado).');
            } catch (error) {
                Toast.error('Erro ao salvar opção.');
                console.error(error);
            }
        };
        document.getElementById('select-vaga-usuario')?.addEventListener('change', saveVagaAction);
        document.getElementById('select-vaga-usuario-perfil')?.addEventListener('change', saveVagaAction);

        // Configuração Local do Perfil
        document.querySelectorAll('.profile-checkbox').forEach(cb => {
            cb.addEventListener('change', async () => {
                const perfisSelecionados = Array.from(document.querySelectorAll('.profile-checkbox:checked')).map(c => c.value);
                await StorageService.salvarPerfisUsuario(certameId, perfisSelecionados);
                this.renderCertameDetails(certameId);
            });
        });

        // Estrela detalhe
        document.querySelector('.btn-star')?.addEventListener('click', async () => {
            if (this.seguidos.has(certameId)) {
                await StorageService.deixarDeSeguirCertame(certameId);
                this.seguidos.delete(certameId);
            } else {
                await StorageService.seguirCertame(certameId);
                this.seguidos.add(certameId);
            }
            this.renderCertameDetails(certameId);
        });

        // Compartilhar certame
        document.querySelector('.btn-share-certame')?.addEventListener('click', (e) => {
            e.stopPropagation();
            PageUtils.copyCertameLink(certameId, e.currentTarget);
        });

        // Eventos de Perfis e Ofertas
        document.getElementById('btn-detail-novo-perfil')?.addEventListener('click', () => this.abrirModalCriarPerfil(certameId));
        document.querySelectorAll('.btn-remover-perfil').forEach(btn => btn.addEventListener('click', () => this.proporExclusaoPerfil(certameId, btn.dataset.id)));
        document.querySelectorAll('.btn-editar-perfil').forEach(btn => btn.addEventListener('click', () => this.abrirModalEditarPerfil(certameId, btn.dataset.id)));
        document.querySelectorAll('.btn-editar-oferta').forEach(btn => btn.addEventListener('click', () => this.abrirModalEditarOferta(btn.dataset.ofertaId)));
        document.querySelectorAll('.btn-remover-oferta').forEach(btn => btn.addEventListener('click', () => this.proporExclusaoOferta(btn.dataset.ofertaId)));

        // Arvore de etapas (Cronograma)
        const treeContainer = document.querySelector('.etapa-tree-container');
        if (treeContainer) {
            const tree = new EtapaTree(
                (etapaId) => this.abrirModalEdicaoEtapa(certameId, etapaId),
                (etapaId) => this.proporExclusaoEtapa(certameId, etapaId),
                (etapaId) => this.abrirModalCriacaoEtapa(certameId, etapaId),
                this.etapasConcluidasGlobal
            );
            tree.bindEvents(treeContainer);
        }

        // Botoes de voto nas propostas integradas
        document.querySelectorAll('.btn-votar-sim, .btn-votar-nao').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.card');
                const votacaoId = card.dataset.id;
                const voto = btn.dataset.voto;
                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.votar(votacaoId, usuarioId, voto);
                    Toast.success(`Voto por "${voto.toUpperCase()}" computado com sucesso!`);
                    await this._carregarDados();
                    this.renderCertameDetails(certameId);
                } catch (error) {
                    Toast.error(error.message);
                }
            });
        });

        PageUtils.bindKebabEvents();
    }

    async abrirModalCriacaoCertame() {
        CertameForm.openCreate(this.instituicoes);
    }

    async abrirModalEdicaoCertame(id) {
        const certame = this.certames.find(c => c.id === id);
        if (certame) {
            CertameForm.openEdit(certame, this.instituicoes);
        }
    }


    async proporExclusaoCertame(id) {
        const justificativa = await modal.confirmJustification(
            'Excluir Certame',
            'Você está propondo a exclusão definitiva deste certame. Esta ação requer aprovação da rede.'
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certames', 'deletar', null, id, usuarioId, justificativa.trim());
            Toast.success('Proposta de exclusão enviada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalCriacaoEtapa(certameId, etapaPaiId = null) {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const etapas = this.etapasPorCertame.get(certameId) || [];
        EtapaForm.openCreate(certameId, etapaPaiId, perfis, etapas);
    }

    async abrirModalEdicaoEtapa(certameId, etapaId) {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const etapas = this.etapasPorCertame.get(certameId) || [];
        const etapa = etapas.find(e => e.id === etapaId);
        if (etapa) {
            EtapaForm.openEdit(certameId, etapa, perfis, etapas);
        }
    }

    async proporExclusaoEtapa(certameId, etapaId) {
        EtapaForm.proposeDelete(certameId, etapaId);
    }

    async abrirModalOfertarPrograma(certameId) {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        VagasForm.openCreate(certameId, perfis, this.programas);
    }

    async abrirModalEditarOferta(ofertaId) {
        const oferta = await CertameProgramasDAO.buscarPorId(ofertaId);
        if (!oferta) return;
        const perfis = this.perfisPorCertame.get(oferta.certameId) || [];
        VagasForm.openEdit(ofertaId, perfis);
    }

    async proporExclusaoOferta(ofertaId) {
        VagasForm.proposeDelete(ofertaId);
    }

    /**
     * Auxiliares de Perfil e Vagas vinculadas agora são tratados pelo CertameDetailView.
     */

    abrirModalCriarPerfil(certameId) {
        PerfilForm.openCreate(certameId);
    }

    async abrirModalEditarPerfil(certameId, perfilId) {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const perfil = perfis.find(p => p.id === perfilId);
        if (!perfil) return;
        PerfilForm.openEdit(certameId, perfil);
    }

    async proporExclusaoPerfil(certameId, perfilId) {
        PerfilForm.proposeDelete(perfilId);
    }


    formatarMoeda(valor) {
        if (valor === null || valor === undefined || isNaN(valor)) return '—';
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    /**
     * Renderiza o secao de propostas de mudanca vinculadas a este certame.
     * @param {string} certameId 
     * @returns {string} Fragmento HTML
     */
    renderVotacoesRelacionadas(certameId) {
        if (!this.votacoesPendentes) return '';

        const relacionadas = this.votacoesPendentes.filter(v =>
            this.votacoesRenderer._getCertameIdRelacionado(v) === certameId
        );

        if (relacionadas.length === 0) return '';

        return `
            <div class="votacoes-relacionadas-section" >
                <div class="section-title flex items-center gap-2 mb-4">
                    <span class="text-xl">🗳️</span>
                    <div>
                        <h2 class="text-lg font-bold">Propostas de Mudança</h2>
                        <p class="text-xs text-muted">Ajustes sugeridos para este certame.</p>
                    </div>
                </div>
                <div class="space-y-4">
                    ${relacionadas.map(v => this.votacoesRenderer.renderVotacaoCard(v)).join('')}
                </div>
            </div>
            `;
    }


}

