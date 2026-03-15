/**
 * @file uiHelpers.js
 * @description Utilitários para manipulação de interface, sidebar, modais e componentes comuns.
 */

export const UIHelpers = {
    /**
     * Atualiza o nome de usuario e avatar exibido na sidebar.
     * @param {string} nome - Nome completo do usuario.
     * @param {string} avatarBase64 - Base64 da imagem do avatar.
     */
    updateSidebarProfile(nome, avatarBase64) {
        const navLink = document.querySelector('.nav-link[data-page="perfil"]');
        if (!navLink) return;

        const iconSpan = navLink.querySelector('.nav-icon');
        const textSpan = navLink.querySelector('span:not(.nav-icon)');

        if (textSpan) {
            textSpan.textContent = nome || 'Minhas Informações';
        }

        if (iconSpan) {
            if (avatarBase64) {
                iconSpan.innerHTML = `<img src="${avatarBase64}" style="width: 20px; height: 20px; border-radius: 50%; object-fit: cover; display: inline-block; vertical-align: middle;">`;
            } else {
                const emoji = localStorage.getItem('userEmoji') || '👤';
                iconSpan.textContent = emoji;
            }
        }
    },

    /**
     * Alterna o estado da sidebar (aberto/fechado/colapsado).
     */
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('main-content');
        const sidebarOverlay = document.getElementById('sidebar-overlay');
        if (!sidebar || !mainContent) return;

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
    },

    /**
     * Configura interacoes da barra lateral e comportamentos responsivos.
     * @param {Object} options - Parâmetros de inicialização.
     * @param {Function} options.onPeerStatusClick - Callback para clique no widget de peers.
     */
    initSidebar({ onPeerStatusClick } = {}) {
        const menuToggle = document.getElementById('menu-toggle');
        const sidebar = document.getElementById('sidebar');
        const btnCollapseDesktop = document.getElementById('btn-collapse-sidebar');
        const sidebarOverlay = document.getElementById('sidebar-overlay');
        const peerStatusWidget = document.getElementById('st-item-peers');

        if (!sidebar) return;

        // Alterna abertura da sidebar
        menuToggle?.addEventListener('click', () => this.toggleSidebar());
        btnCollapseDesktop?.addEventListener('click', () => this.toggleSidebar());
        sidebarOverlay?.addEventListener('click', () => this.toggleSidebar());

        // Clique no widget de status da rede
        if (peerStatusWidget && onPeerStatusClick) {
            peerStatusWidget.addEventListener('click', onPeerStatusClick);
        }

        // Fecha sidebar automaticamente ao clicar em um link no mobile
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth <= 768 && sidebar.classList.contains('open')) {
                    this.toggleSidebar();
                }
            });
        });

        // Fecha sidebar ao clicar fora dela no mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !menuToggle?.contains(e.target) &&
                !sidebarOverlay?.contains(e.target) &&
                sidebar.classList.contains('open')) {
                this.toggleSidebar();
            }
        });

        this.initSwipeSidebar();
        this.initShare();
    },

    /**
     * Adiciona suporte a Swipe para abrir/fechar a sidebar no mobile.
     */
    initSwipeSidebar() {
        let touchStartX = 0;
        let touchStartY = 0;
        const sidebar = document.getElementById('sidebar');

        document.addEventListener('touchstart', e => {
            touchStartX = e.changedTouches[0].clientX;
            touchStartY = e.changedTouches[0].clientY;
        }, { passive: true });

        document.addEventListener('touchend', e => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;

            if (window.innerWidth > 768 || !sidebar) return;

            const diffX = touchEndX - touchStartX;
            const diffY = touchEndY - touchStartY;

            if (Math.abs(diffX) > Math.abs(diffY) * 0.6) {
                const SWIPE_THRESHOLD = 40;
                const EDGE_THRESHOLD = 80;

                if (diffX > SWIPE_THRESHOLD && touchStartX < EDGE_THRESHOLD && !sidebar.classList.contains('open')) {
                    this.toggleSidebar();
                }

                if (diffX < -SWIPE_THRESHOLD && sidebar.classList.contains('open')) {
                    this.toggleSidebar();
                }
            }
        }, { passive: true });
    },

    /**
     * Configura o botão de compartilhamento.
     */
    initShare() {
        const btnShare = document.getElementById('btn-share-app-float');
        if (!btnShare) return;

        btnShare.addEventListener('click', async () => {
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
                    const { Toast } = await import('../components/Toast.js');
                    Toast.success('Link copiado para a área de transferência!');
                }
            } catch (err) {
                console.error('[UI] Erro ao compartilhar:', err);
            }
        });
    },

    /**
     * Exibe um modal com a lista de usuários da rede.
     */
    showPeersModal(peersMap) {
        const overlay = document.getElementById('modal-overlay');
        const title = document.getElementById('modal-title');
        const body = document.getElementById('modal-body');
        const footer = document.getElementById('modal-footer');

        if (!overlay || !title || !body || !footer) return;

        const onlineIds = Object.keys(peersMap);
        const recentPeersData = localStorage.getItem('recent_peers');
        const recentPeers = recentPeersData ? JSON.parse(recentPeersData) : [];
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
                                        <span style="font-weight: 500; font-size: 0.875rem; color: var(--text-color);">${peersMap[id].nick || 'Usuário Anônimo'}</span>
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
        footer.innerHTML = `<button class="btn btn-secondary" id="btn-close-peers-modal">Fechar</button>`;

        document.getElementById('btn-close-peers-modal')?.addEventListener('click', () => {
            overlay.classList.remove('active');
        });

        overlay.classList.add('active');
    },

    /**
     * Atualiza as badges de notificação no menu lateral.
     */
    updateBadges(counts) {
        Object.entries(counts).forEach(([entidade, count]) => {
            const badge = document.getElementById(`badge-${entidade}`);
            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.classList.remove('hidden');
                } else {
                    badge.classList.add('hidden');
                }
            }
        });
    },

    /**
     * Gerencia a exibição e ações dos FABs Mobile.
     */
    initFABs(appInstance) {
        const fabContainer = document.getElementById('global-fab-container');
        const fabMain = document.getElementById('global-fab-main');

        if (!fabContainer) return;

        fabContainer.classList.add('hidden');

        fabMain?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof appInstance.fabAction === 'function') {
                appInstance.fabAction();
            }
        });

        window.addEventListener('update-fab', (e) => {
            const { show, action, icon, title } = e.detail || {};

            if (show) {
                fabContainer.classList.remove('hidden');
                appInstance.fabAction = action;

                if (fabMain) {
                    if (icon) fabMain.innerHTML = `<i class="${icon}"></i>`;
                    if (title) fabMain.title = title;
                }
            } else {
                fabContainer.classList.add('hidden');
                appInstance.fabAction = null;
            }
        });

        const checkMobile = () => {
            if (window.innerWidth <= 768) {
                fabContainer.classList.remove('hidden');
                if (!appInstance.fabAction && fabMain) {
                    fabMain.style.display = 'none';
                } else if (fabMain) {
                    fabMain.style.display = 'flex';
                }
            } else {
                fabContainer.classList.add('hidden');
            }
        };

        window.addEventListener('resize', checkMobile);
        checkMobile();
    }
};
