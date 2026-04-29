/**
 * @file VagasCategorizadas.js
 * @description Componente para renderizar a lista de vagas agrupadas por categoria.
 */

export class VagasCategorizadas {
    constructor(callbacks = {}) {
        this.onEditar = callbacks.onEditar || (() => { });
        this.onRemover = callbacks.onRemover || (() => { });
    }

    /**
     * Renderiza o HTML das vagas agrupadas.
     */
    render(ofertas, programas, perfis) {
        if (!ofertas || ofertas.length === 0) {
            return '<p class="text-muted text-center py-4 text-sm font-medium">Nenhum programa cadastrado para este certame.</p>';
        }

        const enriched = ofertas.map(o => ({
            o,
            p: programas.find(prog => prog.id === o.programaId)
        })).sort((a, b) => (a.p?.especialidade || '').localeCompare(b.p?.especialidade || '', 'pt-BR'));

        const grouped = enriched.reduce((acc, item) => {
            let cat = item.p?.tipo || (item.p?.acessoDireto ? 'Acesso Direto' : 'Pré-requisito');
            if (cat === 'area-atuacao') cat = 'Área de Atuação';
            if (!acc[cat]) acc[cat] = [];
            acc[cat].push(item);
            return acc;
        }, {});

        const catIcons = {
            'Acesso Direto': 'ph-lightning',
            'Pré-requisito': 'ph-graduation-cap',
            'Área de Atuação': 'ph-stethoscope',
            'Treinamento': 'ph-activity'
        };

        const catColors = {
            'Acesso Direto': 'var(--success)',
            'Pré-requisito': 'var(--primary)',
            'Área de Atuação': 'var(--warning)',
            'Treinamento': '#8b5cf6'
        };

        return Object.entries(grouped).map(([cat, items]) => `
            <div class="category-group">
                <div class="category-header cursor-pointer btn-toggle-category" data-category="${cat}">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-bold ${catIcons[cat] || 'ph-folders'}" style="color: ${catColors[cat] || 'inherit'};"></i>
                        <span>${cat} (${items.length})</span>
                    </div>
                    <i class="ph ph-caret-down"></i>
                </div>
                <ul class="category-content program-list" style="padding:0; margin:0; list-style:none;">
                    ${items.map(item => this._renderItem(item, perfis)).join('')}
                </ul>
            </div>
        `).join('');
    }

    _renderItem(item, perfis) {
        return `
            <li class="program-list-item">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div class="program-name">${item.p ? this._escapeHtml(item.p.especialidade) : 'Removido'}</div>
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
    }

    _renderVagasBreakdown(oferta, perfis) {
        // Suporte ao novo formato distribuicaoVagas ou legado vagasGerais
        if (oferta.distribuicaoVagas) {
            return `
                <div class="vagas-pill-container">
                    ${Object.entries(oferta.distribuicaoVagas).map(([perfil, qtd]) => {
                const pf = perfis.find(p => p.id === perfil) || { nome: perfil };
                return `<span class="vaga-pill ${qtd > 0 ? 'destaque' : ''}">${pf.nome}: ${qtd}</span>`;
            }).join('')}
                </div>
            `;
        }

        return `<span class="vaga-pill destaque">Total de Vagas: ${oferta.vagasGerais || oferta.vagas || 0}</span>`;


    }

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Acopla os eventos ao container pai.
     */
    bindEvents(container) {
        container.querySelectorAll('.btn-toggle-category').forEach(header => {
            header.addEventListener('click', () => {
                const group = header.closest('.category-group');
                const content = group.querySelector('.category-content');
                content.classList.toggle('hidden');
                header.classList.toggle('collapsed');
            });
        });

        container.querySelectorAll('.btn-editar-oferta').forEach(btn => {
            btn.addEventListener('click', () => this.onEditar(btn.dataset.ofertaId));
        });

        container.querySelectorAll('.btn-remover-oferta').forEach(btn => {
            btn.addEventListener('click', () => this.onRemover(btn.dataset.ofertaId));
        });
    }
}
