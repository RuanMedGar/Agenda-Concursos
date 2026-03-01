/**
 * @file PerfilPage.js
 * @description Página "Minhas Informações". Centraliza perfil do usuário, 
 * estatísticas locais e gerenciamento de sincronia/backup P2P.
 */

import { StorageService } from '../db/services/StorageService.js';
import { IdentityService } from '../db/services/IdentityService.js';
import { Toast } from '../components/Toast.js';

export class PerfilPage {
    constructor() {
        this.nomeAtual = localStorage.getItem('userDisplayName') || localStorage.getItem('usuarioId') || '';
        this.avatarAtual = localStorage.getItem('userAvatar') || '';
        this.dadosEstruturados = null;
        this.html5QrcodeScanner = null;
        this.myRoomCode = null;
    }

    async mount(container) {
        this.container = container;
        this.container.innerHTML = '<div class="text-center p-10">Carregando informações...</div>';

        try {
            this.dadosEstruturados = await StorageService.exportarDados();
            this.myRoomCode = IdentityService.gerarCodigo();
            this.render();
            this.bindEvents();

            // Inicia a escuta da sala P2P para este dispositivo imediatamente
            this.startHostingRoom();
        } catch (error) {
            this.container.innerHTML = `<div class="empty-state text-danger">Erro ao carregar dados locais: ${error.message}</div>`;
        }
    }

    unmount() {
        this.stopScanner();
        IdentityService.desconectarSala();
    }

    render() {
        const seguidosCount = this.dadosEstruturados?.seguidos?.length || 0;
        const etapasCount = this.dadosEstruturados?.etapas_concluidas?.length || 0;
        const perfisCount = this.dadosEstruturados?.perfis_usuario?.length || 0;
        const programasCount = this.dadosEstruturados?.programas_usuario?.length || 0;

        const syncUrl = `${window.location.origin}${window.location.pathname}?sync=${this.myRoomCode}`;

        this.container.innerHTML = `
            <style>
                #sync-qrcode canvas, #sync-qrcode img { margin: 0 auto; border: 4px solid white; border-radius: 8px; }
                .sync-box { min-height: 200px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
            </style>

            <div class="page-header">
                <h1 class="page-title">👤 Minhas Informações</h1>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <!-- Coluna 1: Perfil e Stats -->
                <div class="space-y-6">
                    <div class="card">
                        <div class="card-header"><h3 class="card-title">Identificação Visual</h3></div>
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
                                    <p class="text-xs text-muted mt-2">Armazenada localmente. Tamanho ideal: 256x256.</p>
                                    ${this.avatarAtual ? `<button class="btn btn-sm text-danger mt-1" id="btn-remover-avatar" style="padding: 0;">Remover Foto</button>` : ''}
                                </div>
                            </div>
                            <hr class="border-gray-100">
                            <div class="form-row flex gap-4">
                                <div class="form-group flex-1">
                                    <label class="form-label">Nome</label>
                                    <input type="text" id="input-nome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ')[0] || '')}" placeholder="Nome">
                                </div>
                                <div class="form-group flex-1">
                                    <label class="form-label">Sobrenome</label>
                                    <input type="text" id="input-sobrenome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ').slice(1).join(' ') || '')}" placeholder="Sobrenome">
                                </div>
                            </div>
                            <div class="text-right">
                                <button class="btn btn-primary" id="btn-salvar-perfil">Salvar Alterações</button>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header"><h3 class="card-title">📊 Dados Locais</h3></div>
                        <div class="p-4">
                            <ul class="space-y-3 text-sm">
                                <li class="flex justify-between items-center bg-gray-50 p-3 rounded shadow-sm">
                                    <span class="font-medium text-gray-700">⭐ Certames Seguidos</span>
                                    <span class="badge badge-primary rounded-full px-3">${seguidosCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-gray-50 p-3 rounded shadow-sm">
                                    <span class="font-medium text-gray-700">✅ Etapas Concluídas</span>
                                    <span class="badge badge-success rounded-full px-3">${etapasCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-gray-50 p-3 rounded shadow-sm">
                                    <span class="font-medium text-gray-700">🎯 Vagas e Perfis</span>
                                    <span class="badge badge-warning rounded-full px-3">${perfisCount + programasCount}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- Coluna 2: Sincronia e Backup -->
                <div class="space-y-6">
                    <div class="card">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title">📱 Gerenciador de Sincronia P2P</h3>
                        </div>
                        <div class="p-4 space-y-4">
                            <p class="text-sm text-muted">Pareie com outro dispositivo para mesclar seus dados de forma direta e segura.</p>
                            
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <!-- Box: Este Aparelho -->
                                <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 flex flex-col items-center">
                                    <span class="font-bold text-[0.65rem] uppercase text-muted mb-2">Conectar-se a mim</span>
                                    <div id="sync-qrcode" class="sync-box bg-white p-2 rounded w-full mb-3">
                                        <div class="text-xs text-muted text-center italic">Gerando QR...</div>
                                    </div>
                                    <div class="bg-white border rounded w-full p-2 text-center shadow-sm">
                                        <span class="text-[0.6rem] uppercase font-bold text-gray-400 block mb-1">Meu Código</span>
                                        <span class="text-xl font-bold tracking-widest text-primary font-mono" id="sync-code-display">${this.myRoomCode}</span>
                                    </div>
                                    <div id="sync-status-display" class="text-[10px] text-primary font-medium italic mt-2 text-center">Aguardando conexão...</div>
                                </div>

                                <!-- Box: Outro Aparelho -->
                                <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 flex flex-col items-center">
                                    <span class="font-bold text-[0.65rem] uppercase text-muted mb-2">Conectar ao outro</span>
                                    
                                    <div class="w-full relative bg-black border border-gray-300 rounded overflow-hidden mb-3 sync-box">
                                        <div id="qr-skeleton" class="flex flex-col items-center justify-center text-gray-500 absolute inset-0">
                                            <i class="ph ph-qr-code text-4xl mb-2 opacity-30"></i>
                                            <span class="text-[0.65rem] uppercase font-bold opacity-60">Câmera Off</span>
                                        </div>
                                        <div id="qr-reader" class="absolute inset-0 w-full h-full z-10" style="display:none;"></div>
                                    </div>
                                    
                                    <button class="btn btn-sm btn-secondary w-full flex justify-center items-center gap-2 mb-3" id="btn-toggle-scanner">
                                        <i class="ph ph-camera"></i> Escanear
                                    </button>
                                    
                                    <div class="w-full flex">
                                        <input type="text" id="input-sync-code" class="form-input text-center text-lg font-bold tracking-widest uppercase flex-1 rounded-r-none border-primary m-0 py-1" placeholder="CÓDIGO" maxlength="6">
                                        <button class="btn btn-primary rounded-l-none px-3" id="btn-sync-confirmar"><i class="ph ph-arrow-right"></i></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title">💾 Backup Manual</h3>
                        </div>
                        <div class="p-4">
                             <div class="grid grid-cols-2 gap-3">
                                <button class="btn btn-secondary flex justify-center text-xs py-2" id="btn-exportar">⬇️ Exportar JSON</button>
                                <label class="btn btn-secondary flex justify-center text-xs py-2 cursor-pointer">
                                    ⬆️ Importar JSON
                                    <input type="file" id="input-importar" accept=".json" style="display: none;">
                                </label>
                            </div>
                            <p class="text-center text-[10px] text-muted mt-3">Utilize o backup manual se preferir não usar o pareamento P2P ou para guardar uma cópia histórica.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    bindEvents() {
        // Salvar Perfil
        document.getElementById('btn-salvar-perfil')?.addEventListener('click', () => {
            const n = document.getElementById('input-nome').value.trim();
            const s = document.getElementById('input-sobrenome').value.trim();
            if (n && s) {
                const fullName = `${n} ${s}`;
                localStorage.setItem('userDisplayName', fullName);
                this.nomeAtual = fullName;
                Toast.success('Perfil atualizado!');
            } else {
                Toast.error('Informe nome e sobrenome.');
            }
        });

        // Avatar
        document.getElementById('input-avatar')?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file || file.size > 2 * 1024 * 1024) return Toast.error('Imagem inválida ou muito grande (>2MB).');
            const reader = new FileReader();
            reader.onload = (event) => {
                localStorage.setItem('userAvatar', event.target.result);
                this.avatarAtual = event.target.result;
                this.render();
                this.bindEvents();
                this.startHostingRoom();
                Toast.success('Foto atualizada!');
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('btn-remover-avatar')?.addEventListener('click', () => {
            localStorage.removeItem('userAvatar');
            this.avatarAtual = '';
            this.render();
            this.bindEvents();
            this.startHostingRoom();
            Toast.success('Foto removida.');
        });

        // Sincronia P2P
        document.getElementById('btn-toggle-scanner')?.addEventListener('click', () => this.toggleScanner());

        document.getElementById('btn-sync-confirmar')?.addEventListener('click', () => {
            const code = document.getElementById('input-sync-code').value.trim().toUpperCase();
            if (code.length < 6) return Toast.error('Código inválido.');

            const statusDisplay = document.getElementById('sync-status-display');
            IdentityService.desconectarSala();

            if (statusDisplay) statusDisplay.textContent = 'Conectando ao par...';
            IdentityService.conectarSalaSync(code, (status) => {
                if (statusDisplay) statusDisplay.textContent = status;
                if (status.includes('concluída')) Toast.success('Sincronia realizada!');
            });
        });

        // Backup
        document.getElementById('btn-exportar')?.addEventListener('click', async () => {
            try {
                const data = await StorageService.exportarDados();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `backup_agenda_${this.nomeAtual.replace(/\s+/g, '_').toLowerCase()}.json`;
                a.click();
                Toast.success('Exportação concluída.');
            } catch (e) { Toast.error('Erro ao exportar.'); }
        });

        document.getElementById('input-importar')?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    await StorageService.importarDados(JSON.parse(event.target.result));
                    Toast.success('Dados importados! Recarregando...');
                    setTimeout(() => window.location.reload(), 1500);
                } catch (err) { Toast.error('Arquivo inválido.'); }
            };
            reader.readAsText(file);
        });
    }

    async startHostingRoom() {
        if (!window.QRCode) {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
            document.head.appendChild(script);
            await new Promise(r => script.onload = r);
        }

        const qrContainer = document.getElementById('sync-qrcode');
        if (qrContainer) {
            qrContainer.innerHTML = '';
            const syncUrl = `${window.location.origin}${window.location.pathname}?sync=${this.myRoomCode}`;
            new QRCode(qrContainer, {
                text: syncUrl,
                width: 140,
                height: 140,
                colorDark: "#4f46e5",
                colorLight: "#ffffff"
            });
        }

        IdentityService.conectarSalaSync(this.myRoomCode, (status) => {
            const statusDisplay = document.getElementById('sync-status-display');
            if (statusDisplay) statusDisplay.textContent = status;
            if (status.includes('concluída')) Toast.success('Sincronia concluída!');
        });
    }

    async toggleScanner() {
        const qrReaderEl = document.getElementById('qr-reader');
        if (this.html5QrcodeScanner) {
            await this.stopScanner();
            return;
        }

        qrReaderEl.style.display = 'block';
        if (!window.Html5QrcodeScanner) {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/html5-qrcode';
            document.head.appendChild(script);
            await new Promise(r => script.onload = r);
        }

        this.html5QrcodeScanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: { width: 200, height: 200 }, aspectRatio: 1.0 }, false);
        this.html5QrcodeScanner.render((decodedText) => {
            let code = decodedText;
            if (decodedText.includes('sync=')) {
                code = new URL(decodedText).searchParams.get('sync') || decodedText;
            }
            if (code && code.length >= 6) {
                document.getElementById('input-sync-code').value = code;
                this.stopScanner();
                document.getElementById('btn-sync-confirmar').click();
            }
        });
    }

    async stopScanner() {
        if (this.html5QrcodeScanner) {
            try { await this.html5QrcodeScanner.clear(); } catch (e) { }
            this.html5QrcodeScanner = null;
        }
        const qrEl = document.getElementById('qr-reader');
        if (qrEl) qrEl.style.display = 'none';
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
