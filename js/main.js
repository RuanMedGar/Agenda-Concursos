import { Router } from './components/Router.js';
import { Toast } from './components/Toast.js';

class App {
    constructor() {
        this.init();
    }

    async init() {
        try {
            this.setupUsuario();
            this.setupSidebar();

            // Inicializa o motor de votação e rede P2P
            const { VotacaoService } = await import('./db/VotacaoService.js');
            await VotacaoService.init();

            new Router();
            this.setupBadges();
        } catch (error) {
            console.error('Erro ao inicializar:', error);
            Toast.error('Erro ao carregar aplicação');
        }
    }

    setupUsuario() {
        let usuarioId = localStorage.getItem('usuarioId');

        if (!usuarioId) {
            this.mostrarModalBoasVindas();
        } else {
            this.atualizarDisplayUsuario(usuarioId);
        }

        document.getElementById('btn-change-user')?.addEventListener('click', () => {
            const novoUsuario = prompt('Digite seu novo apelido:', usuarioId);
            if (novoUsuario && novoUsuario.trim()) {
                usuarioId = novoUsuario.trim();
                localStorage.setItem('usuarioId', usuarioId);
                this.atualizarDisplayUsuario(usuarioId);
                Toast.success(`Bem-vindo, ${usuarioId}!`);
            }
        });
    }

    mostrarModalBoasVindas() {
        const overlay = document.getElementById('modal-overlay');
        const modal = document.getElementById('modal');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        const footer = document.getElementById('modal-footer');

        title.textContent = 'Bem-vindo ao ResidênciaCerta!';
        body.innerHTML = `
            <p class="mb-4">Para começar, informe seu apelido:</p>
            <input type="text" id="input-usuario" class="form-input" placeholder="Seu apelido" autofocus>
        `;
        footer.innerHTML = `<button class="btn btn-primary" id="btn-iniciar">Começar</button>`;

        overlay.classList.add('active');

        const input = document.getElementById('input-usuario');
        const btn = document.getElementById('btn-iniciar');

        input?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.salvarUsuario(input.value);
        });

        btn?.addEventListener('click', () => this.salvarUsuario(input.value));
    }

    salvarUsuario(valor) {
        const usuarioId = valor?.trim();
        if (!usuarioId) {
            Toast.error('Por favor, informe um apelido');
            return;
        }

        localStorage.setItem('usuarioId', usuarioId);
        this.atualizarDisplayUsuario(usuarioId);
        document.getElementById('modal-overlay').classList.remove('active');
        Toast.success(`Bem-vindo, ${usuarioId}!`);
    }

    atualizarDisplayUsuario(usuarioId) {
        const display = document.getElementById('user-display');
        if (display) {
            display.textContent = `Olá, ${usuarioId}`;
        }
    }

    setupSidebar() {
        const menuToggle = document.getElementById('menu-toggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');

        menuToggle?.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            mainContent.classList.toggle('expanded');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                    mainContent.classList.add('expanded');
                }
            });
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !menuToggle.contains(e.target) &&
                sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
                mainContent.classList.add('expanded');
            }
        });

        // Clique no contador de Peers para mostrar lista
        document.getElementById('st-item-peers')?.addEventListener('click', async () => {
            const { peersMap } = await import('./db/NetworkService.js');
            this.mostrarListaPeers(peersMap);
        });
    }

    mostrarListaPeers(peers) {
        const overlay = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        const footer = document.getElementById('modal-footer');

        const onlineIds = Object.keys(peers);
        const recentPeersData = localStorage.getItem('recent_peers');
        const recentPeers = recentPeersData ? JSON.parse(recentPeersData) : [];

        // Filtra recentes que já estão online para evitar duplicidade na lista de offline
        const offlineRecent = recentPeers.filter(rp => !onlineIds.includes(rp.peerId));

        title.textContent = '👥 Rede de Usuários';
        body.innerHTML = `
            <div class="peers-list" style="display: flex; flex-direction: column; gap: 1.5rem;">
                <div>
                    <h4 style="font-size: 0.65rem; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem;">Online Agora (${onlineIds.length})</h4>
                    ${onlineIds.length === 0
                ? '<p style="font-size: 0.875rem; color: #6b7280; padding: 0.5rem 0;">Apenas você está online.</p>'
                : `<ul style="list-style: none; padding: 0; margin: 0;">
                            ${onlineIds.map(id => `
                                <li style="display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0; border-bottom: 1px solid #f3f4f6;">
                                    <span class="status-dot active"></span>
                                    <div style="display: flex; flex-direction: column;">
                                        <span style="font-weight: 500; font-size: 0.875rem; color: var(--text-color);">${peers[id].nick || 'Usuário Anônimo'}</span>
                                        <span style="font-size: 0.75rem; color: #9ca3af; font-family: monospace;">${id.slice(0, 12)}...</span>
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
                                    <span style="font-size: 0.75rem; color: #9ca3af;">Visto em: ${new Date(p.lastSeen).toLocaleString()}</span>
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

    async setupBadges() {
        const atualizarBadges = async () => {
            try {
                const { VotacoesDAO } = await import('./db/VotacoesDAO.js');
                const pendentes = await VotacoesDAO.listarPorStatus('pendente');

                // Esconder todos os badges primeiro
                ['instituicoes', 'certames', 'programas', 'votacoes'].forEach(entidade => {
                    const badge = document.getElementById(`badge-${entidade}`);
                    if (badge) {
                        badge.classList.add('hidden');
                    }
                });

                // Mostrar badge apenas na aba de votações com o total de pendentes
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
                console.error('Erro ao atualizar badges:', error);
            }
        };

        atualizarBadges();
        setInterval(atualizarBadges, 30000);
        window.addEventListener('votacaoChanged', atualizarBadges);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new App();
});
