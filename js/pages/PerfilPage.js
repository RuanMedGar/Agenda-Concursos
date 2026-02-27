/**
 * @file PerfilPage.js
 * @description Página "Minhas Informações". Permite ao usuário editar seu nome de exibição,
 * foto (avatar), e gerenciar todos os dados locais privados (exportar/importar IndexedDB).
 */

import { StorageService } from '../db/StorageService.js';
import { IdentityService } from '../db/IdentityService.js';
import { Toast } from '../components/Toast.js';
import { modal } from '../components/Modal.js';

export class PerfilPage {
    constructor() {
        this.nomeAtual = localStorage.getItem('userDisplayName') || localStorage.getItem('usuarioId') || '';
        this.avatarAtual = localStorage.getItem('userAvatar') || '';
        this.dadosEstruturados = null;
    }

    async mount(container) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center p-10">Carregando informações...</div>';

        try {
            this.dadosEstruturados = await StorageService.exportarDados();
            this.render();
            this.bindEvents();
        } catch (error) {
            this.container.innerHTML = `<div class="empty-state text-danger">Erro ao carregar dados locais: ${error.message}</div>`;
        }
    }

    unmount() {
        // Nada específico para desmontar por enquanto
    }

    render() {
        const seguidosCount = this.dadosEstruturados?.seguidos?.length || 0;
        const etapasCount = this.dadosEstruturados?.etapas_concluidas?.length || 0;
        const perfisCount = this.dadosEstruturados?.perfis_usuario?.length || 0;
        const programasCount = this.dadosEstruturados?.programas_usuario?.length || 0;

        this.container.innerHTML = `
            <div class="page-header">
                <h1 class="page-title">👤 Minhas Informações</h1>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <!-- Configurações Principais -->
                <div class="space-y-6">
                    <div class="card">
                        <div class="card-header">
                            <h3 class="card-title">Identificação Visual</h3>
                        </div>
                        <div class="p-4 space-y-4">
                            <div class="flex items-center gap-4">
                                <div class="avatar-preview-container" style="width: 80px; height: 80px; border-radius: 50%; overflow: hidden; background: #e2e8f0; display: flex; align-items: center; justify-content: center; border: 2px solid var(--border);">
                                    ${this.avatarAtual
                ? `<img src="${this.avatarAtual}" style="width: 100%; height: 100%; object-fit: cover;" id="perfil-avatar-preview">`
                : `<span style="font-size: 2.5rem;" id="perfil-avatar-placeholder">${localStorage.getItem('userEmoji') || '🥸'}</span>`}
                                </div>
                                <div class="flex-1">
                                    <label class="btn btn-sm btn-secondary cursor-pointer">
                                        Escolher Nova Foto
                                        <input type="file" id="input-avatar" accept="image/*" style="display: none;">
                                    </label>
                                    <p class="text-xs text-muted mt-2">A imagem é armazenada apenas no seu dispositivo. Tamanho ideal: 256x256.</p>
                                    ${this.avatarAtual ? `<button class="btn btn-sm text-danger mt-1" id="btn-remover-avatar" style="padding: 0;">Remover Foto</button>` : ''}
                                </div>
                            </div>
                            <hr class="border-gray-100">
                            <div class="form-row" style="display: flex; gap: 1rem;">
                                <div class="form-group flex-1">
                                    <label class="form-label">Nome</label>
                                    <input type="text" id="input-nome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ')[0] || '')}" placeholder="Nome">
                                </div>
                                <div class="form-group flex-1">
                                    <label class="form-label">Sobrenome</label>
                                    <input type="text" id="input-sobrenome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ').slice(1).join(' ') || '')}" placeholder="Sobrenome">
                                </div>
                            </div>
                            <p class="text-xs text-muted mt-1">Este nome será visível para outros usuários ao propor mudanças e votar.</p>
                            <div style="text-align: right; mt-3">
                                <button class="btn btn-primary" id="btn-salvar-perfil">Salvar Alterações</button>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title">📱 Gerenciador e Sincronia</h3>
                        </div>
                        <div class="p-4 space-y-4">
                            <p class="text-sm text-muted">A Agenda Residência é "offline-first". Proteja seus dados gerando um backup manual ou sincronize com outro dispositivo via P2P (estilo Pairdrop).</p>
                            <button class="btn btn-primary w-full flex items-center justify-center gap-2" id="btn-abrir-sync">
                                <span>🔄</span> Abrir Central de Sincronia e Backup
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Resumo dos Dados Salvos -->
                <div class="space-y-6">
                    <div class="card bg-gray-50 border border-gray-100">
                        <div class="card-header border-b border-gray-200">
                            <h3 class="card-title text-sm uppercase tracking-wider text-muted">📊 Informações locais sobre você (Não são enviadas)</h3>
                        </div>
                        <div class="p-4">
                            <ul class="space-y-3 text-sm">
                                <li class="flex justify-between items-center bg-white p-3 rounded shadow-sm border border-gray-100">
                                    <span class="font-medium text-gray-700">⭐ Certames Seguidos</span>
                                    <span class="badge badge-primary rounded-full px-3">${seguidosCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-white p-3 rounded shadow-sm border border-gray-100">
                                    <span class="font-medium text-gray-700">✅ Etapas Concluídas</span>
                                    <span class="badge badge-success rounded-full px-3">${etapasCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-white p-3 rounded shadow-sm border border-gray-100">
                                    <span class="font-medium text-gray-700">🎯 Filtros de Perfil</span>
                                    <span class="badge badge-warning rounded-full px-3">${perfisCount} certames</span>
                                </li>
                                <li class="flex justify-between items-center bg-white p-3 rounded shadow-sm border border-gray-100">
                                    <span class="font-medium text-gray-700">🎓 Vagas Sinalizadas</span>
                                    <span class="badge badge-info rounded-full px-3">${programasCount} certames</span>
                                </li>
                            </ul>
                            
                            <div class="mt-6">
                                <h4 class="font-semibold text-xs uppercase text-muted mb-2">Visão Estruturada Avançada</h4>
                                <pre class="bg-gray-800 text-green-400 p-3 rounded text-xs overflow-auto max-h-64 shadow-inner" style="font-family: monospace;">${JSON.stringify(this.dadosEstruturados, null, 2)}</pre>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    bindEvents() {
        // Salvar Nome
        document.getElementById('btn-salvar-perfil')?.addEventListener('click', () => {
            const nomeInput = document.getElementById('input-nome').value.trim();
            const sobrenomeInput = document.getElementById('input-sobrenome').value.trim();
            if (nomeInput && sobrenomeInput) {
                const fullName = `${nomeInput} ${sobrenomeInput}`;
                // Atualiza apenas o nome de exibição. O UUID (usuarioId) nunca muda.
                localStorage.setItem('userDisplayName', fullName);
                this.nomeAtual = fullName;
                window.app._atualizarHeader(fullName, this.avatarAtual);
                Toast.success('Identificação atualizada com sucesso!');
            } else {
                Toast.error('Por favor, informe Nome e Sobrenome.');
            }
        });

        // Trocar Avatar
        document.getElementById('input-avatar')?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Limite de tamanho (~2MB)
            if (file.size > 2 * 1024 * 1024) {
                Toast.error('A imagem é muito grande. Escolha uma foto com menos de 2MB.');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                const base64 = event.target.result;
                localStorage.setItem('userAvatar', base64);
                this.avatarAtual = base64;
                window.app._atualizarHeader(this.nomeAtual, base64);
                Toast.success('Foto de perfil atualizada!');
                this.render();
                this.bindEvents(); // Re-bind depois do render
            };
            reader.readAsDataURL(file);
        });

        // Remover Avatar
        document.getElementById('btn-remover-avatar')?.addEventListener('click', () => {
            localStorage.removeItem('userAvatar');
            this.avatarAtual = '';
            window.app._atualizarHeader(this.nomeAtual, '');
            Toast.success('Foto de perfil removida.');
            this.render();
            this.bindEvents();
        });

        // Central de Sincronia e Backup (Modal)
        document.getElementById('btn-abrir-sync')?.addEventListener('click', () => {
            const content = `
                <style>
                    .sync-radar { width: 60px; height: 60px; border-radius: 50%; background: rgba(79, 70, 229, 0.1); position: relative; }
                    .sync-radar::before, .sync-radar::after { content: ''; position: absolute; border: 2px solid var(--primary); border-radius: 50%; width: 100%; height: 100%; animation: pulse-radar 2s linear infinite; opacity: 0; }
                    .sync-radar::after { animation-delay: 1s; }
                    @keyframes pulse-radar { 0% { transform: scale(1); opacity: 0.5; } 100% { transform: scale(2.5); opacity: 0; } }
                    #sync-qrcode canvas { margin: 0 auto; border: 8px solid white; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                </style>
                <div class="tabs" id="sync-tabs">
                    <button class="tab active" data-target="tab-p2p" style="flex: 1; text-align: center;">📡 Multi-dispositivo</button>
                    <button class="tab" data-target="tab-backup" style="flex: 1; text-align: center;">💾 Exportar / Importar</button>
                </div>
                
                <div id="tab-p2p" class="tab-content" style="display:block;">
                    <!-- Painel Unificado P2P (Inspirado no PairDrop) -->
                    <div id="sync-main-view" class="space-y-4 text-center mt-4 pb-2">
                        <div class="sync-radar mx-auto flex items-center justify-center">
                            <span style="font-size: 1.5rem;">📱</span>
                        </div>
                        <p class="text-sm font-semibold">Túnel P2P Aberto</p>
                        <p class="text-xs text-muted px-4">Esta sala fica atinge outros aparelhos acessando a mesma rede ou este link direto.</p>
                        
                        <!-- QR Code Area -->
                        <div id="sync-qrcode" class="my-3 flex justify-center w-full min-h-[160px]"></div>
                        
                        <div class="bg-gray-100 p-3 rounded mx-auto" style="max-width: 250px;">
                            <span class="text-xs uppercase text-muted block mb-1">Seu código da sala:</span>
                            <span class="text-3xl font-bold tracking-widest text-primary" id="sync-code-display">------</span>
                        </div>

                        <div class="mt-4 border-t pt-4">
                            <p class="text-sm font-semibold text-muted mb-2">Ou conecte-se a outro aparelho:</p>
                            
                            <!-- Container da Câmera -->
                            <div id="qr-reader" class="mx-auto w-full max-w-sm rounded overflow-hidden mb-2" style="display:none; border: 2px solid var(--primary);"></div>
                            <button class="btn btn-secondary btn-sm mx-auto flex items-center gap-2 mb-3" id="btn-toggle-scanner">
                                📷 Ler QR Code
                            </button>
                            
                            <div class="flex gap-2 justify-center max-w-xs mx-auto">
                                <input type="text" id="input-sync-code" class="form-input text-center text-xl font-bold tracking-widest uppercase flex-1" placeholder="Código" maxlength="6">
                                <button class="btn btn-primary" id="btn-sync-confirmar">Conectar</button>
                            </div>
                        </div>

                        <div id="sync-status-display" class="text-xs text-primary font-medium italic mt-3">Aguardando pareamento na sala atual...</div>
                    </div>
                </div>

                <div id="tab-backup" class="tab-content hidden" style="display:none;">
                    <div class="space-y-5 text-center mt-4">
                        <p class="text-sm text-muted">Isso baixa todas as suas marcações para um arquivo JSON visando guardar a longo prazo.</p>
                        <button class="btn btn-primary w-full py-3" id="btn-exportar">⬇️ Baixar JSON de Backup</button>
                        <hr class="border-gray-100">
                        <p class="text-sm text-muted">Seletoncione o arquivo baixado anteriormente:</p>
                        <label class="btn btn-secondary w-full flex justify-center py-3 cursor-pointer transition-all hover:bg-gray-100">
                            ⬆️ Carregar Arquivo de Restauração
                            <input type="file" id="input-importar" accept=".json" style="display: none;">
                        </label>
                    </div>
                </div>
            `;

            const footer = '';

            modal.open('Central de Dados', content, footer);

            let html5QrcodeScanner = null;
            const stopScanner = async () => {
                if (html5QrcodeScanner) {
                    try { await html5QrcodeScanner.clear(); } catch (e) { }
                    html5QrcodeScanner = null;
                }
                const qrEl = document.getElementById('qr-reader');
                if (qrEl) qrEl.style.display = 'none';
            };

            // Garante que o cano (WebRTC) feche quando a modal fechar
            modal.onClose(() => {
                stopScanner();
                IdentityService.desconectarSala();
            });

            const btnConfirmar = document.getElementById('btn-sync-confirmar');
            const statusDisplay = document.getElementById('sync-status-display');

            // Tabs Logic
            document.querySelectorAll('#sync-tabs .tab').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    document.querySelectorAll('#sync-tabs .tab').forEach(t => t.classList.remove('active'));
                    e.target.classList.add('active');
                    document.getElementById('tab-p2p').style.display = 'none';
                    document.getElementById('tab-backup').style.display = 'none';
                    document.getElementById(e.target.getAttribute('data-target')).style.display = 'block';
                });
            });

            // --- P2P Logic Unificada ---

            // 1. Gera e Exibe própria sala
            const myRoomCode = IdentityService.gerarCodigo();
            document.getElementById('sync-code-display').textContent = myRoomCode;

            // O QR Code gerado conterá uma URL real que interceptaremos na Main.js futuramente,
            // ou servirá de payload de texto para leitores embutidos.
            const syncUrl = `${window.location.origin}${window.location.pathname}?sync=${myRoomCode}`;

            const startHostingRoom = async () => {
                if (!window.QRCode) {
                    const script = document.createElement('script');
                    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
                    document.head.appendChild(script);
                    await new Promise(r => script.onload = r);
                }

                const qrContainer = document.getElementById('sync-qrcode');
                if (qrContainer) {
                    qrContainer.innerHTML = '';
                    new QRCode(qrContainer, {
                        text: syncUrl,
                        width: 150,
                        height: 150,
                        colorDark: "#4f46e5",
                        colorLight: "#ffffff"
                    });
                }

                IdentityService.conectarSalaSync(myRoomCode, (status) => {
                    if (statusDisplay) statusDisplay.textContent = status;
                    if (status.includes('concluída')) {
                        Toast.success('Dados e Identidade Mesclados!');
                        setTimeout(() => modal.close(), 1500);
                    }
                });
            };

            // Inicializa host de imediato ao abrir o modal
            startHostingRoom();

            document.getElementById('btn-toggle-scanner')?.addEventListener('click', async () => {
                const qrReaderEl = document.getElementById('qr-reader');

                if (html5QrcodeScanner) {
                    await stopScanner();
                    return;
                }

                qrReaderEl.style.display = 'block';

                if (!window.Html5QrcodeScanner) {
                    const script = document.createElement('script');
                    script.src = 'https://unpkg.com/html5-qrcode';
                    document.head.appendChild(script);
                    await new Promise(r => script.onload = r);
                }

                html5QrcodeScanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 }, false);
                html5QrcodeScanner.render((decodedText) => {
                    // Extrai o código caso seja uma URL (?sync=123) ou apenas texto (123456)
                    let codeToJoin = decodedText;
                    if (decodedText.includes('sync=')) {
                        const urlData = new URL(decodedText);
                        codeToJoin = urlData.searchParams.get('sync') || decodedText;
                    }

                    if (codeToJoin && codeToJoin.length >= 6) {
                        document.getElementById('input-sync-code').value = codeToJoin;
                        stopScanner();
                        btnConfirmar.click();
                    }
                }, undefined);
            });

            btnConfirmar.addEventListener('click', () => {
                const codeInput = document.getElementById('input-sync-code');
                if (!codeInput) return;
                const code = codeInput.value.trim();

                if (code.length < 6) {
                    Toast.error('Digite um código válido.');
                    return;
                }

                // O usuário quer se conectar à sala de terceiros ativamente.
                // 1. Encerramos a escuta da nossa própria sala passiva gerada aleatoriamente.
                IdentityService.desconectarSala();

                // 2. Nos conectamos à sala que o usuário inseriu/leu.
                if (statusDisplay) statusDisplay.textContent = 'Conectando à nova sala...';
                IdentityService.conectarSalaSync(code, (status) => {
                    if (statusDisplay) statusDisplay.textContent = status;
                    if (status.includes('concluída')) {
                        Toast.success('Conectado! Dados Mesclados.');
                        setTimeout(() => modal.close(), 1500);
                    }
                });
            });

            // --- Backup Logic ---
            document.getElementById('btn-exportar')?.addEventListener('click', async () => {
                try {
                    const data = await StorageService.exportarDados();
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    const userName = (localStorage.getItem('userDisplayName') || 'usuario').replace(/\s+/g, '_').toLowerCase();
                    a.href = url;
                    a.download = 'backup_agenda_residencia_' + userName + '_' + new Date().toISOString().slice(0, 10) + '.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    Toast.success('Download em andamento...');
                } catch (e) {
                    Toast.error('Erro na exportação!');
                }
            });

            document.getElementById('input-importar')?.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                try {
                    const reader = new FileReader();
                    reader.onload = async (event) => {
                        try {
                            await StorageService.importarDados(JSON.parse(event.target.result));
                            Toast.success('Restauração efetuada! Recarregando...');
                            setTimeout(() => window.location.reload(), 1500);
                        } catch (err) { Toast.error('Arquivo JSON inválido ou corrompido.'); }
                    };
                    reader.readAsText(file);
                } catch (err) { Toast.error('Erro de leitura.'); }
            });
        });
    }


    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
