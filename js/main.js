/**
 * @file main.js
 * @description Ponto de entrada (Entry Point) da aplicacao Agenda Residência.
 * Responsavel por orquestrar a inicializacao de componentes core, banco de dados,
 * rede P2P, roteamento e gerenciamento global de estado da interface.
 */

import { Router } from './components/Router.js';
import { FireproofService } from './db/services/FireproofService.js';
import { Toast } from './components/Toast.js';
import { ConnectionModal } from './components/ConnectionModal.js';
import { Logger } from './utils/logger.js';
import { PWAManager } from './utils/pwaManager.js';
import { UIHelpers } from './utils/uiHelpers.js';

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
        console.log('🏗️ Iniciando aplicação...');
        try {
            // Inicializa Modal de Conexão
            window.connectionModal = new ConnectionModal();

            // Configura os ouvintes do PWA e botão de instalar
            PWAManager.init();

            // Inicializa modulo visual de logs do sistema
            Logger.init();

            // Configura informacoes do usuario local (apelido)
            this.setupUsuario();

            // Configura comportamento da barra lateral e menu responsivo
            UIHelpers.initSidebar({
                onPeerStatusClick: async () => {
                    const { peersMap } = await import('./db/services/NetworkService.js');
                    UIHelpers.showPeersModal(peersMap);
                }
            });

            // Inicializa persistência via Fireproof
            const { FireproofService } = await import('./db/services/FireproofService.js');
            await FireproofService.init();

            /**
             * Carregamento sob demanda (Lazy Loading) do servico de votacao.
             */
            const { VotacaoService } = await import('./db/services/VotacaoService.js');
            await VotacaoService.init();

            // Inicializa o roteador para lidar com navegacao via #hash
            this.router = new Router();

            // Inicia o observador de notificações/badges pendentes
            this.setupBadges();


            // Gerencia os FABs (Floating Action Buttons) globais para Mobile
            UIHelpers.initFABs(this);




            // Sincronia via URL (?sync=ABCDEF) - Suporte a QR Code Nativo
            const urlParams = new URLSearchParams(window.location.search);
            const syncCode = urlParams.get('sync');
            if (syncCode && syncCode.length >= 6) {
                const { IdentityService } = await import('./db/services/IdentityService.js');
                Toast.info('Sincronia via Link detectada...');
                IdentityService.conectarSalaSync(syncCode, (status) => {
                    Toast.info(status);
                    if (status.includes('concluída')) {
                        // Limpa a URL para evitar loops de recarregamento
                        const newUrl = window.location.origin + window.location.pathname + window.location.hash;
                        window.history.replaceState({}, document.title, newUrl);
                    }
                });
            }
            // Verificar se há uma atualização pendente para mostrar o Changelog
            if (localStorage.getItem('update_pending_changelog') === 'true') {
                localStorage.removeItem('update_pending_changelog');

                // Abre o changelog instanciando a página AboutPage silenciosamente para usar o método abrirChangelog()
                setTimeout(async () => {
                    const { AboutPage } = await import('./pages/AboutPage.js');
                    const about = new AboutPage();
                    // Precisamos registrar um container dummy se não estiver na página Sobre
                    about.container = document.createElement('div');
                    about.abrirChangelog();
                }, 1000); // 1s de delay para a UI carregar completamente antes de mostrar o modal
            }

            console.log('✅ Aplicação pronta.');
        } catch (error) {
            console.error('❌ Erro fatídico ao inicializar:', error);
            Toast.error('Erro crítico ao carregar a aplicação. Tente recarregar a página.');
        }
    }




    /**
     * Gerencia a identificacao do usuario no sistema distribuido.
     * Verifica o localStorage por um apelido existente ou solicita um novo.
     */
    setupUsuario() {
        let usuarioId = localStorage.getItem('usuarioId');

        // Gera um UUID persistente se ainda não existir (primeira abertura)
        if (!usuarioId) {
            document.body.classList.add('welcome-mode');
            this.mostrarModalBoasVindas();
        } else {
            // UUID já existe. Verifica se também tem nome de exibição.
            const displayName = localStorage.getItem('userDisplayName');
            if (!displayName) {
                // Migração: usuários antigos tênm nome no usuarioId → migrar
                localStorage.setItem('userDisplayName', usuarioId);
                const novoId = crypto.randomUUID();
                localStorage.setItem('usuarioId', novoId);
            }
            document.body.classList.remove('welcome-mode');
            UIHelpers.updateSidebarProfile(localStorage.getItem('userDisplayName'), localStorage.getItem('userAvatar'));
        }
    }

    /**
     * Renderiza e exibe um modal de configuracao inicial.
     */
    mostrarModalBoasVindas() {
        const overlay = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        const footer = document.getElementById('modal-footer');

        title.textContent = 'Bem-vindo ao Agenda Residência!';
        body.innerHTML = `
            <p class="mb-4">Este é um sistema colaborativo descentralizado. Para começar, identifique-se:</p>
            <div class="form-row" style="display: flex; gap: 1rem;">
                <input type="text" id="input-nome" class="form-input" placeholder="Nome" autofocus>
                <input type="text" id="input-sobrenome" class="form-input" placeholder="Sobrenome">
            </div>
            <p class="mt-4 text-sm text-gray-500">Seu nome será usado para identificar suas propostas e votos na rede.</p>
        `;
        footer.innerHTML = `<button class="btn btn-primary" id="btn-iniciar">Começar Agora</button>`;

        overlay.classList.add('active');

        const inputNome = document.getElementById('input-nome');
        const inputSobre = document.getElementById('input-sobrenome');
        const btn = document.getElementById('btn-iniciar');

        const save = () => {
            const n = inputNome.value.trim();
            const s = inputSobre.value.trim();
            if (n && s) {
                this.salvarUsuario(`${n} ${s}`);
            } else {
                import('./components/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome.'));
            }
        };

        // Atalho de teclado para confirmar apelido
        inputNome?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') inputSobre.focus();
        });
        inputSobre?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') save();
        });

        // Clique no botao de confirmar
        btn?.addEventListener('click', save);
    }

    /**
     * Persiste o nome de usuario e atualiza a sessao.
     * @param {string} valor - O nome digitado pelo usuario.
     */
    salvarUsuario(valor) {
        const displayName = valor?.trim();
        const partes = displayName ? displayName.split(' ').filter(p => p.length > 0) : [];

        if (partes.length < 2) {
            import('./components/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome para continuar.'));
            return;
        }

        // ID único persistente — NUNCA é o nome. Utilizado como chave em votações e na rede P2P.
        let usuarioId = localStorage.getItem('usuarioId');
        if (!usuarioId) {
            usuarioId = crypto.randomUUID();
            localStorage.setItem('usuarioId', usuarioId);
        }

        // Nome de exibição — apenas para UI. Não é usado como chave em nenhuma operação.
        localStorage.setItem('userDisplayName', displayName);

        let userEmoji = localStorage.getItem('userEmoji');
        if (!userEmoji) {
            import('./utils/emojis.js').then(({ ANIMAL_EMOJIS }) => {
                userEmoji = ANIMAL_EMOJIS[Math.floor(Math.random() * ANIMAL_EMOJIS.length)];
                localStorage.setItem('userEmoji', userEmoji);
                UIHelpers.updateSidebarProfile(displayName, localStorage.getItem('userAvatar'));
            });
        } else {
            UIHelpers.updateSidebarProfile(displayName, localStorage.getItem('userAvatar'));
        }

        document.body.classList.remove('welcome-mode');
        document.getElementById('modal-overlay').classList.remove('active');

        import('./components/Toast.js').then(m => m.Toast.success(`Bem-vindo, ${displayName}!`));

        // Inicializa o Onboarding Interativo apenas após o usuário se identificar
        import('./components/UserOnboarding.js').then(({ UserOnboarding }) => {
            UserOnboarding.init();
        });
    }



    /**
     * Exibe um modal detalhado com a lista de peers online e usuarios vistos recentemente.
     * @deprecated Use UIHelpers.showPeersModal
     */
    async mostrarListaPeers(peers) {
        UIHelpers.showPeersModal(peers);
    }

    /**
     * Sistema de monitoramento de alteracoes pendentes.
     * Atualiza o contador de votacoes em aberto no menu lateral.
     * @async
     */
    async setupBadges() {
        /**
         * Funcao interna de busca e contagem.
         */
        const atualizarBadges = async () => {
            try {
                const { VotacoesDAO } = await import('./db/daos/VotacoesDAO.js');
                const pendentes = await VotacoesDAO.listarPorStatus('pendente');

                // Limpa/Esconde badges atuais para evitar dados obsoletos
                const counts = {
                    instituicoes: 0,
                    certames: 0,
                    programas: 0,
                    votacoes: 0
                };

                // Mostra badge especifico no item "Votações" do menu lateral
                const badgeVotacoes = document.getElementById('badge-votacoes');
                if (badgeVotacoes) {
                    const usuarioId = localStorage.getItem('usuarioId');
                    // Filtra apenas as que o usuário AINDA NÃO VOTOU
                    const realmentePendentes = pendentes.filter(v =>
                        !v.votos.some(voto => voto.usuarioId === usuarioId)
                    );

                    if (realmentePendentes.length > 0) {
                        counts.votacoes = realmentePendentes.length;
                    }
                }

                UIHelpers.updateBadges(counts);
            } catch (error) {
                console.warn('Alerta: Erro ao sincronizar contadores de votação.', error);
            }
        };

        // Debounce para evitar sobrecarga durante sincronizações massivas (ex: 100+ votos chegando)
        let debounceTimer;
        const debouncedAtualizarBadges = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(atualizarBadges, 1000);
        };

        // Execucao inicial
        atualizarBadges();

        // Atualizacao periodica em background (Polling de 30s)
        setInterval(atualizarBadges, 30000);

        // Reacao imediata a mudanças no banco via Fireproof Subscriptions (com debounce)
        FireproofService.subscribe(debouncedAtualizarBadges);
    }


}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
