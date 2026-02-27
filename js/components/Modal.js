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
     * @param {string} content - HTML ou texto para o corpo da modal.
     * @param {string} [footer=''] - (Opcional) HTML para o rodape.
     */
    open(title, content, footer = '') {
        if (!this.overlay || !this.modal) return;

        this.titleEl.textContent = title;
        this.bodyEl.innerHTML = content;
        this.footerEl.innerHTML = footer;

        // Ativa a classe CSS que torna a modal visivel (ex: display: block ou opacity: 1)
        this.overlay.classList.add('active');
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

            this.open(title, content, footer);

            const textarea = document.getElementById('justification-text');
            textarea.focus();

            const handleCancel = () => {
                this.close();
                resolve(null);
            };

            const handleSubmit = () => {
                const value = textarea.value.trim();
                if (value.length < 5) {
                    textarea.classList.add('is-invalid');
                    textarea.focus();
                    return;
                }
                this.close();
                resolve(value);
            };

            document.getElementById('confirm-cancel').addEventListener('click', handleCancel);
            document.getElementById('confirm-submit').addEventListener('click', handleSubmit);

            // Sucesso ao apertar Ctrl+Enter
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleSubmit();
                }
            });
        });
    }
}

/**
 * Singleton exportado para que toda a aplicacao use a mesma instancia da modal,
 * evitando multiplas camadas ou conflitos de estado.
 */
export const modal = new Modal();

