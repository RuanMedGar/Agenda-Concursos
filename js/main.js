/**
 * @file main.js
 * @description Ponto de entrada (Entry Point) da aplicacao Agenda Residência.
 * Responsavel por orquestrar a inicializacao de componentes core, banco de dados,
 * rede P2P, roteamento e gerenciamento global de estado da interface.
 */

import { Router } from './components/features/Router.js';
import { FireproofService } from './db/services/FireproofService.js';
import { Toast } from './components/ui/Toast.js';
import { ConnectionModal } from './components/features/ConnectionModal.js';
import { Logger } from './utils/logger.js';
import { PWAManager } from './utils/pwaManager.js';
import { UIHelpers } from './utils/uiHelpers.js';
import { IdentityUtils } from './utils/identityUtils.js';
import { BadgeService } from './db/services/BadgeService.js';
import { InstanceService } from './db/services/InstanceService.js';


/**
 * @class App
 * @description Classe principal que controla o ciclo de vida do Front-end.
 */
class App {
    /**
     * Instancia o aplicativo e dispara a inicializacao assincrona.
     */
    constructor() {
        this.init();
    }

    /**
     * Inicializa os subsistemas da aplicacao.
     * @async
     * @returns {Promise<void>}
     */
    async init() {
        // console.log('🏗️ Iniciando aplicação...');
        try {
            // [PRIORIDADE ABSOLUTA] Configura informacoes do usuario local (apelido e boas-vindas)
            // Nada deve ser renderizado ou conectado antes do usuário ter uma identidade
            await IdentityUtils.setup();

            // Inicializa Modal de Conexão
            window.connectionModal = new ConnectionModal();

            // Configura os ouvintes do PWA e botão de instalar
            PWAManager.init();

            // Inicializa modulo visual de logs do sistema
            Logger.init();

            // Configura comportamento da barra lateral e menu responsivo
            UIHelpers.initSidebar({
                onPeerStatusClick: async () => {
                    const { peersMap } = await import('./db/services/NetworkService.js');
                    UIHelpers.showPeersModal(peersMap);
                }
            });

            // Inicializa persistência via Fireproof (Local p/ todas as abas)
            await FireproofService.init();

            /**
             * [Onda 4.3] Orquestração de Instância (Unicidade P2P)
             * Apenas a aba LÍDER inicializa o motor de rede e sincronia global.
             */
            InstanceService.runAsLeader(async () => {
                const { VotacaoService } = await import('./db/services/VotacaoService.js');
                await VotacaoService.init();
            });

            // Inicializa o roteador para lidar com navegacao via #hash
            this.router = new Router();

            // Inicia o observador de notificações/badges pendentes
            BadgeService.init();

            // Gerencia os FABs (Floating Action Buttons) globais para Mobile
            UIHelpers.initFABs(this);

            // Sincronia via URL (?sync=ABCDEF) - Suporte a QR Code Nativo
            this.checkSyncToken();

            // Verificar se há uma atualização pendente para mostrar o Changelog
            this.checkPendingChangelog();

            console.log('✅ Aplicação pronta.');
        } catch (error) {
            console.error('❌ Erro fatídico ao inicializar:', error);
            Toast.error('Erro crítico ao carregar a aplicação. Tente recarregar a página.');
        }
    }

    /**
     * Sincronia via URL (?sync=ABCDEF)
     */
    async checkSyncToken() {
        const urlParams = new URLSearchParams(window.location.search);
        const syncCode = urlParams.get('sync');
        if (syncCode && syncCode.length >= 6) {
            const { IdentityService } = await import('./db/services/IdentityService.js');
            Toast.info('Sincronia via Link detectada...');
            IdentityService.conectarSalaSync(syncCode, (status) => {
                Toast.info(status);
                if (status.includes('concluída')) {
                    const newUrl = window.location.origin + window.location.pathname + window.location.hash;
                    window.history.replaceState({}, document.title, newUrl);
                }
            });
        }
    }

    /**
     * Verifica se há uma atualização pendente para mostrar o Changelog
     */
    checkPendingChangelog() {
        if (localStorage.getItem('update_pending_changelog') === 'true') {
            localStorage.removeItem('update_pending_changelog');
            setTimeout(async () => {
                const { AboutPage } = await import('./pages/AboutPage.js');
                const about = new AboutPage();
                about.container = document.createElement('div');
                about.abrirChangelog();
            }, 1000);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
