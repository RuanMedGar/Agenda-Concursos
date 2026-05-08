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
import { EtapaTree } from '../components/features/EtapaTree.js';
import { VotacaoCard } from '../components/features/VotacaoCard.js';
import { modal } from '../components/ui/Modal.js';
import { Toast } from '../components/ui/Toast.js';
import { StorageService } from '../db/services/StorageService.js';
import { formatarSemestre, formatarData, formatarDataHora, formatarCadeiaPreRequisito } from '../utils/formatters.js';
import { SearchableSelect } from '../components/ui/SearchableSelect.js';
import { PageUtils } from '../utils/pageUtils.js';

// Novas extrações (Módulo 7.1)
import { CertameForm } from '../components/features/forms/CertameForm.js';
import { EtapaForm } from '../components/features/forms/EtapaForm.js';
import { VagasForm } from '../components/features/forms/VagasForm.js';
import { PerfilForm } from '../components/features/forms/PerfilForm.js';
import { CertameDetailView } from '../components/features/views/CertameDetailView.js';
import { CertameListView } from '../components/features/views/CertameListView.js';
import { UIStates } from '../utils/uiStates.js';

export class CertamesPage {
    constructor() {
        this.certames = [];
        this.instituicoes = [];
        this.programas = [];
        this.filtros = { nome: '', instituicaoSearch: [], programaSearch: [], ano: '', semestre: '', seguidosStatus: 'todos' };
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
        this._isSyncing = false;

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

        // Estado de interface para o detalhamento
        this.uiDetails = {
            processInfoCollapsed: false,
            votacoesCollapsed: false,
            cronogramaCollapsed: false,
            perfisCollapsed: false,
            vagasCollapsed: false
        };
    }

    async mount(container, params = {}) {
        this.container = container;
        
        // Processa possiveis parametros de redirecionamento (cross-navigation) IMEDIATAMENTE
        if (params.instituicao) {
            this.filtros.instituicaoSearch = [params.instituicao];
        }
        if (params.programa) {
            this.filtros.programaSearch = [params.programa];
        }

        // Renderiza estrutura Shell (Skeletons no renderContainer)
        await this.render(this.container);

        try {
            await this._carregarDados();

            this.renderFilters(); // Inicializa os filtros com dados reais carregados
            
            // Se houver um ID nos parametros, abre direto o detalhe
            if (params.id) {
                this.selectedCertameId = params.id;
                await this.renderCertameDetails(params.id);
            } else {
                await this.renderList();
                this.bindEvents();
            }

            this.unsubscribe = FireproofService.subscribe((updates) => {
                const types = ['certames', 'etapas', 'rel_certame_programa', 'perfis', 'instituicoes', 'programas', 'votacoes'];
                if (!updates || updates.some(d => types.includes(d.type))) {
                    this.refresh();
                }
            });

            // Listeners de Sync P2P
            this._onSyncStart = () => {
                this._isSyncing = true;
                const title = this.container?.querySelector('.page-title');
                if (title && !title.querySelector('.sync-spinner')) {
                    title.insertAdjacentHTML('beforeend', ' <i class="ph ph-circle-notch animate-spin sync-spinner" style="font-size: 0.8em; opacity: 0.5; margin-left: 8px;"></i>');
                }
            };
            this._onSyncEnd = () => {
                this._isSyncing = false;
                this.container?.querySelector('.sync-spinner')?.remove();
            };
            window.addEventListener('sync-started', this._onSyncStart);
            window.addEventListener('sync-finished', this._onSyncEnd);

        } catch (error) {
            console.error(error);
            this.container.innerHTML = UIStates.emptyState({
                title: 'Erro ao carregar',
                message: error.message,
                icon: 'ph ph-warning-octagon'
            });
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
            this.etapasPorCertame.set(certameId, PageUtils.montarArvoreEtapas(lista));
            this.datasCertames.set(certameId, PageUtils.calcularDatasCronograma(lista));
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



    unmount() {
        if (this.unsubscribe) this.unsubscribe();
        window.removeEventListener('sync-started', this._onSyncStart);
        window.removeEventListener('sync-finished', this._onSyncEnd);
        this.votacoesRenderer.pararTimers();
    }

    async refresh() {
        if (!this.container) return;
        try {
            await this._carregarDados();
            await this.renderList();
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
                    <h1 class="page-title font-heading flex items-center gap-3">
                        🏠 Lista de Certames
                    </h1>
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

        PageUtils.bindFilterEvents(container);

        // Se já tivermos dados (ex: refresh ou carregamento já concluído)
        if (this.instituicoes.length > 0 || this.programas.length > 0) {
            this.renderFilters();
        }

        await this.renderList();
    }

    /**
     * Inicializa os componentes de filtro que dependem de dados carregados (SearchableSelect).
     */
    renderFilters() {
        // Inicializa SearchableSelect para Instituição
        const searchContainer = document.getElementById('filter-instituicao-container');
        if (searchContainer) {
            new SearchableSelect(searchContainer, {
                name: 'filtro-instituicao-busca',
                placeholder: 'Buscar instituições...',
                options: this.instituicoes.map(i => ({ id: i.id, label: i.sigla || i.nome })),
                selectedIds: this.filtros.instituicaoSearch || [],
                multiple: true,
                emptyMessage: "Nenhuma instituição encontrada na busca.",
                chipsContainerId: 'chips-instituicao',
                onChange: (vals) => {
                    this.filtros.instituicaoSearch = vals;
                    this.renderList();
                }
            });
        }

        // Inicializa SearchableSelect para Programas/Especialidade
        const progContainer = document.getElementById('filter-programa-container');
        if (progContainer) {
            new SearchableSelect(progContainer, {
                name: 'filtro-programa-busca',
                placeholder: 'Buscar programas...',
                options: this.programas.map(p => ({ id: p.id, label: p.especialidade })),
                selectedIds: this.filtros.programaSearch || [],
                multiple: true,
                emptyMessage: "Nenhum programa correspondente encontrado.",
                chipsContainerId: 'chips-programa',
                onChange: (vals) => {
                    this.filtros.programaSearch = vals;
                    this.renderList();
                }
            });
        }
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
            datasMap: this.datasCertames,
            isSyncing: this._isSyncing
        });

        this.bindListEvents();
    }

    filtrarESortearCertames() {
        let filtrados = this.certames.filter(c => {
            // 1. Busca por nome do certame ou da instituição principal (texto livre)
            if (this.filtros.nome) {
                const termo = this.filtros.nome.toLowerCase();
                const matchNome = (c.nome || '').toLowerCase().includes(termo);
                
                // Também busca pelo nome/sigla da instituição principal se não houver nome específico ou se o termo casar
                const inst = this.instituicoesMap.get(c.instituicaoId);
                const matchInst = (inst?.nome || '').toLowerCase().includes(termo) || (inst?.sigla || '').toLowerCase().includes(termo);
                
                if (!matchNome && !matchInst) return false;
            }

            // 2. Filtro por Instituições Vinculadas (Multi-select)
            if (this.filtros.instituicaoSearch.length > 0) {
                const matchMain = this.filtros.instituicaoSearch.includes(c.instituicaoId);
                const matchParticipantes = c.instituicoesIds?.some(id => this.filtros.instituicaoSearch.includes(id));
                if (!matchMain && !matchParticipantes) return false;
            }

            if (this.filtros.programaSearch.length > 0) {
                const ofertas = this.ofertasPorCertame.get(c.id) || [];
                const temPrograma = ofertas.some(o => this.filtros.programaSearch.includes(o.programaId));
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
            votacoesHtml: this.renderVotacoesRelacionadas(certame.id, this.uiDetails.votacoesCollapsed),
            filtrosCronograma: this.filtrosCronograma,
            uiDetails: this.uiDetails,
            etapasConcluidasGlobal: this.etapasConcluidasGlobal,
            instituicoesMap: this.instituicoesMap,
            etapasFiltradas: EtapaTree.filter(etapasTree, {
                ...this.filtrosCronograma,
                perfisUsuario: this._perfisAtuais,
                etapasConcluidas: this.etapasConcluidasGlobal
            }),
            callbacks: {
                onEditEtapa: (etapaId) => EtapaForm.openEdit(certame, etapasFlat.find(e => e.id === etapaId), perfis, etapasFlat, this.instituicoes),
                onDeleteEtapa: (etapaId) => EtapaForm.proposeDelete(certame.id, etapaId),
                onAddSubetapa: (etapaId) => EtapaForm.openCreate(certame, etapaId, perfis, etapasFlat, this.instituicoes)
            }
        });

        this.bindDetailEvents(certame.id);
        this.votacoesRenderer.iniciarTimers();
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
                this.filtros.nome = document.getElementById('filtro-nome')?.value || '';
                this.filtros.ano = document.getElementById('filtro-ano')?.value || '';
                this.filtros.semestre = document.getElementById('filtro-semestre')?.value || '';
                await this.renderList();
            }, 150);
        };

        ['filtro-nome', 'filtro-ano', 'filtro-semestre'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', updateFilters);
                el.addEventListener('change', updateFilters);
            }
        });

        const starBtn = document.getElementById('filtro-status-star');
        if (starBtn) {
            starBtn.addEventListener('click', (e) => {
                e.preventDefault();
                starBtn.classList.toggle('active');
                const icon = starBtn.querySelector('i');
                if (starBtn.classList.contains('active')) {
                    this.filtros.seguidosStatus = 'seguidos';
                    icon.className = 'ph-fill ph-star';
                } else {
                    this.filtros.seguidosStatus = 'todos';
                    icon.className = 'ph ph-star';
                }
                updateFilters();
            });
        }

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

        // Botoes de voto nas propostas integradas (Reutilizando logica centralizada)
        this.votacoesRenderer.bindVotacaoCardEvents(this.container, async () => {
            await this._carregarDados();
            this.renderCertameDetails(certameId);
        });

        // Toggles de colapso
        document.getElementById('btn-toggle-process-info')?.addEventListener('click', () => {
            this.uiDetails.processInfoCollapsed = !this.uiDetails.processInfoCollapsed;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-toggle-votacoes')?.addEventListener('click', () => {
            this.uiDetails.votacoesCollapsed = !this.uiDetails.votacoesCollapsed;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-toggle-cronograma')?.addEventListener('click', () => {
            this.uiDetails.cronogramaCollapsed = !this.uiDetails.cronogramaCollapsed;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-toggle-perfis')?.addEventListener('click', () => {
            this.uiDetails.perfisCollapsed = !this.uiDetails.perfisCollapsed;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-toggle-vagas')?.addEventListener('click', () => {
            this.uiDetails.vagasCollapsed = !this.uiDetails.vagasCollapsed;
            this.renderCertameDetails(certameId);
        });

        // Novos eventos de Vínculo de Hospital (Modelo 1:N)
        document.getElementById('btn-vincular-hospital')?.addEventListener('click', () => this.abrirModalVinculoHospital(certameId));
        document.querySelectorAll('.btn-remover-vinculo-hospital').forEach(btn => {
            btn.addEventListener('click', () => this.removerVinculoHospital(certameId, btn.dataset.id));
        });

        document.getElementById('btn-toggle-hospitais')?.addEventListener('click', () => {
            this.uiDetails.hospitaisCollapsed = !this.uiDetails.hospitaisCollapsed;
            this.renderCertameDetails(certameId);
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
        const certame = this.certames.find(c => c.id === certameId);
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const etapasDoCertame = this.todasEtapasFlat.filter(e => e.certameId === certameId);
        EtapaForm.openCreate(certame, etapaPaiId, perfis, etapasDoCertame, this.instituicoes);
    }

    async abrirModalEdicaoEtapa(certameId, etapaId) {
        const certame = this.certames.find(c => c.id === certameId);
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const etapasDoCertame = this.todasEtapasFlat.filter(e => e.certameId === certameId);
        const etapa = etapasDoCertame.find(e => (e.id === etapaId || e._id === etapaId));
        
        if (etapa) {
            EtapaForm.openEdit(certame, etapa, perfis, etapasDoCertame, this.instituicoes);
        } else {
            console.warn(`[CertamesPage] Etapa ${etapaId} não encontrada para edição.`);
        }
    }

    async proporExclusaoEtapa(certameId, etapaId) {
        EtapaForm.proposeDelete(certameId, etapaId);
    }

    async abrirModalOfertarPrograma(certameId) {
        const certame = this.certames.find(c => c.id === certameId);
        const perfis = this.perfisPorCertame.get(certameId) || [];
        VagasForm.openCreate(certame, perfis, this.programas, this.instituicoes);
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
     * @param {boolean} collapsed
     * @returns {string} Fragmento HTML
     */
    renderVotacoesRelacionadas(certameId, collapsed = false) {
        if (!this.votacoesPendentes) return '';

        const relacionadas = this.votacoesPendentes.filter(v =>
            this.votacoesRenderer._getCertameIdRelacionado(v) === certameId
        );

        if (relacionadas.length === 0) return '';

        return `
            <div class="card votacoes-relacionadas-section" >
                <div class="card-header flex items-center justify-between gap-2">
                    <div class="flex items-center gap-3">
                        <span class="text-2xl">🗳️</span>
                        <div>
                            <h3 class="card-title m-0 text-lg font-bold">Propostas de Mudança</h3>
                            <p class="text-xs text-muted m-0">Ajustes sugeridos para este certame.</p>
                        </div>
                    </div>
                    <button id="btn-toggle-votacoes" class="btn btn-icon btn-sm btn-outline" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${collapsed ? 'Expandir' : 'Colapsar'}">
                        <i class="ph ph-caret-${collapsed ? 'down' : 'up'}"></i>
                    </button>
                </div>
                ${collapsed ? '' : `
                    <div class="p-4 space-y-4">
                        ${relacionadas.map(v => new VotacaoCard(this.votacoesRenderer).render(v)).join('')}
                    </div>
                `}
            </div>
            `;
    }


    async abrirModalVinculoHospital(certameId) {
        try {
            const { SearchableSelect } = await import('../components/ui/SearchableSelect.js');
            const { modal } = await import('../components/ui/Modal.js');
            const { Toast } = await import('../components/ui/Toast.js');
            const { CertamesDAO } = await import('../db/daos/CertamesDAO.js');
            
            const certame = await CertamesDAO.buscarPorId(certameId);
            if (!certame) throw new Error('Certame não encontrado');

            const vinculados = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
            const disponiveis = this.instituicoes.filter(i => !vinculados.includes(i.id));
            
            const body = `
                <div class="p-2">
                    <p class="text-xs text-muted mb-4">Selecione os hospitais que participam deste processo seletivo.</p>
                    <div id="modal-select-hospital-container" style="min-height: 200px;"></div>
                </div>
            `;

            const footer = `
                <button class="btn btn-secondary" id="btn-vincular-cancelar">Cancelar</button>
                <button class="btn btn-primary" id="btn-vincular-confirmar">Confirmar Vínculo</button>
            `;

            modal.open('Vincular Hospitais', body, footer);

            const searchContainer = document.getElementById('modal-select-hospital-container');
            const select = new SearchableSelect(searchContainer, {
                options: disponiveis.map(i => ({
                    id: i.id,
                    label: `${i.sigla} - ${i.nome}`
                })),
                placeholder: 'Pesquisar hospital...',
                multiple: true
            });

            document.getElementById('btn-vincular-cancelar')?.addEventListener('click', () => modal.close());
            document.getElementById('btn-vincular-confirmar')?.addEventListener('click', async () => {
                const selecionados = select.getValue();
                if (selecionados.length === 0) {
                    Toast.warning('Selecione ao menos um hospital.');
                    return;
                }
                
                const novosIds = [...vinculados, ...selecionados];
                await CertamesDAO.atualizar(certameId, { 
                    instituicoesIds: novosIds,
                    isUnificado: novosIds.length > 1 || certame.isUnificado 
                });
                
                Toast.success(`${selecionados.length} hospital(is) vinculado(s)!`);
                modal.close();
                await this._carregarDados();
                this.renderCertameDetails(certameId);
            });

        } catch (error) {
            console.error('[CertamesPage] Erro ao abrir modal:', error);
            const { Toast } = await import('../components/ui/Toast.js');
            Toast.error('Não foi possível abrir o modal de vínculo.');
        }
    }

    async removerVinculoHospital(certameId, instId) {
        const { CertamesDAO } = await import('../db/daos/CertamesDAO.js');
        const { Toast } = await import('../components/ui/Toast.js');
        
        const certame = await CertamesDAO.buscarPorId(certameId);
        const vinculados = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
        
        if (vinculados.length <= 1) {
            Toast.error('Um certame deve ter pelo menos uma instituição vinculada.');
            return;
        }
        
        if (!confirm('Deseja realmente remover o vínculo deste hospital?')) return;

        const novosIds = vinculados.filter(id => id !== instId);
        await CertamesDAO.atualizar(certameId, { 
            instituicoesIds: novosIds,
            isUnificado: novosIds.length > 1
        });
        
        Toast.success('Vínculo removido.');
        await this._carregarDados();
        this.renderCertameDetails(certameId);
    }
}

