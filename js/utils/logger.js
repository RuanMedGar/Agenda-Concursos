/**
 * @file logger.js
 * @description Módulo responsável por interceptar logs do console e gerenciar a interface de logs/diagnósticos.
 */

import { Toast } from '../components/ui/Toast.js';

export const Logger = {
    /**
     * Inicializa a interceptação de logs e os eventos da interface de diagnósticos.
     */
    init() {
        this.logsContent = document.getElementById('logs-content');
        this.overlay = document.getElementById('logs-modal-overlay');
        this.badge = document.getElementById('status-badge');

        this.setupInterceptors();
        this.setupEventListeners();
        this.setupNetworkObserver();
    },

    /**
     * Intercepta os métodos globais de console.
     */
    setupInterceptors() {
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        console.log = (...args) => {
            originalLog(...args);
            this.appendLog(args.join(' '), 'INFO');
        };

        console.warn = (...args) => {
            originalWarn(...args);
            this.appendLog(args.join(' '), 'WARN');
        };

        console.error = (...args) => {
            originalError(...args);
            this.appendLog(args.map(arg => arg instanceof Error ? `${arg.message}\n${arg.stack}` : arg).join(' '), 'ERROR');
        };

        // Captura erros globais não tratados
        window.addEventListener('error', (event) => {
            this.appendLog(`Erro não capturado: ${event.message} em ${event.filename}:${event.lineno}`, 'ERROR');
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.appendLog(`Promessa rejeitada sem tratamento: ${event.reason}`, 'ERROR');
        });
    },

    /**
     * Adiciona uma linha de log ao modal visual.
     * @param {string} msg 
     * @param {string} type 
     */
    appendLog(msg, type = 'INFO') {
        if (!this.logsContent) return;

        // Filtro Anti-Spam (Onda 4.2): Silencia ruído de infraestrutura instável
        const isNoise = msg?.toString().includes('WebSocket') ||
            msg?.toString().includes('tracker.') ||
            msg?.toString().includes('RTCError') ||
            msg?.toString().includes('User-Initiated Abort');

        if (isNoise && type === 'ERROR') {
            const now = Date.now();
            // Silencia se for erro de rede repetido em menos de 60 segundos
            if (this._lastNoiseTime && (now - this._lastNoiseTime < 60000)) return;
            this._lastNoiseTime = now;
        }

        const time = new Date().toLocaleTimeString();
        let color = '#a3e635'; // verde info
        if (type === 'WARN') color = '#fbbf24'; // amarelo warning
        if (type === 'ERROR') color = '#f87171'; // vermelho erro

        const line = document.createElement('div');
        line.style.color = color;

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
        this.logsContent.appendChild(line);
        this.logsContent.scrollTop = this.logsContent.scrollHeight;
    },

    /**
     * Configura ouvintes para botões de abrir/fechar, copiar, limpar e doar.
     */
    setupEventListeners() {
        const btnShowStatus = document.getElementById('btn-show-status');
        const btnOpenLogs = document.getElementById('btn-open-logs');
        const btnCloseLogs = document.getElementById('logs-modal-close');
        const btnClearLogs = document.getElementById('btn-clear-logs');
        const btnCopyLogs = document.getElementById('btn-copy-logs');
        const btnDownloadLogs = document.getElementById('btn-download-logs');
        const btnShowDonate = document.getElementById('btn-show-donate');
        const btnCloseDonate = document.getElementById('donate-modal-close');
        const btnCopyPix = document.getElementById('btn-copy-pix');
        const donateOverlay = document.getElementById('donate-modal-overlay');

        // Status Modal (ConnectionModal já deve estar instanciado em window.connectionModal)
        btnShowStatus?.addEventListener('click', () => {
            window.connectionModal?.show();
        });

        // Logs Modal
        btnOpenLogs?.addEventListener('click', () => {
            window.connectionModal?.hide();
            this.overlay?.classList.add('active');
        });

        btnCloseLogs?.addEventListener('click', () => this.overlay?.classList.remove('active'));

        btnClearLogs?.addEventListener('click', () => {
            if (this.logsContent) this.logsContent.innerHTML = '';
        });

        // Exportação
        btnCopyLogs?.addEventListener('click', async () => {
            if (!this.logsContent) return;
            try {
                await navigator.clipboard.writeText(this.logsContent.innerText);
                Toast.success('Logs copiados para a área de transferência!');
            } catch (err) {
                Toast.error('Erro ao copiar logs.');
                console.error(err);
            }
        });

        btnDownloadLogs?.addEventListener('click', () => {
            if (!this.logsContent) return;
            try {
                const blob = new Blob([this.logsContent.innerText], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const data = new Date().toISOString().split('T')[0];
                a.href = url;
                a.download = `agenda-residencia-logs-${data}.txt`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                Toast.success('Download dos logs iniciado.');
            } catch (err) {
                Toast.error('Erro ao baixar logs.');
                console.error(err);
            }
        });

        // Doação
        btnShowDonate?.addEventListener('click', () => donateOverlay?.classList.add('active'));
        btnCloseDonate?.addEventListener('click', () => donateOverlay?.classList.remove('active'));

        const pixie = () => {
            const pixCode = "00020126580014BR.GOV.BCB.PIX01362cab2fe5-c5c7-4085-a074-9f432d90bf585204000053039865802BR5925MEDCOLLAB SERVICOS MEDICO6009SAO PAULO61080540900062250521PpNbGLoX7KEiMWm1i5t6r6304445B";
            navigator.clipboard.writeText(pixCode).then(() => {
                Toast.success('Código PIX copiado com sucesso! 🎉');
                if (btnCopyPix) {
                    const originalHtml = btnCopyPix.innerHTML;
                    btnCopyPix.innerHTML = '<i class="ph ph-check"></i> Copiado!';
                    setTimeout(() => {
                        btnCopyPix.innerHTML = originalHtml;
                    }, 2000);
                }
            }).catch(err => {
                console.error('Erro ao copiar:', err);
                Toast.error('Erro ao copiar código.');
            });
        };

        btnCopyPix?.addEventListener('click', pixie);
        document.getElementById('qr-pix-container')?.addEventListener('click', pixie);

        // Fechar ao clicar fora
        window.addEventListener('click', (e) => {
            if (document.body.classList.contains('welcome-mode')) return;
            if (e.target === this.overlay) this.overlay.classList.remove('active');
            if (e.target === donateOverlay) donateOverlay.classList.remove('active');
        });
    },

    /**
     * Observa mudanças no DOM para atualizar o badge de status da rede.
     */
    setupNetworkObserver() {
        const peersLabel = document.getElementById('st-peers');
        const sidebarCounter = document.getElementById('sidebar-peers-count');

        if (!peersLabel) return;

        const observer = new MutationObserver(() => {
            const stTrystero = document.getElementById('st-trystero')?.textContent;
            const peersCount = peersLabel.textContent || '0';

            if (sidebarCounter) sidebarCounter.textContent = peersCount;

            if (this.badge) {
                this.badge.className = 'status-badge';
                if (stTrystero === 'Conectado') this.badge.classList.add('online');
                else if (stTrystero === 'Standby') this.badge.classList.add('connecting');
                else this.badge.classList.add('offline');
            }
        });

        observer.observe(peersLabel, { characterData: true, childList: true, subtree: true });
    }
};
