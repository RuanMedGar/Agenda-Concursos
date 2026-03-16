# Plano de Testes — P2P Sharding V3

Este documento detalha os testes necessários para validar as melhorias de rede e a escalabilidade da V3.

## 🧪 Bloco 1: Validação de Tiering (Hardware)
1.  **Teste 1.1 (Desktop)**: Abrir em Computador e verificar log: `[P2P] Hardware Metrics: Tier 2` (ou 3 se potente).
2.  **Teste 1.2 (Mobile)**: Abrir em emulador/celular e verificar log: `[P2P] Hardware Metrics: Tier 1`.
3.  **Teste 1.3 (Bateria)**: Validar se as métricas de bateria aparecem no log de console após o join.

## 🧪 Bloco 2: Mobile Shield & Conexões
1.  **Teste 2.1 (Overflow)**: No celular, tentar conectar a mais de 6 peers. Validar se o log mostra `[Mobile Shield] 🛑 Ignorando peer...`.
2.  **Teste 2.2 (Evicção)**: Com 6 peers comuns, simular a entrada de um Supernode. Verificar se o celular desconecta de um nó Tier 1 para aceitar a âncora.
3.  **Teste 2.3 (Battery Saving)**: Minimizar o app no celular e validar se a rede entra em modo `stop()` para poupar rádio.

## 🧪 Bloco 3: Gossip e Deduplicação
1.  **Teste 3.1 (Anti-Loop)**: Monitorar o `seenMessages.size`. Enviar uma proposta e garantir que ela não é processada duas vezes no mesmo nó.
2.  **Teste 3.2 (Relay)**: Criar cenário linear `A <-> B <-> C`. Enviar proposta de A e verificar se chega em C sem conexão direta A-C.

## 🧪 Bloco 4: Sharding Dinâmico (Próxima Fase)
1.  **Teste 4.1 (Splitting)**: Simular entrada de 20 peers no lobby. Verificar se o sistema dispara `_evaluateNetworkDensity` e inicia migração para `shard-1`.
2.  **Teste 4.2 (Merging)**: Reduzir peers em um shard para < 3. Validar se os nós retornam automaticamente para a sala principal.
3.  **Teste 4.3 (Bridge)**: Verificar se um Supernode (Tier 3) mantém conexão com o Lobby e o Shard simultaneamente.

---

## 🛠️ Ferramentas
- **Console do Navegador**: Monitoramento de logs `[P2P]`, `[Mobile Shield]`.
- **Nostr Relay Monitor**: Verificação de tráfego de signaling.
- **Python Playwright**: (Opcional) Para simular múltiplos usuários em larga escala.
