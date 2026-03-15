---
title: "Roadmap Técnico: Arquitetura P2P de Alta Escalabilidade (Ondas 1-4)"
status: "planning_refined"
priority: "critical"
labels: ["redes", "p2p", "sharding", "performance", "fireproof", "gossip", "webrtc"]
author: "Antigravity + User"
date: "2026-03-10"
---

# Roadmap de Evolução de Rede: Do Full-Mesh ao Sharding Fractal

Este documento detalha a transição da rede P2P de um modelo simples para uma infraestrutura distribuída resiliente, dividida em **Ondas de Desenvolvimento** acionáveis.

---

## 🌊 ONDA 1: Estabilidade e Tiering (Mobile-First)
*Objetivo: Impedir o colapso de dispositivos móveis e estabelecer a base para multi-salas.*

### Fase 1.1: Detecção de Capacidade (Hardware Scoring)
- [ ] **Subfase 1.1.1:** Criar `HardwareUtils.js` para categorizar dispositivos (Tier 1: Mobile, Tier 2: Regular, Tier 3: Supernode).
- [ ] **Subfase 1.1.2:** Implementar métricas de CPU/Memória/Bateria no handshake inicial do peer.

### Fase 1.2: Hard Limit de Conexões (Mobile Shield)
- [ ] **Subfase 1.2.1:** Modificar o `NetworkService` para aplicar `MAX_CONNECTIONS = 6` em Light Nodes (Tier 1).
- [ ] **Subfase 1.2.2:** Implementar lógica de "Evicção Inteligente": derrubar conexões com nós instáveis para priorizar Supernodes.
- [ ] **Subfase 1.2.3:** **Lógica de Malha Esparsa (Emergência):** Se `supernodeCount == 0`, permitir que Light Nodes conectem-se entre si via Gossip aleatório (limite de 4-6 vizinhos) para evitar isolamento total e garantir propagação Merkle-DAG mínima.

### Fase 1.3: POC de Salto Único (Multi-Room Gateway)
- [ ] **Subfase 1.3.1:** Criar teste `poc_multi_room.js` onde um nó "Ponte" replica dados entre `RoomA` e `RoomB`.
- [ ] **Subfase 1.3.2:** Validar a integridade Merkle-DAG do Fireproof após travessia de ponte.

---

## 🌊 ONDA 2: Topologia Gossip (Escala Intermediária)
*Objetivo: Suportar 50-100 peers mantendo um Lobby Único eficiente.*

### Fase 2.1: Implementação de K-Regular Graph
- [ ] **Subfase 2.1.1:** Mudar Supernodes de Full-Mesh para K-Regular (K=5). Cada nó só mantém 5 conexões ativas com outros Supernodes.
- [ ] **Subfase 2.1.2:** Algoritmo de "Vizinho Preferencial": manter conexões baseadas em menor latência (RTT).

### Fase 2.2: Propagação Gossip de Deltas (Epidemic Protocol)
- [ ] **Subfase 2.2.1:** Implementar `GossipForwarder`: Ao receber um delta CID, o nó verifica se já o possui; se for novo, envia para seus K vizinhos.
- [ ] **Subfase 2.2.2:** Mecanismo de Deduplicação: cache de CIDs processados para evitar loops infinitos.

### Fase 2.3: Persistência por Quorum (Checkpoint P2P)
- [ ] **Subfase 2.3.1:** Implementar `QuorumACK`: O nó local só marca um dado como "Seguro" após receber confirmação de 3 Supernodes distintos.
- [ ] **Subfase 2.3.2:** Checkpoint inteligente no Supabase baseado em volume de deltas pendentes.

---

## 🌊 ONDA 3: Sharding Dinâmico (Escala Massiva)
*Objetivo: Suportar 200+ usuários através de fragmentação orgânica da rede.*

### Fase 3.1: Orquestrador de Shards (Splitting/Merging)
- [ ] **Subfase 3.1.1:** Monitoramento de Densidade: Se o Lobby atingir 20 Supernodes, iniciar processo de *Splitting*.
- [ ] **Subfase 3.1.2:** Lógica de Atribuição de Shard: Mover Light Nodes para sub-salas baseadas em tópicos ou IDs geográficos.

### Fase 3.2: Sinalização Privada P2P (Bypass Signaling)
- [ ] **Subfase 3.2.1:** Usar o Lobby como barramento de controle para enviar pacotes SDP diretamente via WebRTC DataChannel.
- [ ] **Subfase 3.2.2:** Reduzir dependência extrema de relés Nostr para handshakes de sub-salas.

### Fase 3.3: Gerenciamento de Pontes (Bridge Election)
- [ ] **Subfase 3.3.1:** Algoritmo de Eleição de Bully (ou similar) para escolher 2 Supernodes Bridges por Shard.
- [ ] **Subfase 3.3.2:** Implementar "Bridge Heartbeat" e failover automático de 2 segundos.

---

## 🌊 ONDA 4: Autossuficiência Fractal (Resiliência Extrema)
*Objetivo: Transformar a malha P2P na fonte da verdade, com nuvem como fallback distante.*

### Fase 4.1: Persistência Elástica (Dynamic Cooldown)
- [ ] **Subfase 4.1.1:** Se saúde da rede (Supernode count) > Threshold, aumentar `SYNC_INTERVAL` para 1-6 horas.
- [ ] **Subfase 4.1.2:** Implementar "Emergency Flush": Se o número de Supernodes cair bruscamente, todos escrevem no Supabase imediatamente.

### Fase 4.2: Auto-Healing de Estado Merkle
- [ ] **Subfase 4.2.1:** Implementar "Merkle Fetcher": Nós que entram online pedem apenas o `Root CID` e baixam os blocos faltantes via Gossip.
- [ ] **Subfase 4.2.2:** Otimização de banda: Nodes Tier 3 agem como "Seeds" (estilo BitTorrent) para novos integrantes.

---

## 🛠️ Especificação de Engenharia (Ajustada)

### Exemplo de Lógica Onda 1 (Hardware Tiering)
```javascript
// src/services/network/HardwareUtils.js
export const getDeviceTier = () => {
  const cores = navigator.hardwareConcurrency || 2;
  const memory = navigator.deviceMemory || 4;
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  if (!isMobile && cores >= 8 && memory >= 8) return 3; // Supernode
  if (isMobile) return 1; // Light Node
  return 2; // Regular Node
};
```

---

## ⚠️ Matriz de Riscos (Sincera)

| Risco | Onda | Impacto | Mitigação |
| :--- | :--- | :--- | :--- |
| **Bateria Mobile** | 1 | Alto | Hard limit de 6 conexões WebRTC e Hub-and-Spoke com Supernodes. |
| **Isolamento de Shard** | 3 | Médio | BRIDGE_REDUNDANCY = 2 e fallback imediato para Lobby Central. |
| **Corrida na Eleição de Bridge**| 3 | Alto | Usar Deterministic Hash do PeerID para eleição rápida sem consenso pesado. |

---

## 🏁 Próximo Passo Prioritário
**Executar Onda 1 / Fase 1.1:** Criar os utilitários de categorização de hardware para blindar os celulares contra o excesso de conexões do modo Full-Mesh atual.

---
**Status:** Roadmap Detalhado (Ondas, Fases e Subfases). Reconhecido como o "Plano Mestre" de infraestrutura.
