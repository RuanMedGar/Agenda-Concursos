# 🧠 Índice Técnico — Referência de API (IA)

Síntese técnica de alta densidade para consulta rápida. Detalha assinaturas, padrões de dados e comportamentos críticos das libs core.

> [!TIP]
> Consulte este arquivo ao iniciar qualquer tarefa de código para garantir conformidade com os motores P2P e CRDT.

---

## 1. 🔥 Fireproof (Ignifugus) — Core Engine

### Assinaturas Críticas

```js
const { db, index, store } = fireproof(name, options); // inicialização
await db.put({ _id: 'docId', type: 't', ...data });    // escrita idempotente
await db.get('docId');                                   // retorna { _id, _rev, ... }
await db.del('docId');                                   // marcação para deleção
db.subscribe(changes => { });                            // listener de mutações
```

### Estrutura de Dados (Merkle DAG)

- **CIDs (Content Identifiers):** Cada estado é um hash imutável.
- **Prolly Trees:** Estrutura de busca balanceada para índices determinísticos.
- **CAR Files:** Formato para transações offline e backups.

### Padrões de Reconciliação

- **LWW (Last Write Wins):** Padrão para campos simples.
- **Merkle Merge:** O motor resolve a árvore de hashes. Conflitos semânticos devem ser tratados no `db.subscribe`.

---

## 2. 🧲 Trystero (Epistulae Oedipae) — Camada P2P

### Configuração de Sala

```js
joinRoom(config, namespace); // config deve incluir appId
// Estratégias: 'torrent' (padrão), 'nostr', 'mqtt'
```

### Comunicação por Ações

```js
const [send, get] = room.makeAction(type);
send(data, [peerId]);               // broadcast ou alvo específico
get((data, peerId) => { });         // handler de recepção
```

### Gestão de Pares

```js
room.onPeerJoin(peerId => { });
room.onPeerLeave(peerId => { });
room.getPeers(); // retorna mapa de conexões ativas
```

---

## 3. 💾 IndexedDB & Persistência Local

- **Storage do Fireproof:** Abstrai o IndexedDB internamente.
- **Namespaces:** `fp-db-<name>` (ledger) e `fp-index-<name>` (índices).

---

## 4. ⚠️ Gotchas Técnicos

1. **IDs:** O Fireproof usa `_id` internamente. Os DAOs mapeiam para `id`. Sempre verifique ambos ao depurar.
2. **Sincronia Tardia:** Votos podem chegar após o timer local expirar. Use a estratégia de **Causal History**.
3. **Conectividade:** O Trystero pode levar 5–15 segundos para handshake via Torrent. Não assuma conexão imediata no `onload`.
4. **Versão do Fireproof:** Projeto usa **v0.13.1** (CDN). A v0.24.x tem arquitetura diferente — não misture documentação das versões.

---

## 5. Testes

Para regras de testes automatizados e simulações (mocking, Browser Subagent, isolamento P2P), leia:
👉 [`docs/agent/diretrizes_testes.md`](diretrizes_testes.md)
