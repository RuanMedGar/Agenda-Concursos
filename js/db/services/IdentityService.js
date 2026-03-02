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
     * Gera um código de 6 caracteres alfanuméricos para pareamento.
     * O código é gerado em maiúsculas para facilitar a leitura.
     */
    gerarCodigo() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Evita I, O, 0, 1 por clareza
        let result = '';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    },

    /**
     * Entra em uma sala P2P para realizar um merge bidirecional de dados.
     * @param {string} codigo - Alfanumérico (Case Insensitive)
     * @param {Function} onStatus 
     */
    async conectarSalaSync(codigo, onStatus) {
        const codigoLimpo = codigo.trim().toUpperCase();
        onStatus('Conectando à rede de sincronia...');
        const { joinRoom } = await import('https://esm.sh/trystero@0.22.0');

        this.room = joinRoom({ appId: APP_ID }, codigoLimpo);
        const [sendSync, receiveSync] = this.room.makeAction('sync_data');

        this.room.onPeerJoin(async (peerId) => {
            onStatus('Dispositivo pareado! Trocando dados...');
            const myPayload = await this.gerarPayload();
            sendSync(myPayload, peerId);

            // Permite um tempo para que os pacotes WebRTC da outra ponta também cheguem
            setTimeout(() => {
                this.room.leave();
                onStatus('Sincronia bidirecional concluída!');
                setTimeout(() => window.location.reload(), 2000);
            }, 3000);
        });

        receiveSync(async (payload) => {
            onStatus('Mesclando dados...');
            await this.aplicarMergePayload(payload);
        });
    },

    /**
     * Encerra a conexão P2P temporária se o usuário cancelar ou o modal for fechado.
     */
    desconectarSala() {
        if (this.room) {
            this.room.leave();
            this.room = null;
            console.log('[IdentityService] Canal de sincronização encerrado.');
        }
    },

    /**
     * Coleta identidade do localStorage e dados do StorageService.
     */
    async gerarPayload() {
        const privateData = await StorageService.exportarDados();

        let emoji = localStorage.getItem('userEmoji');
        if (!emoji) {
            const emojis = ['🥸', '🤓', '😎', '🤠', '👽', '👻', '🤖', '👾', '🦊', '🦉', '🐸', '🐢', '🦄', '🐝', '🐙', '🦖'];
            emoji = emojis[Math.floor(Math.random() * emojis.length)];
            localStorage.setItem('userEmoji', emoji);
        }

        return {
            identity: {
                usuarioId: localStorage.getItem('usuarioId'),
                userDisplayName: localStorage.getItem('userDisplayName'),
                // REMOVIDO: userAvatar nunca trafega na rede P2P (privacidade extrema)
                userEmoji: emoji
            },
            data: privateData
        };
    },

    /**
     * Aplica um merge simétrico: os dados IndexedDB sofrem upsert/união. Identidade preserva a mais antiga (determinístico).
     */
    async aplicarMergePayload(payload) {
        if (!payload || !payload.identity) throw new Error('Payload inválido');

        const peerIdentity = payload.identity;
        const myId = localStorage.getItem('usuarioId') || '';

        // Para evitar conflitos de identidade no Fireproof CRDT, forçamos os dois
        // dispositivos a possuírem o mesmo "usuarioId" após o pareamento. 
        // A regra de desempate determinística será a string léxica menor.
        if (peerIdentity.usuarioId && peerIdentity.usuarioId !== myId) {
            if (peerIdentity.usuarioId < myId) {
                localStorage.setItem('usuarioId', peerIdentity.usuarioId);
                localStorage.setItem('userDisplayName', peerIdentity.userDisplayName || '');
                localStorage.setItem('userEmoji', peerIdentity.userEmoji || '🥸');
            }
        }

        // Dados Privados (IndexedDB): O método importarDados já faz 'put' (upsert),
        // o que naturalmente realiza a união de arrays sem duplicação estrita de keys.
        if (payload.data) {
            await StorageService.importarDados(payload.data);
        }
    }
};
