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
import { formatarSemestre, formatarData, formatarDataHora, formatarCadeiaPreRequisito } from '../utils/formatters.js';

export class CertamesPage {
    constructor() {
        this.certames = [];
        this.instituicoes = [];
        this.programas = [];
        this.filtros = { instituicaoSearch: '', ano: '', semestre: '' };
        this.cardCache = new Map();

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
        const [certames, instituicoes, programas, todasEtapas, todasOfertas] = await Promise.all([
            CertamesDAO.listarTodos(),
            InstituicoesDAO.listarTodas(),
            ProgramasDAO.listarTodos(),
            FireproofService.query('type', { key: 'etapas' }),
            FireproofService.query('type', { key: 'rel_certame_programa' })
        ]);

        console.log(`[CertamesPage] Dados carregados: ${certames.length} certames, ${instituicoes.length} instituições, ${programas.length} programas`);

        this.certames = certames;
        this.instituicoes = instituicoes;
        this.programas = programas;

        // Processa Etapas em Árvores por Certame (In-Memory)
        this.etapasPorCertame.clear();
        let etapasDocs = todasEtapas.rows.map(r => r.doc);

        // Fallback para Etapas se o índice 'type' estiver vazio
        if (etapasDocs.length === 0) {
            const all = await FireproofService.query('_id');
            etapasDocs = all.rows.map(r => r.doc).filter(d => d.type === 'etapas');
        }

        etapasDocs = etapasDocs.map(d => {
            if (!d.id) d.id = d._id;
            return d;
        });

        const etapasAgrupadas = new Map();
        etapasDocs.forEach(e => {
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
            this.cardCache.clear();
            await this._carregarDados();
            // Se já estamos rendenrizados, atualizamos apenas a lista para evitar piscar filtros
            if (this.container.querySelector('.filters')) {
                await this.renderList();
            } else {
                await this.render(this.container);
                this.bindEvents();
            }
        } catch (e) {
            console.warn('Erro ao atualizar certames em background:', e);
        }
    }

    async render(container) {
        // Se a estrutura base ja existe, so atualizamos a lista
        if (container.querySelector('.filters')) {
            await this.renderList();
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
                    <select class="filter-input" id="filtro-semestre">
                        <option value="">Todos</option>
                        <option value="1" ${this.filtros.semestre === '1' ? 'selected' : ''}>1º Semestre</option>
                        <option value="2" ${this.filtros.semestre === '2' ? 'selected' : ''}>2º Semestre</option>
                    </select>
                </div>
            </div>

            <div id="certames-list-container">
                <div class="text-center p-10">Carregando lista...</div>
            </div>
        `;

        await this.renderList();
    }

    async renderList() {
        const listContainer = document.getElementById('certames-list-container');
        if (!listContainer) return;

        // Evita re-renderizações simultâneas que travam o processamento
        if (this.renderLock) {
            this.pendingRender = true;
            return;
        }
        this.renderLock = true;

        const certamesFiltrados = this.filtrarCertames();
        // Agora o renderCard é síncrono para os dados, facilitando muito o processamento
        const cardsHTML = certamesFiltrados.map(certame => this.renderCertameCard(certame));

        listContainer.innerHTML = certamesFiltrados.length === 0
            ? '<div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-title">Nenhum certame encontrado</div></div>'
            : cardsHTML.join('');

        this.bindCardEvents();

        // Libera o lock e verifica se há renderizações pendentes
        this.renderLock = false;
        if (this.pendingRender) {
            this.pendingRender = false;
            this.renderList();
        }
    }

    filtrarCertames() {
        // Mapeia IDs de instituições que batem com o termo de busca
        const idsInstituicoesCompativeis = this.filtros.instituicaoSearch.length >= 2
            ? this.instituicoes
                .filter(i => {
                    const termo = this.filtros.instituicaoSearch.toLowerCase();
                    return i.nome.toLowerCase().includes(termo) || (i.sigla && i.sigla.toLowerCase().includes(termo));
                })
                .map(i => i.id)
            : null;

        return this.certames.filter(c => {
            if (idsInstituicoesCompativeis !== null && !idsInstituicoesCompativeis.includes(c.instituicaoId)) return false;
            if (this.filtros.ano && c.ano != this.filtros.ano) return false;
            if (this.filtros.semestre && c.semestre != this.filtros.semestre) return false;
            return true;
        });
    }

    renderCertameCard(certame) {
        // Tenta buscar do cache primeiro
        if (this.cardCache.has(certame.id)) {
            return this.cardCache.get(certame.id);
        }

        const instituicao = this.instituicoes.find(i => i.id === certame.instituicaoId);
        const etapas = this.etapasPorCertame.get(certame.id) || [];
        const ofertas = this.ofertasPorCertame.get(certame.id) || [];
        const totalVagas = this.totalVagasPorCertame.get(certame.id) || 0;

        const html = `
            <div class="card" data-id="${certame.id}">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">${instituicao ? this.escapeHtml(instituicao.nome) : 'Instituição desconhecida'}</h3>
                        <p class="text-muted">${formatarSemestre(certame.ano, certame.semestre)}</p>
                    </div>
                    <div class="card-actions">
                        <div class="kebab-menu">
                            <button class="btn-kebab">⋮</button>
                            <div class="kebab-dropdown">
                                <button class="kebab-item btn-editar-certame">
                                    <span>✏️</span> Editar Certame
                                </button>
                                <button class="kebab-item text-danger btn-excluir-certame">
                                    <span>🗑️</span> Excluir Certame
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                ${certame.editalUrl ? `<p><strong>Link do Edital:</strong> <a href="${this.escapeHtml(certame.editalUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                ${certame.certameUrl ? `<p><strong>Link do Certame:</strong> <a href="${this.escapeHtml(certame.certameUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                ${certame.taxaInscricao != null ? `<p><strong>Taxa:</strong> ${this.formatarMoeda(certame.taxaInscricao)}</p>` : ''}

                <div class="card-section">
                    <div class="card-section-title">
                        <span>📋 Etapas</span>
                        <button class="btn btn-sm btn-primary btn-nova-etapa" data-certame-id="${certame.id}">+ Nova Etapa</button>
                    </div>
                    <div class="etapa-tree-container" data-certame-id="${certame.id}">
                        ${new EtapaTree(
            (id) => this.abrirModalEdicaoEtapa(certame.id, id),
            (id) => this.proporExclusaoEtapa(certame.id, id),
            (id) => this.abrirModalCriacaoEtapa(certame.id, id)
        ).render(etapas)}
                    </div>
                </div>

                <div class="card-section">
                    <div class="card-section-title">
                        <span>🩺 Programas Ofertados</span>
                        <button class="btn btn-sm btn-primary btn-ofertar-programa" data-certame-id="${certame.id}">+ Ofertar Programa</button>
                    </div>
                    ${ofertas.length === 0
                ? '<p class="text-muted text-sm">Nenhum programa ofertado.</p>'
                : `<ul class="program-list">
                            ${ofertas.map(oferta => {
                    const programa = this.programas.find(p => p.id === oferta.programaId);
                    const cadeia = programa ? formatarCadeiaPreRequisito(programa.id, this.programas) : '';
                    return `
                                    <li class="program-list-item">
                                        <div class="program-info">
                                            <div class="program-name">${programa ? this.escapeHtml(programa.especialidade) : 'Programa removido'}</div>
                                            ${cadeia && cadeia !== programa.especialidade ? `<div class="program-prereq">${this.escapeHtml(cadeia)}</div>` : ''}
                                        </div>
                                        <div class="program-vagas">${oferta.vagas != null ? `${oferta.vagas} vaga(s)` : '—'}</div>
                                        <div class="card-actions">
                                            <div class="kebab-menu">
                                                <button class="btn-kebab">⋮</button>
                                                <div class="kebab-dropdown">
                                                    <button class="kebab-item btn-editar-oferta" data-oferta-id="${oferta.id}">
                                                        <span>✏️</span> Editar Vagas
                                                    </button>
                                                    <button class="kebab-item text-danger btn-remover-oferta" data-oferta-id="${oferta.id}">
                                                        <span>🗑️</span> Remover Oferta
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                `;
                }).join('')}
                        </ul>`
            }
                    ${totalVagas > 0 ? `<p class="mt-2 font-semibold">Total de vagas: ${totalVagas}</p>` : ''}
                </div>
            </div>
        `;

        this.cardCache.set(certame.id, html);
        return html;
    }

    bindEvents() {
        document.getElementById('btn-novo-certame')?.addEventListener('click', () => this.abrirModalCriacaoCertame());

        let debounceTimer;
        const updateFilters = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(async () => {
                this.filtros.instituicaoSearch = document.getElementById('filtro-instituicao-busca')?.value || '';
                this.filtros.ano = document.getElementById('filtro-ano')?.value || '';
                this.filtros.semestre = document.getElementById('filtro-semestre')?.value || '';
                await this.renderList();
            }, 150);
        };

        ['filtro-instituicao-busca', 'filtro-ano', 'filtro-semestre'].forEach(id => {
            document.getElementById(id)?.addEventListener('input', updateFilters);
            document.getElementById(id)?.addEventListener('change', updateFilters);
        });

        this.bindCardEvents();
    }

    bindCardEvents() {

        document.querySelectorAll('.btn-editar-certame').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.abrirModalEdicaoCertame(id);
            });
        });

        document.querySelectorAll('.btn-excluir-certame').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const card = e.target.closest('.card');
                const id = card.dataset.id;
                this.proporExclusaoCertame(id);
            });
        });

        document.querySelectorAll('.btn-nova-etapa').forEach(btn => {
            btn.addEventListener('click', () => {
                const certameId = btn.dataset.certameId;
                this.abrirModalCriacaoEtapa(certameId);
            });
        });

        document.querySelectorAll('.btn-ofertar-programa').forEach(btn => {
            btn.addEventListener('click', () => {
                const certameId = btn.dataset.certameId;
                this.abrirModalOfertarPrograma(certameId);
            });
        });

        document.querySelectorAll('.btn-editar-oferta').forEach(btn => {
            btn.addEventListener('click', () => {
                const ofertaId = btn.dataset.ofertaId;
                this.abrirModalEditarOferta(ofertaId);
            });
        });

        document.querySelectorAll('.btn-remover-oferta').forEach(btn => {
            btn.addEventListener('click', () => {
                const ofertaId = btn.dataset.ofertaId;
                this.proporExclusaoOferta(ofertaId);
            });
        });

        document.querySelectorAll('.etapa-tree-container').forEach(container => {
            const tree = new EtapaTree(
                (id) => {
                    const certameId = container.dataset.certameId;
                    this.abrirModalEdicaoEtapa(certameId, id);
                },
                (id) => {
                    const certameId = container.dataset.certameId;
                    this.proporExclusaoEtapa(certameId, id);
                }
            );
            tree.bindEvents(container);
        });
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
                        ${await this.renderOpcoesEtapas(certameId)}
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
        const vagas = formData.get('vagas') ? parseInt(formData.get('vagas')) : null;
        const justificativa = formData.get('justificativa');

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
        const vagas = formData.get('vagas') ? parseInt(formData.get('vagas')) : null;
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
