/**
 * @file main.js
 * @description Ponto de entrada (Entry Point) da aplicacao Agenda Residência.
 * Responsavel por orquestrar a inicializacao de componentes core, banco de dados,
 * rede P2P, roteamento e gerenciamento global de estado da interface.
 */

import { Router } from './components/Router.js';
import { FireproofService } from './db/services/FireproofService.js';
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

            // Configura os ouvintes do PWA e botão de instalar
            this.setupPWA();

            // Configura UI de Sincronia QR no Modal de Status
            this.setupSyncUI();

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
        const statusOverlay = document.getElementById('status-modal-overlay');
        const btnShowStatus = document.getElementById('btn-show-status');
        const btnCloseStatus = document.getElementById('status-modal-close');
        const btnOpenLogs = document.getElementById('btn-open-logs');
        const btnCloseLogs = document.getElementById('logs-modal-close');
        const btnClearLogs = document.getElementById('btn-clear-logs');
        const badge = document.getElementById('status-badge');

        const appendLog = (msg, type = 'INFO') => {
            if (!logsContent) return;
            const time = new Date().toLocaleTimeString();
            let color = '#a3e635'; // verde info
            if (type === 'WARN') color = '#fbbf24'; // amarelo warning
            if (type === 'ERROR') color = '#f87171'; // vermelho erro

            const line = document.createElement('div');
            line.style.color = color;

            // Tratamento melhorado para objetos e erros
            let text = msg;
            if (msg instanceof Error) {
                text = `${msg.message}\n${msg.stack}`;
            } else if (typeof msg === 'object') {
                try {
                    text = JSON.stringify(msg, (key, value) =>
                        typeof value === 'bigint' ? value.toString() : value, 2);
                } catch (e) {
                    text = String(msg);
                }
            }

            line.textContent = `[${time}] [${type}] ${text}`;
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
            appendLog(args.map(arg => arg instanceof Error ? `${arg.message}\n${arg.stack}` : arg).join(' '), 'ERROR');
        };

        // Captura erros globais não tratados
        window.addEventListener('error', (event) => {
            appendLog(`Erro não capturado: ${event.message} em ${event.filename}:${event.lineno}`, 'ERROR');
        });

        window.addEventListener('unhandledrejection', (event) => {
            appendLog(`Promessa rejeitada sem tratamento: ${event.reason}`, 'ERROR');
        });

        // Status Modal
        btnShowStatus?.addEventListener('click', async () => {
            statusOverlay.classList.add('active');
            const { peersMap, selfId } = await import('./db/services/NetworkService.js');
            this.atualizarListaPeersNoModal(peersMap, selfId);
        });
        btnCloseStatus?.addEventListener('click', () => statusOverlay.classList.remove('active'));

        // Logs Modal
        btnOpenLogs?.addEventListener('click', () => {
            statusOverlay.classList.remove('active');
            overlay.classList.add('active');
        });
        btnCloseLogs?.addEventListener('click', () => overlay.classList.remove('active'));

        btnClearLogs?.addEventListener('click', () => {
            if (logsContent) logsContent.innerHTML = '';
        });

        // Donate Modal
        const donateOverlay = document.getElementById('donate-modal-overlay');
        const btnShowDonate = document.getElementById('btn-show-donate');
        const btnCloseDonate = document.getElementById('donate-modal-close');

        btnShowDonate?.addEventListener('click', () => donateOverlay.classList.add('active'));
        btnCloseDonate?.addEventListener('click', () => donateOverlay.classList.remove('active'));

        // Copy PIX Code
        document.getElementById('btn-copy-pix')?.addEventListener('click', () => {
            const pixCode = "00020126580014BR.GOV.BCB.PIX01362cab2fe5-c5c7-4085-a074-9f432d90bf585204000053039865802BR5925MEDCOLLAB SERVICOS MEDICO6009SAO PAULO61080540900062250521PpNbGLoX7KEiMWm1i5t6r6304445B";
            navigator.clipboard.writeText(pixCode).then(() => {
                Toast.success('Código PIX copiado com sucesso! 🎉');
                const btn = document.getElementById('btn-copy-pix');
                if (btn) {
                    const originalHtml = btn.innerHTML;
                    btn.innerHTML = '<i class="ph ph-check"></i> Copiado!';
                    setTimeout(() => {
                        btn.innerHTML = originalHtml;
                    }, 2000);
                }
            }).catch(err => {
                console.error('Erro ao copiar:', err);
                Toast.error('Erro ao copiar código. Tente selecionar e copiar manualmente.');
            });
        });

        // Fechar ao clicar fora
        window.addEventListener('click', (e) => {
            // Se estiver no modo de boas-vindas, bloqueia o fechamento de qualquer overlay por clique fora
            if (document.body.classList.contains('welcome-mode')) return;

            if (e.target === overlay) overlay.classList.remove('active');
            if (e.target === statusOverlay) statusOverlay.classList.remove('active');
            if (e.target === donateOverlay) donateOverlay.classList.remove('active');
        });

        // Observer para atualizar o badge e contador do botão flutuante
        const observer = new MutationObserver(() => {
            const stTrystero = document.getElementById('st-trystero')?.textContent;
            const peersCount = document.getElementById('st-peers')?.textContent || '0';
            const floatingCounter = document.getElementById('floating-peers-count');

            if (floatingCounter) floatingCounter.textContent = peersCount;

            badge.className = 'status-badge';
            if (stTrystero === 'Conectado') badge.classList.add('online');
            else if (stTrystero === 'Standby') badge.classList.add('connecting');
            else badge.classList.add('offline');

            // Se o modal de status estiver aberto, atualiza a lista se o número de peers mudar
            if (statusOverlay.classList.contains('active')) {
                import('./db/services/NetworkService.js').then(({ peersMap, selfId }) => {
                    this.atualizarListaPeersNoModal(peersMap, selfId);
                });
            }
        });

        const stLabel = document.getElementById('st-trystero');
        const peersLabel = document.getElementById('st-peers');
        if (stLabel) {
            observer.observe(stLabel, { characterData: true, childList: true, subtree: true });
        }
        if (peersLabel) {
            observer.observe(peersLabel, { characterData: true, childList: true, subtree: true });
        }
    }

    /**
     * Atualiza a lista de peers exibida dentro do modal de status.
     * @param {Object} peers - Mapa de peers ativos.
     */
    atualizarListaPeersNoModal(peers, selfId) {
        const listEl = document.getElementById('status-peers-list');
        if (!listEl) return;

        const onlineIds = Object.keys(peers);
        const recentPeersData = localStorage.getItem('recent_peers');
        const recentPeers = recentPeersData ? JSON.parse(recentPeersData) : [];
        const offlineRecent = recentPeers.filter(rp => !onlineIds.includes(rp.peerId)).slice(0, 5); // Mostra no máximo 5 offline

        let html = '';

        // Seção "Você"
        if (selfId) {
            const meuNick = localStorage.getItem('userDisplayName') || localStorage.getItem('usuarioId') || 'Você';
            html += `
                <div style="margin-bottom: 1rem; padding: 0.75rem; background: var(--bg-light); border-radius: 0.5rem; border: 1px solid var(--border);">
                    <div style="font-size: 0.65rem; font-weight: 700; color: var(--primary); text-transform: uppercase; margin-bottom: 0.25rem;">Sua Identidade na Rede</div>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span class="status-dot active"></span>
                        <div style="display: flex; flex-direction: column;">
                            <span style="font-weight: 600; font-size: 0.875rem;">${meuNick}</span>
                            <span style="font-size: 0.7rem; color: #6b7280; font-family: monospace; word-break: break-all;">ID: ${selfId}</span>
                        </div>
                    </div>
                </div>
            `;
        }

        if (onlineIds.length === 0 && offlineRecent.length === 0) {
            html += '<p style="font-size: 0.875rem; color: #6b7280; padding: 0.5rem 0;">Apenas você está na rede no momento.</p>';
        } else {
            html += `
                <ul style="list-style: none; padding: 0; margin: 0; max-height: 200px; overflow-y: auto;">
                    ${onlineIds.map(id => `
                        <li style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid rgba(0,0,0,0.05);">
                            <span class="status-dot active" style="width: 6px; height: 6px;"></span>
                            <div style="display: flex; flex-direction: column;">
                                <span style="font-weight: 500; font-size: 0.875rem;">${peers[id].nick || 'Anônimo'}</span>
                                <span style="font-size: 0.65rem; color: #9ca3af; font-family: monospace;">${id.slice(0, 8)}...</span>
                            </div>
                        </li>
                    `).join('')}
                    ${offlineRecent.map(p => `
                        <li style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid rgba(0,0,0,0.05); opacity: 0.5;">
                            <span class="status-dot" style="width: 6px; height: 6px;"></span>
                            <div style="display: flex; flex-direction: column;">
                                <span style="font-weight: 500; font-size: 0.875rem;">${p.nick}</span>
                                <span style="font-size: 0.65rem; color: #9ca3af;">Visto em ${new Date(p.lastSeen).toLocaleDateString()}</span>
                            </div>
                        </li>
                    `).join('')}
                </ul>
            `;
        }

        listEl.innerHTML = html;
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
            this._atualizarHeader(localStorage.getItem('userDisplayName'), localStorage.getItem('userAvatar'));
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
                import('../components/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome.'));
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
            import('../components/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome para continuar.'));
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
            const emojis = ['🐶', '🐱', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🦉', '🦅', '🦆', '🦋', '🐢', '🦖', '🐳', '🐬', '🌲', '🌵', '🌻', '🍄', '🌍', '🌋', '⛺', '🚀'];
            userEmoji = emojis[Math.floor(Math.random() * emojis.length)];
            localStorage.setItem('userEmoji', userEmoji);
        }

        this._atualizarHeader(displayName, localStorage.getItem('userAvatar'));

        document.body.classList.remove('welcome-mode');
        document.getElementById('modal-overlay').classList.remove('active');

        import('../components/Toast.js').then(m => m.Toast.success(`Bem-vindo, ${displayName}!`));
    }

    /**
     * Atualiza o nome de usuario exibido no topo da tela.
     * @param {string} nome - Apelido do usuario.
     * @param {string} avatarBase64 - Base64 da imagem do avatar.
     */
    _atualizarHeader(nome, avatarBase64) {
        // Apenas manteve a função para compatibilidade, já que o avatar da sidebar foi removido.
    }

    /**
     * Configura interacoes da barra lateral e comportamentos responsivos (Mobile).
     */
    setupSidebar() {
        const menuToggle = document.getElementById('menu-toggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');
        const btnCollapseDesktop = document.getElementById('btn-collapse-sidebar');
        const sidebarOverlay = document.getElementById('sidebar-overlay');

        const toggleSidebar = () => {
            const isMobile = window.innerWidth <= 768;

            if (isMobile) {
                const isOpen = sidebar.classList.toggle('open');
                mainContent.classList.toggle('expanded');
                sidebarOverlay?.classList.toggle('active', isOpen);

                if (isOpen) {
                    document.documentElement.classList.add('no-scroll');
                    document.body.classList.add('no-scroll');
                } else {
                    document.documentElement.classList.remove('no-scroll');
                    document.body.classList.remove('no-scroll');
                }
            } else {
                sidebar.classList.toggle('collapsed');
                mainContent.classList.toggle('expanded');
                document.body.classList.toggle('menu-collapsed');
            }
        };

        // Alterna abertura da sidebar
        menuToggle?.addEventListener('click', toggleSidebar);

        // Botão dedicado de collapse no Desktop
        btnCollapseDesktop?.addEventListener('click', toggleSidebar);

        // Fecha ao clicar no overlay
        sidebarOverlay?.addEventListener('click', toggleSidebar);

        // Fecha sidebar automaticamente ao clicar em um link no mobile
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                    toggleSidebar();
                }
            });
        });

        // Fecha sidebar ao clicar fora dela no mobile (Overlay logico via clique no documento)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !menuToggle.contains(e.target) &&
                !sidebarOverlay?.contains(e.target) &&
                sidebar.classList.contains('open')) {
                toggleSidebar();
            }
        });

        // Clique no widget de status da rede para ver quem esta conectado
        document.getElementById('st-item-peers')?.addEventListener('click', async () => {
            const { peersMap } = await import('./db/services/NetworkService.js');
            this.mostrarListaPeers(peersMap);
        });

        // Configura o compartilhamento do app
        this.setupShare();

        // Adiciona suporte a Swipe para abrir/fechar a sidebar no mobile
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        document.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].clientX;
            touchStartY = e.changedTouches[0].clientY;
        }, { passive: true });

        document.addEventListener('touchend', e => {
            touchEndX = e.changedTouches[0].clientX;
            touchEndY = e.changedTouches[0].clientY;

            if (window.innerWidth > 768) return;

            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;

            // Confirma se foi um arrasto intencionalmente horizontal (tolerância de ângulo)
            if (Math.abs(diffX) > Math.abs(diffY) * 0.6) {
                const SWIPE_THRESHOLD = 40; // Precisa arrastar menos pixels para ativar
                const EDGE_THRESHOLD = 80; // Margem de 80px a partir do canto esquerdo da tela

                // Swipe para a Direita (Abrir)
                if (diffX > SWIPE_THRESHOLD && touchStartX < EDGE_THRESHOLD) {
                    sidebar.classList.add('open');
                    mainContent.classList.remove('expanded');
                }

                // Swipe para a Esquerda (Fechar)
                if (diffX < -SWIPE_THRESHOLD && sidebar.classList.contains('open')) {
                    sidebar.classList.remove('open');
                    mainContent.classList.add('expanded');
                }
            }
        }, { passive: true });
    }

    /**
     * Configura o botão de compartilhamento no menu lateral.
     */
    setupShare() {
        const btnShareFloat = document.getElementById('btn-share-app-float');

        const handleShare = async () => {
            const shareData = {
                title: 'Agenda Residência',
                text: 'Acompanhe as provas de residência médica de forma colaborativa e descentralizada!',
                url: 'https://agendaresidencia.netlify.app'
            };

            try {
                if (navigator.share) {
                    await navigator.share(shareData);
                } else {
                    await navigator.clipboard.writeText(shareData.url);
                    import('./components/Toast.js').then(m => m.Toast.success('Link copiado para a área de transferência!'));
                }
            } catch (err) {
                console.error('[App] Erro ao compartilhar:', err);
            }
        };

        btnShareFloat?.addEventListener('click', handleShare);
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
                    const usuarioId = localStorage.getItem('usuarioId');
                    // Filtra apenas as que o usuário AINDA NÃO VOTOU
                    const realmentePendentes = pendentes.filter(v =>
                        !v.votos.some(voto => voto.usuarioId === usuarioId)
                    );

                    if (realmentePendentes.length > 0) {
                        badgeVotacoes.textContent = realmentePendentes.length;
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

        // Reacao imediata a mudanças no banco via Fireproof Subscriptions
        FireproofService.subscribe(atualizarBadges);
    }

    /**
     * Intercepta o evento nativo 'beforeinstallprompt' para controlar a UI
     * de instalação do PWA e customizar o momento e a aparência do botão "Instalar".
     */
    setupPWA() {
        let deferredPrompt;
        const installContainer = document.getElementById('install-pwa-container');
        const btnInstall = document.getElementById('btn-install-pwa');

        window.addEventListener('beforeinstallprompt', (e) => {
            // Previne que o Chrome Android mostre o mini-infobar automático caso queira (opcional)
            e.preventDefault();

            // Guarda o evento para acionar mais tarde
            deferredPrompt = e;

            // Exibe nosso botão amigável de instalação no menu lateral
            if (installContainer) {
                installContainer.style.display = 'block';
            }
        });

        if (btnInstall) {
            btnInstall.addEventListener('click', async () => {
                // Esconde nosso botão
                installContainer.style.display = 'none';

                // Exibe o prompt nativo de instalação do Sistema/Browser
                if (deferredPrompt) {
                    deferredPrompt.prompt();

                    // Aguarda o usuário responder ao prompt nativo
                    const { outcome } = await deferredPrompt.userChoice;
                    console.log(`[PWA] Escolha do usuário na instalação: ${outcome}`);

                    // Limpa a promessa pois ela só pode ser usada uma vez
                    deferredPrompt = null;
                }
            });
        }

        window.addEventListener('appinstalled', (evt) => {
            console.log('[PWA] Aplicativo instalado com sucesso pelo prompt.');
            if (installContainer) {
                installContainer.style.display = 'none';
            }
            deferredPrompt = null;
        });
    }

    /**
     * Gerencia a geração e leitura de QR Codes para sincronia rápida entre dispositivos.
     */
    setupSyncUI() {
        const btnStartScanner = document.getElementById('btn-start-scanner');
        const btnStopScanner = document.getElementById('btn-stop-scanner');
        const qrContainer = document.getElementById('qr-container');
        const scannerContainer = document.getElementById('scanner-container');
        const qrCodeDisplay = document.getElementById('qr-code-display');

        if (!btnStartScanner) return;

        let html5QrcodeScanner = null;

        const stopScanner = async () => {
            if (html5QrcodeScanner) {
                try { await html5QrcodeScanner.clear(); } catch (e) { }
                html5QrcodeScanner = null;
            }
            scannerContainer?.classList.add('hidden');
            qrContainer?.classList.remove('hidden');
        };

        // Ao abrir o modal de status (através do observer ou clique), gera o QR do próprio código
        const statusOverlay = document.getElementById('status-modal-overlay');
        const observer = new MutationObserver(async () => {
            if (statusOverlay.classList.contains('active')) {
                const { IdentityService } = await import('./db/services/IdentityService.js');
                const myRoomCode = IdentityService.gerarCodigo();
                const syncUrl = `${window.location.origin}${window.location.pathname}?sync=${myRoomCode}`;

                // Carrega QRCode.js se necessário
                if (!window.QRCode) {
                    const script = document.createElement('script');
                    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
                    document.head.appendChild(script);
                    await new Promise(r => script.onload = r);
                }

                if (qrCodeDisplay) {
                    qrCodeDisplay.innerHTML = '';
                    new QRCode(qrCodeDisplay, {
                        text: syncUrl,
                        width: 160,
                        height: 160,
                        colorDark: "#4f46e5",
                        colorLight: "#ffffff"
                    });
                }

                // Inicia a escuta da sala passivamente
                IdentityService.conectarSalaSync(myRoomCode, (status) => {
                    const statusText = document.querySelector('#qr-container .text-muted');
                    if (statusText) statusText.textContent = status;
                    if (status.includes('concluída')) {
                        import('./components/Toast.js').then(m => m.Toast.success('Sincronia concluída!'));
                    }
                });
            } else {
                // Ao fechar o modal, para o scanner e desconecta sala temporária
                stopScanner();
                import('./db/services/IdentityService.js').then(m => m.IdentityService.desconectarSala());
            }
        });

        observer.observe(statusOverlay, { attributes: true, attributeFilter: ['class'] });

        // Ação de Iniciar Scanner
        btnStartScanner.addEventListener('click', async () => {
            qrContainer.classList.add('hidden');
            scannerContainer.classList.remove('hidden');

            if (!window.Html5QrcodeScanner) {
                const script = document.createElement('script');
                script.src = 'https://unpkg.com/html5-qrcode';
                document.head.appendChild(script);
                await new Promise(r => script.onload = r);
            }

            html5QrcodeScanner = new Html5QrcodeScanner("qr-reader", {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0
            }, false);

            html5QrcodeScanner.render(async (decodedText) => {
                let codeToJoin = decodedText;
                if (decodedText.includes('sync=')) {
                    const urlData = new URL(decodedText);
                    codeToJoin = urlData.searchParams.get('sync') || decodedText;
                }

                if (codeToJoin && codeToJoin.length >= 6) {
                    await stopScanner();
                    const { IdentityService } = await import('./db/services/IdentityService.js');
                    IdentityService.desconectarSala();
                    IdentityService.conectarSalaSync(codeToJoin, (status) => {
                        import('./components/Toast.js').then(m => m.Toast.info(status));
                    });
                }
            });
        });

        // Ação de Parar Scanner
        btnStopScanner.addEventListener('click', stopScanner);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

