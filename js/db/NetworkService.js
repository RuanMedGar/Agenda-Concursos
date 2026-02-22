/**
 * @file NetworkService.js
 * @description Motor de rede Peer-to-Peer (P2P) para a aplicacao Agenda Residencia.
 * Este servico implementa uma arquitetura de rede hibrida, tentando sucessivamente 
 * diferentes estrategias de descoberta e transporte (Nostr, Torrent, MQTT, Supabase)
 * para garantir conectividade em diversos ambientes de rede.
 * Baseado no framework Trystero e em implementacoes personalizadas de relay.
 */

/** @type {Object|null} Instancia da sala (room) ativa do Trystero ou Mock personalizado */
export let room = null;

/** @type {string} Identificador da estrategia de rede em uso ('nostr', 'torrent', etc) */
export let activeStrategy = 'none';

/** @type {Object} Mapa de peers conectados, indexados por seu ID unico de sessao */
export let peersMap = {};

/** @type {number} Contador de peers ativos na sala */
export let peerCount = 0;

// Callbacks internos configurados pelo VotacaoService
let onProposalReceived = () => { };
let onVoteReceived = () => { };
let onSyncRequest = () => { };
let onSyncResponse = () => { };

/** @constant {string} Identificador unico do aplicativo para isolamento nas redes publicas */
const APP_ID = 'agenda-residencia-p2p';

/** @constant {string} Nome da sala padrao onde todos os clientes se encontram */
const ROOM_NAME = 'main-room';

/** @constant {string[]} Lista de servidores relay Nostr publicos para descoberta inicial */
const DEFAULT_NOSTR_RELAYS = [
    'wss://nos.lol',
    'wss://relay.nostr.band',
    'wss://relay.snort.social',
    'wss://relay.primal.net',
    'wss://nostr.mom',
    'wss://nostr.bitcoiner.social',
    'wss://relay.current.fyi'
];

/** @constant {string[]} Lista de corretores MQTT publicos que suportam WebSockets */
const DEFAULT_MQTT_BROKERS = [
    'wss://test.mosquitto.org:8081',
    'wss://broker.hivemq.com:8000/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://mqtt.eclipseprojects.io/mqtt'
];

/** @type {number|null} ID do timeout para trocar de estrategia de rede */
let peerDiscoveryTimeout = null;

/** @type {number|null} ID do intervalo para atualizacao do cronometro na IU */
let countdownInterval = null;

/** 
 * Tempos de espera progressivos para cada tentativa de rede.
 * Se nao encontrar ninguem em 30s no Nostr, tenta Torrent por 60s, etc.
 */
const PROGRESSIVE_TIMEOUTS = [30000, 60000, 120000, 300000]; // 30s, 60s, 2min, 5min

/**
 * @namespace NetworkService
 * @description Objeto central de gestao da camada de rede descentralizada.
 */
export const NetworkService = {
    /**
     * Define os handlers que serao disparados ao receber mensagens da rede.
     * @param {Object} handlers - Callbacks de aplicacao.
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes }) {
        onProposalReceived = onProposal;
        onVoteReceived = onVote;
        onSyncRequest = onSyncReq;
        onSyncResponse = onSyncRes;
    },

    /**
     * Atualiza o estado visual de um item de status na interface.
     * @param {string} targetId - ID do elemento DOM.
     * @param {string} text - Texto a ser exibido.
     * @param {string} [type='active'] - Classe de estilo ('active', 'warning', 'error').
     */
    setStatus(targetId, text, type = 'active') {
        const el = document.getElementById(targetId);
        if (el) {
            const span = el.querySelector('span:last-child');
            if (span) span.textContent = text;

            el.classList.remove('active', 'warning', 'error');
            if (type) el.classList.add(type);
        }
    },

    /**
     * Atualiza o contador de peers na barra de status e gerencia o cronometro de conexao.
     * @param {number} count - Numero de pares conectados.
     */
    updatePeerCountUI(count) {
        const el = document.getElementById('st-peers');
        if (el) el.textContent = count;

        const parent = el.closest('.status-item');
        if (parent) {
            if (count > 0) parent.classList.add('active');
            else parent.classList.remove('active');
        }

        // Se encontramos pelo menos um par, interrompemos a busca exaustiva por outras estrategias
        if (count > 0) {
            this.pararCountdown();
            console.log('👥 Pares encontrados! Estabilizando conexão.');
        }
    },

    /**
     * Interrompe qualquer cronometro de troca de rede em execucao.
     */
    pararCountdown() {
        if (peerDiscoveryTimeout) {
            clearTimeout(peerDiscoveryTimeout);
            peerDiscoveryTimeout = null;
        }
        if (countdownInterval) {
            clearInterval(countdownInterval);
            countdownInterval = null;
        }
        document.getElementById('p2p-countdown')?.classList.add('hidden');
    },

    /**
     * Inicia um cronometro visual informando quanto tempo resta para tentar outra via de rede.
     * @param {number} segundos - Tempo total.
     * @param {Function} onFinish - Callback executado ao zerar o tempo.
     */
    iniciarCountdown(segundos, onFinish) {
        this.pararCountdown();

        let restante = segundos;
        const countdownEl = document.getElementById('p2p-countdown');
        const timerEl = document.getElementById('p2p-timer');

        if (countdownEl) countdownEl.classList.remove('hidden');
        if (timerEl) timerEl.textContent = restante;

        countdownInterval = setInterval(() => {
            restante--;
            if (timerEl) timerEl.textContent = restante;

            if (restante <= 0) {
                this.pararCountdown();
                onFinish();
            }
        }, 1000);
    },

    /**
     * Ponto de entrada para inicializacao da rede.
     * @async
     */
    async init() {
        console.log('🌐 Inicializando rede P2P...');
        this.setStatus('st-item-trystero', 'Iniciando...', 'warning');
        // Comeca o ciclo de tentativas pela primeira estrategia disponivel
        await this.connectMethods(0);
    },

    /**
     * Orquestrador de estrategias de conexao. Tenta conectar via Nostr, Torrent, MQTT ou Supabase.
     * @async
     * @param {number} [strategyIndex=0] - Indice da estrategia a ser tentada.
     */
    async connectMethods(strategyIndex = 0) {
        /** @type {Array<{name: string, method: Function}>} Lista de metodos de transporte */
        const strategies = [
            { name: 'Nostr', method: () => this.tryNostr() },
            { name: 'Torrent', method: () => this.tryTorrent() },
            { name: 'MQTT', method: () => this.tryMQTT() },
            { name: 'Supabase', method: () => this.trySupabase() }
        ];

        // Se passarmos do limite da lista, recomecamos do inicio (loop infinito de busca)
        if (strategyIndex >= strategies.length) {
            console.log('🔄 Ciclo de estratégias completo. Reiniciando busca...');
            strategyIndex = 0;
        }

        const strategy = strategies[strategyIndex];
        const timeoutMs = PROGRESSIVE_TIMEOUTS[strategyIndex] || PROGRESSIVE_TIMEOUTS[0];

        try {
            console.log(`📡 Tentando estratégia: ${strategy.name}...`);
            this.pararRede(); // Garante que nao haja residuos de conexoes anteriores
            await strategy.method();

            // Se a conexao foi "bem sucedida" mas nao tem ninguem na sala, aguardamos o timeout
            if (peerCount === 0) {
                this.iniciarCountdown(timeoutMs / 1000, () => {
                    // Se apos o tempo ainda nao houver peers, pula para a proxima estrategia
                    if (peerCount === 0) {
                        console.log(`⏳ Nenhum par via ${strategy.name}. Próxima...`);
                        this.connectMethods(strategyIndex + 1);
                    }
                });
            }
        } catch (e) {
            console.warn(`⚠️ Falha técnica em ${strategy.name}:`, e.message);
            this.setStatus('st-item-strategy', `${strategy.name}: Erro`, 'error');

            // Pausa breve para o usuario perceber o erro na tela antes de trocar automaticamente
            await new Promise(r => setTimeout(r, 3000));
            this.connectMethods(strategyIndex + 1);
        }
    },

    /**
     * Desconecta o cliente de qualquer rede ativa e limpa dados de peers.
     */
    pararRede() {
        this.pararCountdown();

        if (room) {
            try {
                // Tenta sair da sala Trystero (Nostr/Torrent liberam recursos WebRTC)
                if (typeof room.leave === 'function') room.leave();
            } catch (e) {
                console.warn('Erro ao sair da sala Trystero:', e);
            }
            room = null;
        }

        if (this._mqttClient) {
            try {
                // Encerra conexao MQTT de forma imediata (true = force)
                this._mqttClient.end(true);
                console.log('🛑 Conexão MQTT encerrada.');
            } catch (e) {
                console.warn('Erro ao encerrar MQTT:', e);
            }
            this._mqttClient = null;
        }

        // Reseta estado local
        peersMap = {};
        peerCount = 0;
        this.updatePeerCountUI(0);
    },

    /**
     * Tenta estabelecer conexao P2P usando relays Nostr como camada de sinalizacao WebRTC.
     * @async
     */
    async tryNostr() {
        this.setStatus('st-item-strategy', 'Nostr: Conectando...', 'warning');
        // Importacao dinamica do bundle Nostr do Trystero
        const { joinRoom } = await import('https://esm.sh/trystero/nostr');
        const r = joinRoom({ appId: APP_ID, relayUrls: DEFAULT_NOSTR_RELAYS }, ROOM_NAME);
        this.setupRoom(r, 'nostr');
    },

    /**
     * Tenta estabelecer conexao P2P usando BitTorrent (trackers publicos) para sinalizacao WebRTC.
     * @async
     */
    async tryTorrent() {
        this.setStatus('st-item-strategy', 'Torrent: Conectando...', 'warning');
        const { joinRoom } = await import('https://esm.sh/trystero/torrent');
        const r = joinRoom({ appId: APP_ID }, ROOM_NAME);
        this.setupRoom(r, 'torrent');
    },

    /**
     * Tenta estabelecer conexao simulada P2P usando um Broker MQTT central.
     * Nao eh P2P real (WebRTC), mas funciona como um Fallback eficaz para redes com NAT restritivo.
     * @async
     */
    async tryMQTT() {
        this.setStatus('st-item-strategy', 'MQTT: Conectando...', 'warning');

        // Importacao dinâmica do cliente MQTT
        const mqttModule = await import('https://esm.sh/mqtt');
        const connect = mqttModule.connect || mqttModule.default?.connect || mqttModule.default;

        if (typeof connect !== 'function') {
            throw new Error('MQTT connect is not a function');
        }

        // Seleciona um broker aleatorio da lista para balanceamento de carga
        const url = DEFAULT_MQTT_BROKERS[Math.floor(Math.random() * DEFAULT_MQTT_BROKERS.length)];
        const client = connect(url, { connectTimeout: 5000 });
        this._mqttClient = client;

        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                if (client.end) client.end(true);
                reject(new Error('MQTT Timeout'));
            }, 8000);

            client.once('connect', () => {
                clearTimeout(timeout);
                // Cria um objeto que imita a API do Trystero usando canais do MQTT
                const roomMock = this.createMqttRoomMock(client);
                this.setupRoom(roomMock, 'mqtt');
                resolve();
            });

            client.once('error', (err) => {
                clearTimeout(timeout);
                if (client.end) client.end(true);
                reject(err);
            });
        });
    },

    /**
     * Tenta estabelecer conexao usando Supabase Realtime (Canais).
     * Outro metodo de Fallback centralizado mas resiliente.
     * @async
     */
    async trySupabase() {
        this.setStatus('st-item-strategy', 'Supabase: Verificando...', 'warning');

        // Configuracao publica e restrita (Read-only por schema se necessario)
        const supabaseConfig = {
            url: 'https://tuzpoqtfqikbifpwhedv.supabase.co',
            key: 'sb_publishable_bojeb6wrsacZ3UlHlyT4ZA_BozBY-7T'
        };

        const { createClient } = await import('https://esm.sh/@supabase/supabase-js');
        const supabase = createClient(supabaseConfig.url, supabaseConfig.key);

        // Imita API Trystero sobre as tabelas e canais do Supabase
        const roomMock = this.createSupabaseRoomMock(supabase);
        this.setupRoom(roomMock, 'supabase');
    },

    /**
     * Configura as acoes (canais) e handlers de eventos para uma sala de rede conectada.
     * Padroniza as chamadas indedependente se a rede eh P2P real ou Mock.
     * @param {Object} r - Instancia da sala.
     * @param {string} strategy - Nome da estrategia para exibicao.
     */
    setupRoom(r, strategy) {
        room = r;
        activeStrategy = strategy;

        const labels = { nostr: 'Nostr', torrent: 'Torrent', mqtt: 'MQTT', supabase: 'Supabase' };
        this.setStatus('st-item-strategy', labels[strategy] || strategy, 'active');
        this.setStatus('st-item-trystero', 'Iniciado', 'active');

        console.log(`✅ Conectado via ${strategy.toUpperCase()}`);

        /**
         * Definicao de acoes disponiveis na rede.
         * 'makeAction' retorna um [sendFunc, receiveFunc].
         */
        const [sendProposal, receiveProposal] = r.makeAction('proposal');
        const [sendVote, receiveVote] = r.makeAction('vote');
        const [sendSyncReq, receiveSyncReq] = r.makeAction('sync_req');
        const [sendSyncRes, receiveSyncRes] = r.makeAction('sync_res');
        const [sendNick, receiveNick] = r.makeAction('nick_sync');

        // Encapsulamento de funcoes de broadcast
        this.broadcastProposal = (data) => sendProposal(data);
        this.broadcastVote = (data) => sendVote(data);
        this.requestSync = () => sendSyncReq({ ts: Date.now() });
        this.sendSyncData = (data, targetPeerId) => sendSyncRes(data, [targetPeerId]);

        // Vinculo dos handlers de recepcao com o VotacaoService
        receiveProposal((data, peerId) => onProposalReceived(data, peerId));
        receiveVote((data, peerId) => onVoteReceived(data, peerId));
        receiveSyncReq((data, peerId) => onSyncRequest(data, peerId));
        receiveSyncRes((data, peerId) => onSyncResponse(data, peerId));

        // Sistema simples de troca de apelidos entre os peers
        receiveNick((nick, peerId) => {
            console.log(`👤 Apelido recebido de ${peerId.slice(0, 8)}: ${nick}`);
            peersMap[peerId] = { ...(peersMap[peerId] || {}), nick };
            this.salvarUsuarioRecente(nick, peerId);
        });

        // Evento disparado quando alguem entra na rede
        r.onPeerJoin((peerId) => {
            console.log(`🟢 Novo peer conectado: ${peerId}`);
            peerCount++;
            peersMap[peerId] = peersMap[peerId] || { nick: 'Conectando...' };
            this.updatePeerCountUI(peerCount);

            // Assim que alguem entra, enviamos nosso proprio nome para ele
            const meuNick = localStorage.getItem('usuarioId') || 'Anon';
            sendNick(meuNick, [peerId]);

            // Forca uma tentativa de sincronizacao com o novo membro
            onSyncRequest({}, peerId);
        });

        // Evento disparado quando alguem sai ou perde conexao
        r.onPeerLeave((peerId) => {
            console.log(`🔴 Peer saiu: ${peerId}`);
            peerCount--;
            delete peersMap[peerId];
            this.updatePeerCountUI(peerCount);
        });
    },

    /**
     * Armazena nicks de usuarios vistos recentemente no localStorage.
     * @param {string} nick - Apelido do peer.
     * @param {string} peerId - ID da sessao do peer.
     */
    salvarUsuarioRecente(nick, peerId) {
        try {
            const data = localStorage.getItem('recent_peers');
            let recent = data ? JSON.parse(data) : [];

            // Remove duplicatas (atualizacao de posicao)
            recent = recent.filter(u => u.peerId !== peerId && u.nick !== nick);

            // Insere no topo da lista (mais recente)
            recent.unshift({ nick, peerId, lastSeen: new Date().toISOString() });

            // Limita aos 5 contatos mais recentes
            recent = recent.slice(0, 5);

            localStorage.setItem('recent_peers', JSON.stringify(recent));
        } catch (e) {
            console.error('Erro ao salvar usuário recente:', e);
        }
    },

    // Placeholders que serao sobrescritos dinamicamente no setupRoom dependendo da rede ativa
    broadcastProposal: () => { },
    broadcastVote: () => { },
    requestSync: () => { },
    sendSyncData: () => { },

    /**
     * Cria um adaptador que emula as funcoes do Trystero sobre o protocolo MQTT.
     * @param {Object} client - Instancia do cliente MQTT.
     * @returns {Object} Mock da sala.
     */
    createMqttRoomMock(client) {
        const topicBase = `agenda-residencia/${ROOM_NAME}`;
        return {
            makeAction(action) {
                const topic = `${topicBase}/${action}`;
                client.subscribe(topic);
                return [
                    // Função de Envio: publica no tópico MQTT
                    (data, targets) => client.publish(topic, JSON.stringify({ data, from: 'me' })),
                    // Função de Recebimento: escuta o tópico MQTT
                    (cb) => client.on('message', (t, m) => {
                        if (t === topic) {
                            const msg = JSON.parse(m.toString());
                            // Ignora as próprias mensagens enviadas no canal global
                            if (msg.from !== 'me') cb(msg.data, 'mqtt-peer');
                        }
                    })
                ];
            },
            onPeerJoin: () => { }, // MQTT Publico nao tem evento de Join nativo facil
            onPeerLeave: () => { }
        };
    },

    /**
     * Cria um adaptador que emula as funcoes do Trystero sobre Supabase Realtime.
     * @param {Object} supabase - Instancia do cliente Supabase.
     * @returns {Object} Mock da sala.
     */
    createSupabaseRoomMock(supabase) {
        return {
            makeAction(actionName) {
                const table = 'p2p_events'; // Supoe uma tabela para troca de mensagens

                /**
                 * Envia dados persistindo temporariamente no banco ou disparando evento.
                 */
                const send = async (payload, targets) => {
                    await supabase.from(table).insert([{
                        room: ROOM_NAME,
                        action: actionName,
                        payload: payload,
                        sender: 'me',
                        created_at: new Date().toISOString()
                    }]);
                };

                /**
                 * Escuta alteracoes na tabela via canal de Realtime.
                 */
                const receive = (cb) => {
                    supabase
                        .channel(`room-${ROOM_NAME}-${actionName}`)
                        .on('postgres_changes', {
                            event: 'INSERT',
                            schema: 'public',
                            table: table,
                            filter: `action=eq.${actionName}`
                        }, (payload) => {
                            if (payload.new.sender !== 'me') {
                                cb(payload.new.payload, payload.new.sender);
                            }
                        })
                        .subscribe();
                };

                return [send, receive];
            },
            onPeerJoin: (cb) => {
                console.log('Supabase Presence ativado (emula descoberta)');
            },
            onPeerLeave: () => { }
        };
    }
};

