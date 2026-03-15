# Handoff: Sharding Fractal Autônomo & Resiliência P2P

**Data:** 2026-03-15
**Branch:** `feat/p2p-sharding-v2`
**Status:** Onda 1 (Concluída) | Onda 2 (Gossip Base Concluída)

## 📋 Resumo do Progresso

Finalizamos a consolidação da infraestrutura necessária para suportar centenas de usuários através de uma rede que se organiza sozinha.

### 1. Validação de Topologia (Onda 1.3)
- **Simulador de Malha**: Criamos um simulador (`tests/mesh_simulator.html`) que provou que um "Nó Ponte" pode replicar dados entre duas salas WebRTC distintas (`room-alfa` e `room-beta`) sem perda de integridade.
- **Conclusão**: O "Salto Único" funciona no servidor oficial (porta 5500), validando a viabilidade técnica do sharding.

### 2. Protocolo Gossip & Deduplicação (Onda 2)
- **Deduplicação (`seenMessages`)**: Implementamos um cache de IDs no `NetworkService.js` para ignorar mensagens repetidas. Essencial para evitar o "broadcast storm".
- **Gossip Forwarding**: O sistema agora retransmite mensagens novas automaticamente. Se o Peer A envia algo para o Peer B, e o Peer B está conectado ao Peer C (mas A e C não estão), a mensagem agora chega ao destino via Peer B.
- **Segurança (TTL)**: Adicionamos um limitador de 10 saltos (`_hops`) para garantir que nenhuma mensagem circule infinitamente.

## 🚀 Próximos Passos (Onda 3)

O próximo foco é a **Autonomia do Sharding**:

1.  **Monitoramento de Pressão**: Criar a lógica que conta o número de conexões ativas e decide "É hora de abrir uma sub-sala".
2.  **Splitting Determinístico**: Implementar a função que decide para qual shard um usuário deve ir (baseado em hash do ID) para manter a rede equilibrada.
3.  **Eleição de Bridges**: Escolher os nós mais estáveis (Supernodes) para manterem o pé em duas salas ao mesmo tempo, servindo de sustentação para a malha.

## ⚠️ Observações Técnicas
- O `NetworkService.js` agora gera IDs únicos para cada `broadcast` no formato `tipo-selfId-ts-random`.
- O cache de deduplicação está limitado a 500 registros para evitar consumo excessivo de RAM em dispositivos móveis.

---
*Documento gerado para garantir a continuidade da visão de Sharding Fractal.*
