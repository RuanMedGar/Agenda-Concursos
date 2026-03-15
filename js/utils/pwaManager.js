/**
 * @file pwaManager.js
 * @description Utilitário para gerenciar o ciclo de vida do PWA, instalações e atualizações.
 */

export const PWAManager = {
    deferredPrompt: null,

    /**
     * Inicializa os ouvintes de evento para instalação do PWA.
     */
    init() {
        this.installContainer = document.getElementById('install-pwa-container');
        this.btnInstall = document.getElementById('btn-install-pwa');

        this.setupEventListeners();
    },

    /**
     * Configura os ouvintes de eventos nativos do navegador.
     */
    setupEventListeners() {
        window.addEventListener('beforeinstallprompt', (e) => {
            // Previne que o Chrome Android mostre o mini-infobar automático
            e.preventDefault();

            // Guarda o evento para acionar mais tarde
            this.deferredPrompt = e;

            // Exibe nosso botão amigável de instalação
            if (this.installContainer) {
                this.installContainer.style.display = 'block';
            }
        });

        if (this.btnInstall) {
            this.btnInstall.addEventListener('click', async () => {
                await this.install();
            });
        }

        window.addEventListener('appinstalled', (evt) => {
            console.log('[PWA] Aplicativo instalado com sucesso pelo prompt.');
            this.hideInstallButton();
            this.deferredPrompt = null;
        });
    },

    /**
     * Dispara o prompt nativo de instalação.
     */
    async install() {
        if (!this.deferredPrompt) return;

        // Esconde nosso botão
        this.hideInstallButton();

        // Exibe o prompt nativo
        this.deferredPrompt.prompt();

        // Aguarda a escolha do usuário
        const { outcome } = await this.deferredPrompt.userChoice;
        console.log(`[PWA] Escolha do usuário na instalação: ${outcome}`);

        // Limpa a promessa
        this.deferredPrompt = null;
    },

    /**
     * Esconde o botão de instalação da interface.
     */
    hideInstallButton() {
        if (this.installContainer) {
            this.installContainer.style.display = 'none';
        }
    }
};
