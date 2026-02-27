---
description: Referência de APIs Core (Fireproof & Trystero)
---

Utilize este workflow para garantir o uso correto das assinaturas de API e padrões de dados.

1. **Fireproof (Engine de Banco de Dados):**
   - **Escrita:** `await db.put({_id: '...', type: '...', ...data})` (Idempotente).
   - **Leitura:** `await db.get('docId')`.
   - **Reatividade:** Use `db.subscribe(changes => ...)` para reagir a mudanças locais/remotas.
   - **ID Mapping:** O Fireproof usa `_id`, mas as DAOs podem usar `id`. Verifique ambos.

2. **Trystero (Camada P2P):**
   - **Ações:** `const [send, get] = room.makeAction(type)`.
   - **Broadcast:** `send(data)`. **Alvo:** `send(data, [peerId])`.
   - **Network Handshake:** Pode levar de 5 a 15 segundos. **NÃO** assuma conexão imediata.

3. **Gotchas Técnicos:**
   - **Sincronia Tardia:** Trate votos que chegam após o timer local usando **Causal History**.
   - **Storage:** Namespaces seguem o padrão `fp-db-<name>` e `fp-index-<name>`.

4. **Pontos de Atenção (Arquivos Críticos):**
   - `js/db/NetworkService.js`: Fluxo crítico de P2P (Trystero).
   - `js/db/VotacaoService.js`: Ciclo de consenso e persistência distribuída.

5. **Regra de Consulta:** Sempre valide se novas funções seguem as assinaturas descritas em `docs/technical/index_tecnico_ia.md`.
