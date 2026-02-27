/**
 * @file IdentityService.js
 * @description Serviço para sincronização de identidade e dados entre múltiplos dispositivos.
 * Utiliza salas temporárias P2P para transferência segura de informações privadas.
 */

import { StorageService } from './StorageService.js';

const APP_ID = 'agenda-residencia-sync';

export const IdentityService = {
    room: null,
    onStatusChange: null,

    /**
     * Gera um código de 6 dígitos para pareamento.
     */
    gerarCodigo() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    },

    /**
     * Inicia o modo receptor (Device A - Novo).
     * @param {string} codigo 
     * @param {Function} onProgress 
     */
    async iniciarRecepcao(codigo, onProgress) {
        onProgress('Aguardando conexão P2P...');
        const { joinRoom } = await import('https://esm.sh/trystero@0.22.0');

        this.room = joinRoom({ appId: APP_ID }, codigo);
        const [sendReady, receiveReady] = this.room.makeAction('ready');
        const [sendData, receiveData] = this.room.makeAction('sync_payload');

        this.room.onPeerJoin(peerId => {
            onProgress('Dispositivo pareado! Recebendo dados...');
            sendReady({ ready: true }, peerId);
        });

        receiveData(async (payload) => {
            onProgress('Dados recebidos. Sincronizando...');
            await this.aplicarPayload(payload);
            onProgress('Sincronização concluída! Reiniciando...');
            setTimeout(() => window.location.reload(), 2000);
        });
    },

    /**
     * Inicia o modo emissor (Device B - Origem).
     * @param {string} codigo 
     * @param {Function} onStatus 
     */
    async iniciarEnvio(codigo, onStatus) {
        onStatus('Conectando ao canal de sincronia...');
        const { joinRoom } = await import('https://esm.sh/trystero@0.22.0');

        this.room = joinRoom({ appId: APP_ID }, codigo);
        const [sendReady, receiveReady] = this.room.makeAction('ready');
        const [sendData, receiveData] = this.room.makeAction('sync_payload');

        receiveReady(async (data, peerId) => {
            onStatus('Enviando identidade e preferências...');
            const payload = await this.gerarPayload();
            sendData(payload, peerId);
            onStatus('Dados enviados com sucesso!');
            setTimeout(() => this.room.leave(), 2000);
        });
    },

    /**
     * Coleta identidade do localStorage e dados do StorageService.
     */
    async gerarPayload() {
        const privateData = await StorageService.exportarDados();
        return {
            identity: {
                usuarioId: localStorage.getItem('usuarioId'),
                userDisplayName: localStorage.getItem('userDisplayName'),
                userAvatar: localStorage.getItem('userAvatar'),
                userEmoji: localStorage.getItem('userEmoji') || '🥸'
            },
            data: privateData
        };
    },

    /**
     * Aplica o payload recebido no localStorage e StorageService.
     */
    async aplicarPayload(payload) {
        if (!payload || !payload.identity) throw new Error('Payload inválido');

        // 1. Identidade
        const { identity, data } = payload;
        localStorage.setItem('usuarioId', identity.usuarioId);
        localStorage.setItem('userDisplayName', identity.userDisplayName);
        if (identity.userAvatar) localStorage.setItem('userAvatar', identity.userAvatar);
        localStorage.setItem('userEmoji', identity.userEmoji);

        // 2. Dados Privados (IndexedDB)
        if (data) {
            await StorageService.importarDados(data);
        }
    }
};
