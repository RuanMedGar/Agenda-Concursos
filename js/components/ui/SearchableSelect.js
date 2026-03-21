/**
 * @file SearchableSelect.js
 * @description Componente de select pesquisável com suporte a múltiplas seleções (Chips/Tags).
 */

export class SearchableSelect {
    /**
     * @param {HTMLElement} container - Elemento onde o select será renderizado
     * @param {Object} config - Configurações do componente
     * @param {Array<{id: string, label: string}>} config.options - Opções disponíveis
     * @param {Array<string>} config.selectedIds - IDs das opções inicialmente selecionadas
     * @param {string} config.name - Nome dos inputs escondidos (para FormData)
     * @param {boolean} config.multiple - Permite múltiplas seleções
     * @param {string} config.placeholder - Texto de ajuda
     */
    constructor(container, config) {
        this.container = container;
        this.options = config.options || [];
        this.selectedIds = config.selectedIds || [];
        this.name = config.name || 'select';
        this.multiple = config.multiple !== false;
        this.placeholder = config.placeholder || 'Buscar...';
        this.emptyMessage = config.emptyMessage || 'Nenhum item encontrado...';
        this.chipsContainerId = config.chipsContainerId || null;
        this.onChange = config.onChange || null;

        // Assegura ordem alfabética
        this.options.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

        this.render();
        this.bindEvents();
    }

    render() {
        const internalChipsHTML = this.chipsContainerId ? '' : `<div class="searchable-select-chips" id="ss-chips-${this.name}"></div>`;
        const myChipsId = this.chipsContainerId || `ss-chips-${this.name}`;

        this.container.innerHTML = `
            <div class="searchable-select">
                ${internalChipsHTML}
                <div class="searchable-select-input-container" style="position: relative;">
                    <input type="text" class="form-input" id="ss-input-${this.name}" placeholder="${this.selectedIds.length > 0 && !this.multiple ? '' : this.placeholder}" autocomplete="off">
                    <div class="searchable-select-dropdown" id="ss-dropdown-${this.name}" style="display: none; position: absolute; top: 100%; left: 0; right: 0; background: white; border: 1px solid var(--border); border-radius: 4px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-height: 250px; overflow-y: auto; z-index: 9999; margin-top: 4px;">
                    </div>
                </div>
                <div id="ss-hiddens-${this.name}"></div>
            </div>
        `;

        // CSS inline para não precisar alterar arquivos de css, ou pode-se usar style.css
        if (!document.getElementById('searchable-select-style')) {
            const style = document.createElement('style');
            style.id = 'searchable-select-style';
            style.innerHTML = `
                .searchable-select-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem; }
                .ss-chip { background-color: var(--primary); color: white; padding: 0.25rem 0.6rem; border-radius: 9999px; font-size: 0.8rem; display: inline-flex; items-center; gap: 0.5rem; transition: background 0.2s; }
                .ss-chip button { background: none; border: none; color: white; cursor: pointer; font-size: 0.9rem; margin-left: 0.2rem; }
                .ss-chip button:hover { color: #fed7d7; }
                .ss-dropdown-item { padding: 0.5rem 1rem; cursor: pointer; transition: background 0.1s; font-size: 0.9rem; }
                .ss-dropdown-item:hover { background-color: var(--surface-hover); }
                .ss-dropdown-item.selected { background-color: #e2e8f0; font-weight: bold; }
                .searchable-select-dropdown::-webkit-scrollbar { width: 6px; }
                .searchable-select-dropdown::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 4px; }
            `;
            document.head.appendChild(style);
        }

        this.input = document.getElementById(`ss-input-${this.name}`);
        this.dropdown = document.getElementById(`ss-dropdown-${this.name}`);
        this.chipsContainer = document.getElementById(myChipsId);
        this.hiddensContainer = document.getElementById(`ss-hiddens-${this.name}`);

        this.updateUI();
    }

    bindEvents() {
        this.input.addEventListener('focus', () => this.showDropdown());

        this.input.addEventListener('input', () => {
            this.showDropdown();
            this.filterDropdown(this.input.value);
        });

        document.addEventListener('click', (e) => {
            if (!this.container.contains(e.target)) {
                this.hideDropdown();
            }
        });

        this.chipsContainer.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON') {
                e.preventDefault();
                const idToRemove = e.target.dataset.id;
                this.removeOption(idToRemove);
            }
        });
    }

    showDropdown() {
        this.filterDropdown(this.input.value);
        this.dropdown.style.display = 'block';
    }

    hideDropdown() {
        this.dropdown.style.display = 'none';
        this.input.value = ''; // Limpa filtro ao fechar
    }

    filterDropdown(query) {
        // Exige ao menos 3 caracteres para filtrar (se o usuário começou a digitar)
        if (query.length > 0 && query.length < 3) {
            this.dropdown.innerHTML = `
                <div class="p-3 text-sm text-muted text-center" style="line-height: 1.2;">
                    <i class="ph ph-keyboard" style="font-size: 1.2rem; opacity: 0.5; display: block; margin-bottom: 0.5rem;"></i>
                    <div>Digite pelo menos 3 caracteres para buscar...</div>
                </div>
            `;
            return;
        }

        const normalize = (str) => (str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const normQuery = normalize(query);
        const unselected = this.options.filter(opt => !this.selectedIds.includes(opt.id) || !this.multiple);

        const filtered = unselected.filter(opt => normalize(opt.label).includes(normQuery));

        if (filtered.length === 0) {
            this.dropdown.innerHTML = `
                <div class="p-3 text-sm text-muted text-center" style="line-height: 1.2;">
                    <i class="ph ph-magnifying-glass" style="font-size: 1.2rem; opacity: 0.5; display: block; margin-bottom: 0.5rem;"></i>
                    <div>${this.emptyMessage}</div>
                </div>
            `;
            return;
        }

        this.dropdown.innerHTML = filtered.map(opt => `
            <div class="ss-dropdown-item ${this.selectedIds.includes(opt.id) ? 'selected' : ''}" data-id="${opt.id}">
                ${opt.label}
            </div>
        `).join('');

        this.dropdown.querySelectorAll('.ss-dropdown-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                this.toggleOption(id);
                this.input.focus();

                if (!this.multiple) {
                    this.hideDropdown();
                } else {
                    this.filterDropdown(this.input.value); // atualiza o dropdown
                }
            });
        });
    }

    toggleOption(id) {
        if (!this.multiple) {
            this.selectedIds = [id];
        } else {
            if (!this.selectedIds.includes(id)) {
                this.selectedIds.push(id);
            }
        }
        this.updateUI();
        if (this.onChange) this.onChange(this.selectedIds);
    }

    removeOption(id) {
        this.selectedIds = this.selectedIds.filter(selectedId => selectedId !== id);
        this.updateUI();
        if (this.dropdown.style.display === 'block') {
            this.filterDropdown(this.input.value);
        }
        if (this.onChange) this.onChange(this.selectedIds);
    }

    updateUI() {
        // Atualiza Chips
        const selectedOptions = this.selectedIds.map(id => this.options.find(opt => opt.id === id)).filter(Boolean);

        this.chipsContainer.innerHTML = selectedOptions.map(opt => `
            <div class="ss-chip">
                ${opt.label}
                <button data-id="${opt.id}">✖</button>
            </div>
        `).join('');

        // Atualiza Inputs Hidden (Para o FormData capturar magicamente)
        this.hiddensContainer.innerHTML = this.selectedIds.map(id => `
            <input type="hidden" name="${this.name}" value="${id}">
        `).join('');

        // Placeholder dinamico
        if (this.selectedIds.length === 0) {
            this.input.placeholder = this.placeholder;
            this.chipsContainer.style.display = 'none'; // Sem chips, sem margem ou altura extras
        } else if (!this.multiple) {
            this.input.placeholder = selectedOptions[0].label;
            this.chipsContainer.style.display = 'none'; // Se for unico, melhor mostrar no input
        } else {
            this.input.placeholder = this.placeholder;
            this.chipsContainer.style.display = '';
        }
    }
}
