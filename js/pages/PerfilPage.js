/**
 * @file PerfilPage.js
 * @description Página "Minhas Informações". Permite ao usuário editar seu nome de exibição,
 * foto (avatar), e gerenciar todos os dados locais privados (exportar/importar IndexedDB).
 */

import { StorageService } from '../db/services/StorageService.js';
import { IdentityService } from '../db/services/IdentityService.js';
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
                <!-- Layout de Tela Única (PairDrop + Opções) -->
                
                <div id="sync-container" class="mt-2">
                    <!-- Painel Unificado P2P (Minimalista) -->
                    <div id="sync-main-view" class="space-y-4">
                        <div class="text-center">
                            <p class="text-sm text-muted mb-2">Aponte a rede para gerar um link de pareamento.</p>
                        </div>
                        
                        <!-- Colunas (Deste aparelho | Outro aparelho) -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                            
                            <!-- Box: Este Aparelho -->
                            <div class="bg-gray-50 border border-gray-100 rounded-lg p-5 flex flex-col items-center h-full">
                                <span class="font-medium text-gray-700 text-sm mb-3">Conectar-se a mim</span>
                                
                                <div class="flex-1 w-full flex flex-col items-center justify-center">
                                    <div id="sync-qrcode" class="flex items-center justify-center w-full min-h-[180px] bg-white p-4 rounded shadow-sm"></div>
                                </div>
                                
                                <div class="bg-white border rounded w-full p-2 text-center shadow-sm mt-4">
                                    <span class="text-[0.65rem] uppercase font-bold text-gray-400 block mb-1 tracking-wider">Meu Código</span>
                                    <span class="text-2xl font-bold tracking-widest text-primary font-mono" id="sync-code-display">------</span>
                                </div>
                                <div id="sync-status-display" class="text-xs text-primary font-medium italic mt-4 text-center">Iniciando sala segura...</div>
                            </div>

                            <!-- Box: Outro Aparelho -->
                            <div class="bg-gray-50 border border-gray-100 rounded-lg p-5 flex flex-col items-center h-full">
                                <span class="font-medium text-gray-700 text-sm mb-3">Conectar ao outro</span>
                                
                                <!-- Container da Câmera (Skeleton Screen) -->
                                <div class="w-full relative bg-gray-100 border border-gray-200 rounded overflow-hidden mb-3 flex items-center justify-center transition-all duration-300" style="min-height: 250px;">
                                    
                                    <!-- Skeleton / Default View -->
                                    <div id="qr-skeleton" class="flex flex-col items-center justify-center text-gray-400 absolute inset-0 pointer-events-none">
                                        <i class="ph ph-qr-code text-5xl mb-2 opacity-30"></i>
                                        <span class="text-[0.65rem] uppercase tracking-widest font-bold opacity-60">Leitor Desligado</span>
                                    </div>

                                    <!-- Vídeo da Câmera -->
                                    <div id="qr-reader" class="absolute inset-0 w-full h-full z-10 bg-black" style="display:none;"></div>
                                </div>
                                
                                <button class="btn btn-secondary w-full flex justify-center items-center gap-2 mb-4" id="btn-toggle-scanner">
                                    <i class="ph ph-camera text-lg"></i> Escanear da Tela
                                </button>
                                
                                <div class="w-full relative">
                                    <span class="text-[0.65rem] uppercase font-bold text-gray-400 block mb-1 tracking-wider absolute -top-2 left-2 bg-gray-50 px-1">Ou Digite</span>
                                    <div class="flex">
                                        <input type="text" id="input-sync-code" class="form-input text-center text-xl font-bold tracking-widest uppercase flex-1 rounded-r-none border-primary m-0" placeholder="000000" maxlength="6">
                                        <button class="btn btn-primary rounded-l-none px-4" id="btn-sync-confirmar"><i class="ph ph-arrow-right font-bold"></i></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    </div>

                    <!-- Sessão de Backup Offline Manual -->
                    <div class="mt-6 pt-5 border-t border-gray-200">
                        <p class="text-[0.70rem] uppercase tracking-widest font-bold text-gray-400 mb-3 text-center">Exportação Manual (Alternativa P2P)</p>
                        <div class="grid grid-cols-2 gap-3">
                            <button class="btn btn-secondary flex justify-center text-xs py-2" id="btn-exportar">⬇️ Baixar JSON Local</button>
                            <label class="btn btn-secondary flex justify-center text-xs py-2 cursor-pointer transition-all hover:bg-gray-100">
                                ⬆️ Carregar Restaurar
                                <input type="file" id="input-importar" accept=".json" style="display: none;">
                            </label>
                        </div>
                        <p class="text-center text-xs text-muted mt-2">Dica: Baixe este arquivo para o seu computador/nuvem caso prefira não sincronizar via P2P no momento.</p>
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
