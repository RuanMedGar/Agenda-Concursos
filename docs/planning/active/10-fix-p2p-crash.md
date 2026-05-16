# Fix P2P Initialization Crash (Bug Fix)

The P2P network fails to stabilize because of a `TypeError` during initialization in `network-core.js`. This prevents heartbeats, isolation timers, and Fireproof sync from starting.

## Objetivo
Corrigir o erro de inicialização do motor de rede e garantir que todos os serviços secundários (heartbeat, sincronia Fireproof) sejam ativados corretamente.

## Mudanças Propostas

### 1. Limpeza de Código Quebrado
- **Arquivo:** `js/db/services/network/network-core.js`
- **Ação:** Remover o bloco `attachReceivers` (linhas 118-128). O Trystero v0.22.0 não possui `onMessage`, e `NetworkPeers.handleGossip` é inexistente.

### 2. Restauração do Fluxo de Inicialização
- **Arquivo:** `js/db/services/network/network-core.js`
- **Ação:** Garantir que `_startHeartbeat()`, `startIsolationTimer()` e a ativação do conector Fireproof rodem após a sinalização.

## Checklist de Implementação
- [x] Criar branch `fix/p2p-init-crash`
- [ ] Remover código quebrado em `network-core.js`
- [ ] Validar inicialização no console do navegador
- [ ] Verificar troca de deltas entre peers
- [ ] Realizar commit e push da correção
