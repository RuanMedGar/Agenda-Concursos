/**
 * @file IdentityService.js
 * @description Serviço para sincronização de identidade e dados entre múltiplos dispositivos.
 * Utiliza salas temporárias P2P para transferência segura de informações privadas.
 */

import { StorageService } from './StorageService.js';
import { ANIMAL_EMOJIS } from '../../utils/emojis.js';
import { modal } from '../../components/ui/Modal.js';
import { NetworkService } from './NetworkService.js';
import { Trystero, QRCode } from '../../deps.js';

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
        onStatus('Conectando à rede de sincronia (Torrent)...');

        // 🚨 NOVO: Desconecta dos pares da rede pública para evitar conflitos de sincronia
        try { NetworkService.stop(); } catch (e) { console.warn('Falha ao parar rede pública:', e); }

        const joinRoom = Trystero.torrent.joinRoom;

        this.room = joinRoom({ appId: APP_ID }, codigoLimpo);

        // Canais de negociação e transferência
        const [sendPropose, receivePropose] = this.room.makeAction('sync_propose');
        const [sendSync, receiveSync] = this.room.makeAction('sync_data');

        this.room.onPeerJoin(async (peerId) => {
            onStatus('Dispositivo pareado! Aguardando autorização...');

            // Em vez de enviar os dados direto, enviamos uma proposta com nossa identidade
            const myId = localStorage.getItem('usuarioId');
            const myNick = localStorage.getItem('userDisplayName') || 'Dispositivo Remoto';
            const myEmoji = localStorage.getItem('userEmoji') || '📱';

            console.log('[IdentityService] Enviando proposta para:', peerId);
            sendPropose({ usuarioId: myId, nick: myNick, emoji: myEmoji }, peerId);
        });

        // Recebe uma proposta de sincronia
        receivePropose(async (proposta, peerId) => {
            console.log('[IdentityService] Proposta de sincronia recebida:', proposta);
            onStatus('Autorizando...');

            // Abre o modal de autorização diretamente
            modal.open(
                '🔐 Autorização de Pareamento',
                `
                <div style="text-align: center; padding: 1rem;">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">${proposta.emoji || '📱'}</div>
                    <p style="font-size: 1.1rem; font-weight: 600; margin-bottom: 0.5rem;">${proposta.nick}</p>
                    <p style="color: #6b7280; font-size: 0.875rem;">Este dispositivo deseja se parear para copiar seus dados privados (Favoritos, Perfis e Calendário).</p>
                    <p style="color: var(--danger); font-size: 0.8rem; font-weight: 600; margin-top: 1rem;">⚠️ Atenção: Ao aceitar, o seu Nome e Avatar poderão ser alterados para os dados do outro dispositivo.</p>
                    <div style="background: #f3f4f6; padding: 0.75rem; border-radius: 0.5rem; margin-top: 1rem; font-family: monospace; font-size: 0.75rem; color: #9ca3af;">
                        ID: ${proposta.usuarioId.slice(0, 18)}...
                    </div>
                </div>
                `,
                `
                <div style="display: flex; gap: 0.5rem; width: 100%;">
                    <button class="btn btn-secondary flex-1" id="btn-sync-decline">Recusar</button>
                    <button class="btn btn-primary flex-1" id="btn-sync-accept">Aceitar e Parear</button>
                </div>
                `
            );

            const btnAccept = document.getElementById('btn-sync-accept');
            const btnDecline = document.getElementById('btn-sync-decline');

            btnAccept?.addEventListener('click', async () => {
                console.log('[IdentityService] Aceitando pareamento com:', peerId);
                onStatus('Sincronizando...');
                const myPayload = await this.gerarPayload();
                console.log('[IdentityService] Enviando Payload para:', peerId);
                sendSync(myPayload, peerId);
                modal.close();
            });

            btnDecline?.addEventListener('click', () => {
                onStatus('Pareamento recusado.');
                modal.close();
            });
        });

        // Recebe os dados propriamente ditos
        receiveSync(async (payload, peerId) => {
            console.log('[IdentityService] Payload recebido de:', peerId);
            onStatus('Sincronizando...');
            await this.aplicarMergePayload(payload);

            // Se nós ainda não enviamos nossos dados (porque fomos os "aceitadores"),
            // enviamos agora para completar o merge bidirecional.
            if (!this._sentPayloads) this._sentPayloads = new Set();

            if (!this._sentPayloads.has(peerId)) {
                this._sentPayloads.add(peerId);
                const myPayload = await this.gerarPayload();
                sendSync(myPayload, peerId);
            }

            onStatus('Concluído!');
            setTimeout(() => {
                window.location.reload();
            }, 1500);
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

            // 🚨 NOVO: Restaura a rede pública ao encerrar a sincronia privada, 
            // caso o usuário tenha apenas cancelado.
            try { NetworkService.init(); } catch (e) { console.error('Erro ao reiniciar rede publica:', e); }
        }
    },

    /**
     * Coleta identidade do localStorage e dados do StorageService.
     */
    async gerarPayload() {
        const privateData = await StorageService.exportarDados();

        let emoji = localStorage.getItem('userEmoji');
        if (!emoji) {
            emoji = ANIMAL_EMOJIS[Math.floor(Math.random() * ANIMAL_EMOJIS.length)];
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
