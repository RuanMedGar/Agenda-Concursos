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
            // [UX] Esconde a splash screen física assim que entramos na lógica JS principal.
            // Se houver modal de boas-vindas (IdentityUtils.setup), ele deve ser visível.
            document.getElementById('app-splash')?.classList.add('hidden');

            // [PRIORIDADE ABSOLUTA] Configura informações do usuário local (apelido e boas-vindas)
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

            // Iniciar o observador de notificações/badges pendentes
            BadgeService.init();

            // 🛡️ Sistema Imune: Notificações de Quarentena
            window.addEventListener('p2p-quarantine', (e) => {
                const { peerId, duration, reason } = e.detail;
                const minutes = Math.round(duration / 60000);
                let message = `⚠️ Peer ${peerId.slice(0, 6)} em quarentena por ${minutes} min.`;
                
                if (reason === 'spam') message += ' (Excesso de mensagens)';
                else if (reason === 'bad_schema') message += ' (Dados inválidos)';
                else if (reason === 'false_report') message += ' (Relato falso de erro)';
                else message += ' (Comportamento anômalo)';

                Toast.warning(message, 5000);
            });

            window.addEventListener('p2p-sync-rejected', (e) => {
                const { motivo, docId } = e.detail;
                Toast.error(`🛡️ Rede Protegida: Sync bloqueado (${motivo})`, 6000);
            });

            window.addEventListener('p2p-peer-banned', (e) => {
                const { peerId, reason } = e.detail;
                Toast.error(`🚫 Peer ${peerId.slice(0, 6)} banido por consenso da rede.`, 8000);
            });

            window.addEventListener('p2p-healed', (e) => {
                const { docId } = e.detail;
                Toast.success(`🧬 Autocura: Dados maliciosos expurgados (${docId.slice(0, 8)}).`, 4000);
            });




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
