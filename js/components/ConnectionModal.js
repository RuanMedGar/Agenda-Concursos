export class ConnectionModal {
    constructor() {
        this.containerId = 'status-modal-overlay';
        this.isOpen = false;
        this.mode = 'searching'; // 'searching', 'p2p', 'cloud', 'offline'
        this.peers = [];
        this.recentPeers = [];

        this.init();
    }

    init() {
        // Verificar se já existe, se sim remover
        const existing = document.getElementById(this.containerId);
        if (existing) {
            existing.remove();
        }



        // Criar estrutura base do Modal
        const overlay = document.createElement('div');
        overlay.id = this.containerId;
        overlay.className = 'modal-overlay hidden';

        overlay.innerHTML = `
            <div class="modal" id="status-modal" style="max-width: 450px;">
                <div class="modal-header" style="padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9;">
                    <h3 class="modal-title" style="font-weight: 700; color: #1e293b; margin: 0; font-size: 1.125rem; display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-bold ph-plugs-connected"></i> 
                        Estado da Conexão
                    </h3>
                    <button class="modal-close" id="status-modal-close" style="background: none; border: none; cursor: pointer; color: #94a3b8; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; transition: 0.2s;"><i class="ph-bold ph-x"></i></button>
                </div>
                <div class="modal-body" id="connection-modal-content" style="padding: 1.25rem; display: flex; flex-direction: column; gap: 1.25rem;">
                    <!-- Rendered content goes here -->
                </div>
                <div class="flex flex-col gap-2 mt-4 pt-4 border-t border-gray-100" style="padding: 0 1.25rem 1.25rem;">
                    <button id="btn-reconnect-p2p" class="btn btn-primary w-full justify-center hidden">
                        🔄 Reiniciar Conexão de Rede
                    </button>
                    <button id="btn-open-logs" class="btn btn-secondary w-full justify-center">
                        📝 Ver Logs do Sistema
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        this.overlayEl = overlay;
        this.contentEl = overlay.querySelector('#connection-modal-content');
        this.closeBtn = overlay.querySelector('#status-modal-close');

        // Binds
        this.closeBtn.addEventListener('click', () => this.hide());
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) this.hide();
        });

        // Trigger inicial para montar DOM
        this.render();
    }

    show() {
        this.isOpen = true;
        this.overlayEl.classList.remove('hidden');
        // Usar um pequeno timeout para garantir que o display mude antes da transição de opacidade da classe active
        setTimeout(() => {
            this.overlayEl.classList.add('active');
        }, 10);
        this.render();
    }

    hide() {
        this.isOpen = false;
        this.overlayEl.classList.remove('active');
        setTimeout(() => {
            if (!this.isOpen) this.overlayEl.classList.add('hidden');
        }, 300); // 300ms time to match the transition duration
    }

    updateState({ mode, peers, recentPeers }) {
        if (mode) this.mode = mode;
        if (peers) this.peers = peers;
        if (recentPeers) this.recentPeers = recentPeers;

        // Atualiza Badge do Header (fora do modal)
        this.updateGlobalBadge();

        if (this.isOpen) {
            this.render();
        }
    }

    updateGlobalBadge() {
        const badge = document.getElementById('status-badge');
        if (!badge) return;

        // Remapeando os estados antigos para o badge do App (Header)
        badge.className = 'status-badge';
        if (this.mode === 'p2p') {
            badge.classList.add('connected');
        } else if (this.mode === 'cloud') {
            badge.classList.add('cloud'); // Precisamos adicionar CSS no App para cloud se não houver
            badge.style.background = '#e0f2fe';
            badge.style.color = '#0369a1';
        } else if (this.mode === 'searching') {
            badge.classList.add('searching');
        } else {
            badge.classList.add('error');
        }
    }

    getEmojiFromName(name) {
        // Mock de extrair emoji ou usar padrao
        const match = name.match(/([\u{1F300}-\u{1F5FF}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}])/u);
        return match ? match[1] : '👤';
    }

    render() {
        if (!this.contentEl) return;

        let contentHtml = '';

        if (this.mode === 'searching') {
            contentHtml = `
                <div class="status-hero mode-searching">
                    <div class="status-chip"><i class="ph-bold ph-magnifying-glass"></i> Varredura</div>
                    <h4 class="status-hero-title">Buscando Usuários...</h4>
                    <p class="status-hero-desc">Procurando pares na rede local e em trackers abertos. Inicializando a conexão estruturada.</p>
                </div>
                <div class="peers-section">
                    <h5 class="peers-section-title">Nenhum par encontrado ainda</h5>
                    <div class="peer-list">
                        <div class="peer-card" style="opacity: 0.5; border-style: dashed; justify-content: center; font-size: 0.875rem; text-align: center; padding: 1rem;">
                            <i class="ph ph-spinner" style="font-size: 1.25rem; display: block; margin: 0 auto 0.25rem; color: #94a3b8; animation: spin 1s linear infinite;"></i>
                            <span style="color: #64748b;">Aguardando entrada de participantes...</span>
                        </div>
                    </div>
                </div>
            `;
        } else if (this.mode === 'p2p') {

            let activePeersHtml = this.peers.map(p => `
                <div class="peer-card">
                    <div class="peer-avatar">${this.getEmojiFromName(p.nick)}</div>
                    <div class="peer-info">
                        <span class="peer-name">${p.nick} <span class="dot dot-green ml-auto"></span></span>
                        <span class="peer-status">Sincronizado via ${p.isSupernode ? 'Supernode' : 'WebRTC'}</span>
                    </div>
                </div>
            `).join('');


            // Filtra os fantasmas (recentes que nao estao nos ativos)
            const activeIds = this.peers.map(p => p.usuarioId || p.peerId);
            const ghostPeers = this.recentPeers.filter(rp => !activeIds.includes(rp.usuarioId || rp.peerId));

            let ghostsHtml = '';
            if (ghostPeers.length > 0) {
                const ghostsCards = ghostPeers.map(gp => {
                    const timespan = Math.round((Date.now() - gp.lastSeen) / 60000); // minutos
                    let timeStr = timespan < 1 ? 'agora mesmo' : `há ${timespan} m`;
                    if (timespan > 60) timeStr = `há ${Math.round(timespan / 60)} h`;

                    return `
                        <div class="peer-card ghost">
                            <div class="peer-avatar">👻</div>
                            <div class="peer-info">
                                <span class="peer-name">${gp.nick} <span class="dot dot-gray ml-auto"></span></span>
                                <span class="peer-status">Offline ${timeStr}</span>
                            </div>
                        </div>
                    `;
                }).join('');

                ghostsHtml = `
                    <div class="peers-section" style="margin-top: -0.5rem; border-top: none; border-top-left-radius: 0; border-top-right-radius: 0; background: #fafafa">
                        <h5 class="peers-section-title" style="font-size: 0.65rem;">Radar Recente (Desconectados)</h5>
                        <div class="peer-list">
                            ${ghostsCards}
                        </div>
                    </div>
                `;
            }

            contentHtml = `
                <div class="status-hero mode-p2p">
                    <div class="status-chip"><i class="ph-bold ph-users-three"></i> Modo Aberto</div>
                    <h4 class="status-hero-title">Sincronização P2P Ativa</h4>
                    <p class="status-hero-desc">Você está sincronizado diretamente com outros usuários. Os dados trafegam de forma privada em tempo real.</p>
                </div>

                <div class="peers-section">
                    <h5 class="peers-section-title">
                        <span>Usuários Conectados</span>
                        <span style="background: #e0e7ff; color: #4338ca; font-weight: 700; padding: 0.125rem 0.5rem; border-radius: 9999px;">${this.peers.length}</span>
                    </h5>
                    
                    <div class="peer-list">
                        ${activePeersHtml}
                    </div>
                </div>
                ${ghostsHtml}
            `;
        } else if (this.mode === 'cloud') {
            contentHtml = `
                <div class="status-hero mode-cloud">
                    <div class="status-chip"><i class="ph-bold ph-cloud-check"></i> Modo Resiliência</div>
                    <h4 class="status-hero-title">Sincronização em Nuvem</h4>
                    <p class="status-hero-desc">Não há outros usuários on-line no momento. Suas alterações são enviadas com segurança ao backup central remoto para reconciliação automática.</p>
                </div>

                <div class="peers-section">
                    <h5 class="peers-section-title">Usuários Isolados</h5>
                    <div class="peer-list">
                        <div class="peer-card">
                            <div class="peer-avatar" style="background: #eff6ff;">☁️</div>
                            <div class="peer-info">
                                <span class="peer-name">Nuvem do Projeto <i class="ph-fill ph-check-circle text-blue-500 ml-auto text-lg" style="color: #3b82f6; margin-left: auto;"></i></span>
                                <span class="peer-status">Uploads de segurança ativos</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (this.mode === 'offline') {
            contentHtml = `
                <div class="status-hero mode-offline">
                    <div class="status-chip"><i class="ph-bold ph-wifi-slash"></i> Offline</div>
                    <h4 class="status-hero-title">Navegação Isolada</h4>
                    <p class="status-hero-desc">O aplicativo não detectou sinal de internet. Você pode navegar em modo de rascunho. Alterações serão salvas localmente e sincronizadas quando houver conexão.</p>
                </div>

                 <div class="peers-section">
                    <h5 class="peers-section-title">Radar de Histórico</h5>
                    <div class="peer-list">
                        <div class="peer-card ghost">
                            <div class="peer-avatar">👻</div>
                            <div class="peer-info">
                                <span class="peer-name">Você <span class="dot dot-gray ml-auto"></span></span>
                                <span class="peer-status text-xs">Aguardando reconexão</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        const spinnerStyle = `
            <style>
                @keyframes spin { 100% { transform: rotate(360deg); } }
            </style>
        `;

        this.contentEl.innerHTML = spinnerStyle + contentHtml;
    }
}
