/**
 * @file PerfilPage.js
 * @description Página "Minhas Informações". Permite ao usuário editar seu nome de exibição,
 * foto (avatar), e gerenciar todos os dados locais privados (exportar/importar IndexedDB).
 */

import { StorageService } from '../db/StorageService.js';
import { Toast } from '../components/Toast.js';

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
                            <h3 class="card-title">Gerenciador de Dados (Backup)</h3>
                        </div>
                        <div class="p-4 space-y-4">
                            <p class="text-sm text-muted">A Agenda Residência é "offline-first". Suas preferências ficam salvas apenas neste navegador. Faça um backup regular para não perder suas marcações caso limpe o cache.</p>
                            
                            <div class="flex flex-wrap gap-3 mt-4">
                                <button class="btn btn-secondary flex items-center gap-2" id="btn-exportar">
                                    <span>⬇️</span> Baixar Backup (JSON)
                                </button>
                                <label class="btn btn-secondary flex items-center gap-2 cursor-pointer">
                                    <span>⬆️</span> Restaurar Backup
                                    <input type="file" id="input-importar" accept=".json" style="display: none;">
                                </label>
                            </div>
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

        // Exportar Backup
        document.getElementById('btn-exportar')?.addEventListener('click', async () => {
            try {
                const data = await StorageService.exportarDados();
                const jsonStr = JSON.stringify(data, null, 2);
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;

                const date = new Date();
                const dateStr = date.toISOString().slice(0, 10);
                const timeStr = date.toTimeString().slice(0, 8).replace(/:/g, ''); // "HHMMSS"
                const userName = (localStorage.getItem('userDisplayName') || 'usuario').replace(/\s+/g, '_').toLowerCase();

                a.download = `backup_agenda_residencia_${userName}_${dateStr}_${timeStr}.json`;

                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                Toast.success('Download do backup iniciado!');
            } catch (error) {
                Toast.error('Erro ao exportar dados: ' + error.message);
            }
        });

        // Importar Backup
        document.getElementById('input-importar')?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            try {
                const reader = new FileReader();
                reader.onload = async (event) => {
                    try {
                        const data = JSON.parse(event.target.result);
                        await StorageService.importarDados(data);
                        Toast.success('Backup restaurado com sucesso! Recarregando...');
                        setTimeout(() => window.location.reload(), 1500);
                    } catch (parseError) {
                        Toast.error('Arquivo de backup inválido.');
                        console.error(parseError);
                    }
                };
                reader.readAsText(file);
            } catch (error) {
                Toast.error('Erro ao ler arquivo: ' + error.message);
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
