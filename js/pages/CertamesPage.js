import { CertamesDAO } from '../db/daos/CertamesDAO.js';
import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { EtapasDAO } from '../db/daos/EtapasDAO.js';
import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { CertameProgramasDAO } from '../db/daos/CertameProgramasDAO.js';
import { VotacaoService } from '../db/VotacaoService.js';
import { FireproofService } from '../db/FireproofService.js';
import { EtapaTree } from '../components/EtapaTree.js';
import { modal } from '../components/Modal.js';
import { Toast } from '../components/Toast.js';
import { StorageService } from '../db/StorageService.js';
import { formatarSemestre, formatarData, formatarDataHora, formatarCadeiaPreRequisito } from '../utils/formatters.js';

export class CertamesPage {
    constructor() {
        this.certames = [];
        this.instituicoes = [];
        this.programas = [];
        this.filtros = { instituicaoSearch: '', programaSearch: '', ano: '', semestre: '', seguidosStatus: 'todos' };
        this.seguidos = new Set();
        this.selectedCertameId = null;

        // Maps para otimização de renderização (Bulk Fetch)
        this.etapasPorCertame = new Map();
        this.ofertasPorCertame = new Map();
        this.totalVagasPorCertame = new Map();

        this.renderLock = false;
        this.pendingRender = false;
    }

    async mount(container) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center">Carregando...</div>';

        try {
            await this._carregarDados();
            await this.render(this.container);
            this.bindEvents();

            this.unsubscribe = FireproofService.subscribe(() => this.refresh());
        } catch (error) {
            this.container.innerHTML = `<div class="empty-state"><p class="text-danger">Erro: ${error.message}</p></div>`;
        }
    }

    async _carregarDados() {
        const [certames, instituicoes, programas, todasEtapas, todasOfertas, listaSeguidos] = await Promise.all([
            CertamesDAO.listarTodos(),
            InstituicoesDAO.listarTodas(),
            ProgramasDAO.listarTodos(),
            FireproofService.query('type', { key: 'etapas' }),
            FireproofService.query('type', { key: 'rel_certame_programa' }),
            StorageService.listarSeguidos()
        ]);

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

        this.certames = certames;
        this.instituicoes = instituicoes;
        this.programas = programas;
        this.seguidos = new Set(listaSeguidos);

        const etapasAgrupadas = new Map();
        this.todasEtapasFlat.forEach(e => {
            if (!etapasAgrupadas.has(e.certameId)) etapasAgrupadas.set(e.certameId, []);
            etapasAgrupadas.get(e.certameId).push(e);
        });

        for (const [certameId, lista] of etapasAgrupadas) {
            this.etapasPorCertame.set(certameId, this._montarArvoreLocal(lista));
        }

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

            const v = Number(o.vagas || 0);
            this.totalVagasPorCertame.set(o.certameId, (this.totalVagasPorCertame.get(o.certameId) || 0) + v);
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

        container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">📅 Lista de Certames</h1>
                <button class="btn btn-primary" id="btn-novo-certame">+ Novo Certame</button>
            </div>
            
            <div class="filters">
                <div class="filter-group">
                    <label class="filter-label">Instituição (Busca)</label>
                    <input type="text" class="filter-input" id="filtro-instituicao-busca" placeholder="Filtrar por nome ou sigla..." value="${this.escapeHtml(this.filtros.instituicaoSearch)}">
                </div>
                <div class="filter-group">
                    <label class="filter-label">Ano</label>
                    <input type="number" class="filter-input" id="filtro-ano" placeholder="Ex: 2025" value="${this.filtros.ano}" min="2020" max="2030">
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
                <div class="table-container">
                    <table id="certames-table">
                        <thead>
                            <tr>
                                <th>Instituição</th>
                                <th>Ano/S</th>
                                <th>Último Evento</th>
                                <th>Próximo Evento</th>
                                <th style="text-align: right;">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="certames-tbody">
                            <tr><td colspan="5" class="text-center">Carregando...</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        await this.renderList();
    }

    _calcularDatas(certameId) {
        const etapas = this.todasEtapasFlat.filter(e => e.certameId === certameId);
        if (!etapas.length) return { ultimo: null, proximo: null };

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        let ultimo = null;
        let proximo = null;

        etapas.forEach(e => {
            const datas = [e.dataInicio, e.dataFim, e.dataHoraUnica]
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

    async renderList() {
        const tbody = document.getElementById('certames-tbody');
        if (!tbody) return;

        const certamesFiltrados = this.filtrarESortearCertames();

        if (certamesFiltrados.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center p-10"><div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-title">Nenhum certame encontrado</div></div></td></tr>';
            return;
        }

        tbody.innerHTML = certamesFiltrados.map(c => {
            const inst = this.instituicoes.find(i => i.id === c.instituicaoId);
            const isSeguindo = this.seguidos.has(c.id);
            const { ultimo, proximo } = this._calcularDatas(c.id);

            return `
                <tr class="clickable-row" data-id="${c.id}">
                    <td>
                        <div class="certame-nome-cell" style="color: inherit; font-weight: 500; display: flex; align-items: center; gap: 0.5rem;">
                            <span>${inst ? this.escapeHtml(inst.nome) : 'Desconhecida'}</span>
                            ${inst?.sigla ? `<span class="text-muted text-xs" style="font-weight: 400;">(${this.escapeHtml(inst.sigla)})</span>` : ''}
                            <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${c.id}" style="font-size: 1.1rem; padding: 0; margin-left: 0.25rem;">
                                ${isSeguindo ? '⭐' : '☆'}
                            </button>
                        </div>
                    </td>
                    <td>${c.ano}/${c.semestre}º</td>
                    <td>
                        ${ultimo ? `
                            <div class="text-xs font-medium">${this.escapeHtml(ultimo.nome)}</div>
                            <div class="text-muted" style="font-size: 0.75rem;">${formatarData(ultimo.data.toISOString())}</div>
                        ` : '<span class="text-muted">—</span>'}
                    </td>
                    <td>
                        ${proximo ? `
                            <div class="text-xs font-medium text-primary">${this.escapeHtml(proximo.nome)}</div>
                            <div class="text-muted" style="font-size: 0.75rem;">${formatarData(proximo.data.toISOString())}</div>
                        ` : '<span class="text-muted">—</span>'}
                    </td>
                    <td style="text-align: right;" onclick="event.stopPropagation()">
                        <div class="kebab-menu">
                            <button class="btn-kebab">⋮</button>
                            <div class="kebab-dropdown horizontal">
                                <button class="kebab-item btn-editar-certame" data-id="${c.id}" title="Editar">
                                    <span>✏️</span>
                                </button>
                                <button class="kebab-item text-danger btn-excluir-certame" data-id="${c.id}" title="Excluir">
                                    <span>🗑️</span>
                                </button>
                            </div>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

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
                    const prog = this.programas.find(p => p.id === o.programaId);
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

        const inst = this.instituicoes.find(i => i.id === certame.instituicaoId);
        const etapas = this.etapasPorCertame.get(certame.id) || [];
        const ofertas = this.ofertasPorCertame.get(certame.id) || [];
        const totalVagas = this.totalVagasPorCertame.get(certame.id) || 0;
        const isSeguindo = this.seguidos.has(certame.id);

        this.container.innerHTML = `
            <div class="detail-header">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <h1 class="page-title" style="margin: 0;">
                        ${inst ? this.escapeHtml(inst.nome) : 'Certame'} 
                        <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${certame.id}" style="font-size: 1.5rem; margin-left: 0.5rem;">
                            ${isSeguindo ? '⭐' : '☆'}
                        </button>
                    </h1>
                </div>
                <div class="card-actions">
                    <div class="kebab-menu">
                        <button class="btn-kebab" style="font-size: 1.5rem; opacity: 1;">⋮</button>
                        <div class="kebab-dropdown">
                            <button class="kebab-item btn-editar-certame-detail" title="Editar Dados Gerais">
                                <span>✏️</span>
                            </button>
                            <button class="kebab-item text-danger btn-excluir-certame-detail" title="Excluir Processo">
                                <span>🗑️</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Coluna de Informações e Cronograma (2/3) -->
                <div class="lg:col-span-2 space-y-6">
                    <div class="card">
                        <div class="card-header">
                            <h3 class="card-title">📌 Informações do Processo</h3>
                            <div class="text-muted">${formatarSemestre(certame.ano, certame.semestre)}</div>
                        </div>
                        <div class="p-4 space-y-3">
                            ${certame.editalUrl ? `<p><strong>Link do Edital:</strong> <a href="${this.escapeHtml(certame.editalUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                            ${certame.certameUrl ? `<p><strong>Link do Certame:</strong> <a href="${this.escapeHtml(certame.certameUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar Banca</a></p>` : ''}
                            ${certame.taxaInscricao != null ? `<p><strong>Taxa de Inscrição:</strong> ${this.formatarMoeda(certame.taxaInscricao)}</p>` : ''}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header" style="justify-content: space-between;">
                            <h3 class="card-title">📅 Cronograma de Etapas</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-nova-etapa">+ Nova Etapa</button>
                        </div>
                        <div class="p-4 etapa-tree-container" data-certame-id="${certame.id}">
                            ${new EtapaTree(
            (etapaId) => this.abrirModalEdicaoEtapa(certame.id, etapaId),
            (etapaId) => this.proporExclusaoEtapa(certame.id, etapaId),
            (etapaId) => this.abrirModalCriacaoEtapa(certame.id, etapaId)
        ).render(etapas)}
                        </div>
                    </div>
                </div>

                <!-- Coluna de Programas Ofertados (1/3) -->
                <div class="space-y-6">
                    <div class="card">
                        <div class="card-header" style="justify-content: space-between;">
                            <h3 class="card-title">🩺 Vagas Ofertadas</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-ofertar">+ Ofertar</button>
                        </div>
                        <div class="p-4">
                            ${ofertas.length === 0
                ? '<p class="text-muted text-center py-4">Nenhum programa cadastrado.</p>'
                : `
                                <ul class="program-list">
                                    ${ofertas.map(o => {
                    const p = this.programas.find(prog => prog.id === o.programaId);
                    const cadeia = p ? formatarCadeiaPreRequisito(p.id, this.programas) : '';
                    return `
                                            <li class="program-list-item">
                                                <div class="program-info">
                                                    <div class="program-name">${p ? this.escapeHtml(p.especialidade) : 'Removido'}</div>
                                                    <div class="program-vagas" style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">${o.vagas || 0} vagas</div>
                                                </div>
                                                <div class="kebab-menu">
                                                    <button class="btn-kebab">⋮</button>
                                                    <div class="kebab-dropdown">
                                                        <button class="kebab-item btn-editar-oferta" data-oferta-id="${o.id}" title="Editar"><span>✏️</span></button>
                                                        <button class="kebab-item text-danger btn-remover-oferta" data-oferta-id="${o.id}" title="Remover"><span>🗑️</span></button>
                                                    </div>
                                                </div>
                                            </li>
                                        `;
                }).join('')}
                                </ul>
                                <div class="mt-4 pt-4 border-t border-dashed border-gray-200 text-right">
                                    <span class="text-muted text-sm">Total de Vagas:</span>
                                    <span class="bg-primary text-white px-2 py-1 rounded-full text-xs font-bold ml-2">${totalVagas}</span>
                                </div>
                                `
            }
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindDetailEvents(certame.id);
    }

    bindEvents() {
        document.getElementById('btn-novo-certame')?.addEventListener('click', () => this.abrirModalCriacaoCertame());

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
                this.selectedCertameId = row.dataset.id;
                this.render(this.container);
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
    }

    async abrirModalCriacaoCertame() {
        modal.open('Novo Certame', `
            <form id="form-certame">
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano *</label>
                        <input type="number" class="form-input" name="ano" required min="2020" max="2030" value="2025">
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
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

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
                editalUrl: dados.editalUrl || null,
                certameUrl: dados.certameUrl || null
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
            <form id="form-certame-edit">
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search-edit" value="${this.escapeHtml(instituicaoAtual?.nome || '')}${instituicaoAtual?.sigla ? ` (${this.escapeHtml(instituicaoAtual.sigla)})` : ''}" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results-edit" class="autocomplete-results"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano *</label>
                        <input type="number" class="form-input" name="ano" required min="2020" max="2030" value="${certame.ano}">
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
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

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
                editalUrl: dados.editalUrl || null,
                certameUrl: dados.certameUrl || null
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
                <div class="autocomplete-result" data-valor="${this.escapeHtml(i.nome)}${i.sigla ? ` (${this.escapeHtml(i.sigla)})` : ''}">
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
            <form id="form-etapa">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao"></textarea>
                </div>
                <div class="form-group">
                    <label class="form-label">Etapa Pai</label>
                    <select class="form-select" name="etapaPaiId">
                        <option value="">Nenhuma (etapa raiz)</option>
                        ${await this.renderOpcoesEtapas(certameId, etapaPaiId)}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Ordem</label>
                    <input type="number" class="form-input" name="ordem" value="0" min="0">
                </div>
                <hr class="my-4">
                <p class="font-semibold mb-2">Tempo (preencha o que for aplicável)</p>
                <div class="form-group">
                    <label class="form-label">Data de Início (período)</label>
                    <input type="date" class="form-input" name="dataInicio">
                </div>
                <div class="form-group">
                    <label class="form-label">Data de Fim (período)</label>
                    <input type="date" class="form-input" name="dataFim">
                </div>
                <div class="form-group">
                    <label class="form-label">Data e Hora Única (evento pontual)</label>
                    <input type="datetime-local" class="form-input" name="dataHoraUnica">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo deste marco..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarCriacaoEtapa(certameId));
    }

    async renderOpcoesEtapas(certameId, selectedId = null) {
        const etapas = await EtapasDAO.buscarPorCertame(certameId);
        return etapas.map(e => `<option value="${e.id}" ${e.id === selectedId ? 'selected' : ''}>${this.escapeHtml(e.nome)}</option>`).join('');
    }

    async salvarCriacaoEtapa(certameId) {
        const form = document.getElementById('form-etapa');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome?.trim()) {
            Toast.error('Nome é obrigatório');
            return;
        }

        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(trintaDiasAtras.getDate() - 30);

        if (dados.dataInicio && new Date(dados.dataInicio) < trintaDiasAtras) {
            Toast.error('Não é possível cadastrar etapas iniciadas há mais de 30 dias.');
            return;
        }

        if (dados.dataHoraUnica && new Date(dados.dataHoraUnica) < trintaDiasAtras) {
            Toast.error('Não é possível cadastrar marcos/provas com mais de 30 dias de atraso.');
            return;
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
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
                dataInicio: dados.dataInicio || null,
                dataFim: dados.dataFim || null,
                dataHoraUnica: dados.dataHoraUnica || null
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

        const formatDateTimeLocal = (date) => {
            if (!date) return '';
            const d = new Date(date);
            return d.toISOString().slice(0, 16);
        };

        modal.open('Editar Etapa', `
            <form id="form-etapa-edit">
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
                <p class="font-semibold mb-2">Tempo</p>
                <div class="form-group">
                    <label class="form-label">Data de Início</label>
                    <input type="date" class="form-input" name="dataInicio" value="${etapa.dataInicio ? new Date(etapa.dataInicio).toISOString().slice(0, 10) : ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">Data de Fim</label>
                    <input type="date" class="form-input" name="dataFim" value="${etapa.dataFim ? new Date(etapa.dataFim).toISOString().slice(0, 10) : ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">Data e Hora Única</label>
                    <input type="datetime-local" class="form-input" name="dataHoraUnica" value="${formatDateTimeLocal(etapa.dataHoraUnica)}">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoEtapa(certameId, etapaId));
    }

    async salvarEdicaoEtapa(certameId, etapaId) {
        const form = document.getElementById('form-etapa-edit');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('etapas', 'editar', {
                nome: dados.nome.trim(),
                descricao: dados.descricao || null,
                ordem: dados.ordem ? parseInt(dados.ordem) : 0,
                dataInicio: dados.dataInicio || null,
                dataFim: dados.dataFim || null,
                dataHoraUnica: dados.dataHoraUnica || null
            }, etapaId, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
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
            ? `<div class="alert alert-warning mb-4"><i class="fas fa-exclamation-triangle mr-2"></i> Esta ação deletará também <strong>${descendentes.length} subetapa(s)</strong> vinculada(s).</div>`
            : '';

        const justificativa = await modal.confirmJustification(
            'Excluir Etapa',
            `${aviso}Você está propondo a exclusão definitiva desta etapa. Esta ação requer aprovação da rede.`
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
        modal.open('Ofertar Programa', `
            <form id="form-oferta">
                <div class="form-group">
                    <label class="form-label">Programa *</label>
                    <select class="form-select" name="programaId" required>
                        <option value="">Selecione...</option>
                        ${this.programas.map(p => `<option value="${p.id}">${this.escapeHtml(p.especialidade)}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Vagas (opcional)</label>
                    <input type="number" class="form-input" name="vagas" min="1">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Por que adicionar este programa?" required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarOferta(certameId));
    }

    async salvarOferta(certameId) {
        const form = document.getElementById('form-oferta');
        const formData = new FormData(form);
        const programaId = formData.get('programaId');
        const vagasRaw = formData.get('vagas');
        const vagas = vagasRaw ? parseInt(vagasRaw) : null;
        const justificativa = formData.get('justificativa');

        if (vagas !== null && vagas <= 0) {
            Toast.error('O número de vagas deve ser maior que 0.');
            return;
        }

        if (!programaId) {
            Toast.error('Programa é obrigatório');
            return;
        }

        if (!justificativa?.trim() || justificativa.trim().length < 5) {
            Toast.error('Justificativa é obrigatória (mínimo 5 caracteres)');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'criar', {
                certameId,
                programaId,
                vagas
            }, null, usuarioId, justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    }

    async abrirModalEditarOferta(ofertaId) {
        const oferta = await CertameProgramasDAO.buscarPorId(ofertaId);
        if (!oferta) return;

        modal.open('Editar Vagas', `
            <form id="form-oferta-edit">
                <div class="form-group">
                    <label class="form-label">Vagas (opcional)</label>
                    <input type="number" class="form-input" name="vagas" min="1" value="${oferta.vagas || ''}">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração nas vagas..." required maxlength="140"></textarea>
                </div>
            </form>
        `, `<button class="btn btn-secondary" id="modal-cancelar">Cancelar</button><button class="btn btn-primary" id="modal-salvar">Salvar</button>`);

        document.getElementById('modal-cancelar')?.addEventListener('click', () => modal.close());
        document.getElementById('modal-salvar')?.addEventListener('click', () => this.salvarEdicaoOferta(ofertaId));
    }

    async salvarEdicaoOferta(ofertaId) {
        const form = document.getElementById('form-oferta-edit');
        const formData = new FormData(form);
        const vagasRaw = formData.get('vagas');
        const vagas = vagasRaw ? parseInt(vagasRaw) : null;

        if (vagas !== null && vagas <= 0) {
            Toast.error('O número de vagas deve ser maior que 0.');
            return;
        }
        const justificativa = formData.get('justificativa');

        if (!justificativa?.trim() || justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'editar', { vagas }, ofertaId, usuarioId, justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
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

    formatarMoeda(valor) {
        if (valor === null || valor === undefined || isNaN(valor)) return '—';
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
