import { DeviceUtils } from '../../utils/deviceUtils.js';

export class ConnectionModal {
    constructor() {
        this.containerId = 'status-modal-overlay';
        this.isOpen = false;
        this.mode = 'searching'; // 'searching', 'p2p', 'cloud', 'offline'
        this.peers = [];
        this.recentPeers = [];
        this.isolationTargetTime = 0;
        this.cloudStartTime = 0;
        this.renderInterval = null;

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
            <div class="modal" id="status-modal" style="max-width: 450px; max-height: 85vh; display: flex; flex-direction: column;">
                <div class="modal-header" style="flex-shrink: 0; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9;">
                    <h3 class="modal-title" style="font-weight: 700; color: #1e293b; margin: 0; font-size: 1.125rem; display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-bold ph-plugs-connected"></i> 
                        Estado da Conexão
                    </h3>
                    <button class="modal-close" id="status-modal-close" style="background: none; border: none; cursor: pointer; color: #94a3b8; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; transition: 0.2s;"><i class="ph-bold ph-x"></i></button>
                </div>
                <div class="modal-body" id="connection-modal-content" style="flex: 1; overflow-y: auto; padding: 1.25rem; display: flex; flex-direction: column; gap: 1.25rem; scrollbar-width: none;">
                    <!-- Rendered content goes here -->
                </div>
                <div class="modal-footer" style="flex-shrink: 0; padding: 1rem 1.25rem; border-top: 1px solid #f1f5f9; background: white; border-radius: 0 0 20px 20px;">
                    <div class="flex flex-col gap-2 w-full">
                        <button id="btn-reconnect-p2p" class="btn btn-primary w-full justify-center hidden">
                            🔄 Reiniciar Conexão de Rede
                        </button>
                        <button id="btn-open-logs" class="btn btn-secondary w-full justify-center" style="font-size: 0.875rem; padding: 0.625rem;">
                            📝 Ver Logs do Sistema
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        this.overlayEl = overlay;
        this.contentEl = overlay.querySelector('#connection-modal-content');
        this.closeBtn = overlay.querySelector('#status-modal-close');
        this.reconnectBtn = overlay.querySelector('#btn-reconnect-p2p');

        // Binds
        this.closeBtn.addEventListener('click', () => this.hide());
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) this.hide();
        });

        this.reconnectBtn.addEventListener('click', async () => {
            const { NetworkService } = await import('../../db/services/NetworkService.js');
            NetworkService.reconnect();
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

        // Inicia o relógio interno para atualização do timer (Fase: Automação UX)
        this.startTicker();
        this.render();
    }

    hide() {
        this.isOpen = false;
        this.stopTicker();
        this.overlayEl.classList.remove('active');
        setTimeout(() => {
            if (!this.isOpen) this.overlayEl.classList.add('hidden');
        }, 300); // 300ms time to match the transition duration
    }

    startTicker() {
        if (this.renderInterval) return;
        this.renderInterval = setInterval(() => this.render(), 1000);
    }

    stopTicker() {
        if (this.renderInterval) {
            clearInterval(this.renderInterval);
            this.renderInterval = null;
        }
    }

    updateState({ mode, peers, recentPeers, selfId, isolationTargetTime }) {
        const oldMode = this.mode;
        if (mode) this.mode = mode;
        if (peers) this.peers = peers;
        if (recentPeers) this.recentPeers = recentPeers;
        if (selfId) this.selfId = selfId;
        if (isolationTargetTime) this.isolationTargetTime = isolationTargetTime;

        // Gerencia timer de nuvem para o botão de desespero (10 min)
        if (this.mode === 'cloud' && oldMode !== 'cloud') {
            this.cloudStartTime = Date.now();
        } else if (this.mode !== 'cloud') {
            this.cloudStartTime = 0;
        }

        // Inicia ticker para contagem regressiva ou monitoramento de nuvem longa
        if (this.isOpen && (this.mode === 'searching' || this.mode === 'cloud')) {
            this.startTicker();
        } else {
            this.stopTicker();
        }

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

        const isMobile = DeviceUtils.isMobile();
        const localNodeLabel = isMobile ? 'Light Node' : 'Supernode';
        const localNodeColor = isMobile ? '#94a3b8' : '#1cc67d';
        const localEmoji = localStorage.getItem('userEmoji') || '👤';
        const localNick = localStorage.getItem('userDisplayName') || 'Você';

        // Lógica de Botão de Desespero (10 minutos em cloud e peerCount 0)
        const cloudDuration = (this.mode === 'cloud' && this.cloudStartTime > 0) ? (Date.now() - this.cloudStartTime) : 0;
        const shouldShowDesperation = this.mode === 'cloud' && cloudDuration > 10 * 60 * 1000 && this.peers.length === 0;

        if (this.reconnectBtn) {
            if (shouldShowDesperation) {
                this.reconnectBtn.classList.remove('hidden');
                console.warn('[ConnectionModal] 🚨 Exibindo botão de desespero (10 min sem pares).');
            } else {
                this.reconnectBtn.classList.add('hidden');
            }
        }

        const yourStatusHtml = `
            <div class="peers-section" style="background: #f8fafc; border-color: #e2e8f0;">
                <h5 class="peers-section-title">Seu Status Local</h5>
                <div class="peer-card" style="background: white; border-color: #cbd5e1; border-style: solid;">
                    <div class="peer-avatar" style="box-shadow: 0 0 0 2px white, 0 0 0 4px ${localNodeColor}44;">${localEmoji}</div>
                    <div class="peer-info">
                        <span class="peer-name" title="ID: ${this.selfId || '...'}">${localNick} <span style="font-size: 0.65rem; background: ${localNodeColor}11; color: ${localNodeColor}; padding: 0.125rem 0.375rem; border-radius: 4px; margin-left: 4px;">VOCÊ</span></span>
                        <span class="peer-status">Operando como <span style="color: ${localNodeColor}; font-weight: 600;">${localNodeLabel}</span></span>
                    </div>
                </div>
            </div>
        `;

        let economyBanner = '';
        if (isMobile) {
            economyBanner = `
                <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 0.75rem; display: flex; gap: 0.75rem; align-items: flex-start; margin-bottom: 0.5rem;">
                    <i class="ph-fill ph-battery-charging" style="color: #d97706; font-size: 1.25rem; margin-top: 0.125rem;"></i>
                    <div style="flex: 1;">
                        <h6 style="margin: 0; font-size: 0.75rem; font-weight: 700; color: #92400e; text-transform: uppercase;">Modo Economia Ativo</h6>
                        <p style="margin: 0.125rem 0 0; font-size: 0.75rem; color: #b45309; line-height: 1.4;">Você está operando como <strong>Light Node</strong> para poupar bateria. Conexões são suspensas em segundo plano.</p>
                    </div>
                </div>
            `;
        }

        let contentHtml = '';

        if (this.mode === 'searching') {
            const now = Date.now();

            // Tenta obter o tempo REAL do serviço de rede se ainda não tivermos (Sincronia Puxada)
            if (this.isolationTargetTime === 0) {
                import('../../db/services/NetworkService.js').then(m => {
                    if (m.isolationTargetTime > 0) {
                        this.isolationTargetTime = m.isolationTargetTime;
                    }
                });
            }

            const remaining = this.isolationTargetTime > 0 ? Math.max(0, Math.ceil((this.isolationTargetTime - now) / 1000)) : 60;
            const total = 60; // Base para o progresso
            const progress = Math.min(100, (1 - (remaining / total)) * 100);

            const timerText = remaining > 0 
                ? `Aguardando reconexão P2P por <strong style="color:#1e293b">${remaining}s</strong> antes de alternar para a nuvem.` 
                : `<em>Estabelecendo ancoragem com a nuvem...</em>`;

            contentHtml = `
                <div class="status-hero mode-searching" style="background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border: 1px solid #e2e8f0;">
                    <div class="status-chip" style="background: #e0e7ff; color: #4338ca;"><i class="ph-bold ph-shield-check"></i> Modo Resiliência</div>
                    <h4 class="status-hero-title">Buscando Usuários...</h4>
                    <p class="status-hero-desc" style="color:#475569; font-size: 0.85rem; line-height: 1.5;">${timerText}</p>
                    
                    <div style="width: 100%; height: 8px; background: #e2e8f0; border-radius: 99px; margin-top: 1rem; overflow: hidden; border: 1px solid rgba(0,0,0,0.05);">
                        <div style="width: ${progress}%; height: 100%; background: linear-gradient(90deg, #3b82f6, #60a5fa); transition: width 1s linear; border-radius: 99px;"></div>
                    </div>
                </div>

                ${economyBanner}
                ${yourStatusHtml}

                <div class="peers-section">
                    <h5 class="peers-section-title">Aguardando participantes...</h5>
                    <div class="peer-list">
                        <div class="peer-card" style="opacity: 0.5; border-style: dashed; justify-content: center; font-size: 0.875rem; text-align: center; padding: 1rem;">
                            <i class="ph-bold ph-circle-notch" style="font-size: 1.25rem; display: block; margin: 0 auto 0.25rem; color: #94a3b8; animation: spin 2s linear infinite;"></i>
                            <span style="color: #64748b;">Escaneando Nostr e Torrent Relays...</span>
                        </div>
                    </div>
                </div>
            `;
        } else if (this.mode === 'p2p') {
            const activePeersHtml = this.peers.map(p => {
                const isSupernode = !!p.isSupernode;
                const nodeLabel = isSupernode ? 'Supernode' : 'Light Node';
                const nodeColor = isSupernode ? '#1cc67d' : '#94a3b8';
                const emoji = p.emoji || this.getEmojiFromName(p.nick);

                return `
                <div class="peer-card">
                    <div class="peer-avatar">${emoji}</div>
                    <div class="peer-info">
                        <span class="peer-name" title="ID: ${p.peerId}">${p.nick} <span class="dot dot-green ml-auto"></span></span>
                        <span class="peer-status">Sincronizado via <span style="color: ${nodeColor}; font-weight: 600;">${nodeLabel}</span></span>
                    </div>
                </div>
                `;
            }).join('');

            const activeIds = this.peers.map(p => p.usuarioId || p.peerId);
            const ghostPeers = this.recentPeers.filter(rp => !activeIds.includes(rp.usuarioId || rp.peerId));

            let ghostsHtml = '';
            if (ghostPeers.length > 0) {
                const ghostsCards = ghostPeers.map(gp => {
                    const timespan = Math.round((Date.now() - gp.lastSeen) / 60000);
                    let timeStr = timespan < 1 ? 'agora mesmo' : `há ${timespan} m`;
                    if (timespan > 60) timeStr = `há ${Math.round(timespan / 60)} h`;

                    return `
                        <div class="peer-card ghost">
                            <div class="peer-avatar">${gp.emoji || '👻'}</div>
                            <div class="peer-info">
                                <span class="peer-name" title="ID: ${gp.peerId || gp.usuarioId}">${gp.nick} <span class="dot dot-gray ml-auto"></span></span>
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

                ${economyBanner}
                ${yourStatusHtml}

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
                <div class="status-hero mode-cloud" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);">
                    <div class="status-chip" style="background: rgba(255,255,255,0.2); color: white;"><i class="ph-bold ph-cloud-check"></i> Modo Ancoragem</div>
                    <h4 class="status-hero-title" style="color: white;">Ancorado na Nuvem</h4>
                    <p class="status-hero-desc" style="color: rgba(255,255,255,0.9);">Sua conexão com o backup central está ativa e segura. O sistema continuará buscando pares P2P silenciosamente.</p>
                </div>

                ${economyBanner}
                ${yourStatusHtml}

                <div class="peers-section">
                    <h5 class="peers-section-title">Segurança de Dados</h5>
                    <div class="peer-list">
                        <div class="peer-card">
                            <div class="peer-avatar" style="background: #eff6ff;">☁️</div>
                            <div class="peer-info">
                                <span class="peer-name">Ancoragem Supabase <i class="ph-fill ph-check-circle" style="color: #3b82f6; margin-left: auto;"></i></span>
                                <span class="peer-status">Sincronização eventual ativa</span>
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

                 ${yourStatusHtml}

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
                #connection-modal-content::-webkit-scrollbar { display: none; }
                @media (max-width: 768px) {
                    #status-modal {
                        max-height: 90vh !important;
                        width: 92% !important;
                        margin: 0 auto;
                    }
                    .modal-overlay {
                        left: 0 !important;
                    }
                }
            </style>
        `;

        this.contentEl.innerHTML = spinnerStyle + contentHtml;
    }
}
