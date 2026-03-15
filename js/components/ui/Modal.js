/**
 * @file Modal.js
 * @description Modulo responsavel pelo gerenciamento de janelas modais na aplicacao.
 * Provê uma interface centralizada para abrir, fechar e atualizar o conteudo de 
 * caixas de dialogo flutuantes, garantindo consistencia visual e comportamental.
 */

/**
 * @class Modal
 * @description Classe que encapsula o comportamento de uma janela modal.
 */
export class Modal {
    /**
     * Inicializa as referencias aos elementos do DOM e configura os ouvintes globais.
     */
    constructor() {
        /** @type {HTMLElement} Elemento de fundo escuro que bloqueia o restante da pagina */
        this.overlay = document.getElementById('modal-overlay');
        /** @type {HTMLElement} O container principal da janela modal */
        this.modal = document.getElementById('modal');
        /** @type {HTMLElement} Elemento que exibe o titulo da modal */
        this.titleEl = document.getElementById('modal-title');
        /** @type {HTMLElement} Elemento onde o conteudo principal (HTML) eh inserido */
        this.bodyEl = document.getElementById('modal-body');
        /** @type {HTMLElement} Elemento para botoes de acao (Salvar, Cancelar, etc) */
        this.footerEl = document.getElementById('modal-footer');
        /** @type {HTMLElement} Botao de fechar (X) */
        this.closeBtn = document.getElementById('modal-close');

        // Configura o evento do botao de fechar
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }

        // Fecha a modal ao clicar na area cinza (overlay) externa a janela
        if (this.overlay) {
            this.overlay.addEventListener('click', (e) => {
                if (e.target === this.overlay) {
                    // Impede o fechamento se estiver no modo de boas-vindas (obrigatório)
                    if (document.body.classList.contains('welcome-mode')) return;
                    this.close();
                }
            });
        }

        // Atalho de teclado: Tecla ESC para fechar
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                // Impede o fechamento se estiver no modo de boas-vindas (obrigatório)
                if (document.body.classList.contains('welcome-mode')) return;
                this.close();
            }
        });
    }

    /**
     * Abre a modal com conteudo dinamico.
     * @param {string} title - Titulo a ser exibido no cabecalho.
     * @param {string|HTMLElement|DocumentFragment} content - HTML, texto ou Elemento para o corpo da modal.
     * @param {string|HTMLElement|DocumentFragment} [footer=''] - (Opcional) HTML ou Elemento para o rodape.
     * @param {Object} [events={}] - (Opcional) Mapa de eventos { 'seletor': callback } ou { 'seletor': { click: callback } }.
     */
    open(title, content, footer = '', events = {}) {
        if (!this.overlay || !this.modal) return;

        this._clearEvents(); // Remove eventos de modais anteriores

        this.titleEl.textContent = title;

        // Suporte para String ou Elementos DOM no Body
        this.bodyEl.innerHTML = '';
        if (content instanceof HTMLElement || content instanceof DocumentFragment) {
            this.bodyEl.appendChild(content);
        } else {
            this.bodyEl.innerHTML = content;
        }

        // Suporte para String ou Elementos DOM no Footer
        this.footerEl.innerHTML = '';
        if (footer instanceof HTMLElement || footer instanceof DocumentFragment) {
            this.footerEl.appendChild(footer);
        } else if (footer) {
            this.footerEl.innerHTML = footer;
        }

        // Vinculação automática de eventos (Delegation)
        this._bindEvents(events);

        // Ativa a classe CSS que torna a modal visivel
        this.overlay.classList.add('active');

        // Fecha a sidebar no mobile se estiver aberta para garantir foco total na modal
        if (window.innerWidth <= 768) {
            const sidebar = document.getElementById('sidebar');
            if (sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                document.getElementById('sidebar-overlay')?.classList.remove('active');
                document.documentElement.classList.remove('no-scroll');
                document.body.classList.remove('no-scroll');
            }
        }
    }

    /**
     * Define um callback que será chamado quando o modal fechar.
     * @param {Function} callback 
     */
    onClose(callback) {
        this._onCloseCallback = callback;
    }

    /**
     * Fecha a janela modal removendo a classe de visibilidade.
     */
    close() {
        if (!this.overlay) return;
        this.overlay.classList.remove('active');
        if (this._onCloseCallback) {
            this._onCloseCallback();
            this._onCloseCallback = null; // Limpa para não disparar em modais futuros
        }
    }

    /**
     * Verifica se a modal esta visivel no momento.
     * @returns {boolean} True se ativa.
     */
    isOpen() {
        return this.overlay?.classList.contains('active');
    }

    /**
     * Atualiza apenas o titulo da modal em tempo de execucao.
     * @param {string} title 
     */
    setTitle(title) {
        if (this.titleEl) this.titleEl.textContent = title;
    }

    /**
     * Atualiza apenas o corpo da modal.
     * @param {string} content 
     */
    setBody(content) {
        if (this.bodyEl) this.bodyEl.innerHTML = content;
    }

    /**
     * Atualiza apenas o rodape da modal.
     * @param {string} content 
     */
    setFooter(content) {
        if (this.footerEl) this.footerEl.innerHTML = content;
    }

    /**
     * Abre um modal de confirmação com campo de justificativa obrigatório.
     * @param {string} title 
     * @param {string} message 
     * @returns {Promise<string|null>} Retorna a justificativa ou null se cancelado.
     */
    confirmJustification(title, message) {
        return new Promise((resolve) => {
            const content = `
                <div class="confirm-content">
                    <p class="mb-4">${message}</p>
                    <div class="form-group">
                        <label class="form-label">Justificativa (obrigatória)</label>
                        <textarea id="justification-text" class="form-textarea" placeholder="Descreva o motivo..." minlength="5" maxlength="140" required></textarea>
                    </div>
                </div>
            `;

            const footer = `
                <button class="btn btn-secondary" id="confirm-cancel">Cancelar</button>
                <button class="btn btn-danger" id="confirm-submit">Confirmar Ação</button>
            `;

            this.open(title, content, footer, {
                '#confirm-cancel': () => {
                    this.close();
                    resolve(null);
                },
                '#confirm-submit': () => {
                    const textarea = document.getElementById('justification-text');
                    const value = textarea?.value?.trim();
                    if (value && value.length >= 5) {
                        this.close();
                        resolve(value);
                    } else {
                        textarea?.classList.add('is-invalid');
                        textarea?.focus();
                    }
                },
                '#justification-text': {
                    keydown: (e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            document.getElementById('confirm-submit')?.click();
                        }
                    }
                }
            });

            setTimeout(() => document.getElementById('justification-text')?.focus(), 50);
        });
    }

    /**
     * Extrai automaticamente os dados de um formulário dentro do modal.
     * @param {string} [selector='form'] - Seletor do formulário.
     * @returns {Object|null} Objeto com os dados ou null se não encontrado.
     */
    getFormData(selector = 'form') {
        const form = this.bodyEl.querySelector(selector);
        if (!form) return null;
        const formData = new FormData(form);
        return Object.fromEntries(formData.entries());
    }

    /**
     * Vincula eventos de forma declarativa aos elementos da modal.
     * @private
     * @param {Object} eventMap 
     */
    _bindEvents(eventMap) {
        this._abortController = new AbortController();
        const { signal } = this._abortController;

        Object.entries(eventMap).forEach(([selector, config]) => {
            // Se o config for uma função, assume-se que é o callback de 'click'
            const events = typeof config === 'function' ? { click: config } : config;

            Object.entries(events).forEach(([eventType, callback]) => {
                this.modal.addEventListener(eventType, (e) => {
                    const target = e.target.closest(selector);
                    if (target && this.modal.contains(target)) {
                        callback.call(target, e);
                    }
                }, { signal });
            });
        });
    }

    /**
     * Limpa os listeners de eventos vinculados ao modal para evitar duplicidade.
     * @private
     */
    _clearEvents() {
        if (this._abortController) {
            this._abortController.abort();
            this._abortController = null;
        }
    }
}

/**
 * Singleton exportado para que toda a aplicacao use a mesma instancia da modal,
 * evitando multiplas camadas ou conflitos de estado.
 */
export const modal = new Modal();

