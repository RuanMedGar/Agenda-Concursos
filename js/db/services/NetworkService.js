/**
 * @file NetworkService.js
 * @description Motor de rede P2P para o Agenda Residência.
 * Usa o pacote base do Trystero (via unpkg) com uma única conexão estável.
 * 
 * Interface pública consumida pelo VotacaoService:
 *   - setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes })
 *   - init()
 *   - broadcastProposal(data)
 *   - broadcastVote(data)
 *   - sendSyncData(data, peerId)
 * 
 * Exports consumidos por main.js:
 *   - peersMap
 */

import { TrysteroAdapter } from './TrysteroAdapter.js';
import { InstanceService } from './InstanceService.js';
import { DeviceUtils } from '../../utils/deviceUtils.js';
import { QuarantineService } from './QuarantineService.js';
import {
    ROOM_NAME,
    P2P_ISOLATION_TIMEOUT_MS,
    P2P_PROPOSAL_LIMIT_BYTES,
    P2P_HEARTBEAT_INTERVAL_MS,
    P2P_WAKEUP_GAP_LIMIT_MS,
    P2P_RECONNECT_LOCKOUT_MS,
    P2P_QUORUM_SIZE,
    P2P_MAX_CONNECTIONS_MOBILE,
    P2P_MAX_CONNECTIONS_DESKTOP,
    P2P_DENSITY_SPLIT,
    P2P_DENSITY_MERGE,
    P2P_SUPERNODE_MIN_SPLIT
} from '../../utils/constants.js';



import * as State from './network/network-state.js';
import { NetworkCore } from './network/network-core.js';

// Re-exportar para manter compatibilidade com main.js e outros
export { 
    room, 
    peersMap, 
    peerCount, 
    isCloudMode, 
    selfId, 
    activeShard, 
    roomTorrent, 
    roomBridge,
    isolationTargetTime 
} from './network/network-state.js';

// Helpers de acesso local (dentro do NetworkService) para evitar redundância de 'State.'
// Nota: Para atribuição, usaremos State.setX() para garantir mutação no módulo central.

// ── NetworkService ─────────────────────────────────────────────────────────

export const NetworkService = {

    /**
     * Verifica se a mensagem é nova e a adiciona ao cache de deduplicação.
     * @private
     */
    _isMessageNew(data) {
        if (!data || !data.id) return true; // Se não tem ID, deixa passar (legado)
        if (State.seenMessages.has(data.id)) return false;

        State.seenMessages.add(data.id);

        // Mantém o tamanho do cache saudável
        if (State.seenMessages.size > State.GOSSIP_CACHE_MAX_SIZE) {
            const firstIt = State.seenMessages.values().next().value;
            State.seenMessages.delete(firstIt);
        }

        return true;
    },

    /**
    /**
     * Delega verificação de rate limit ao QuarantineService.
     * @private
     */
    _checkRateLimit(peerId) {
        return QuarantineService.checkRateLimit(peerId, this.broadcastAnomaly.bind(this));
    },

    /**
     * Reporta uma anomalia detectada para a rede (Onda 3).
     * @param {string} targetPeerId - Peer problemático.
     * @param {'spam'|'bad_schema'} type - Tipo de erro.
     * @param {string} proof - CID ou evidência do erro.
     */
    broadcastAnomaly(targetPeerId, type, proof) {
        if (!targetPeerId) return;
        const payload = { targetPeerId, type, proof, reporter: State.selfId, id: `abc-${Date.now()}` };
        
        const s = State._senders;
        if (State.room && s.alert.primary) s.alert.primary(payload);
        if (State.roomTorrent && s.alert.torrent) s.alert.torrent(payload);
        if (State.roomBridge && s.alert.bridge) s.alert.bridge(payload);
        
        // console.log(`[NetworkService] 📢 Reportando anomalia via P2P: ${targetPeerId} (${type})`);
    },

    /**
     * Inicia uma consulta de consenso para validar um dado suspeito (Onda 4).
     * @param {string} docId 
     * @param {string} cid 
     */
    broadcastVerificationRequest(docId, cid) {
        const payload = { docId, cid };
        const s = State._senders;
        if (State.room && s.verify.primary) s.verify.primary(payload);
        if (State.roomTorrent && s.verify.torrent) s.verify.torrent(payload);
    },

    /**
     * Responde a uma consulta de validação de outro peer.
     * @param {string} targetPeerId 
     * @param {Object} response 
     */
    sendValidationResult(targetPeerId, response) {
        const s = State._senders;
        if (!State.peersMap[targetPeerId]) return;
        const peer = State.peersMap[targetPeerId];
        const key = peer.roomType === 'primary' ? 'primary' : (peer.roomType === 'torrent' ? 'torrent' : 'bridge');
        
        if (key === 'primary' && s.verifyRes.primary) s.verifyRes.primary(response, targetPeerId);
        if (key === 'torrent' && s.verifyRes.torrent) s.verifyRes.torrent(response, targetPeerId);
    },

    /**
     * Reencaminha uma mensagem para os pares conectados (Protocolo Gossip).
     * @private
     */
    _forwardGossip(type, data) {
        // Controle de TTL (saltos) para evitar loops infinitos caso a deduplicação falhe
        if (!data._hops) data._hops = 0;
        data._hops++;
        if (data._hops > 10) return;

        const s = State._senders;
        if (!s || !s[type]) return;

        // No Trystero, o envio sem TargetId é um broadcast para todos os conectados na sala.
        // O destinatário original ignorará via deduplicação.
        if (State.room && s[type].primary) s[type].primary(data);
        if (State.roomTorrent && s[type].torrent) s[type].torrent(data);
        if (State.roomBridge && s[type].bridge) s[type].bridge(data);
    },

    /**
     * Algoritmo de Hashing Determinístico para Sharding (Onda 3).
     * @private
     */
    _hash(str) {
        if (!str) return 0;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash);
    },

    /**
     * Orquestrador de Splitting e Merging (Onda 3.1).
     * @private
     */
    async _handleShardingDecision(densityInfo) {
        const { recommendation, supernodeCount } = densityInfo;

        // Caso 1: SPLIT (Fragmentação de Lobby)
        // Regra de Veto: Só fragmenta se houver pelo menos 1 supernode (âncora)
        if (recommendation === 'split' && !State.activeShard && supernodeCount >= P2P_SUPERNODE_MIN_SPLIT) {
            const shardId = (this._hash(State.selfId) % 2) + 1;
            State.setActiveShard(`shard-${shardId}`);


            // console.warn(`[Sharding] 💠 Lobby saturado! Migrando para ${activeShard}`);
            return this.reconnect();
        }

        // Caso 2: MERGE (Fusão ao Lobby Pai)
        // Retorna se a densidade cair ou se perder todos os supernodes no shard
        if (recommendation === 'merge' && State.activeShard) {
            // console.warn(`[Sharding] 🧲 Densidade baixa ou perda de âncora. Retornando ao Lobby.`);
            State.setActiveShard(null);
            return this.reconnect();
        }

        // Regra de Veto (Onda 3.1): Se estivermos num shard mas sem supernode, merge forçado.
        if (State.activeShard && supernodeCount === 0) {
            // console.warn(`[Sharding] ⚠️ Perda de Supernode detectada no shard. Retornando ao Lobby por segurança.`);
            State.setActiveShard(null);
            return this.reconnect();
        }
    },

    /**
     * Calcula o score de saúde da rede (0 a 100) para persistência elástica (Onda 4.1).
     * @private
     */
    _getNetworkHealthScore() {
        const peers = Object.values(State.peersMap || {});
        if (peers.length === 0) return 0;

        const supernodes = peers.filter(p => p.isSupernode).length;
        const total = peers.length;

        // Fatores de Saúde:
        // 1. Quantidade de Supernodes (até 40%)
        const supernodeScore = Math.min(supernodes * 20, 40);
        // 2. Densidade total (até 40%)
        const densityScore = Math.min(total * 4, 40);
        // 3. Diversidade de Shards (até 20%)
        const shardScore = State.activeShard ? 20 : 10;

        return supernodeScore + densityScore + shardScore;
    },

    /**
     * Monitora a densidade da rede para preparar Splitting/Merging (Onda 2.1).
     * @private
     * @returns {{ density: number, supernodeCount: number, recommendation: string }}
     */
    _evaluateNetworkDensity() {
        const peers = Object.values(State.peersMap || {});
        // Densidade é baseada apenas em quem está "comigo" no mesmo espaço (Shard ou Lobby)
        const densityPeers = peers.filter(p => !State.activeShard || p.roomType !== 'bridge');
        const density = densityPeers.length;
        const supernodeCount = densityPeers.filter(p => p.isSupernode).length;

        let recommendation = 'stay';

        if (density >= P2P_DENSITY_SPLIT) {
            recommendation = 'split';
        } else if (density <= P2P_DENSITY_MERGE) {
            recommendation = 'merge';
        }


        const info = { density, supernodeCount, recommendation };
        // console.log(`[Network Service] 📊 Densidade: ${density}, Supernodes: ${supernodeCount}, Recomendação: ${recommendation}`);

        if (recommendation !== 'stay') {
            this._handleShardingDecision(info);
        }

        // 🌉 Monitoramento de Saúde do Lobby para Pontes (Bypass Signaling)
        // Se estamos no Lobby e a densidade é baixa, mas existimos em Shards (pelas pontes)
        // No caso de Supernodes, eles enviariam para o shard-control do Shard
        if (!State.activeShard && State.roomBridge === null && supernodeCount > 0 && density < 10) {
            if (State.room && State._senders.shardControl.primary && DeviceUtils.getDeviceTier() >= 3) {
                // Notifica o Shard que ele pode fechar e voltar
                State._senders.shardControl.primary({ action: 'merge_suggested' });
            }
        }

        return info;
    },

    /**
     * Retorna o modo de sincronização atual.
     * @returns {'p2p' | 'cloud'}
     */
    getSyncMode() {
        // Se estamos sozinhos, os updates nunca chegariam ao destino via P2P.
        // Forçamos Cloud Mode ativo para que as modificações locais subam pro Storage/Supabase.
        return (State.isCloudMode || State.peerCount === 0) ? 'cloud' : 'p2p';
    },

    /**
     * Registra os callbacks de rede usados pelo VotacaoService.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes, onProposalCancel }) {
        State.setOnProposalReceived(onProposal);
        State.setOnVoteReceived(onVote);
        State.setOnSyncRequest(onSyncReq);
        State.setOnSyncResponse(onSyncRes);
        State.setOnProposalCancelReceived(onProposalCancel);
    },

    /**
     * Inicializa o rastreador de quorum para uma nova raiz (Onda 2.2).
     * @private
     */
    _prepareQuorum(root) {
        if (!root) return;
        if (!State.quorumTracker.has(root)) {
            State.quorumTracker.set(root, new Set());
            // Limpa rastreios antigos para poupar memória (mantém apenas as últimas 10 raízes)
            if (State.quorumTracker.size > 10) {
                const firstKey = State.quorumTracker.keys().next().value;
                State.quorumTracker.delete(firstKey);
            }
        }
    },

    /**
     * Processa um ACK de quorum recebido.
     * @private
     */
    _processQuorumAck(root, peerId) {
        const peer = State.peersMap[peerId];
        if (!peer || !peer.isSupernode) return;

        if (!State.quorumTracker.has(root)) State.quorumTracker.set(root, new Set());
        const acks = State.quorumTracker.get(root);
        acks.add(peerId);

        // console.log(`[Oedipa] ✅ QuorumACK recebido de ${peerId} para ${root}. Total: ${acks.size}/${P2P_QUORUM_SIZE}`);

        if (acks.size === P2P_QUORUM_SIZE) {
            // console.warn(`[Oedipa] 🏆 QUORUM ALCANÇADO: A raiz ${root} está protegida por ${P2P_QUORUM_SIZE} Supernodes.`);
            window.dispatchEvent(new CustomEvent('p2p-quorum-reached', { detail: { root } }));
        }
    },

    /**
     * Retorna o status de quorum para uma raiz.
     * @param {string} root 
     * @returns {{ reached: boolean, count: number }}
     */
    getQuorumStatus(root) {
        const acks = State.quorumTracker.get(root);
        const count = acks ? acks.size : 0;
        return {
            reached: count >= P2P_QUORUM_SIZE,
            count
        };
    },

    init(skipSignaling = false) {
        return NetworkCore.init(this, skipSignaling);
    },

    /**
     * Inicia o cronômetro para Isolamento Total:
     * Disparado quando nenhuma resposta P2P chega em 60 segundos.
     * Marca o nó como isolado, o que futuramente ativará o pull do Supabase.
     */
    startIsolationTimer() {
        return NetworkCore.startIsolationTimer(this);
    },


    /**
     * Interrompe o motor de rede e libera recursos.
     * Útil para poupar bateria no background ou resetar o estado.
     */
    stop() {
        return NetworkCore.stop();
    },

    /**
     * Tenta restabelecer a conexão de rede do zero ou via Bypass Signaling.
     * @param {boolean} forceServer - Se true, ignora o Bypass e usa Nostr/Torrent.
     */
    reconnect(forceServer = false) {
        return NetworkCore.reconnect(this, forceServer);
    },

    /**
     * Verifica se a rede pode ser reiniciada (lockout de 1 minuto).
     * @returns {{ can: boolean, remaining: number }}
     */
    canReconnect() {
        return NetworkCore.canReconnect();
    },

    /**
     * Helper para detectar se o app está rodando em dispositivo móvel.
     * @returns {boolean}
     */
    isMobile() {
        return DeviceUtils.isMobile();
    },

    statusFallback() {
        this.updateTimeline('nostr', 'error', 'Falha na Conexão Direta');
    },

    // Carregamento agora é via Import Map / SSOT (deps.js)


    // ── Helpers de UI ──────────────────────────────────────────────────────


    /**
     * Resolve a identidade completa de um peer pelo seu selfId Trystero.
     * @param {string} trysteroId - O selfId do peer na sessão atual.
     * @returns {{ nick: string, usuarioId: string|null }}
     */
    resolverUsuario(trysteroId) {
        const peer = State.peersMap[trysteroId];
        return {
            nick: peer?.nick || trysteroId,
            usuarioId: peer?.usuarioId || null
        };
    },

    /**
     * Retorna o usuarioId do sistema a partir de um trysteroId.
     * Usado por VotacaoService para registrar votos com o UUID correto.
     * @param {string} trysteroId
     * @returns {string} usuarioId ou o trysteroId como fallback
     */
    getUsuarioId(trysteroId) {
        return State.peersMap[trysteroId]?.usuarioId || trysteroId;
    },

    /**
     * Atualiza a Timeline P2P com feedback visual.
     * @param {string} step - ID do passo (nostr, torrent, supabase, cloud).
     * @param {'searching'|'connected'|'error'|'idle'} status 
     * @param {string} message - Mensagem curta do status atual.
     * @param {string|null} errorMsg - Log de erro opcional.
     */
    updateTimeline(step, status, message, errorMsg = null) {
        if (!window.connectionModal) return; // Ainda não carregado

        // Se já temos pares, o modo global é P2P, independente se um canal específico (nostr/torrent) foi abatido
        let mode = State.peerCount > 0 ? 'p2p' : 'searching';

        if (status === 'error' || status === 'idle') {
            // Só permitimos mudar para offline/cloud se não houver pares ativos
            if (State.peerCount === 0) {
                if (!navigator.onLine) {
                    mode = 'offline';
                } else if (State.isCloudMode) {
                    mode = 'cloud';
                }
            }
        } else if (status === 'connected') {
            mode = step === 'cloud' ? 'cloud' : 'p2p';
            if (step === 'cloud') State.setIsCloudMode(true);
            else State.setIsCloudMode(false);
        }

        const peers = Object.values(State.peersMap || {});
        const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');

        window.connectionModal.updateState({ mode, peers, recentPeers, selfId: State.selfId });
    },

    /**
     * Fase 4: Oportunismo de Supernode.
     * Salva o estado atual P2P no Supabase apenas se a rede ficar muito isolada (ex: sobrou apenas você e 1 mobile),
     * removendo totalmente o gargalo do banco de dados na operação normal.
     */
    _checkFragileNetwork() {
        const isMobile = this.isMobile();
        const { peerCount } = State; // Usando o contador atualizado em tempo real

        // Gatilhos diferentes por tipo de nó:
        // Supernode: detecta rede frágil (<= 1 peer) para ancorar o estado do outro par.
        // Light Node: detecta isolamento total (0 peers) conforme solicitado.
        const shouldTrigger = isMobile ? (State.peerCount === 0) : (State.peerCount <= 1);

        if (!shouldTrigger) return;

        import('./FireproofService.js').then(async m => {
            const root = await m.FireproofService.getRootCID();
            if (root) {
                try {
                    const { SupabaseService } = await import('./SupabaseService.js');

                    // Definimos a frequência conforme o tipo de nó:
                    // Supernode: 2 minutos (padrão) | Light Node em isolamento: 5 minutos
                    const cooldown = isMobile ? 5 * 60 * 1000 : SupabaseService.WRITE_COOLDOWN;

                    console.log(`[NetworkService] ⚓ Fase 4 (Gatilho Oportunista): ${isMobile ? 'Light Node' : 'Supernode'} detectou isolamento. Gerando backup preventivo...`);

                    const carBlob = await m.FireproofService.exportToCAR();
                    await SupabaseService.saveSnapshot(root, carBlob, cooldown);
                } catch (err) {
                    console.error('[NetworkService] ❌ Erro ao ancorar estado na nuvem:', err);
                }

                if (State.peerCount === 0) {
                    this.updateTimeline('cloud', 'connected', 'Malha local caiu. Operando em Nuvem.');
                }
            }
        });
    },

    /**
     * Helper para persistir peers conhecidos em localStorage.
     * @private
     */
    _salvarPeersRecentes(nick, peerId, usuarioId) {
        const recent = JSON.parse(localStorage.getItem('recent_peers') || '[]');
        const idx = recent.findIndex(p => p.usuarioId === usuarioId || p.peerId === peerId);

        const peerData = { nick, peerId, usuarioId, lastSeen: Date.now() };

        if (idx >= 0) recent[idx] = peerData;
        else recent.unshift(peerData);

        // Mantém apenas o top 3 para evitar poluição visual e de armazenamento
        localStorage.setItem('recent_peers', JSON.stringify(recent.slice(0, 3)));
    },

    /**
     * Atualiza a UI com o número de peers.
     */
    updatePeerCountUI(count) {
        const previousPeerCount = State.peerCount;
        State.setPeerCount(count);

        // Atualiza o pill button na sidebar se existir (legado ou util)
        const elSidebarCount = document.getElementById('sidebar-peers-count');
        const elFloat = document.getElementById('floating-peers-count');
        if (elSidebarCount) elSidebarCount.textContent = count;
        if (elFloat) elFloat.textContent = count;

        if (count > 0) {
            State.setIsCloudMode(false);
            // Se entramos em P2P, podemos cancelar o timer de busca inicial
            if (State.fallbackTimer) {
                clearTimeout(State.fallbackTimer);
                State.setFallbackTimer(null);
            }
        } else if (previousPeerCount > 0) {
            // Se ficamos sozinhos após perder o último par (desconexão):
            // Assuma Isolamento Imediato para reancoragem na Nuvem.
            console.warn('[NetworkService] 🚪 O último par local foi desconectado. Ativando modo Isolamento Total.');
            NetworkService.updateTimeline('supabase', 'searching', 'Isolamento ativo (Buscando backup na Nuvem)...');
            import('./FireproofService.js').then(m => m.FireproofService.recoverFromCloud());
            State.setIsCloudMode(true);
        }

        // Repassa a responsabilidade de visualização para o modal
        if (window.connectionModal) {
            const peers = Object.values(State.peersMap || {});
            const recentPeers = JSON.parse(localStorage.getItem('recent_peers') || '[]');
            // O modo é 'cloud' se isCloudMode for true OU se o peerCount for 0 e o tempo expirou
            const mode = State.isCloudMode ? 'cloud' : (count > 0 ? 'p2p' : 'searching');

            window.connectionModal.updateState({
                mode,
                peers,
                recentPeers,
                selfId: State.selfId,
                isolationTargetTime: State.isolationTargetTime
            });
        }
    },

    // Placeholders (sobrescritos em _setupRoom)
    broadcastProposal: () => { },
    broadcastVote: () => { },
    broadcastProposalCancel: () => { },
    requestSync: () => { },
    sendSyncData: () => { },

    // Placeholders Fireproof (Fase Delta Sync)
    announceRoot: () => { },
    requestDelta: () => { },
    deliverDelta: () => { },
    onDeltaRequested: null,
    onDeltaReceived: null,

    // Compatibilidade legada
    requestBlock: () => { },
    deliverBlock: () => { },
    onBlockRequested: null,
    onBlockReceived: null
};