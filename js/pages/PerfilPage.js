/**
 * @file PerfilPage.js
 * @description Página "Minhas Informações". Centraliza perfil do usuário, 
 * estatísticas locais e gerenciamento de sincronia/backup P2P.
 */

import { StorageService } from '../db/services/StorageService.js';
import { IdentityService } from '../db/services/IdentityService.js';
import { Toast } from '../components/Toast.js';
import { modal } from '../components/Modal.js';

const ANIMAL_EMOJIS = [
    '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯',
    '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆',
    '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋',
    '🐌', '🐞', '🐜', '🦟', '🐢', '🐍', '🦎', '🦖', '🐳', '🐬',
    '🐟', '🐙', '🐚', '🦀', '🦐', '🦑', '🐘', '🦏', '🦛', '🐪',
    '🐫', '🦘', '🦥', '🦦', '🦨', '🦡', '🐿️', '🦔', '🐈', '🐕',
    '🐩', '🐎', '🦓', '🦌', '🐑', '🐐', '🦒', '🐁', '🐀', '🦃',
    '🐓', '🐣', '🐤', '🐥', '🕊️', '🦢', '🦩', '🦜', '🐊', '🐲',
    '🐠', '🐡', '🦈', '🦞', '🕷️', '🦂'
];

export class PerfilPage {
    constructor() {
        this.nomeAtual = localStorage.getItem('userDisplayName') || localStorage.getItem('usuarioId') || '';
        this.avatarAtual = localStorage.getItem('userAvatar') || '';
        this.emojiAtual = localStorage.getItem('userEmoji') || '🥸';
        this.dadosEstruturados = null;
        this.myRoomCode = null;
        this.syncAtivo = false;
        this.syncStatus = 'idle'; // 'idle', 'connecting', 'done'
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
        IdentityService.desconectarSala();
    }

    render() {
        const seguidosCount = this.dadosEstruturados?.seguidos?.length || 0;
        const etapasCount = this.dadosEstruturados?.etapas_concluidas?.length || 0;
        const perfisCount = this.dadosEstruturados?.perfis_usuario?.length || 0;
        const programasCount = this.dadosEstruturados?.programas_usuario?.length || 0;

        this.container.innerHTML = `
            <style>
                #sync-qrcode canvas, #sync-qrcode img { margin: 0 auto; border: 4px solid white; border-radius: 8px; }
                .emoji-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(45px, 1fr)); gap: 10px; padding: 15px; max-height: 400px; overflow-y: auto; }
                .emoji-item { font-size: 1.8rem; cursor: pointer; padding: 10px; border-radius: 12px; text-align: center; transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
                .emoji-item:hover { background: var(--primary-light); transform: scale(1.15); }
                .emoji-item.active { background: var(--primary-light); border: 2px solid var(--primary); transform: scale(1.1); }
                
                .sync-status-icon { font-size: 4rem; animation: bounceIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
                @keyframes bounceIn {
                    0% { transform: scale(0.3); opacity: 0; }
                    50% { transform: scale(1.05); opacity: 1; }
                    70% { transform: scale(0.9); }
                    100% { transform: scale(1); }
                }

                .loading-spinner {
                    width: 60px; height: 60px;
                    border: 5px solid rgba(0,0,0,0.1);
                    border-top-color: var(--primary);
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin { to { transform: rotate(360deg); } }
            </style>

            <div class="page-header">
                <h1 class="page-title">👤 Minhas Informações</h1>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <!-- Coluna 1: Perfil (Identificação) -->
                <div class="space-y-6">
                    <div class="card h-full">
                        <div class="card-header border-b border-gray-50 pb-3 mb-4">
                            <h3 class="card-title">Identificação Visual</h3>
                        </div>
                        <div class="p-2 space-y-6">
                            <div class="flex flex-col md:flex-row gap-8 items-center md:items-start">
                                <!-- Coluna do Avatar -->
                                <div class="flex flex-col items-center gap-4">
                                    <div class="avatar-preview-container shadow-inner" style="width: 110px; height: 110px; border-radius: 50%; overflow: hidden; background: #f8fafc; display: flex; align-items: center; justify-content: center; border: 4px solid white; cursor: pointer; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" id="btn-change-emoji-main" title="Mudar Emoji">
                                        ${this.avatarAtual
                ? `<img src="${this.avatarAtual}" style="width: 100%; height: 100%; object-fit: cover;" id="perfil-avatar-preview">`
                : `<span style="font-size: 3.8rem;" id="perfil-avatar-placeholder">${this.emojiAtual}</span>`}
                                    </div>
                                    <div class="flex gap-2">
                                        <label class="btn btn-xs btn-secondary px-3 py-2 cursor-pointer" title="Escolher Foto">
                                            <i class="ph ph-image"></i> Foto
                                            <input type="file" id="input-avatar" accept="image/*" style="display: none;">
                                        </label>
                                        <button class="btn btn-xs btn-secondary px-3 py-2" id="btn-trigger-emoji" title="Escolher Emoji">
                                            <i class="ph ph-smiley"></i> Emoji
                                        </button>
                                    </div>
                                    ${this.avatarAtual ? `<button class="btn btn-xs text-danger hover:underline mt-[-5px]" id="btn-remover-avatar" style="font-size: 10px; padding: 0; background: none; border: none; cursor: pointer;">Remover Foto</button>` : ''}
                                </div>

                                <!-- Coluna de Inputs -->
                                <div class="flex-1 w-full space-y-5 pt-1">
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div class="form-group">
                                            <label class="form-label text-[10px] uppercase font-bold text-muted">Nome</label>
                                            <input type="text" id="input-nome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ')[0] || '')}" placeholder="Seu nome">
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label text-[10px] uppercase font-bold text-muted">Sobrenome</label>
                                            <input type="text" id="input-sobrenome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ').slice(1).join(' ') || '')}" placeholder="Seu sobrenome">
                                        </div>
                                    </div>
                                    <div class="flex justify-end pt-3">
                                        <button class="btn btn-primary px-8 py-2.5 shadow-sm" id="btn-salvar-perfil">
                                            Salvar Alterações
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Coluna 2: Dados Locais e Sincronia (Integrados) -->
                <div class="space-y-6">
                    <div class="card">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title">📊 Central de Dados e Sincronia</h3>
                        </div>
                        <div class="p-4 space-y-6">
                            <!-- Informativo de Dados Locais em cima -->
                            <div>
                                <label class="text-[10px] uppercase font-bold text-muted mb-3 block">Resumo dos seus dados neste aparelho</label>
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div class="bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                                        <span class="block text-lg">⭐</span>
                                        <span class="block text-xl font-bold text-primary">${seguidosCount}</span>
                                        <span class="text-[9px] uppercase text-muted font-semibold">Certames Seguidos</span>
                                    </div>
                                    <div class="bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                                        <span class="block text-lg">✅</span>
                                        <span class="block text-xl font-bold text-success">${etapasCount}</span>
                                        <span class="text-[9px] uppercase text-muted font-semibold">Etapas Concluídas</span>
                                    </div>
                                    <div class="bg-gray-50 p-3 rounded-xl border border-gray-100 text-center">
                                        <span class="block text-lg">🎯</span>
                                        <span class="block text-xl font-bold text-warning">${perfisCount + programasCount}</span>
                                        <span class="text-[9px] uppercase text-muted font-semibold">Vagas Selecionadas</span>
                                    </div>
                                </div>
                            </div>

                            <hr class="border-gray-50">

                            <!-- Sessão de Sincronia -->
                            <div id="sync-card-body" class="relative">
                                ${this.syncAtivo ? this._renderSyncActive() : this._renderSyncPlaceholder()}
                            </div>

                            <hr class="border-gray-50">

                            <!-- Backup (Minimalista) -->
                            <div class="flex items-center justify-between">
                                <span class="text-[10px] uppercase font-bold text-muted">Backup Manual (JSON)</span>
                                <div class="flex gap-2">
                                    <button class="btn btn-xs btn-secondary" id="btn-exportar" title="Exportar Backup"><i class="ph ph-download-simple"></i></button>
                                    <label class="btn btn-xs btn-secondary cursor-pointer" title="Importar Backup">
                                        <i class="ph ph-upload-simple"></i>
                                        <input type="file" id="input-importar" accept=".json" style="display: none;">
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    _renderSyncPlaceholder() {
        return `
            <div class="text-center space-y-4 py-2">
                <div class="px-2 space-y-2">
                    <h4 class="text-sm font-bold text-gray-800">Sincronize com outro dispositivo</h4>
                    <p class="text-[11px] text-gray-500 leading-relaxed px-4">
                        Pareie dois aparelhos para mesclar seus dados de forma segura. <br>
                        Ideal para migrar entre celular e computador ou tablet.
                    </p>
                </div>
                <div class="pt-2">
                    <button class="btn btn-primary w-full py-4 rounded-xl shadow-md hover:scale-[1.01] transition-all font-bold" id="btn-generate-sync">
                        <i class="ph-bold ph-plus-circle mr-2"></i> Criar Sessão de Pareamento
                    </button>
                    <p class="text-[9px] text-muted mt-3 italic text-center">Isso gerará um código exclusivo e abrirá a conexão para este dispositivo.</p>
                </div>
            </div>
        `;
    }

    _renderSyncActive() {
        return `
            <div class="space-y-6 flex flex-col items-center animate-in fade-in zoom-in duration-300 relative pt-2">
                <!-- Botão de Fechar Estilo Diálogo -->
                <button class="absolute top-0 right-0 p-2 text-gray-400 hover:text-danger hover:bg-danger/5 rounded-full transition-all" id="btn-cancel-sync" title="Cancelar Pareamento">
                    <i class="ph-bold ph-x" style="font-size: 1.25rem;"></i>
                </button>

                <!-- Container de Status/QR -->
                <div id="sync-visual-container" class="bg-white p-3 rounded-2xl shadow-lg flex items-center justify-center min-h-[192px] w-48 border border-gray-100">
                    ${this._getSyncVisualContent()}
                </div>
                
                <div class="text-center w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 shadow-sm">
                    <span class="text-[0.65rem] uppercase font-bold text-gray-400 block mb-1">Código deste dispositivo</span>
                    <span class="text-4xl font-bold tracking-widest text-primary font-mono select-all" id="sync-code-display">${this.myRoomCode || '------'}</span>
                    <div id="sync-status-display" class="text-[9px] text-primary font-bold italic mt-2 uppercase tracking-tighter">
                        ${this.syncStatus === 'done' ? 'Sincronia Finalizada' : 'Aguardando conexão P2P...'}
                    </div>
                </div>
                
                <div class="w-full bg-blue-50/50 p-5 rounded-2xl border border-blue-100 shadow-sm">
                    <label class="font-bold text-xs uppercase text-blue-800 block text-center mb-3">Ou digite o código do outro dispositivo</label>
                    <div class="flex shadow-sm bg-white rounded-xl overflow-hidden border border-blue-200 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                        <input type="text" id="input-sync-code" class="form-input text-center text-xl font-bold tracking-widest uppercase flex-1 border-none m-0 py-3" placeholder="6 DÍGITOS" maxlength="6">
                        <button class="btn btn-primary rounded-none border-none px-6" id="btn-sync-confirmar">
                            <i class="ph-bold ph-arrow-right"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    _getSyncVisualContent() {
        if (this.syncStatus === 'connecting') {
            return `<div class="loading-spinner"></div>`;
        } else if (this.syncStatus === 'done') {
            return `<div class="sync-status-icon text-success"><i class="ph-fill ph-check-circle"></i></div>`;
        }
        return `<div id="sync-qrcode" class="w-full h-full flex items-center justify-center italic text-xs text-muted">Gerando...</div>`;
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
                if (window.app && typeof window.app._atualizarHeader === 'function') {
                    window.app._atualizarHeader(fullName, this.avatarAtual);
                }
                Toast.success('Perfil atualizado!');
            } else {
                Toast.error('Informe nome e sobrenome.');
            }
        });

        // Emojis e Avatar
        document.getElementById('btn-change-emoji-main')?.addEventListener('click', () => this.abrirSeletorEmoji());
        document.getElementById('btn-trigger-emoji')?.addEventListener('click', () => this.abrirSeletorEmoji());

        document.getElementById('input-avatar')?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file || file.size > 2 * 1024 * 1024) return Toast.error('Imagem inválida ou muito grande (>2MB).');
            const reader = new FileReader();
            reader.onload = (event) => {
                localStorage.setItem('userAvatar', event.target.result);
                this.avatarAtual = event.target.result;
                this.render();
                this.bindEvents();
                if (window.app && typeof window.app._atualizarHeader === 'function') {
                    window.app._atualizarHeader(this.nomeAtual, this.avatarAtual);
                }
                if (this.syncAtivo) this.startHostingRoom();
                Toast.success('Foto atualizada!');
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('btn-remover-avatar')?.addEventListener('click', () => {
            localStorage.removeItem('userAvatar');
            this.avatarAtual = '';
            this.render();
            this.bindEvents();
            if (window.app && typeof window.app._atualizarHeader === 'function') {
                window.app._atualizarHeader(this.nomeAtual, '');
            }
            if (this.syncAtivo) this.startHostingRoom();
            Toast.success('Foto removida.');
        });

        // Sincronia P2P
        document.getElementById('btn-generate-sync')?.addEventListener('click', () => {
            this.syncAtivo = true;
            this.syncStatus = 'idle';
            this.myRoomCode = IdentityService.gerarCodigo();
            this.render();
            this.bindEvents();
            this.startHostingRoom();
        });

        document.getElementById('btn-cancel-sync')?.addEventListener('click', () => {
            this.syncAtivo = false;
            this.syncStatus = 'idle';
            IdentityService.desconectarSala();
            this.render();
            this.bindEvents();
        });

        document.getElementById('btn-sync-confirmar')?.addEventListener('click', () => {
            const code = document.getElementById('input-sync-code').value.trim().toUpperCase();
            if (code.length < 6) return Toast.error('Código inválido.');

            this.syncStatus = 'connecting';
            this.render(); // Redesenha para mostrar spinner
            this.bindEvents();

            IdentityService.desconectarSala();
            IdentityService.conectarSalaSync(code, (status) => {
                const statusDisplay = document.getElementById('sync-status-display');
                if (statusDisplay) statusDisplay.textContent = status.toUpperCase();

                if (status.includes('concluída')) {
                    Toast.success('Sincronia realizada!');
                    this.syncStatus = 'done';
                    this.render();
                    this.bindEvents();

                    setTimeout(() => {
                        this.syncAtivo = false;
                        this.syncStatus = 'idle';
                        this.render();
                        this.bindEvents();
                    }, 3000);
                }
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
                a.download = `backup_agenda_${this.nomeAtual.split(' ')[0].toLowerCase()}.json`;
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

    abrirSeletorEmoji() {
        const bodyContent = `
            <div class="emoji-grid">
                ${ANIMAL_EMOJIS.map(e => `
                    <div class="emoji-item ${e === this.emojiAtual ? 'active' : ''}" data-emoji="${e}">${e}</div>
                `).join('')}
            </div>
        `;

        modal.open('🐾 Escolha seu Animal', bodyContent);

        const grid = document.querySelector('.emoji-grid');
        if (grid) {
            grid.addEventListener('click', (e) => {
                const item = e.target.closest('.emoji-item');
                if (item) {
                    const selected = item.dataset.emoji;
                    localStorage.setItem('userEmoji', selected);
                    localStorage.removeItem('userAvatar'); // Remove a foto ao escolher um emoji
                    this.emojiAtual = selected;
                    this.avatarAtual = '';
                    modal.close();
                    this.render();
                    this.bindEvents();
                    if (window.app && typeof window.app._atualizarHeader === 'function') {
                        window.app._atualizarHeader(this.nomeAtual, '');
                    }
                    Toast.success('Emoji animal atualizado!');
                }
            });
        }
    }

    async startHostingRoom() {
        if (!this.syncAtivo || this.syncStatus === 'connecting' || this.syncStatus === 'done') return;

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
                width: 160,
                height: 160,
                colorDark: "#4f46e5",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        }

        IdentityService.conectarSalaSync(this.myRoomCode, (status) => {
            const statusDisplay = document.getElementById('sync-status-display');
            if (statusDisplay) statusDisplay.textContent = status.toUpperCase();

            // Se identificou conexão, podemos mudar o status aqui também se o service informar
            if (status.includes('Conectado') || status.includes('Transferindo')) {
                if (this.syncStatus !== 'connecting') {
                    this.syncStatus = 'connecting';
                    this.render();
                    this.bindEvents();
                }
            }

            if (status.includes('concluída')) {
                Toast.success('Sincronia concluída!');
                this.syncStatus = 'done';
                this.render();
                this.bindEvents();

                setTimeout(() => {
                    this.syncAtivo = false;
                    this.syncStatus = 'idle';
                    this.render();
                    this.bindEvents();
                }, 3000);
            }
        });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
