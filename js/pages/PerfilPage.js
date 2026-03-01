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
    '🐟', '🐙', '🐚', '🦀', '🦐', '🦑', '🐘', '🦏', '🦛', '🦒',
    '🦓', '🦍', '🦧', '🐪', '🐫', '🦘', '🦥', '🦦', '🦨', '🦡',
    '🐾', '�️', '🦔', '🐈', '🐕', '🐩', '🐎', '🦓', '🦌', '🐑',
    '🐐', '🐫', '🐪', '🦒', '�🐘', '🦏', '🦛', '�', '🐀', '�',
    '🐰', '🐿️', '�', '�', '🐻', '🐨', '🐼', '🦥', '🦦', '🦨',
    '🦡', '🐾', '🦃', '🐔', '🐓', '🐣', '🐤', '🐥', '🐦', '🐧',
    '🕊️', '🦅', '🦆', '🦢', '🦉', '🦩', ' peacock', '🦜', '🐸',
    '🐊', '🐢', '🦎', '🐍', '🐲', '🐉', '🐳', '🐋', '🐬', '🐟',
    '🐠', '🐡', '🦈', '🐙', '🐚', '🦀', '🦞', '🦐', '🦑', '🦋',
    '🐌', '🐞', '🐜', '🦗', '🕷️', '🦂', '🦟', '🦠'
];

export class PerfilPage {
    constructor() {
        this.nomeAtual = localStorage.getItem('userDisplayName') || localStorage.getItem('usuarioId') || '';
        this.avatarAtual = localStorage.getItem('userAvatar') || '';
        this.emojiAtual = localStorage.getItem('userEmoji') || '🥸';
        this.dadosEstruturados = null;
        this.myRoomCode = null;
        this.syncAtivo = false;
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
                .sync-placeholder-icon { animation: float 3s ease-in-out infinite; }
                @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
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
                            <div class="flex items-center gap-5">
                                <div class="avatar-preview-container shadow-inner" style="width: 90px; height: 90px; border-radius: 50%; overflow: hidden; background: #f1f5f9; display: flex; align-items: center; justify-content: center; border: 3px solid white; cursor: pointer; position: relative; box-shadow: 0 0 0 1px #e2e8f0;" id="btn-change-emoji-main" title="Mudar Emoji">
                                    ${this.avatarAtual
                ? `<img src="${this.avatarAtual}" style="width: 100%; height: 100%; object-fit: cover;" id="perfil-avatar-preview">`
                : `<span style="font-size: 2.8rem;" id="perfil-avatar-placeholder">${this.emojiAtual}</span>`}
                                    <div style="position: absolute; bottom: 0; right: 0; background: var(--primary); color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-size: 10px; border: 2px solid white;">
                                        <i class="ph-bold ph-pencil-simple"></i>
                                    </div>
                                </div>
                                <div class="flex-1">
                                    <div class="flex flex-wrap gap-2">
                                        <label class="btn btn-sm btn-secondary cursor-pointer">
                                            <i class="ph ph-image"></i> Escolher Foto
                                            <input type="file" id="input-avatar" accept="image/*" style="display: none;">
                                        </label>
                                        <button class="btn btn-sm btn-secondary" id="btn-trigger-emoji">
                                            <i class="ph ph-smiley"></i> Mudar Emoji
                                        </button>
                                    </div>
                                    <p class="text-[11px] text-muted mt-2">Personalize sua aparência para outros herdeiros na rede.</p>
                                    ${this.avatarAtual ? `<button class="btn btn-sm text-danger mt-1 hover:underline" id="btn-remover-avatar" style="padding: 0; font-size: 11px;">Remover Foto</button>` : ''}
                                </div>
                            </div>
                            <hr class="border-gray-50">
                            <div class="form-row flex gap-4">
                                <div class="form-group flex-1">
                                    <label class="form-label text-[10px] uppercase font-bold text-muted">Nome</label>
                                    <input type="text" id="input-nome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ')[0] || '')}" placeholder="Ex: João">
                                </div>
                                <div class="form-group flex-1">
                                    <label class="form-label text-[10px] uppercase font-bold text-muted">Sobrenome</label>
                                    <input type="text" id="input-sobrenome" class="form-input" value="${this.escapeHtml(this.nomeAtual.split(' ').slice(1).join(' ') || '')}" placeholder="Ex: Silva">
                                </div>
                            </div>
                            <div class="text-right">
                                <button class="btn btn-primary px-6" id="btn-salvar-perfil">Salvar Alterações</button>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header"><h3 class="card-title">📊 Dados Locais</h3></div>
                        <div class="p-4">
                            <ul class="space-y-3 text-sm">
                                <li class="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100 shadow-sm transition-transform hover:scale-[1.01]">
                                    <div class="flex items-center gap-3">
                                        <span class="text-xl">⭐</span>
                                        <span class="font-medium text-gray-700">Certames Seguidos</span>
                                    </div>
                                    <span class="badge badge-primary rounded-full px-4 py-1 font-bold">${seguidosCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100 shadow-sm transition-transform hover:scale-[1.01]">
                                    <div class="flex items-center gap-3">
                                        <span class="text-xl">✅</span>
                                        <span class="font-medium text-gray-700">Etapas Concluídas</span>
                                    </div>
                                    <span class="badge badge-success rounded-full px-4 py-1 font-bold">${etapasCount}</span>
                                </li>
                                <li class="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100 shadow-sm transition-transform hover:scale-[1.01]">
                                    <div class="flex items-center gap-3">
                                        <span class="text-xl">🎯</span>
                                        <span class="font-medium text-gray-700">Vagas e Perfis</span>
                                    </div>
                                    <span class="badge badge-warning rounded-full px-4 py-1 font-bold">${perfisCount + programasCount}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- Coluna 2: Sincronia e Backup -->
                <div class="space-y-6">
                    <div class="card overflow-hidden">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title">📱 Gerenciador de Sincronia P2P</h3>
                        </div>
                        <div class="p-4" id="sync-card-body">
                            ${this.syncAtivo ? this._renderSyncActive() : this._renderSyncPlaceholder()}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header border-b border-gray-100 pb-3">
                            <h3 class="card-title text-muted">💾 Opções de Backup</h3>
                        </div>
                        <div class="p-4">
                             <div class="grid grid-cols-2 gap-3">
                                <button class="btn btn-secondary flex flex-col items-center justify-center p-4 rounded-xl gap-2 text-[11px]" id="btn-exportar">
                                    <i class="ph ph-download-simple text-xl"></i> Exportar JSON
                                </button>
                                <label class="btn btn-secondary flex flex-col items-center justify-center p-4 rounded-xl gap-2 text-[11px] cursor-pointer">
                                    <i class="ph ph-upload-simple text-xl"></i> Importar JSON
                                    <input type="file" id="input-importar" accept=".json" style="display: none;">
                                </label>
                            </div>
                            <p class="text-center text-[10px] text-muted mt-4 italic">O backup manual é útil para guardar cópias históricas fora do navegador.</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    _renderSyncPlaceholder() {
        return `
            <div class="text-center space-y-5 py-6">
                <div class="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4 sync-placeholder-icon shadow-inner">
                    <i class="ph ph-intersect-three text-3xl"></i>
                </div>
                <div class="px-6 space-y-2">
                    <p class="text-sm font-semibold text-gray-800">Sincronize com outro dispositivo</p>
                    <p class="text-xs text-gray-500 leading-relaxed">
                        Pareie dois aparelhos para mesclar seus dados de forma segura. 
                        Ideal para migrar entre celular e computador ou tablet.
                    </p>
                </div>
                <div class="px-6 pt-2">
                    <button class="btn btn-primary w-full py-4 rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all font-bold" id="btn-generate-sync">
                        <i class="ph-bold ph-plus-circle mr-2"></i> Criar Sessão de Pareamento
                    </button>
                    <p class="text-[10px] text-muted mt-4 italic">Isso gerará um código exclusivo e abrirá a conexão para este dispositivo.</p>
                </div>
            </div>
        `;
    }

    _renderSyncActive() {
        return `
            <div class="space-y-6 flex flex-col items-center max-w-sm mx-auto animate-in fade-in zoom-in duration-300">
                <div class="text-center w-full mb-2">
                    <p class="text-[11px] text-muted leading-relaxed">Mostre este QR Code ou informe o código abaixo para o outro dispositivo.</p>
                </div>

                <div id="sync-qrcode" class="bg-white p-3 rounded-2xl shadow-xl flex items-center justify-center min-h-[192px] border border-gray-100">
                    <div class="text-xs text-muted text-center italic">Gerando imagem...</div>
                </div>
                
                <div class="text-center w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 shadow-sm">
                    <span class="text-[0.65rem] uppercase font-bold text-gray-400 block mb-1">Código deste dispositivo</span>
                    <span class="text-4xl font-bold tracking-widest text-primary font-mono select-all" id="sync-code-display">${this.myRoomCode || '------'}</span>
                    <div id="sync-status-display" class="text-[10px] text-primary font-medium italic mt-2 flex items-center justify-center gap-2">
                        <span class="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                        Aguardando pareamento...
                    </div>
                </div>
                
                <div class="w-full border-t border-gray-100 pt-6 space-y-5">
                    <div class="bg-blue-50/50 p-5 rounded-2xl border border-blue-100 shadow-sm">
                        <label class="font-bold text-[0.7rem] uppercase text-blue-800 block text-center mb-3">Conectar a outro aparelho</label>
                        <div class="flex shadow-sm bg-white rounded-xl overflow-hidden border border-blue-200 focus-within:border-primary transition-colors">
                            <input type="text" id="input-sync-code" class="form-input text-center text-xl font-bold tracking-widest uppercase flex-1 border-none m-0 py-3 focus:ring-0" placeholder="6 DÍGITOS" maxlength="6">
                            <button class="btn btn-primary rounded-none border-none px-6" id="btn-sync-confirmar">
                                <i class="ph-bold ph-arrow-right"></i>
                            </button>
                        </div>
                        <p class="text-[9px] text-blue-500 mt-2 text-center font-medium">Digite aqui o código gerado no outro dispositivo.</p>
                    </div>
                    
                    <button class="btn btn-sm btn-ghost text-muted w-full hover:text-danger hover:bg-danger/5 transition-colors" id="btn-cancel-sync">
                        <i class="ph ph-x-circle mr-1"></i> Encerrar Sessão
                    </button>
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
            if (this.syncAtivo) this.startHostingRoom();
            Toast.success('Foto removida.');
        });

        // Sincronia P2P
        document.getElementById('btn-generate-sync')?.addEventListener('click', () => {
            this.syncAtivo = true;
            this.myRoomCode = IdentityService.gerarCodigo();
            this.render();
            this.bindEvents();
            this.startHostingRoom();
        });

        document.getElementById('btn-cancel-sync')?.addEventListener('click', () => {
            this.syncAtivo = false;
            IdentityService.desconectarSala();
            this.render();
            this.bindEvents();
        });

        document.getElementById('btn-sync-confirmar')?.addEventListener('click', () => {
            const code = document.getElementById('input-sync-code').value.trim().toUpperCase();
            if (code.length < 6) return Toast.error('Código inválido.');

            const statusDisplay = document.getElementById('sync-status-display');
            IdentityService.desconectarSala();

            if (statusDisplay) {
                statusDisplay.innerHTML = `
                    <span class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></span>
                    Pareando com o outro dispositivo...
                `;
            }

            IdentityService.conectarSalaSync(code, (status) => {
                if (statusDisplay) {
                    statusDisplay.textContent = status;
                }
                if (status.includes('concluída')) {
                    Toast.success('Sincronia realizada!');
                    this.syncAtivo = false;
                    this.render();
                    this.bindEvents();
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

    abrirSeletorEmoji() {
        const bodyContent = `
            <div class="emoji-grid">
                ${ANIMAL_EMOJIS.map(e => `
                    <div class="emoji-item ${e === this.emojiAtual ? 'active' : ''}" data-emoji="${e}">${e}</div>
                `).join('')}
            </div>
        `;

        modal.open('🐾 Escolha seu Animal', bodyContent);

        // Delegação de evento para os emojis no modal
        const grid = document.querySelector('.emoji-grid');
        if (grid) {
            grid.addEventListener('click', (e) => {
                const item = e.target.closest('.emoji-item');
                if (item) {
                    const selected = item.dataset.emoji;
                    localStorage.setItem('userEmoji', selected);
                    this.emojiAtual = selected;
                    modal.close();
                    this.render();
                    this.bindEvents();
                    Toast.success('Emoji animal atualizado!');
                }
            });
        }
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
                width: 160,
                height: 160,
                colorDark: "#4f46e5",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        }

        IdentityService.conectarSalaSync(this.myRoomCode, (status) => {
            const statusDisplay = document.getElementById('sync-status-display');
            if (statusDisplay) statusDisplay.textContent = status;
            if (status.includes('concluída')) {
                Toast.success('Sincronia concluída!');
                this.syncAtivo = false;
                this.render();
                this.bindEvents();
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
