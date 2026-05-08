# Plano de Refatoração: NetworkService.js (1369 linhas)

## Contexto
O `NetworkService.js` é o núcleo de rede P2P responsável por gerenciar salas Trystero, sharding, mensagens, resiliência e rastreamento de peers. Atualmente viola o princípio de responsabilidade única, tornando-se difícil de manter. O objetivo é dividi-lo em módulos menores e focados, seguindo a arquitetura modular existente do projeto, com **zero mudanças que quebrem a compatibilidade** com os módulos dependentes (VotacaoService, main.js, etc.).

---

## Nova Estrutura Modular

```
js/db/services/
├── NetworkService.js          # Raiz refatorada: re-exporta a API pública
├── network/
│   ├── network-state.js      # Estado mutável compartilhado
│   ├── network-core.js       # Ciclo de vida das salas, init/stop/reconnect
│   ├── network-peers.js      # Join/leave de peers, metadados, contagem
│   ├── network-messaging.js  # Gossip, deduplicação, broadcast de mensagens
│   └── network-resilience.js # Fallbacks, quarentena, reporte de anomalias
```

---

## Status do Progresso

- [x] **Fase 1: Extração de Estado**
    - [x] Criação de `network-state.js`.
    - [x] Integração via re-exports no `NetworkService.js`.
    - [x] Implementação de getters/setters para conformidade com ES6 modules.
- [ ] **Fase 2: Extração de Core e Ciclo de Vida**
    - [ ] Mover `init()`, `stop()` e `reconnect()` para `network-core.js`.
    - [ ] Extrair configuração de canais (`_setupRoom`).
- [ ] **Fase 3: Gerenciamento de Peers**
    - [ ] Mover `onPeerJoin` e `onPeerLeave` para `network-peers.js`.
- [ ] **Fase 4: Protocolo de Mensagens**
    - [ ] Mover `broadcast*` e `receive*` para `network-messaging.js`.
- [ ] **Fase 5: Resiliência e Sharding**
    - [ ] Mover lógica de fallbacks e fragmentação.

---

## Verificação e Limpeza
- Testar P2P abrindo múltiplas instâncias após cada passo.
- Validar se o `NetworkService.js` final re-exporta corretamente todas as propriedades e métodos para manter compatibilidade retroativa total.
