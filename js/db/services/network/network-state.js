/**
 * @file network-state.js
 * @description Estado compartilhado mutável para o motor de rede P2P.
 * Centraliza as variáveis de controle para evitar dependências circulares.
 */

export let isolationTargetTime = 0;
export let lastHeartbeat = Date.now();
export let heartbeatInterval = null;

/** @type {Object|null} Sala ativa do Trystero (Nostr/Signaling) */
export let room = null;

/** @type {Object|null} Sala P2P via Torrent */
export let roomTorrent = null;

/** @type {Object|null} Sala de Ponte (Lobby) para Supernodes */
export let roomBridge = null;

/** @type {Object} Mapa de peers conectados: { [peerId]: { nick, usuarioId, roomType, isSupernode, ... } } */
export let peersMap = {};

/** @type {number} Quantidade de peers conectados */
export let peerCount = 0;

/** @type {boolean} Indica se o nó está operando via resiliência de nuvem (fallback) */
export let isCloudMode = false;

/** @type {string|null} selfId extraído do Trystero */
export let selfId = null;

/** @type {string|null} Identificador do shard atual para fragmentação */
export let activeShard = null;

/** @type {Object} Mapa de raízes conhecidas e quem as possui: { [rootCID]: Set<peerId> } */
export let rootPeersMap = {};

/** @type {number|null} ID do timer de fallback Torrent */
export let fallbackTimer = null;

/** @type {number|null} ID do timer de resgate Cloud (Porto Seguro) */
export let cloudFallbackTimer = null;

/** @type {number} Timestamp da última inicialização bem-sucedida */
export let lastInitTime = 0;

/** @type {number} Contador de tentativas de reconexão para backoff */
export let reconnectAttempt = 0;

/** @type {number|null} ID do timer de re-tentativa */
export let retryTimer = null;

/** @type {Set<string>} Cache de IDs de mensagens processadas para evitar loops */
export const seenMessages = new Set();
export const GOSSIP_CACHE_MAX_SIZE = 500;

// Callbacks configurados pelo VotacaoService
export let onProposalReceived = () => { };
export let onVoteReceived = () => { };
export let onSyncRequest = () => { };
export let onSyncResponse = () => { };
export let onProposalCancelReceived = () => { };

/** @type {Map<string, Set<string>>} Rastreamento: rootCID -> Set(peerIds de Supernodes) */
export const quorumTracker = new Map();

/** 
 * @type {Object|null} Mapa de emissores de mensagens (makeAction)
 * Estrutura: { [actionName]: { primary: func, torrent: func, bridge: func } }
 */
export let _senders = null;

// Helpers de mutação para os callbacks (já que 'export let' não pode ser reatribuído de fora via import)
export function setOnProposalReceived(fn) { onProposalReceived = fn; }
export function setOnVoteReceived(fn) { onVoteReceived = fn; }
export function setOnSyncRequest(fn) { onSyncRequest = fn; }
export function setOnSyncResponse(fn) { onSyncResponse = fn; }
export function setOnProposalCancelReceived(fn) { onProposalCancelReceived = fn; }
export function setSenders(s) { _senders = s; }
export function setPeerCount(c) { peerCount = c; }
export function setIsCloudMode(v) { isCloudMode = v; }
export function setActiveShard(s) { activeShard = s; }
export function setRoom(r) { room = r; }
export function setRoomTorrent(r) { roomTorrent = r; }
export function setRoomBridge(r) { roomBridge = r; }
export function setSelfId(id) { selfId = id; }
export function setIsolationTargetTime(t) { isolationTargetTime = t; }
export function setLastInitTime(t) { lastInitTime = t; }
export function setFallbackTimer(t) { fallbackTimer = t; }
export function setCloudFallbackTimer(t) { cloudFallbackTimer = t; }
export function setLastHeartbeat(t) { lastHeartbeat = t; }
export function setHeartbeatInterval(t) { heartbeatInterval = t; }
export function setReconnectAttempt(a) { reconnectAttempt = a; }
export function setRetryTimer(t) { retryTimer = t; }
export function setPeersMap(m) { peersMap = m; }
export function setRootPeersMap(m) { rootPeersMap = m; }
