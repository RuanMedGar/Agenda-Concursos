/**
 * @file main.js
 * @description Ponto de entrada (Entry Point) da aplicacao Agenda Residência.
 * Responsavel por orquestrar a inicializacao de componentes core, banco de dados,
 * rede P2P, roteamento e gerenciamento global de estado da interface.
 */

import { Router } from './components/Router.js';
import { Toast } from './components/Toast.js';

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
            // Inicializa modulo visual de logs do sistema
            this.setupLogs();

            // Configura informacoes do usuario local (apelido)
            this.setupUsuario();

            // Configura comportamento da barra lateral e menu responsivo
            this.setupSidebar();

            /**
             * Carregamento sob demanda (Lazy Loading) do servico de votacao.
             * Isso garante que a UI basica carregue mesmo se houver demora na rede.
             */
            const { VotacaoService } = await import('./db/VotacaoService.js');
            await VotacaoService.init();

            // Inicializa o roteador para lidar com navegacao via #hash
            new Router();

            // Inicia o observador de notificações/badges pendentes
            this.setupBadges();

            console.log('✅ Aplicação pronta.');
        } catch (error) {
            console.error('❌ Erro fatídico ao inicializar:', error);
            Toast.error('Erro crítico ao carregar a aplicação. Tente recarregar a página.');
        }
    }

    /**
     * Intercepta os consoles nativos do navegador e os apresenta também no Modal de Logs.
     */
    setupLogs() {
        const logsContent = document.getElementById('logs-content');
        const overlay = document.getElementById('logs-modal-overlay');
        const btnOpenLogs = document.getElementById('btn-open-logs');
        const btnCloseLogs = document.getElementById('logs-modal-close');
        const btnClearLogs = document.getElementById('btn-clear-logs');

        const appendLog = (msg, type = 'INFO') => {
            if (!logsContent) return;
            const time = new Date().toLocaleTimeString();
            let color = '#a3e635'; // verde info
            if (type === 'WARN') color = '#fbbf24'; // amarelo warning
            if (type === 'ERROR') color = '#f87171'; // vermelho erro

            const line = document.createElement('div');
            line.style.color = color;
            line.textContent = `[${time}] [${type}] ${typeof msg === 'object' ? JSON.stringify(msg) : msg}`;
            logsContent.appendChild(line);
            logsContent.scrollTop = logsContent.scrollHeight;
        };

        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        console.log = (...args) => {
            originalLog(...args);
            appendLog(args.join(' '), 'INFO');
        };

        console.warn = (...args) => {
            originalWarn(...args);
            appendLog(args.join(' '), 'WARN');
        };

        console.error = (...args) => {
            originalError(...args);
            appendLog(args.join(' '), 'ERROR');
        };

        btnOpenLogs?.addEventListener('click', () => overlay.classList.add('active'));
        btnCloseLogs?.addEventListener('click', () => overlay.classList.remove('active'));

        // Fechar ao clicar fora da modal
        overlay?.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        });

        btnClearLogs?.addEventListener('click', () => {
            if (logsContent) logsContent.innerHTML = '';
        });
    }

    /**
     * Gerencia a identificacao do usuario no sistema distribuido.
     * Verifica o localStorage por um apelido existente ou solicita um novo.
     */
    setupUsuario() {
        let usuarioId = localStorage.getItem('usuarioId');

        if (!usuarioId) {
            // Se for a primeira vez do usuario, mostra o modal de boas-vindas
            this.mostrarModalBoasVindas();
        } else {
            // Se ja tem nome, atualiza o texto na interface
            this.atualizarDisplayUsuario(usuarioId);
        }

        // Evento para o usuario trocar seu apelido a qualquer momento
        document.getElementById('btn-change-user')?.addEventListener('click', () => {
            const novoUsuario = prompt('Digite seu novo apelido:', usuarioId);
            if (novoUsuario && novoUsuario.trim()) {
                usuarioId = novoUsuario.trim();
                localStorage.setItem('usuarioId', usuarioId);
                this.atualizarDisplayUsuario(usuarioId);
                Toast.success(`Identidade atualizada: ${usuarioId}!`);
            }
        });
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
            <p class="mb-4">Este é um sistema colaborativo descentralizado. Para começar, informe seu apelido público:</p>
            <input type="text" id="input-usuario" class="form-input" placeholder="Ex: Dr. Fulano" autofocus>
            <p class="mt-4 text-sm text-gray-500">Seu apelido será usado para identificar suas propostas e votos na rede.</p>
        `;
        footer.innerHTML = `<button class="btn btn-primary" id="btn-iniciar">Começar Agora</button>`;

        overlay.classList.add('active');

        const input = document.getElementById('input-usuario');
        const btn = document.getElementById('btn-iniciar');

        // Atalho de teclado para confirmar apelido
        input?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.salvarUsuario(input.value);
        });

        // Clique no botao de confirmar
        btn?.addEventListener('click', () => this.salvarUsuario(input.value));
    }

    /**
     * Persiste o nome de usuario e atualiza a sessao.
     * @param {string} valor - O nome digitado pelo usuario.
     */
    salvarUsuario(valor) {
        const usuarioId = valor?.trim();
        if (!usuarioId) {
            Toast.error('Por favor, informe um apelido válido.');
            return;
        }

        localStorage.setItem('usuarioId', usuarioId);
        this.atualizarDisplayUsuario(usuarioId);
        document.getElementById('modal-overlay').classList.remove('active');
        Toast.success(`Bem-vindo, ${usuarioId}!`);
    }

    /**
     * Atualiza o nome de usuario exibido no topo da tela.
     * @param {string} usuarioId - Apelido do usuario.
     */
    atualizarDisplayUsuario(usuarioId) {
        const display = document.getElementById('user-display');
        if (display) {
            display.textContent = `Olá, ${usuarioId}`;
        }
    }

    /**
     * Configura interacoes da barra lateral e comportamentos responsivos (Mobile).
     */
    setupSidebar() {
        const menuToggle = document.getElementById('menu-toggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');

        // Alterna abertura da sidebar (Hamburguer Menu)
        menuToggle?.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            mainContent.classList.toggle('expanded');
        });

        // Fecha sidebar automaticamente ao clicar em um link no mobile
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                    mainContent.classList.add('expanded');
                }
            });
        });

        // Fecha sidebar ao clicar fora dela no mobile (Overlay logico)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !menuToggle.contains(e.target) &&
                sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                mainContent.classList.add('expanded');
            }
        });

        // Clique no widget de status da rede para ver quem esta conectado
        document.getElementById('st-item-peers')?.addEventListener('click', async () => {
            const { peersMap } = await import('./db/NetworkService.js');
            this.mostrarListaPeers(peersMap);
        });
    }

    /**
     * Exibe um modal detalhado com a lista de peers online e usuarios vistos recentemente.
     * @param {Object} peers - Mapa de peers fornecido pelo NetworkService.
     */
    mostrarListaPeers(peers) {
        const overlay = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        const footer = document.getElementById('modal-footer');

        const onlineIds = Object.keys(peers);
        const recentPeersData = localStorage.getItem('recent_peers');
        const recentPeers = recentPeersData ? JSON.parse(recentPeersData) : [];

        // Filtra offline: estao nos recentes mas nao estao na lista ativa de peers
        const offlineRecent = recentPeers.filter(rp => !onlineIds.includes(rp.peerId));

        title.textContent = '👥 Rede de Usuários';
        body.innerHTML = `
            <div class="peers-list" style="display: flex; flex-direction: column; gap: 1.5rem;">
                <div>
                    <h4 style="font-size: 0.65rem; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;">Online Agora (${onlineIds.length})</h4>
                    ${onlineIds.length === 0
                ? '<p style="font-size: 0.875rem; color: #6b7280; padding: 0.5rem 0;">Apenas você está online no momento.</p>'
                : `<ul style="list-style: none; padding: 0; margin: 0;">
                            ${onlineIds.map(id => `
                                <li style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6;">
                                    <span class="status-dot active"></span>
                                    <div style="display: flex; flex-direction: column;">
                                        <span style="font-weight: 500; font-size: 0.875rem; color: var(--text-color);">${peers[id].nick || 'Usuário Anônimo'}</span>
                                        <span style="font-size: 0.75rem; color: #9ca3af; font-family: monospace;">ID: ${id.slice(0, 12)}...</span>
                                    </div>
                                </li>
                            `).join('')}
                        </ul>`
            }
                </div>

                ${offlineRecent.length > 0 ? `
                <div>
                    <h4 style="font-size: 0.65rem; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;">Vistos Recentemente (Offline)</h4>
                    <ul style="list-style: none; padding: 0; margin: 0;">
                        ${offlineRecent.map(p => `
                            <li style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6; opacity: 0.6;">
                                <span class="status-dot"></span>
                                <div style="display: flex; flex-direction: column;">
                                    <span style="font-weight: 500; font-size: 0.875rem; color: #4b5563;">${p.nick}</span>
                                    <span style="font-size: 0.75rem; color: #9ca3af;">Última vez visto: ${new Date(p.lastSeen).toLocaleString()}</span>
                                </div>
                            </li>
                        `).join('')}
                    </ul>
                </div>
                ` : ''}
            </div>
        `;
        footer.innerHTML = `<button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('active')">Fechar</button>`;

        overlay.classList.add('active');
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
                ['instituicoes', 'certames', 'programas', 'votacoes'].forEach(entidade => {
                    const badge = document.getElementById(`badge-${entidade}`);
                    if (badge) {
                        badge.classList.add('hidden');
                    }
                });

                // Mostra badge especifico no item "Votações" do menu lateral
                const badgeVotacoes = document.getElementById('badge-votacoes');
                if (badgeVotacoes) {
                    if (pendentes.length > 0) {
                        badgeVotacoes.textContent = pendentes.length;
                        badgeVotacoes.classList.remove('hidden');
                    } else {
                        badgeVotacoes.classList.add('hidden');
                    }
                }
            } catch (error) {
                console.warn('Alerta: Erro ao sincronizar contadores de votação.', error);
            }
        };

        // Execucao inicial
        atualizarBadges();

        // Atualizacao periodica em background (Polling de 30s)
        setInterval(atualizarBadges, 30000);

        // Reacao imediata a eventos disparados pelo VotacaoService
        window.addEventListener('votacaoChanged', atualizarBadges);
    }
}

/**
 * Ponto de ignicao: Aguarda o DOM estar pronto para instanciar o app.
 */
document.addEventListener('DOMContentLoaded', () => {
    new App();
});

