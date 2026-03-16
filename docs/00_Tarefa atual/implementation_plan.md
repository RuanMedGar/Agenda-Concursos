# Plano de Implementação Master: Arquitetura P2P de Alta Escalabilidade (V3 Clean)

Este documento é o **Dossiê Técnico Central** para a transição da rede P2P para uma infraestrutura distribuída resiliente e autônoma na branch `feat/p2p-sharding-v3-clean`. Ele unifica o roadmap de ondas, especificações de software e critérios de resiliência.

---

## 🌿 1. Visão Arquitetural: Sharding Fractal por Densidade

Diferente de redes Full-Mesh estáticas, o Sharding Fractal organiza os pares de forma orgânica baseada na carga da rede. O sharding é **técnico (densidade)** e não de **domínio (especialidade/certame)**, garantindo que a rede seja agnóstica ao conteúdo.

### Camadas de Conexão
- **Global Lobby (Main Room)**: Barramento de controle para descoberta de presença, sinalização de shards e sincronia de metadados leves.
- **Dynamic Shards (`shard-N`)**: Sub-salas criadas quando o Lobby ou um shard atinge o limite de saturação.
- **Private Channels**: Conexões diretas (One-to-One) para transferência de CAR files e blocos IPLD pesados.

### Hierarquia de Nós (Tiering Strategy)
- **Tier 1 (Light Node - Mobile)**:
    - *Hardware*: Celulares, tablets ou telas estreitas com touch.
    - *Papel*: Consumidor de dados. Mantém apenas 1 shard ativo + Lobby. 
    - *Limite*: **Mobile Shield** (Max 6 conexões WebRTC).
- **Tier 2 (Regular Node - Desktop)**:
    - *Hardware*: PCs e Laptops padrão.
    - *Papel*: Participante ativo da malha Gossip. Mantém conexões estáveis no Lobby e no Shard atual.
- **Tier 3 (Supernode - Workstation)**:
    - *Hardware*: 8+ cores CPU e 8GB+ RAM.
    - *Papel*: **Bridge (Ponte)** e **Anchor**. Atua em múltiplas salas simultaneamente, replicando o estado Merkle-DAG entre Shards e o Lobby.

---

## 🌊 2. Roadmap Detalhado de Evolução (Ondas 1-4)

### ONDA 1: Estabilidade e Tiering [CONCLUÍDO]
*Objetivo: Impedir o colapso de dispositivos móveis e estabelecer a base para multi-salas.*

- **✅ Fase 1.1: Detecção de Capacidade (Hardware Scoring)**
    - Implementação em `js/utils/deviceUtils.js`.
    - Handshake inicial enviando m├®tricas de CPU, RAM e Bateria no `nick_sync`.
- **✅ Fase 1.2: Hard Limit de Conexões (Mobile Shield)**
    - Aplicação de `MAX_CONNECTIONS = 6` em Light Nodes.
    - **Lógica de Evicção Inteligente**: Se um Supernode tenta entrar e a vaga está cheia, o celular desconecta de um nó comum para priorizar a âncora.
    - **Malha Esparsa (Emergência)**: Fallback habilitado para permitir que Light Nodes conectem-se entre si se não houver Supernodes por perto.
- **✅ Fase 1.3: Protocolo Gossip & Deduplicação**
    - Cache de 500 IDs de mensagens no `NetworkService.js` (`seenMessages`).
    - Propagação de mensagens com controle de saltos (TTL=10) para evitar "storms" de broadcast.

### ONDA 2: Topologia Gossip & Densidade [EM ANDAMENTO]
*Objetivo: Suportar 50-100 peers mantendo um Lobby Único eficiente antes da fragmentação física.*

- **🚧 Fase 2.1: Monitoramento de Densidade (Vigilância do Lobby)**
    - Implementar `_evaluateNetworkDensity` para medir a saturação.
    - **Threshold de Splitting**: 25-30 peers ativos ou 10 Supernodes.
- **🚧 Fase 2.2: Persistência por Quorum (Checkpoint P2P)**
    - Implementar `QuorumACK`: O dado local só é considerado "Safe" após confirmação de recebimento por 3 Supernodes distintos.
- **🚧 Fase 2.3: Checkpoint Inteligente Cloud**
    - Sincronia com Supabase acionada dinamicamente pelo volume de deltas Merkle pendentes.

### ONDA 3: Sharding Fractal Orgânico (Escala Dinâmica)
*Objetivo: Fragmentação e fusão automática de salas baseado na pressão de rede.*

- **🚧 Fase 3.1: Orquestrador de Splitting (Decisão Local)**
    - **Hash Distribution**: Nós decidem qual sub-sala (`shard-N`) ingressar via `hash(peerId) % totalShards`.
    - **Regra de Veto**: Splitting proibido se `supernodeCount === 0`. Priorizar Consistência (Lobby Único) via Gossip.
    - **Merging Autônomo**: Retorno imediato ao Lobby Pai se:
        1. A densidade do shard cair abaixo de 3 peers.
        2. **Perda de Âncora**: O shard perder todos os seus Supernodes (Bridges).
- **🚧 Fase 3.2: Gerenciamento de Pontes (Bridge Election)**
    - Eleição determinística dos dois Supernodes com maior uptime para agirem como Bridges entre salas.
    - **Bypass Signaling**: Usar canais de dados P2P já abertos para sinalizar a criação de novos shards, reduzindo carga nos relays Nostr.

### ONDA 4: Autossuficiência Fractal (Resiliência Extrema)
*Objetivo: Transformar a malha P2P na fonte da verdade, com nuvem como fallback distante.*

- **🚧 Fase 4.1: Persistência Elástica (Dynamic Cooldown)**
    - Aumento do intervalo de escrita Cloud conforme a saúde da rede P2P aumenta.
- **🚧 Fase 4.2: Auto-Healing de Estado Merkle**
    - **Merkle Fetcher**: Novos nós baixam apenas os CIDs faltantes (Deltas) dos vizinhos em vez do snapshot completo, economizando 90% de banda no join.

---

## 🛠️ 3. Especificação de Engenharia & Mecânicas Core

### Mobile Shield & Evicção
Quando o limite de conexões é atingido no Tier 1:
1. Recebe `nick_sync` de novo peer.
2. Se `remote.isSupernode === true`, busca no `peersMap` um nó que não seja Supernode.
3. Executa `peer.conn.close()` e aceita o novo Supernode.

### Protocolo Gossip (Deduplicação)
```javascript
_isMessageNew(data) {
    if (seenMessages.has(data.id)) return false;
    seenMessages.add(data.id);
    if (seenMessages.size > GOSSIP_CACHE_MAX_SIZE) {
        // Remove o ID mais antigo (FIFO)
        const first = seenMessages.values().next().value;
        seenMessages.delete(first);
    }
    return true;
}
```

---

## 🧪 4. Plano de Verificação (Stress Testing)

1. **Protocolo de Handshake**: Verificar se o objeto de hardware é trocado corretamente entre PC e Celular.
2. **Teste de Overflow**: Conectar 10 abas de PC em 1aba de Celular. Verificar se o celular trava em 6 conexões e se nos logs aparece a evicção de Tiers inferiores.
3. **Salto de Mensagem**: Cenário `A <-> B <-> C`. Desconectar A de C. Enviar proposta de A e validar se chega em C via B usando o `GossipForwarder`.

---

## ⚠️ 5. Matriz de Riscos & Mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **Isolamento de Shard** | Alto | Implementação de `Bridge Redundancy` (mínimo 2 pontes por shard) e fallback Cloud imediato. |
| **Bateria Mobile** | Crítico | Hard limit de 6 conexões e suspensão de rede via `visibilityState === 'hidden'`. |
| **Desequilíbrio de Carga** | Médio | Uso de Consistent Hashing para evitar que um shard fique superlotado enquanto outro está vazio. |

---

## 📅 6. Histórico de Sessão e Status Global
- **Fase Atual**: Iniciando Onda 2 (Densidade Dinâmica).
- **Branch**: `feat/p2p-sharding-v3-clean`
- **Próximo Milestone**: Desenvolver o mecanismo de monitoramento de densidade do Lobby no `NetworkService.js`.
