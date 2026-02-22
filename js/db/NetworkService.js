
/* ═══════════════════════════════════════════════════════════════════════
   NetworkService.js - Motor P2P para o Agenda Residência
   Baseado no projeto console-chat (Trystero)
   ═══════════════════════════════════════════════════════════════════════ */

export let room = null;
export let activeStrategy = 'none';
export let peersMap = {};
export let peerCount = 0;

let onProposalReceived = () => { };
let onVoteReceived = () => { };
let onSyncRequest = () => { };
let onSyncResponse = () => { };

const APP_ID = 'agenda-residencia-p2p';
const ROOM_NAME = 'main-room';

const DEFAULT_NOSTR_RELAYS = [
    'wss://nos.lol',
    'wss://relay.nostr.band',
    'wss://relay.snort.social',
    'wss://relay.primal.net',
    'wss://nostr.mom',
    'wss://nostr.bitcoiner.social',
    'wss://relay.current.fyi'
];

const DEFAULT_MQTT_BROKERS = [
    'wss://test.mosquitto.org:8081',
    'wss://broker.hivemq.com:8000/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://mqtt.eclipseprojects.io/mqtt'
];

let peerDiscoveryTimeout = null;
let countdownInterval = null;
const PROGRESSIVE_TIMEOUTS = [30000, 60000, 120000, 300000]; // 30s, 60s, 2min, 5min

export const NetworkService = {
    /**
     * Configura os callbacks para eventos de rede
     */
    setupHandlers({ onProposal, onVote, onSyncReq, onSyncRes }) {
        onProposalReceived = onProposal;
        onVoteReceived = onVote;
        onSyncRequest = onSyncReq;
        onSyncResponse = onSyncRes;
    },

    setStatus(targetId, text, type = 'active') {
        const el = document.getElementById(targetId);
        if (el) {
            const span = el.querySelector('span:last-child');
            if (span) span.textContent = text;

            el.classList.remove('active', 'warning', 'error');
            if (type) el.classList.add(type);
        }
    },

    updatePeerCountUI(count) {
        const el = document.getElementById('st-peers');
        if (el) el.textContent = count;

        const parent = el.closest('.status-item');
        if (parent) {
            if (count > 0) parent.classList.add('active');
            else parent.classList.remove('active');
        }

        // Se encontrou alguém, para a busca exaustiva e esconde countdown
        if (count > 0) {
            this.pararCountdown();
            console.log('👥 Pares encontrados! Estabilizando conexão.');
        }
    },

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

    async init() {
        console.log('🌐 Inicializando rede P2P...');
        this.setStatus('st-item-trystero', 'Iniciando...', 'warning');
        await this.connectMethods(0); // Inicia pela primeira estratégia (Nostr)
    },

    async connectMethods(strategyIndex = 0) {
        const strategies = [
            { name: 'Nostr', method: () => this.tryNostr() },
            { name: 'Torrent', method: () => this.tryTorrent() },
            { name: 'MQTT', method: () => this.tryMQTT() },
            { name: 'Supabase', method: () => this.trySupabase() }
        ];

        // Se passarmos do limite, voltamos ao início
        if (strategyIndex >= strategies.length) {
            console.log('🔄 Ciclo de estratégias completo. Reiniciando busca...');
            strategyIndex = 0;
        }

        const strategy = strategies[strategyIndex];
        const timeoutMs = PROGRESSIVE_TIMEOUTS[strategyIndex] || PROGRESSIVE_TIMEOUTS[0];

        try {
            console.log(`📡 Tentando estratégia: ${strategy.name}...`);
            this.pararRede(); // Limpeza profunda
            await strategy.method();

            // Se chegamos aqui, a conexão (ou mock) foi estabelecida
            if (peerCount === 0) {
                this.iniciarCountdown(timeoutMs / 1000, () => {
                    if (peerCount === 0) {
                        console.log(`⏳ Nenhum par via ${strategy.name}. Próxima...`);
                        this.connectMethods(strategyIndex + 1);
                    }
                });
            }
        } catch (e) {
            console.warn(`⚠️ Falha técnica em ${strategy.name}:`, e.message);
            this.setStatus('st-item-strategy', `${strategy.name}: Erro`, 'error');

            // Espera 3 segundos em caso de erro para o usuário ver o status antes de pular
            await new Promise(r => setTimeout(r, 3000));
            this.connectMethods(strategyIndex + 1);
        }
    },

    pararRede() {
        this.pararCountdown();

        if (room) {
            try {
                // Tenta sair da sala Trystero (Nostr/Torrent)
                if (typeof room.leave === 'function') room.leave();
            } catch (e) {
                console.warn('Erro ao sair da sala Trystero:', e);
            }
            room = null;
        }

        if (this._mqttClient) {
            try {
                // Encerra conexão MQTT de forma forçada e imediata
                this._mqttClient.end(true);
                console.log('🛑 Conexão MQTT encerrada.');
            } catch (e) {
                console.warn('Erro ao encerrar MQTT:', e);
            }
            this._mqttClient = null;
        }

        peersMap = {};
        peerCount = 0;
        this.updatePeerCountUI(0);
    },

    async tryNostr() {
        this.setStatus('st-item-strategy', 'Nostr: Conectando...', 'warning');
        const { joinRoom } = await import('https://esm.sh/trystero/nostr');
        const r = joinRoom({ appId: APP_ID, relayUrls: DEFAULT_NOSTR_RELAYS }, ROOM_NAME);
        this.setupRoom(r, 'nostr');
    },

    async tryTorrent() {
        this.setStatus('st-item-strategy', 'Torrent: Conectando...', 'warning');
        const { joinRoom } = await import('https://esm.sh/trystero/torrent');
        const r = joinRoom({ appId: APP_ID }, ROOM_NAME);
        this.setupRoom(r, 'torrent');
    },

    async tryMQTT() {
        this.setStatus('st-item-strategy', 'MQTT: Conectando...', 'warning');

        // Importação mais robusta para lidar com variações de empacotamento ESM
        const mqttModule = await import('https://esm.sh/mqtt');
        const connect = mqttModule.connect || mqttModule.default?.connect || mqttModule.default;

        if (typeof connect !== 'function') {
            console.error('Módulo MQTT carregado:', mqttModule);
            throw new Error('MQTT connect is not a function');
        }

        // Escolha de broker aleatória para evitar sobrecarga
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

    async trySupabase() {
        this.setStatus('st-item-strategy', 'Supabase: Verificando...', 'warning');

        const supabaseConfig = {
            url: 'https://tuzpoqtfqikbifpwhedv.supabase.co',
            key: 'sb_publishable_bojeb6wrsacZ3UlHlyT4ZA_BozBY-7T'
        };

        const { createClient } = await import('https://esm.sh/@supabase/supabase-js');
        const supabase = createClient(supabaseConfig.url, supabaseConfig.key);

        const roomMock = this.createSupabaseRoomMock(supabase);
        this.setupRoom(roomMock, 'supabase');
    },

    setupRoom(r, strategy) {
        room = r;
        activeStrategy = strategy;

        const labels = { nostr: 'Nostr', torrent: 'Torrent', mqtt: 'MQTT', supabase: 'Supabase' };
        this.setStatus('st-item-strategy', labels[strategy] || strategy, 'active');
        this.setStatus('st-item-trystero', 'Iniciado', 'active');

        console.log(`✅ Conectado via ${strategy.toUpperCase()}`);

        const [sendProposal, receiveProposal] = r.makeAction('proposal');
        const [sendVote, receiveVote] = r.makeAction('vote');
        const [sendSyncReq, receiveSyncReq] = r.makeAction('sync_req');
        const [sendSyncRes, receiveSyncRes] = r.makeAction('sync_res');
        const [sendNick, receiveNick] = r.makeAction('nick_sync');

        this.broadcastProposal = (data) => sendProposal(data);
        this.broadcastVote = (data) => sendVote(data);
        this.requestSync = () => sendSyncReq({ ts: Date.now() });
        this.sendSyncData = (data, targetPeerId) => sendSyncRes(data, [targetPeerId]);

        receiveProposal((data, peerId) => onProposalReceived(data, peerId));
        receiveVote((data, peerId) => onVoteReceived(data, peerId));
        receiveSyncReq((data, peerId) => onSyncRequest(data, peerId));
        receiveSyncRes((data, peerId) => onSyncResponse(data, peerId));

        receiveNick((nick, peerId) => {
            console.log(`👤 Apelido recebido de ${peerId.slice(0, 8)}: ${nick}`);
            peersMap[peerId] = { ...(peersMap[peerId] || {}), nick };
            this.salvarUsuarioRecente(nick, peerId);
        });

        r.onPeerJoin((peerId) => {
            console.log(`🟢 Novo peer conectado: ${peerId}`);
            peerCount++;
            peersMap[peerId] = peersMap[peerId] || { nick: 'Conectando...' };
            this.updatePeerCountUI(peerCount);

            // Envia o próprio nick para o novo peer
            const meuNick = localStorage.getItem('usuarioId') || 'Anon';
            sendNick(meuNick, [peerId]);

            onSyncRequest({}, peerId); // Solicita/oferece sync
        });

        r.onPeerLeave((peerId) => {
            console.log(`🔴 Peer saiu: ${peerId}`);
            peerCount--;
            delete peersMap[peerId];
            this.updatePeerCountUI(peerCount);
        });
    },

    salvarUsuarioRecente(nick, peerId) {
        try {
            const data = localStorage.getItem('recent_peers');
            let recent = data ? JSON.parse(data) : [];

            // Remove se já existir para reinserir no topo
            recent = recent.filter(u => u.peerId !== peerId && u.nick !== nick);

            // Adiciona no início
            recent.unshift({ nick, peerId, lastSeen: new Date().toISOString() });

            // Mantém apenas os 5 últimos
            recent = recent.slice(0, 5);

            localStorage.setItem('recent_peers', JSON.stringify(recent));
        } catch (e) {
            console.error('Erro ao salvar usuário recente:', e);
        }
    },

    // Funções placeholder que serão preenchidas no setupRoom
    broadcastProposal: () => { },
    broadcastVote: () => { },
    requestSync: () => { },
    sendSyncData: () => { },

    createMqttRoomMock(client) {
        const topicBase = `agenda-residencia/${ROOM_NAME}`;
        return {
            makeAction(action) {
                const topic = `${topicBase}/${action}`;
                client.subscribe(topic);
                return [
                    (data, targets) => client.publish(topic, JSON.stringify({ data, from: 'me' })),
                    (cb) => client.on('message', (t, m) => {
                        if (t === topic) {
                            const msg = JSON.parse(m.toString());
                            if (msg.from !== 'me') cb(msg.data, 'mqtt-peer');
                        }
                    })
                ];
            },
            onPeerJoin: () => { },
            onPeerLeave: () => { }
        };
    },

    createSupabaseRoomMock(supabase) {
        return {
            makeAction(actionName) {
                const table = 'p2p_events'; // Tabela genérica para eventos

                const send = async (payload, targets) => {
                    await supabase.from(table).insert([{
                        room: ROOM_NAME,
                        action: actionName,
                        payload: payload,
                        sender: 'me',
                        created_at: new Date().toISOString()
                    }]);
                };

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
                // Heartbeat/Presence simplificado para o mock
                console.log('Supabase Presence ativado');
            },
            onPeerLeave: () => { }
        };
    }
};
