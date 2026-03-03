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
     * Entra em uma sala P2P para realizar um merge bidirecional de dados.
     * @param {string} codigo 
     * @param {Function} onStatus 
     */
    async conectarSalaSync(codigo, onStatus) {
        onStatus('Conectando à rede de sincronia...');
        const { joinRoom } = await import('https://esm.sh/trystero@0.22.0');

        this.room = joinRoom({ appId: APP_ID }, codigo);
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
     * Aplica um merge simétrico: os dados IndexedDB sofrem upsert/união. Identidade preserva a mais antiga (determinístico).
     */
    async aplicarMergePayload(payload) {
        if (!payload || !payload.identity) throw new Error('Payload inválido');

        const peerIdentity = payload.identity;
        const myId = localStorage.getItem('usuarioId') || '';

        // Para evitar conflitos de identidade no Fireproof CRDT, forçamos os dois
        // telefones a possuírem o mesmo "usuarioId" após o pareamento. 
        // A regra de desempate determinística será a união léxica menor.
        if (peerIdentity.usuarioId && peerIdentity.usuarioId !== myId) {
            if (peerIdentity.usuarioId < myId) {
                localStorage.setItem('usuarioId', peerIdentity.usuarioId);
                localStorage.setItem('userDisplayName', peerIdentity.userDisplayName || '');
                if (peerIdentity.userAvatar) localStorage.setItem('userAvatar', peerIdentity.userAvatar);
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
