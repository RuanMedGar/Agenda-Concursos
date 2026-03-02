# 🧠 Índice Técnico de Consulta (Referência IA)

Este documento é uma síntese técnica de alta densidade projetada para consulta rápida por agentes de IA. Ele detalha as assinaturas de API, padrões de dados e comportamentos críticos das bibliotecas core.

---

## 1. 🔥 Fireproof (Ignifugus) - Core Engine

### Assinaturas de API Críticas
- `const { db, index, store } = fireproof(name, options)`: Inicializa a instância.
- `await db.put({_id: 'docId', type: 't', ...data})`: Escrita idempotente.
- `await db.get('docId')`: Recuperação por ID (retorna `{_id, _rev, ...}`).
- `await db.del('docId')`: Marcação para deleção.
- `db.subscribe(changes => ...)`: Event listener para mutações locais/remotas.

### Estrutura de Dados (Merkle DAG)
- **CIDs (Content Identifiers)**: Cada estado é um hash imutável.
- **Prolly Trees**: Estrutura de busca balanceada para índices determinísticos.
- **CAR Files**: Formato de arquivo para transações offline.

### Padrões de Reconciliação
- **LWW (Last Write Wins)**: Padrão para campos simples.
- **Merkle Merge**: O motor resolve a árvore de hashes; a lógica de negócio deve tratar conflitos semânticos em `db.subscribe`.

---

## 2. 🧲 Trystero (Epistulae Oedipae) - Camada P2P

### Configuração de Sala
- `joinRoom(config, namespace)`: `config` deve incluir `appId`.
- **Estratégias**: `torrent` (padrão), `nostr`, `mqtt`.

### Comunicação por Ações
- `const [send, get] = room.makeAction(type)`: Cria par transmissor/receptor.
- `send(data, [peerId])`: Broadcast ou alvo específico.
- `get((data, peerId) => ...)`: Handler de recepção.

### Gestão de Pares
- `room.onPeerJoin(peerId => ...)`
- `room.onPeerLeave(peerId => ...)`
- `room.getPeers()`: Retorna mapa de conexões ativas.

---

## 3. 💾 IndexedDB & Persistência Local

- **Storage Class**: O Fireproof usa uma implementação de Store que abstrai o IndexedDB.
- **Namespaces**: Dados em `fp-db-<name>` para o ledger e `fp-index-<name>` para índices.

---

## 4. ⚠️ Gotchas Técnicos (AI Warning)

1.  **IDs**: O Fireproof usa `_id` internamente, mas as DAOs do projeto mapeiam para `id`. Sempre verifique a existência de ambos.
2.  **Sincronia Tardia**: Votos podem chegar após o timer local expirar. Use a estratégia de **Causal History** (registrada em issues).
3.  **Conectividade**: O Trystero pode levar de 5 a 15 segundos para o handshake via Torrent. Não assuma conectividade imediata no `onload`.

---

## 5. Diretrizes para Testes e Validação
Para regras específicas sobre como conduzir testes automatizados ou simulações (Mocking, Browser Subagent, Isolamento P2P), leia rigorosamente as diretrizes em:
👉 `docs/technical/diretrizes_testes_ia.md`

---

> [!TIP]
> Ao iniciar uma nova tarefa de código, leia este índice para garantir conformidade com os motores P2P e CRDT.
