# Plano de Refatoração: NetworkService.js (1369 linhas)

## Contexto
O `NetworkService.js` é o núcleo de rede P2P responsável por gerenciar salas Trystero, sharding, mensagens, resiliência e rastreamento de peers. Atualmente viola o princípio de responsabilidade única, tornando-se difícil de manter. O objetivo é dividi-lo em módulos menores e focados, seguindo a arquitetura modular existente do projeto, com **zero mudanças que quebrem a compatibilidade** com os módulos dependentes (VotacaoService, main.js, etc.).

---

## Fase 1: Auditoria Completa e Mapeamento de Responsabilidades
Primeiro, catalogar toda a funcionalidade para evitar perder casos extremos:

1. Ler todo o `NetworkService.js` para listar todas as variáveis de estado, métodos públicos, helpers privados e manipuladores de eventos.
2. Categorizar itens por domínio de responsabilidade:

| Domínio | Descrição | Exemplos |
|---------|-----------|----------|
| **Estado Compartilhado** | Estado mutável compartilhado entre submódulos de rede | `peersMap`, `peerCount`, `room`, `roomTorrent`, `seenMessages`, `isCloudMode` |
| **Gerenciamento de Salas** | Ciclo de vida das salas Trystero, init/stop/reconnect, seleção de transporte | `init()`, `stop()`, `reconnect()`, configuração de heartbeat, integração TrysteroAdapter |
| **Gerenciamento de Peers** | Join/leave de peers, metadados, contagem | Atualizações no `peersMap`, cálculo de peer count, handlers de join/leave |
| **Lógica de Sharding** | Avaliação de densidade, split/merge, score de saúde | `_evaluateNetworkDensity()`, `_handleShardingDecision()`, `_getNetworkHealthScore()` |
| **Protocolo de Mensagens** | Gossip, deduplicação, broadcast de mensagens | `_isMessageNew()`, `broadcastProposal()`, `broadcastVote()`, configuração de `makeAction` |
| **Resiliência e Segurança** | Fallbacks, quarentena, reporte de anomalias | Fallback cloud/torrent, `broadcastAnomaly()`, rate limiting, eventos de consenso |

---

## Fase 2: Nova Estrutura Modular
Seguir a convenção do projeto de módulos de serviço co-localizados. Criar um subdiretório novo para submódulos de rede, e um wrapper fino na raiz para compatibilidade:

```
js/db/services/
├── NetworkService.js          # Raiz refatorada: re-exporta a API pública (sem breaking changes)
├── network/
│   ├── network-state.js      # Estado mutável compartilhado (todos os submódulos importam)
│   ├── network-core.js       # Ciclo de vida das salas, init/stop/reconnect
│   ├── network-peers.js      # Join/leave de peers, metadados, contagem
│   ├── network-sharding.js   # Sharding, densidade, lógica de split/merge
│   ├── network-messaging.js  # Gossip, deduplicação, broadcast de mensagens
│   └── network-resilience.js # Fallbacks, quarentena, reporte de anomalias
├── VotacaoService.js         # (inalterado, importa de NetworkService.js como antes)
└── TrysteroAdapter.js        # (inalterado, usado por network-core.js)
```

---

## Fase 3: Migração Incremental Passo a Passo
Migrar um domínio de cada vez, verificando se não há regressões após cada passo:

### Passo 3.1: Criar Módulo de Estado Compartilhado
Criar `js/db/services/network/network-state.js` para manter todo o estado mutável compartilhado (evita prop drilling/dependências circulares):
- Mover todas as variáveis de estado do `NetworkService.js` para cá, exportar como `export let` (permite mutação pelos submódulos).
- Exemplo:
  ```javascript
  export let peersMap = {};
  export let peerCount = 0;
  export let room = null;
  export let roomTorrent = null;
  // ... todas as outras variáveis de estado
  ```

### Passo 3.2: Extrair Gerenciamento de Salas → `network-core.js`
- Mover `init()`, `stop()`, `reconnect()`, seleção de transporte, configuração de heartbeat e integração TrysteroAdapter.
- Importar estado de `network-state.js`.
- Exportar apenas métodos públicos: `init`, `stop`, `reconnect`.
- Verificar: App inicializa P2P corretamente quando `VotacaoService.init()` executa.

### Passo 3.3: Extrair Gerenciamento de Peers → `network-peers.js`
- Mover handlers de join/leave, atualizações no `peersMap`, cálculo de `peerCount`, lógica de metadados de peer.
- Importar estado de `network-state.js`.
- Verificar: Peers são rastreados corretamente ao entrar/sair das salas.

### Passo 3.4: Extrair Protocolo de Mensagens → `network-messaging.js`
- Mover protocolo gossip (`_isMessageNew`, `_forwardGossip`), deduplicação, todos os métodos `broadcast*` e configuração de `makeAction` para senders/receivers.
- Importar estado de `network-state.js`.
- Exportar todos os métodos públicos de broadcast: `broadcastProposal`, `broadcastVote`, `sendSyncData`.
- Verificar: Propostas, votos e mensagens de sync enviam/recebem corretamente.

### Passo 3.5: Extrair Lógica de Sharding → `network-sharding.js`
- Mover `_evaluateNetworkDensity()`, `_handleShardingDecision()`, `_getNetworkHealthScore()` e gerenciamento de `activeShard`.
- Importar estado de `network-state.js`.
- Verificar: Sharding split/merge dispara nos limiares de densidade.

### Passo 3.6: Extrair Resiliência e Segurança → `network-resilience.js`
- Mover lógica de fallback cloud/torrent, `broadcastAnomaly()`, rate limiting, integração com quarentena e handlers de eventos de consenso.
- Importar estado de `network-state.js`.
- Verificar: Fallback cloud dispara quando P2P falha, quarentena funciona como esperado.

### Passo 3.7: Refatorar Raiz `NetworkService.js`
Substituir o arquivo de 1369 linhas por um wrapper fino que re-exporta a **mesma API pública exata** de antes:
- Re-exportar variáveis de estado (`peersMap`, `peerCount`, etc.) de `network-state.js`.
- Re-exportar métodos públicos dos submódulos.
- Exemplo:
  ```javascript
  // Re-exportar estado compartilhado
  export { peersMap, peerCount, room, selfId } from './network/network-state.js';
  
  // Re-exportar métodos públicos
  export { init, stop, reconnect } from './network/network-core.js';
  export { broadcastProposal, broadcastVote } from './network/network-messaging.js';
  
  // Re-exportar objeto NetworkService (mantém estrutura original)
  import { init, stop, reconnect } from './network/network-core.js';
  import { broadcastProposal } from './network/network-messaging.js';
  export const NetworkService = { init, stop, reconnect, broadcastProposal /* ... todos os métodos originais */ };
  ```

---

## Fase 4: Verificação (Sem Regressões)
Após cada passo de extração:
1. Iniciar a aplicação, verificar erros no console ao carregar.
2. Testar P2P: Abrir duas abas, confirmar que peers são detectados.
3. Testar fluxos principais: Criar uma proposta, votar, sincronizar dados entre peers.
4. Testar casos extremos: Sharding dispara nos limiares de densidade, fallback cloud funciona quando P2P está indisponível.
5. Confirmar que todos os dependentes funcionam: Executar `grep -r "from './NetworkService.js'" js/` para encontrar todos os módulos que importam dele, verificar se não há imports quebrados.

---

## Fase 5: Limpeza
1. Remover código não utilizado nos submódulos.
2. Adicionar comentários JSDoc a cada novo módulo descrevendo sua responsabilidade.
3. (Opcional) Notar a refatoração no changelog para transparência.

---

## Racional
- **Zero Breaking Changes**: Módulos dependentes não requerem modificações.
- **Incremental**: Baixo risco, pegar issues cedo verificando após cada passo.
- **Convencional**: Segue a estrutura modular e padrões de nomenclatura existentes no projeto.
- **Manutenível**: Cada submódulo terá ~200-300 linhas, focado em uma única responsabilidade.
