
/**
 * Captura o evento de instalação o mais cedo possível, 
 * mesmo antes do objeto ser inicializado pelo main.js.
 */
window.addEventListener('beforeinstallprompt', (e) => {
    // Previne que o Chrome Android mostre o mini-infobar automático
    e.preventDefault();

    // Guarda o evento para acionar mais tarde
    PWAManager.deferredPrompt = e;

    // Se o container já estiver pronto (init já rodou), mostra agora
    if (PWAManager.installContainer) {
        PWAManager.installContainer.style.display = 'block';
    }
});

export const PWAManager = {
    deferredPrompt: null,
    installContainer: null,
    btnInstall: null,

    /**
     * Inicializa as referências de interface e as associa ao evento capturado.
     */
    init() {
        this.installContainer = document.getElementById('install-pwa-container');
        this.btnInstall = document.getElementById('btn-install-pwa');

        // Se o evento disparou ANTES do init, mostramos o botão agora
        if (this.deferredPrompt && this.installContainer) {
            this.installContainer.style.display = 'block';
        }

        this.setupEventListeners();
    },

    /**
     * Configura os demais ouvintes de eventos (instalação concluída e clique).
     */
    setupEventListeners() {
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
