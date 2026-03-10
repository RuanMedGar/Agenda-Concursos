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
        // Limpa FAB ao sair
        window.dispatchEvent(new CustomEvent('update-fab', { detail: { show: false } }));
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
        window.dispatchEvent(new CustomEvent('update-fab', {
            detail: {
                show: true,
                action: () => this.abrirModalCriacaoCertame(),
                icon: 'ph ph-plus',
                title: 'Novo Certame'
            }
        }));

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">📅 Lista de Certames</h1>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                    <button class="btn btn-outline" id="btn-import-batch" style="display: flex; align-items: center; gap: 0.25rem;">
                        <i class="ph ph-magic-wand"></i> Importar Lote (IA)
                    </button>
                    <button class="btn btn-primary" id="btn-novo-certame">+ Novo Certame</button>
                </div>
            </div>
            
            <div class="filters">
                <div class="filter-group">
                    <label class="filter-label">Instituição (Busca)</label>
                    <input type="text" class="filter-input" id="filtro-instituicao-busca" placeholder="Filtrar por nome ou sigla..." value="${this.escapeHtml(this.filtros.instituicaoSearch)}">
                </div>
                <div class="filter-group">
                    <label class="filter-label">Ano</label>
                    <input type="number" class="filter-input" id="filtro-ano" placeholder="Ex: ${new Date().getFullYear()}" value="${this.filtros.ano}" min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}">
                </div>
                <div class="filter-group">
                    <label class="filter-label">Semestre</label>
                    <select class="form-select" id="filtro-semestre">
                        <option value="">Todos</option>
                        <option value="1" ${this.filtros.semestre === '1' ? 'selected' : ''}>1º Semestre</option>
                        <option value="2" ${this.filtros.semestre === '2' ? 'selected' : ''}>2º Semestre</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label class="filter-label">Especialidade (Busca)</label>
                    <input type="text" class="filter-input" id="filtro-programa-busca" placeholder="Filtrar por programa..." value="${this.escapeHtml(this.filtros.programaSearch)}">
                </div>
                <div class="filter-group">
                    <label class="filter-label">Seguindo</label>
                    <select class="form-select" id="filtro-seguidos">
                        <option value="todos" ${this.filtros.seguidosStatus === 'todos' ? 'selected' : ''}>Todos</option>
                        <option value="seguidos" ${this.filtros.seguidosStatus === 'seguidos' ? 'selected' : ''}>⭐ Seguidos</option>
                        <option value="nao-seguidos" ${this.filtros.seguidosStatus === 'nao-seguidos' ? 'selected' : ''}>Não Seguidos</option>
                    </select>
                </div>
            </div>

            <div id="certames-list-container">
                <div class="text-center p-10">
                    <p class="text-muted italic">Carregando lista de certames...</p>
                </div>
            </div>
        `;

        await this.renderList();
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

        if (certamesFiltrados.length === 0) {
            const container = document.getElementById('certames-list-container');
            if (container) container.innerHTML = '<div class="text-center p-10"><div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-title">Nenhum certame encontrado</div></div></div>';
            return;
        }

        const desktopHtml = `
            <div class="table-container desktop-only">
                <div class="table-responsive">
                    <table class="table" id="certames-table">
                        <thead>
                            <tr>
                                <th>Certame</th>
                                <th>Instituição</th>
                                <th>Último Evento</th>
                                <th>Próximo Evento</th>
                                <th style="text-align: right; width: 140px;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="certames-tbody">
                            ${certamesFiltrados.map(c => {
            const inst = this.instituicoesMap.get(c.instituicaoId);
            const isSeguindo = this.seguidos.has(c.id);
            const { ultimo, proximo } = this._calcularDatas(c.id);
            return `
                                    <tr class="clickable-row" data-id="${c.id}">
                                        <td>
                                            <div class="certame-nome-cell" style="display: flex; align-items: center; gap: 0.5rem; font-weight: 600;">
                                                <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                                                    ${isSeguindo ? '★' : '☆'}
                                                </button>
                                                <span>${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span class="text-muted" style="font-size: 0.9rem;">${inst ? this.escapeHtml(inst.nome) : 'Desconhecida'}</span>
                                        </td>
                                        <td>
                                            ${ultimo ? `
                                                <div class="text-xs font-semibold">${this.escapeHtml(ultimo.nome)}</div>
                                                <div class="text-muted" style="font-size: 0.75rem;">${formatarData(ultimo.data.toISOString())}</div>
                                            ` : '<span class="text-muted">—</span>'}
                                        </td>
                                        <td>
                                            ${proximo ? `
                                                <div class="text-xs font-semibold text-primary">${this.escapeHtml(proximo.nome)}</div>
                                                <div class="text-muted" style="font-size: 0.75rem;">${formatarData(proximo.data.toISOString())}</div>
                                            ` : '<span class="text-muted">—</span>'}
                                        </td>
                                        <td style="text-align: right;" onclick="event.stopPropagation()">
                                            <div class="kebab-menu">
                                                <button class="kebab-trigger">⋮</button>
                                                <div class="kebab-content horizontal">
                                                    <button class="kebab-item btn-editar-certame" data-id="${c.id}" title="Editar">✏️</button>
                                                    <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}" title="Excluir">🗑️</button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                `;
        }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        const mobileHtml = `
            <div class="mobile-cards-container mobile-only">
                ${certamesFiltrados.map(c => {
            const inst = this.instituicoesMap.get(c.instituicaoId);
            const isSeguindo = this.seguidos.has(c.id);
            const { ultimo, proximo } = this._calcularDatas(c.id);
            return `
                        <div class="mobile-card clickable-row ${isSeguindo ? 'border-amber-200 bg-amber-50/20' : ''}" data-id="${c.id}">
                            <div class="mobile-card-certame-header">
                                <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}">
                                    ${isSeguindo ? '★' : '☆'}
                                </button>
                                <div class="kebab-menu">
                                    <button class="kebab-trigger">⋮</button>
                                    <div class="kebab-content horizontal">
                                        <button class="kebab-item btn-editar-certame" data-id="${c.id}" title="Editar">✏️</button>
                                        <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}" title="Excluir">🗑️</button>
                                    </div>
                                </div>
                                <h3 class="text-xl font-black text-slate-800">${inst?.sigla || 'CONCURSO'} ${c.ano}.${c.semestre}</h3>
                                <p class="text-[10px] font-bold text-slate-500 uppercase">${inst ? this.escapeHtml(inst.nome) : 'Banca Desconhecida'}</p>
                            </div>
                            
                            <div class="mobile-card-events">
                                <div class="mobile-event-box">
                                    <h4>Último Evento</h4>
                                    ${ultimo ? `
                                        <p>${this.escapeHtml(ultimo.nome)}</p>
                                        <span>${formatarData(ultimo.data.toISOString())}</span>
                                    ` : '<p class="text-muted">—</p>'}
                                </div>
                                <div class="mobile-event-box ${proximo ? 'border-l border-slate-200 pl-3' : ''}">
                                    <h4 class="${proximo ? 'text-primary' : ''}">Próximo Evento</h4>
                                    ${proximo ? `
                                        <p class="text-primary">${this.escapeHtml(proximo.nome)}</p>
                                        <span class="text-primary font-bold">${formatarData(proximo.data.toISOString())}</span>
                                    ` : '<p class="text-muted">—</p>'}
                                </div>
                            </div>
                        </div>
                    `;
        }).join('')}
            </div>
        `;

        const container_list = document.getElementById('certames-list-container');
        if (container_list) container_list.innerHTML = desktopHtml + mobileHtml;

        this.bindListEvents();
    }

    filtrarESortearCertames() {
        const idsInstituicoesCompativeis = this.filtros.instituicaoSearch.length >= 2
            ? this.instituicoes
                .filter(i => {
                    const termo = this.filtros.instituicaoSearch.toLowerCase();
                    return i.nome.toLowerCase().includes(termo) || (i.sigla && i.sigla.toLowerCase().includes(termo));
                })
                .map(i => i.id)
            : null;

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
        window.dispatchEvent(new CustomEvent('update-fab', {
            detail: {
                show: true,
                action: () => this.abrirModalCriacaoEtapa(id),
                icon: 'ph ph-calendar-plus',
                title: 'Nova Etapa'
            }
        }));

        const inst = this.instituicoesMap.get(certame.instituicaoId);
        const etapas = this.etapasPorCertame.get(certame.id) || [];
        const ofertas = this.ofertasPorCertame.get(certame.id) || [];
        const perfis = this.perfisPorCertame.get(certame.id) || [];
        const totalVagas = this.totalVagasPorCertame.get(certame.id) || 0;
        const isSeguindo = this.seguidos.has(certame.id);

        // Prepara perfis para renderizacao sync da configuracao
        this._perfisAtuais = await StorageService.listarPerfisUsuario(certame.id);
        this._vagaAtiva = await StorageService.buscarVagaUsuario(certame.id);

        this.container.innerHTML = `
            <div class="detail-header">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <a href="#/certames" class="btn-back" title="Voltar para a lista">
                        <i class="ph ph-arrow-left"></i>
                    </a>
                    <h1 class="page-title" style="margin: 0;">
                        ${inst?.sigla || 'CONCURSO'} ${certame.ano}.${certame.semestre}
                    </h1>
                </div>
                <div class="card-actions">
                    <div class="kebab-menu">
                        <button class="kebab-trigger" style="font-size: 1.5rem; opacity: 1;">⋮</button>
                        <div class="kebab-content">
                            <button class="kebab-item btn-editar-certame-detail" title="Editar Dados Gerais">✏️</button>
                            <button class="kebab-item text-danger btn-excluir-certame-detail" title="Excluir Processo">🗑️</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <!-- Coluna de Informações e Cronograma (1/2) -->
                <div class="space-y-6">
                    ${this.renderVotacoesRelacionadas(certame.id)}

                    <div class="card">
                        <div class="card-header" style="justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                            <h3 class="card-title" style="margin: 0; display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                                📌 ${inst ? this.escapeHtml(inst.nome) : 'Informações do Processo'}
                                <span class="text-muted" style="font-size: 0.875rem; font-weight: normal;">${formatarSemestre(certame.ano, certame.semestre)}</span>
                            </h3>
                            <div class="card-actions">
                                <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${certame.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                                    ${isSeguindo ? '★' : '☆'}
                                </button>
                                <button class="btn-share-certame" title="Copiar link do certame" data-id="${certame.id}">
                                    <i class="ph ph-share-network"></i>
                                </button>
                            </div>
                        </div>
                        <div class="p-4 space-y-3">
                            ${certame.editalUrl ? `<p><strong>Link do Edital:</strong> <a href="${this.escapeHtml(certame.editalUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                            ${certame.certameUrl ? `<p><strong>Link do Certame:</strong> <a href="${this.escapeHtml(certame.certameUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar Banca</a></p>` : ''}
                            ${certame.taxaInscricao != null ? `<p><strong>Taxa de Inscrição:</strong> ${this.formatarMoeda(certame.taxaInscricao)}</p>` : ''}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header" style="justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                            <h3 class="card-title">📅 Cronograma de Etapas</h3>
                            <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                                <button class="btn btn-sm ${this.filtrosCronograma.ocultarExpiradas ? 'btn-active' : 'btn-outline'}" id="btn-filter-expiradas" title="Alternar entre ver tudo ou apenas futuras">
                                    ${this.filtrosCronograma.ocultarExpiradas ? '🚀 Atuais' : '⌛ Histórico'}
                                </button>
                                <button class="btn btn-sm ${this.filtrosCronograma.ocultarConcluidas ? 'btn-active' : 'btn-outline'}" id="btn-filter-concluidas" title="Alternar entre ver tudo ou apenas pendentes">
                                    ${this.filtrosCronograma.ocultarConcluidas ? '📝 Pendentes' : '✅ Concluídas'}
                                </button>
                                <button class="btn btn-sm ${this.filtrosCronograma.ocultarNaoUteis ? 'btn-active' : 'btn-outline'}" id="btn-filter-perfil" title="Alternar entre ver tudo ou apenas seu perfil">
                                    ${this.filtrosCronograma.ocultarNaoUteis ? '🎯 Perfil' : '🌍 Tudo'}
                                </button>
                                <button class="btn btn-sm btn-primary" id="btn-detail-nova-etapa" style="margin-left: 0.5rem;">+ Nova</button>
                            </div>
                        </div>
                        <div class="p-4 etapa-tree-container" data-certame-id="${certame.id}">
                            ${new EtapaTree(
            (etapaId) => this.abrirModalEdicaoEtapa(certame.id, etapaId),
            (etapaId) => this.proporExclusaoEtapa(certame.id, etapaId),
            (etapaId) => this.abrirModalCriacaoEtapa(certame.id, etapaId),
            this.etapasConcluidasGlobal
        ).render(await this._filtrarEtapasCronograma(etapas, certame.id))}
                        </div>
                    </div>
                </div>

                <!-- Coluna de Programas Ofertados (1/2) -->
                <div class="space-y-6">
                    <!-- Perfis Públicos do Certame -->
                    <div class="card">
                        <div class="card-header" style="justify-content: space-between;">
                            <h3 class="card-title">👥 Perfis de Candidato</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-novo-perfil">+ Novo</button>
                        </div>
                        <div class="p-4">
                            ${perfis.length === 0
                ? '<p class="text-muted text-center py-2 text-xs">Nenhum perfil específico.</p>'
                : `
                                <ul class="simple-list">
                                    ${perfis.map(p => `
                                        <li class="flex items-center justify-between py-1 border-b border-gray-100 last:border-0">
                                            <span class="text-sm font-medium" title="${p.descricao || ''}">${this.escapeHtml(p.nome)}</span>
                                            <div class="kebab-menu">
                                                <button class="kebab-trigger">⋮</button>
                                                <div class="kebab-content">
                                                    ${p.id === 'ampla' ? `
                                                        <div class="p-2 text-xs text-muted italic">Perfil padrão (insuficiente para exclusão)</div>
                                                    ` : `
                                                        <button class="kebab-item btn-editar-perfil" data-id="${p.id}" title="Editar">✏️</button>
                                                        <button class="kebab-item text-danger btn-remover-perfil" data-id="${p.id}" title="Excluir">🗑️</button>
                                                    `}
                                                </div>
                                            </div>
                                        </li>
                                    `).join('')}
                                </ul>
                                `
            }
                        </div>
                        ${this._renderConfiguracaoPerfilLocal(certame, perfis)}
                    </div>

                    <!-- Vagas Ofertadas (Breakdown) -->
                    <div class="card">
                        <div class="card-header" style="justify-content: space-between;">
                            <h3 class="card-title">🩺 Vagas Ofertadas</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-ofertar">+ Ofertar</button>
                        </div>
                        <div class="p-4">
                            ${ofertas.length === 0
                ? '<p class="text-muted text-center py-4">Nenhum programa cadastrado.</p>'
                : (() => {
                    const enriched = ofertas.map(o => ({ o, p: this.programas.find(prog => prog.id === o.programaId) }))
                        .sort((a, b) => (a.p?.especialidade || '').localeCompare(b.p?.especialidade || '', 'pt-BR'));
                    const hasAcesso = enriched.some(x => x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao');
                    const hasPreReq = enriched.some(x => !x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao');
                    const hasArea = enriched.some(x => x.p?.tipo === 'area-atuacao');
                    const tiposCount = [hasAcesso, hasPreReq, hasArea].filter(Boolean).length;

                    const renderItem = (item) => `
                        <li class="program-list-item" style="flex-direction: column; align-items: stretch; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <div class="program-name" style="font-weight: 700;">${item.p ? this.escapeHtml(item.p.especialidade) : 'Removido'}</div>
                                <div class="kebab-menu">
                                    <button class="kebab-trigger">⋮</button>
                                    <div class="kebab-content">
                                        <button class="kebab-item btn-editar-oferta" data-oferta-id="${item.o.id}" title="Editar">✏️</button>
                                        <button class="kebab-item text-danger btn-remover-oferta" data-oferta-id="${item.o.id}" title="Remover">🗑️</button>
                                    </div>
                                </div>
                            </div>
                            <div class="vagas-breakdown">
                                ${this._renderVagasBreakdown(item.o, perfis)}
                            </div>
                        </li>
                    `;

                    if (tiposCount <= 1) {
                        return '<ul class="program-list" style="padding:0; margin:0; list-style:none;">' + enriched.map(renderItem).join('') + '</ul>';
                    }

                    return (hasAcesso ? '<div class="mb-2 mt-2 text-xs font-bold uppercase" style="color: var(--success);">🟢 Acesso Direto</div><ul class="program-list" style="padding:0; margin:0; list-style:none;">' + enriched.filter(x => x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') + '</ul>' : '') +
                        (hasPreReq ? '<div class="mb-2 mt-4 text-xs font-bold uppercase" style="color: var(--primary);">🔵 Pré-requisito</div><ul class="program-list" style="padding:0; margin:0; list-style:none;">' + enriched.filter(x => !x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') + '</ul>' : '') +
                        (hasArea ? '<div class="mb-2 mt-4 text-xs font-bold uppercase" style="color: var(--warning);">🟣 Área de Atuação</div><ul class="program-list" style="padding:0; margin:0; list-style:none;">' + enriched.filter(x => x.p?.tipo === 'area-atuacao').map(renderItem).join('') + '</ul>' : '');
                })()
            }
                            <div class="mt-4 pt-4 border-t border-dashed border-gray-200 text-right">
                                <span class="text-muted text-sm">Total Geral:</span>
                                <span class="bg-primary text-white px-2 py-1 rounded-full text-xs font-bold ml-2">${totalVagas}</span>
                            </div>
                        </div>
                        ${this._renderConfiguracaoVagaLocal(certame, ofertas)}
                    </div>
                </div>
            </div>
        `;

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
            btn.addEventListener('click', (e) => {
                this.abrirModalEdicaoCertame(btn.dataset.id);
            });
        });

        document.querySelectorAll('.btn-excluir-certame').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.proporExclusaoCertame(btn.dataset.id);
            });
        });

        // Kebab menus
        document.querySelectorAll('.kebab-trigger').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const menu = trigger.parentElement;
                // Fecha outros kebabs abertos
                document.querySelectorAll('.kebab-menu.active').forEach(m => {
                    if (m !== menu) m.classList.remove('active');
                });
                menu.classList.toggle('active');
            });
        });

        // Fecha kebabs ao clicar fora
        document.addEventListener('click', () => {
            document.querySelectorAll('.kebab-menu.active').forEach(m => m.classList.remove('active'));
        });
    }

    bindDetailEvents(certameId) {
        document.getElementById('btn-detail-nova-etapa')?.addEventListener('click', () => {
            this.abrirModalCriacaoEtapa(certameId);
        });

        document.getElementById('btn-detail-ofertar')?.addEventListener('click', () => {
            this.abrirModalOfertarPrograma(certameId);
        });

        document.querySelector('.btn-editar-certame-detail')?.addEventListener('click', () => {
            this.abrirModalEdicaoCertame(certameId);
        });

        document.querySelector('.btn-excluir-certame-detail')?.addEventListener('click', () => {
            this.proporExclusaoCertame(certameId);
        });

        // Filtros do cronograma
        document.getElementById('btn-filter-expiradas')?.addEventListener('click', () => {
            this.filtrosCronograma.ocultarExpiradas = !this.filtrosCronograma.ocultarExpiradas;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-filter-concluidas')?.addEventListener('click', () => {
            this.filtrosCronograma.ocultarConcluidas = !this.filtrosCronograma.ocultarConcluidas;
            this.renderCertameDetails(certameId);
        });

        document.getElementById('btn-filter-perfil')?.addEventListener('click', () => {
            this.filtrosCronograma.ocultarNaoUteis = !this.filtrosCronograma.ocultarNaoUteis;
            this.renderCertameDetails(certameId);
        });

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
        document.querySelector('.btn-star')?.addEventListener('click', async (e) => {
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
            const btn = e.currentTarget;
            const id = btn.dataset.id;
            const url = `${window.location.origin}${window.location.pathname}#/certames?id=${id}`;

            navigator.clipboard.writeText(url).then(() => {
                Toast.success('Link copiado! 🔗');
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
                console.error('Erro copiar link:', err);
                Toast.error('Erro ao copiar link.');
            });
        });

        // Eventos de Perfis
        document.getElementById('btn-detail-novo-perfil')?.addEventListener('click', () => {
            this.abrirModalCriarPerfil(certameId);
        });

        // Kebab menus (Exceto os da árvore de etapas que são tratados pelo componente)
        document.querySelectorAll('.kebab-trigger').forEach(trigger => {
            if (trigger.closest('.etapa-tree')) return; // Tratado pelo EtapaTree.js
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const menu = trigger.parentElement;
                // Fecha outros kebabs abertos
                document.querySelectorAll('.kebab-menu.active').forEach(m => {
                    if (m !== menu) m.classList.remove('active');
                });
                menu.classList.toggle('active');
            });
        });

        // Fecha kebabs ao clicar fora
        document.addEventListener('click', () => {
            document.querySelectorAll('.kebab-menu.active').forEach(m => m.classList.remove('active'));
        });

        document.querySelectorAll('.btn-remover-perfil').forEach(btn => {
            btn.addEventListener('click', () => {
                const perfilId = btn.dataset.id;
                this.proporExclusaoPerfil(certameId, perfilId);
            });
        });

        document.querySelectorAll('.btn-editar-perfil').forEach(btn => {
            btn.addEventListener('click', () => {
                const perfilId = btn.dataset.id;
                this.abrirModalEditarPerfil(certameId, perfilId);
            });
        });

        // Eventos de ofertas
        document.querySelectorAll('.btn-editar-oferta').forEach(btn => {
            btn.addEventListener('click', () => this.abrirModalEditarOferta(btn.dataset.ofertaId));
        });

        document.querySelectorAll('.btn-remover-oferta').forEach(btn => {
            btn.addEventListener('click', () => this.proporExclusaoOferta(btn.dataset.ofertaId));
        });

        // Arvore de etapas (Cronograma)
        const treeContainer = document.querySelector('.etapa-tree-container');
        if (treeContainer) {
            const tree = new EtapaTree(
                (etapaId) => this.abrirModalEdicaoEtapa(certameId, etapaId),
                (etapaId) => this.proporExclusaoEtapa(certameId, etapaId),
                (etapaId) => this.abrirModalCriacaoEtapa(certameId, etapaId)
            );
            tree.bindEvents(treeContainer);
        }

        // Botoes de voto (Sim/Nao) nas propostas integradas
        document.querySelectorAll('.btn-votar-sim, .btn-votar-nao').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const card = e.target.closest('.card');
                const votacaoId = card.dataset.id;
                const voto = btn.dataset.voto;

                try {
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
                    await VotacaoService.votar(votacaoId, usuarioId, voto);
                    Toast.success(`Voto por "${voto.toUpperCase()}" computado com sucesso!`);

                    // Recarrega para mostrar o voto computado (e atualizar contador/barra)
                    await this._carregarDados();
                    this.renderCertameDetails(certameId);
                } catch (error) {
                    Toast.error(error.message);
                }
            });
        });
    }

    async abrirModalCriacaoCertame() {
        modal.open('Novo Certame', `
            <form id="form-certame" >
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano *</label>
                        <input type="number" class="form-input" name="ano" required min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}" value="${new Date().getFullYear()}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Semestre *</label>
                        <select class="form-select" name="semestre" required>
                            <option value="1">1º Semestre</option>
                            <option value="2">2º Semestre</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Taxa de Inscrição</label>
                        <input type="number" class="form-input" name="taxaInscricao" step="0.01" min="0">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Link do Edital *</label>
                        <input type="url" class="form-input" name="editalUrl" placeholder="https://..." required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Link do Certame (Banca/Página Oficial)</label>
                    <input type="url" class="form-input" name="certameUrl" placeholder="https://...">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo da criação deste certame..." required maxlength="140"></textarea>
                </div>
            </form>
            `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacaoCertame());

        this._setupInstituicaoAutocomplete('inst-search', 'inst-results');
    }

    async salvarCriacaoCertame() {
        const form = document.getElementById('form-certame');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());
        const nomeBusca = document.getElementById('inst-search')?.value?.trim().toLowerCase() || '';

        // Resolve o ID da instituição pelo nome ou sigla digitada (Case-Insensitive)
        const instituicao = this.instituicoes.find(i => {
            const nome = (i.nome || '').toLowerCase();
            const sigla = (i.sigla || '').toLowerCase();
            const completo = `${nome}${i.sigla ? ` (${sigla})` : ''}`;
            return nome === nomeBusca || sigla === nomeBusca || completo === nomeBusca;
        });
        const instituicaoId = instituicao ? instituicao.id : null;
        const anoAtual = new Date().getFullYear();

        if (parseInt(dados.ano) < anoAtual) {
            Toast.error(`Não é possível cadastrar certames de anos anteriores a ${anoAtual}.`);
            return;
        }

        if (!instituicaoId || !dados.ano || !dados.semestre) {
            Toast.error('Instituição (seleção válida), ano e semestre são obrigatórios');
            return;
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certames', 'criar', {
                instituicaoId,
                ano: parseInt(dados.ano),
                semestre: parseInt(dados.semestre),
                taxaInscricao: dados.taxaInscricao ? parseFloat(dados.taxaInscricao) : null,
                editalUrl: dados.editalUrl.trim() || null,
                certameUrl: dados.certameUrl.trim() || null
            }, null, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEdicaoCertame(id) {
        const certame = this.certames.find(c => c.id === id);
        if (!certame) return;

        const instituicaoAtual = this.instituicoes.find(i => i.id === certame.instituicaoId);

        modal.open('Editar Certame', `
            <form id="form-certame-edit" >
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search-edit" value="${this.escapeHtml(instituicaoAtual?.nome || '')}${instituicaoAtual?.sigla ? ` (${this.escapeHtml(instituicaoAtual.sigla)})` : ''}" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results-edit" class="autocomplete-results"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano *</label>
                        <input type="number" class="form-input" name="ano" required min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}" value="${certame.ano}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Semestre *</label>
                        <select class="form-select" name="semestre" required>
                            <option value="1" ${certame.semestre === 1 ? 'selected' : ''}>1º Semestre</option>
                            <option value="2" ${certame.semestre === 2 ? 'selected' : ''}>2º Semestre</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Taxa de Inscrição</label>
                        <input type="number" class="form-input" name="taxaInscricao" step="0.01" min="0" value="${certame.taxaInscricao || ''}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Link do Edital *</label>
                        <input type="url" class="form-input" name="editalUrl" value="${this.escapeHtml(certame.editalUrl || '')}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Link do Certame (Banca/Página Oficial)</label>
                    <input type="url" class="form-input" name="certameUrl" value="${this.escapeHtml(certame.certameUrl || '')}">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
            `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoCertame(id));

        this._setupInstituicaoAutocomplete('inst-search-edit', 'inst-results-edit');
    }

    async salvarEdicaoCertame(id) {
        const form = document.getElementById('form-certame-edit');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());
        const nomeBusca = document.getElementById('inst-search-edit')?.value?.trim().toLowerCase() || '';

        // Resolve o ID da instituição pelo nome ou sigla digitada (Case-Insensitive)
        const instituicao = this.instituicoes.find(i => {
            const nome = (i.nome || '').toLowerCase();
            const sigla = (i.sigla || '').toLowerCase();
            const completo = `${nome}${i.sigla ? ` (${sigla})` : ''}`;
            return nome === nomeBusca || sigla === nomeBusca || completo === nomeBusca;
        });
        const instituicaoId = instituicao ? instituicao.id : null;
        const anoAtual = new Date().getFullYear();

        if (parseInt(dados.ano) < anoAtual) {
            Toast.error(`Não é possível retroceder o ano do certame para antes de ${anoAtual}.`);
            return;
        }

        if (!instituicaoId) {
            Toast.error('Selecione uma instituição válida da lista.');
            return;
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certames', 'editar', {
                instituicaoId,
                ano: parseInt(dados.ano),
                semestre: parseInt(dados.semestre),
                taxaInscricao: dados.taxaInscricao ? parseFloat(dados.taxaInscricao) : null,
                editalUrl: dados.editalUrl.trim() || null,
                certameUrl: dados.certameUrl.trim() || null
            }, id, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Configura a lógica de autocompletar para busca de instituições nos modais.
     * @private
     */
    _setupInstituicaoAutocomplete(inputId, resultsId) {
        const input = document.getElementById(inputId);
        const results = document.getElementById(resultsId);
        if (!input || !results) return;

        input.addEventListener('input', () => {
            const termo = input.value.trim().toLowerCase();
            if (termo.length < 3) {
                results.innerHTML = '';
                results.style.display = 'none';
                return;
            }

            const filtradas = this.instituicoes.filter(i =>
                i.nome.toLowerCase().includes(termo) ||
                (i.sigla && i.sigla.toLowerCase().includes(termo))
            );

            if (filtradas.length === 0) {
                results.innerHTML = '<div class="p-3 text-neutral text-sm">Nenhuma instituição encontrada</div>';
                results.style.display = 'block';
                return;
            }

            results.innerHTML = filtradas.map(i => `
            <div class="autocomplete-result" data-valor="${this.escapeHtml(i.nome)}${i.sigla ? ` (${this.escapeHtml(i.sigla)})` : ''}" >
                <span class="autocomplete-result-nome">${this.escapeHtml(i.nome)}</span>
                    ${i.sigla ? `<span class="autocomplete-result-sigla">${this.escapeHtml(i.sigla)}</span>` : ''}
                </div>
            `).join('');

            results.style.display = 'block';

            results.querySelectorAll('.autocomplete-result').forEach(res => {
                res.addEventListener('click', () => {
                    input.value = res.dataset.valor;
                    results.innerHTML = '';
                    results.style.display = 'none';
                });
            });
        });

        // Fecha a lista ao clicar fora
        document.addEventListener('click', (e) => {
            if (e.target !== input && !results.contains(e.target)) {
                results.style.display = 'none';
            }
        });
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
        modal.open('Nova Etapa', `
            <form id="form-etapa" >
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao"></textarea>
                </div>
                <div class="form-row">
                    <div class="form-group" style="flex: 2;">
                        <label class="form-label">Agrupar sob (Etapa Pai)?</label>
                        <select class="form-select" name="etapaPaiId">
                            <option value="">Nenhuma (etapa raiz)</option>
                            ${await this.renderOpcoesEtapas(certameId, etapaPaiId)}
                        </select>
                    </div>
                    <div class="form-group" style="flex: 1;">
                        <label class="form-label text-nowrap">Ordem cronológica</label>
                        <input type="number" class="form-input" name="ordem" value="0" min="0" title="Número para ordenação das etapas na exibição">
                    </div>
                </div>
                <hr class="my-4">
                <div class="form-group">
                    <label class="form-label font-semibold mb-2 block">Tipo de Data</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="tipoData" value="periodo" checked onchange="document.getElementById('container-datas-periodo').style.display='block'; document.getElementById('container-data-unica').style.display='none';"> 
                            <span>Período</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoData" value="unica" onchange="document.getElementById('container-datas-periodo').style.display='none'; document.getElementById('container-data-unica').style.display='block';"> 
                            <span>Evento Pontual</span>
                        </label>
                    </div>
                </div>

                <div id="container-datas-periodo">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Data de Início</label>
                            <input type="date" class="form-input" id="etapa-data-inicio" name="dataInicio" value="${new Date().toISOString().slice(0, 10)}" min="2020-01-01" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'; document.getElementById('etapa-data-fim').min = this.value;">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Data de Fim</label>
                            <input type="date" class="form-input" id="etapa-data-fim" name="dataFim" min="${new Date().toISOString().slice(0, 10)}" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'">
                        </div>
                    </div>
                </div>

                <div id="container-data-unica" style="display: none;">
                    <div class="form-row">
                        <div class="form-group" style="flex: 2;">
                            <label class="form-label">Data (evento pontual)</label>
                            <input type="date" class="form-input" name="dataUnica" value="${new Date().toISOString().slice(0, 10)}" min="2020-01-01" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label class="form-label">Hora</label>
                            <input type="time" class="form-input" name="horaUnica" value="08:00">
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded">
                    <label class="form-label mb-2">Perfil Aplicável <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="perfil" value="GERAL" id="cb-perfil-geral">
                            <span class="text-sm font-bold">Geral (Todos os Perfis)</span>
                        </label>
                        <div id="grupo-perfis-especificos" class="space-y-1">
                            ${this._renderPerfisCheckboxes(certameId, null)}
                        </div>
                    </div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo deste marco..." required maxlength="140"></textarea>
                </div>
            </form>
        `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacaoEtapa(certameId));

        this._bindPerfilCheckboxes();
    }

    async renderOpcoesEtapas(certameId, selectedId = null) {
        const etapas = await EtapasDAO.buscarPorCertame(certameId);
        return etapas.map(e => `<option value = "${e.id}" ${e.id === selectedId ? 'selected' : ''}> ${this.escapeHtml(e.nome)}</option> `).join('');
    }

    async _verificarDatasSubetapa(etapaPaiId, dataInicio, dataFim, dataHoraUnica) {
        if (!etapaPaiId) return null;
        const pai = await EtapasDAO.buscarPorId(etapaPaiId);
        if (!pai) return null;

        const paiHoraUnica = pai.dataHoraUnica || pai.data_hora_unica || pai.datahoraunica || pai.hora_unica;
        const paiInicio = (pai.dataInicio || pai.data_inicio) || paiHoraUnica;
        const paiFim = (pai.dataFim || pai.data_fim) || paiHoraUnica;
        if (!paiInicio && !paiFim) return null;

        const dPaiInicio = paiInicio ? new Date(paiInicio) : new Date(-8640000000000000);
        const dPaiFim = paiFim ? new Date(paiFim) : new Date(8640000000000000);

        // Normaliza as datas base para cobrirem o dia todo
        dPaiInicio.setHours(0, 0, 0, 0);
        dPaiFim.setHours(23, 59, 59, 999);

        const dtFilhos = [dataInicio, dataFim, dataHoraUnica]
            .filter(d => Boolean(d))
            .map(d => new Date(d).getTime());

        for (const t of dtFilhos) {
            if (t < dPaiInicio.getTime() || t > dPaiFim.getTime()) {
                return 'As datas de uma subetapa devem obrigatoriamente estar compreendidas no período da etapa-pai.';
            }
        }
        return null;
    }

    async salvarCriacaoEtapa(certameId) {
        const form = document.getElementById('form-etapa');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome?.trim()) {
            Toast.error('Nome é obrigatório');
            return;
        }

        const perfisSelecionados = formData.getAll('perfil');

        if (perfisSelecionados.length === 0) {
            Toast.error('Selecione pelo menos um Perfil Aplicável (Geral ou específicos).');
            return;
        }

        const perfilParaSalvar = perfisSelecionados.includes('GERAL') ? null : perfisSelecionados;

        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(trintaDiasAtras.getDate() - 30);

        let dataInicio = null, dataFim = null, dataHoraUnica = null;

        if (dados.tipoData === 'periodo') {
            dataInicio = dados.dataInicio || null;
            dataFim = dados.dataFim || null;

            if (dataInicio && dataFim && new Date(dataFim) < new Date(dataInicio)) {
                Toast.error('A data de fim não pode ser anterior à data de início.');
                return;
            }

            if (dataInicio && new Date(dataInicio) < trintaDiasAtras) {
                Toast.error('Não é possível cadastrar etapas iniciadas há mais de 30 dias.');
                return;
            }
        } else if (dados.tipoData === 'unica') {
            const dataUnica = dados.dataUnica;
            const horaUnica = dados.horaUnica || '00:00';
            if (dataUnica) {
                dataHoraUnica = `${dataUnica}T${horaUnica}:00`;
                if (new Date(dataHoraUnica) < trintaDiasAtras) {
                    Toast.error('Não é possível cadastrar marcos/provas com mais de 30 dias de atraso.');
                    return;
                }
            }
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
            return;
        }

        const msgErroPai = await this._verificarDatasSubetapa(dados.etapaPaiId, dataInicio, dataFim, dataHoraUnica);
        if (msgErroPai) {
            Toast.error(msgErroPai);
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('etapas', 'criar', {
                certameId,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null,
                etapaPaiId: dados.etapaPaiId || null,
                ordem: dados.ordem ? parseInt(dados.ordem) : 0,
                dataInicio,
                dataFim,
                dataHoraUnica,
                perfil: perfilParaSalvar
            }, null, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEdicaoEtapa(certameId, etapaId) {
        const etapa = await EtapasDAO.buscarPorId(etapaId);
        if (!etapa) return;

        const splitDateTime = (isoString) => {
            if (!isoString) return { date: '', time: '' };
            const d = new Date(isoString);
            const date = d.toISOString().slice(0, 10);
            const time = d.toTimeString().slice(0, 5);
            return { date, time };
        };

        const { date: valDataUnica, time: valHoraUnica } = splitDateTime(etapa.dataHoraUnica);

        const tipoData = etapa.dataHoraUnica ? 'unica' : 'periodo';

        modal.open('Editar Etapa', `
            <form id="form-etapa-edit" >
                <input type="hidden" name="certameId" value="${certameId}">
                <input type="hidden" name="etapaPaiId" value="${etapa.etapaPaiId || ''}">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" value="${this.escapeHtml(etapa.nome)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao">${this.escapeHtml(etapa.descricao || '')}</textarea>
                </div>
                <div class="form-group">
                    <label class="form-label">Ordem</label>
                    <input type="number" class="form-input" name="ordem" value="${etapa.ordem || 0}" min="0">
                </div>
                <hr class="my-4">
                <div class="form-group">
                    <label class="form-label font-semibold mb-2 block">Tipo de Data</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="tipoData" value="periodo" ${tipoData === 'periodo' ? 'checked' : ''} onchange="document.getElementById('container-datas-periodo-edit').style.display='block'; document.getElementById('container-data-unica-edit').style.display='none';"> 
                            <span>Período</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoData" value="unica" ${tipoData === 'unica' ? 'checked' : ''} onchange="document.getElementById('container-datas-periodo-edit').style.display='none'; document.getElementById('container-data-unica-edit').style.display='block';"> 
                            <span>Evento Pontual</span>
                        </label>
                    </div>
                </div>

                <div id="container-datas-periodo-edit" style="display: ${tipoData === 'periodo' ? 'block' : 'none'};">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Data de Início</label>
                            <input type="date" class="form-input" id="etapa-edit-data-inicio" name="dataInicio" value="${etapa.dataInicio ? new Date(etapa.dataInicio).toISOString().slice(0, 10) : ''}" min="2020-01-01" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'; document.getElementById('etapa-edit-data-fim').min = this.value;">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Data de Fim</label>
                            <input type="date" class="form-input" id="etapa-edit-data-fim" name="dataFim" value="${etapa.dataFim ? new Date(etapa.dataFim).toISOString().slice(0, 10) : ''}" min="${etapa.dataInicio ? new Date(etapa.dataInicio).toISOString().slice(0, 10) : '2020-01-01'}" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'">
                        </div>
                    </div>
                </div>

                <div id="container-data-unica-edit" style="display: ${tipoData === 'unica' ? 'block' : 'none'};">
                    <div class="form-row">
                        <div class="form-group" style="flex: 2;">
                            <label class="form-label">Data (evento pontual)</label>
                            <input type="date" class="form-input" name="dataUnica" value="${valDataUnica}" min="2020-01-01" max="2100-12-31" oninput="if(this.value.split('-')[0].length > 4) this.value = '2100-12-31'">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label class="form-label">Hora</label>
                            <input type="time" class="form-input" name="horaUnica" value="${valHoraUnica || '08:00'}">
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded">
                    <label class="form-label mb-2">Perfil Aplicável <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="perfil" value="GERAL" id="cb-perfil-geral" ${!etapa.perfil || (Array.isArray(etapa.perfil) && etapa.perfil.length === 0) ? 'checked' : ''}>
                            <span class="text-sm font-bold">Geral (Todos os Perfis)</span>
                        </label>
                        <div id="grupo-perfis-especificos" class="space-y-1">
                            ${this._renderPerfisCheckboxes(certameId, etapa.perfil)}
                        </div>
                    </div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoEtapa(certameId, etapaId));

        this._bindPerfilCheckboxes();
    }

    async salvarEdicaoEtapa(certameId, etapaId) {
        const form = document.getElementById('form-etapa-edit');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        const perfisSelecionados = formData.getAll('perfil');

        if (perfisSelecionados.length === 0) {
            Toast.error('Selecione pelo menos um Perfil Aplicável (Geral ou específicos).');
            return;
        }

        const perfilParaSalvar = perfisSelecionados.includes('GERAL') ? null : perfisSelecionados;

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
            return;
        }

        let dataInicio = null, dataFim = null, dataHoraUnica = null;
        if (dados.tipoData === 'periodo') {
            dataInicio = dados.dataInicio || null;
            dataFim = dados.dataFim || null;

            if (dataInicio && dataFim && new Date(dataFim) < new Date(dataInicio)) {
                Toast.error('A data de fim não pode ser anterior à data de início.');
                return;
            }
        } else if (dados.tipoData === 'unica') {
            const dataUnica = dados.dataUnica;
            const horaUnica = dados.horaUnica || '00:00';
            if (dataUnica) {
                dataHoraUnica = `${dataUnica}T${horaUnica}:00`;
            }
        }

        const msgErroPai = await this._verificarDatasSubetapa(dados.etapaPaiId, dataInicio, dataFim, dataHoraUnica);
        if (msgErroPai) {
            Toast.error(msgErroPai);
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const dadosNovos = {
                certameId,
                etapaPaiId: dados.etapaPaiId || null,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null,
                ordem: dados.ordem ? parseInt(dados.ordem) : 0,
                dataInicio,
                dataFim,
                dataHoraUnica,
                perfil: perfilParaSalvar
            };

            await VotacaoService.propor('etapas', 'editar', dadosNovos, etapaId, usuarioId, dados.justificativa.trim());

            // Verifica se a mudança vai ocultar a etapa para o próprio usuário devido aos filtros de perfil
            const perfisUsuario = await StorageService.listarPerfisUsuario(certameId);
            const setPerfis = new Set(perfisUsuario);
            let ficaraVisivel = !perfilParaSalvar || (Array.isArray(perfilParaSalvar) && (perfilParaSalvar.length === 0 || perfilParaSalvar.some(p => setPerfis.has(p))));

            if (!ficaraVisivel) {
                Toast.warning('Etapa atualizada! Obs: Ela poderá ficar oculta se você não seguir o perfil selecionado.');
            } else {
                Toast.success('Ação registrada! Aguardando votação.');
            }

            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async proporExclusaoEtapa(certameId, etapaId) {
        const etapa = await EtapasDAO.buscarPorId(etapaId);
        if (!etapa) return;

        const descendentes = await EtapasDAO.buscarDescendentes(etapaId, certameId);
        const aviso = descendentes.length > 0
            ? `<div class="alert alert-warning mb-4" > <i class="fas fa-exclamation-triangle mr-2"></i> Esta ação deletará também <strong > ${descendentes.length} subetapa(s)</strong> vinculada(s).</div> `
            : '';

        const justificativa = await modal.confirmJustification(
            'Excluir Etapa',
            `${aviso}Você está propondo a exclusão definitiva desta etapa.Esta ação requer aprovação da rede.`
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('etapas', 'deletar', { certameId }, etapaId, usuarioId, justificativa);
            Toast.success('Proposta de exclusão enviada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalOfertarPrograma(certameId) {
        const perfis = this.perfisPorCertame.get(certameId) || [];

        const htmlPerfis = perfis.map(p => `
            <div class="form-group" >
                <label class="form-label">${this.escapeHtml(p.nome)}</label>
                <input type="number" class="form-input vacancy-input" name="perfil_${p.id}" min="0" value="0">
            </div>
        `).join('');

        modal.open('Ofertar Programa', `
            <form id="form-oferta" >
                <div class="form-group">
                    <label class="form-label">Programa *</label>
                    <div id="oferta-searchable-container"></div>
                </div>
                
                <div class="space-y-2 mt-4 p-4 bg-gray-50 rounded-lg">
                    <p class="text-sm font-bold text-muted uppercase">Distribuição de Vagas</p>
                    ${htmlPerfis}
                </div>

                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Referência no edital..." required maxlength="140"></textarea>
                </div>
            </form>
            `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarOferta(certameId));

        const searchableContainer = document.getElementById('oferta-searchable-container');
        if (searchableContainer) {
            new SearchableSelect(searchableContainer, {
                options: this.programas.map(p => ({ id: p.id, label: p.especialidade })),
                name: 'programaId',
                multiple: false,
                placeholder: 'Buscar especialidade...'
            });
        }
    }

    async salvarOferta(certameId) {
        const form = document.getElementById('form-oferta');
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const programaId = data.programaId;
        const justificativa = data.justificativa;

        // Coleta distribuição
        const distribuicaoVagas = {};
        let total = 0;

        Object.keys(data).forEach(key => {
            if (key.startsWith('perfil_')) {
                const id = key.replace('perfil_', '');
                const val = parseInt(data[key]) || 0;
                distribuicaoVagas[id] = val;
                total += val;
            } else if (key === 'vagas_ampla') {
                const val = parseInt(data[key]) || 0;
                distribuicaoVagas['ampla'] = val;
                total += val;
            }
        });

        if (!programaId) { Toast.error('Programa obrigatório'); return; }
        if (total <= 0) { Toast.error('Informe pelo menos uma vaga'); return; }
        if (!justificativa || justificativa.length < 5) { Toast.error('Justificativa curta'); return; }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'criar', {
                certameId,
                programaId,
                vagas: total,
                distribuicaoVagas
            }, null, usuarioId, justificativa.trim());

            Toast.success('Oferta proposta!');
            modal.close();
        } catch (error) { Toast.error(error.message); }
    }

    async abrirModalEditarOferta(ofertaId) {
        const oferta = await CertameProgramasDAO.buscarPorId(ofertaId);
        if (!oferta) return;

        const perfis = this.perfisPorCertame.get(oferta.certameId) || [];
        const dist = oferta.distribuicaoVagas || {};

        const htmlPerfis = perfis.map(p => `
                <div class="form-group" >
                <label class="form-label">${this.escapeHtml(p.nome)}</label>
                <input type="number" class="form-input vacancy-input" name="perfil_${p.id}" min="0" value="${dist[p.id] || 0}">
            </div>
        `).join('');

        modal.open('Editar Vagas', `
            <form id="form-oferta-edit" >
                <div class="space-y-2 p-4 bg-gray-50 rounded-lg">
                    ${htmlPerfis}
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
            `, ` <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button> <button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoOferta(ofertaId));
    }

    async salvarEdicaoOferta(ofertaId) {
        const form = document.getElementById('form-oferta-edit');
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        const justificativa = data.justificativa;

        const distribuicaoVagas = {};
        let total = 0;

        Object.keys(data).forEach(key => {
            if (key.startsWith('perfil_')) {
                const id = key.replace('perfil_', '');
                const val = parseInt(data[key]) || 0;
                distribuicaoVagas[id] = val;
                total += val;
            } else if (key === 'vagas_ampla') {
                const val = parseInt(data[key]) || 0;
                distribuicaoVagas['ampla'] = val;
                total += val;
            }
        });

        if (total <= 0) { Toast.error('Informe pelo menos uma vaga'); return; }
        if (!justificativa || justificativa.length < 5) { Toast.error('Justificativa é obrigatória.'); return; }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'editar', {
                vagas: total,
                distribuicaoVagas
            }, ofertaId, usuarioId, justificativa.trim());

            Toast.success('Alteração registrada!');
            modal.close();
        } catch (error) { Toast.error(error.message); }
    }

    async proporExclusaoOferta(ofertaId) {
        const justificativa = await modal.confirmJustification(
            'Remover Oferta de Vagas',
            'Você está propondo a remoção desta especialidade/vagas deste certame.'
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'deletar', null, ofertaId, usuarioId, justificativa);
            Toast.success('Proposta de remoção enviada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    /**
     * Auxiliares de Perfil e Vagas
     */
    _renderConfiguracaoPerfilLocal(certame, perfis) {
        if (!perfis || perfis.length === 0) return '';
        const perfisUsuario = this._perfisAtuais || [];

        return `
                <div class="p-4 bg-gray-50 border-t border-gray-100 mt-2" style = "border-bottom-left-radius: 0.5rem; border-bottom-right-radius: 0.5rem;" >
                <h3 class="text-sm font-bold uppercase tracking-wider text-muted mb-3">🎯 Seu Perfil neste Certame</h3>
                <p class="text-xs text-muted mb-4">Selecione quais grupos se aplicam a você para filtrar o cronograma (privado):</p>
                <div class="profile-checkbox-group">
                    ${perfis.map(p => `
                        <label class="profile-label">
                            <input type="checkbox" class="profile-checkbox" value="${this.escapeHtml(p.nome)}" ${perfisUsuario.includes(p.nome) ? 'checked' : ''}>
                            <span>${this.escapeHtml(p.nome)}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
            `;
    }

    _renderConfiguracaoVagaLocal(certame, ofertas) {
        if (!ofertas || ofertas.length === 0) return '';
        const ativa = this._vagaAtiva || {};
        const perfis = this.perfisPorCertame.get(certame.id) || [];

        return `
            <div class="p-4 bg-gray-50 border-t border-gray-100 mt-2" style = "border-bottom-left-radius: 0.5rem; border-bottom-right-radius: 0.5rem;" >
                <h3 class="text-sm font-bold uppercase tracking-wider text-muted mb-3">🎓 Vaga que me candidatei</h3>
                <p class="text-xs text-muted mb-3">Sinalize a vaga que você irá concorrer para acompanhamento futuro (privado):</p>
                <div class="space-y-2">
                    <select id="select-vaga-usuario" class="form-select text-sm w-full">
                        <option value="">Ainda não me candidatei...</option>
                        ${ofertas.map(o => {
            const p = this.programas.find(prog => prog.id === o.programaId);
            const isSelected = ativa.programaId == String(o.programaId) || ativa.programaId == String(o.id);
            return `<option value="${o.programaId || o.id}" ${isSelected ? 'selected' : ''}>${p ? this.escapeHtml(p.especialidade) : 'Programa Desconhecido'}</option>`;
        }).join('')}
                    </select>
                    
                    <select id="select-vaga-usuario-perfil" class="form-select text-sm w-full mt-2">
                        <option value="ampla" ${!ativa.perfilId || ativa.perfilId === 'ampla' ? 'selected' : ''}>Ampla Concorrência</option>
                        ${perfis.map(p => {
            const isSelected = ativa.perfilId == p.id;
            return `<option value="${p.id}" ${isSelected ? 'selected' : ''}>${this.escapeHtml(p.nome)}</option>`;
        }).join('')}
                    </select>
                </div>
            </div>
            `;
    }

    _renderVagasBreakdown(oferta, perfis) {
        const dist = oferta.distribuicaoVagas || {};

        return `
            <table style="width: 100%; font-size: 0.75rem; border-collapse: collapse;">
                <tbody>
                    ${perfis.map(p => `
                        <tr>
                            <td style="color: #64748b; padding: 2px 0;">${this.escapeHtml(p.nome)}:</td>
                            <td style="text-align: right; font-weight: 600; padding: 2px 0;">${dist[p.id] || 0}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            `;
    }

    abrirModalCriarPerfil(certameId) {
        modal.open('Propor Novo Perfil', `
            <form id="form-perfil-create" class="space-y-4" >
                <div class="form-group">
                    <label class="form-label">Nome do Perfil <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" placeholder="Ex: Cotas Indígenas, Bônus PROV..." required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao" placeholder="Breve explicação sobre quem se enquadra..."></textarea>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Referência no edital..." required maxlength="140"></textarea>
                </div>
            </form>
            `, `
            <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button>
                <button class="btn btn-primary" id="modal-salvar">Propor</button>
        `);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacaoPerfil(certameId));
    }

    async salvarCriacaoPerfil(certameId) {
        const form = document.getElementById('form-perfil-create');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome.trim() || !dados.justificativa.trim()) {
            Toast.error('Nome e justificativa são obrigatórios.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('perfis', 'criar', {
                certameId,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null
            }, null, usuarioId, dados.justificativa.trim());

            Toast.success('Proposta de perfil registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEditarPerfil(certameId, perfilId) {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        const perfil = perfis.find(p => p.id === perfilId);
        if (!perfil) return;

        modal.open('Editar Perfil', `
            <form id="form-perfil-edit" class="space-y-4" >
                <div class="form-group">
                    <label class="form-label">Nome do Perfil <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" value="${this.escapeHtml(perfil.nome)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao" placeholder="Breve explicação...">${this.escapeHtml(perfil.descricao || '')}</textarea>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Por que alterar?" required maxlength="140"></textarea>
                </div>
            </form>
            `, `
            <button class="btn btn-secondary" id="modal-cancelar" > Cancelar</button>
                <button class="btn btn-primary" id="modal-salvar">Propor Mudança</button>
        `);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoPerfil(certameId, perfilId));
    }

    async salvarEdicaoPerfil(certameId, perfilId) {
        const form = document.getElementById('form-perfil-edit');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome.trim() || !dados.justificativa.trim()) {
            Toast.error('Nome e justificativa são obrigatórios.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('perfis', 'editar', {
                certameId,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null
            }, perfilId, usuarioId, dados.justificativa.trim());

            Toast.success('Proposta de alteração registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async proporExclusaoPerfil(certameId, perfilId) {
        if (!confirm('Deseja realmente propor a exclusão deste perfil? Isso pode afetar etapas e vagas vinculadas.')) return;

        const justificativa = prompt('Justificativa para a exclusão (obrigatória):');
        if (!justificativa || justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('perfis', 'deletar', {}, perfilId, usuarioId, justificativa.trim());
            Toast.success('Proposta de exclusão registrada!');
        } catch (error) {
            Toast.error(error.message);
        }
    }

    _renderOpcoesPerfis(certameId, selected = '') {
        const perfis = this.perfisPorCertame.get(certameId) || [];
        return perfis.map(p => `
            <option value = "${this.escapeHtml(p.nome)}" ${p.nome === selected ? 'selected' : ''}> ${this.escapeHtml(p.nome)}</option>
                `).join('');
    }

    _renderPerfisCheckboxes(certameId, selectedPerfis) {
        const perfis = this.perfisPorCertame.get(certameId) || [];

        let selected = [];
        if (selectedPerfis) {
            selected = Array.isArray(selectedPerfis) ? selectedPerfis : [selectedPerfis];
        }

        return perfis.map(p => `
                <label class="flex items-center gap-2 p-1 hover:bg-white/5 rounded cursor-pointer">
                    <input type="checkbox" name="perfil" value="${this.escapeHtml(p.nome)}" class="cb-perfil-especifico" ${selected.includes(p.nome) ? 'checked' : ''}>
                    <span class="text-sm">${this.escapeHtml(p.nome)}</span>
                </label>
        `).join('');
    }

    _bindPerfilCheckboxes() {
        const cbGeral = document.getElementById('cb-perfil-geral');
        const cbsEspecificos = document.querySelectorAll('.cb-perfil-especifico');

        cbGeral?.addEventListener('change', () => {
            if (cbGeral.checked) cbsEspecificos.forEach(cb => cb.checked = false);
        });

        cbsEspecificos.forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked && cbGeral) cbGeral.checked = false;
            });
        });
    }

    async _filtrarEtapasCronograma(etapas, certameId) {
        const perfisUsuario = await StorageService.listarPerfisUsuario(certameId);
        const setPerfis = new Set(perfisUsuario);
        const treeHelper = new EtapaTree();

        const filtrarRecursivo = (lista) => {
            return lista
                .filter(e => {
                    // 1. Filtro de Perfil (se ativo)
                    if (this.filtrosCronograma.ocultarNaoUteis) {
                        if (e.perfil && (Array.isArray(e.perfil) ? e.perfil.length > 0 : true)) {
                            const match = Array.isArray(e.perfil)
                                ? e.perfil.some(p => setPerfis.has(p))
                                : setPerfis.has(e.perfil);
                            if (!match) return false;
                        }
                    }

                    // 2. Filtro de Expiradas (se ativo)
                    if (this.filtrosCronograma.ocultarExpiradas) {
                        if (treeHelper.isExpirada(e)) return false;
                    }

                    // 3. Filtro de Concluídas (se ativo)
                    if (this.filtrosCronograma.ocultarConcluidas) {
                        if (this.etapasConcluidasGlobal.has(e.id || e._id)) return false;
                    }

                    return true;
                })
                .map(e => ({
                    ...e,
                    filhos: e.filhos ? filtrarRecursivo(e.filhos) : []
                }));
        };

        return filtrarRecursivo(etapas);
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

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

