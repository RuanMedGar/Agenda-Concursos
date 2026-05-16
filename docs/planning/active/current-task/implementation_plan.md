# Fix P2P Initialization Crash (Bug Fix)

The P2P network fails to stabilize because of a `TypeError` during initialization in `network-core.js`. This prevents heartbeats, isolation timers, and Fireproof sync from starting.

## Objetivo
Corrigir o erro de inicialização do motor de rede e garantir que todos os serviços secundários (heartbeat, sincronia Fireproof) sejam ativados corretamente.

## User Review Required

> [!IMPORTANT]
> **A causa raiz foi confirmada:** O código tenta usar `r.onMessage`, que não existe no Trystero v0.22.0. A documentação oficial e a versão monolítica antiga do projeto confirmam que toda a comunicação deve ser feita via `makeAction`.

## Mudanças Propostas

### 1. Limpeza de Código Quebrado
- **Arquivo:** [network-core.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/network/network-core.js)
- **Ação:** Remover o bloco `attachReceivers` (linhas 118-128). Este bloco é redundante, pois os handlers já são criados corretamente em `_setupRoom` usando `makeAction`.
- **Justificativa:** Além de quebrar a inicialização, ele chama `NetworkPeers.handleGossip`, que não existe no repositório.

### 2. Restauração do Fluxo de Inicialização
- **Arquivo:** [network-core.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/network/network-core.js)
- **Ação:** Garantir que `_startHeartbeat()`, `startIsolationTimer()` e `FireproofService.setupTrysteroConnector()` rodem logo após o `await Promise.all(promessasSinalizacao)`.

## Checklist de Implementação
- [x] Criar branch `fix/p2p-init-crash`
- [ ] Remover código quebrado em `network-core.js`
- [ ] Validar inicialização no console do navegador (aguardar `Ativando conector P2P Fireproof...`)
- [ ] Verificar troca de deltas entre peers (comparação de Raízes)
- [ ] Realizar commit e push da correção
