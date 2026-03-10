---
title: "Implementação de Salas Dinâmicas (P2P Sharding) para Escalabilidade de Light Nodes"
status: "pending"
priority: "high"
labels: ["redes", "p2p", "arquitetura", "performance"]
author: "#"
date: "2026-03-10"
---

# Feature: Salas Dinâmicas / P2P Sharding

## 1. Descrição do Problema
O modelo atual do aplicativo utiliza a arquitetura P2P **Full Mesh** via protocolo WebRTC do Trystero. Embora seja excelente para pequenas salas, esse modelo impõe que cada nó se conecte a todos os outros presentes na rede (Complexidade $O(N^2)$).
Para um cenário projetado com 200 **Light Nodes** (dispositivos móveis sem supernodes):
- A rede entraria em colapso pois navegadores móveis não suportam ~199 conexões diretas via WebRTC simultaneamente ("WebRTC Connection Limit / Thermal Throttling").
- Causaria sobrecarga intensa nos Trackers Nostr e Torrent ("Broadcast storms" de Hello e Deltas de Fireproof).
- Ocorrerá a chamada "Amnésia na Nuvem" já que o salvamento no Supabase pelo `NetworkService` depende estar 100% isolado (e num grupo de 200 pessoas, isso quase nunca é atingido ao mesmo tempo).

## 2. A Solução Proposta: P2P Sharding (Protocolo Estilo GossipSub)
A solução é transicionar de uma sala única para múltiplas sub-salas dinâmicas conforme a carga, mantendo os dados sendo trafegados por peers "Pontes" (*Bridges*).

### 2.1. O Algoritmo Base
1. **Canal Principal (Lobby):** Todo peer ao se inicializar, entra no *Lobby*.
2. **Avaliação de Saturamento:** O aplicativo verifica a quantidade de peers diretos. Caso $X > 15$ conexões ativas na sala, o gatilho de *Sharding* é disparado.
3. **Migração:** O peer pergunta à rede: "Alguém quer formar a sub-sala X?" e metade dos interessados se muda para uma nova `SubRoom-ID_Aleatorio`.
4. **Resfriamento:** Se o número total de participantes de uma SubRoom cair para valores mínimos (ex: $X < 5$), o grupo decide voltar ao Lobby.

### 2.2. A Manutenção do Estado (O Problema do Mensageiro)
Para evitar o *Network Split* (cenário onde a Sub-Sala 1 vota, mas o Lobby nunca fica sabendo), devemos manter **Nós Bridges (Ponte)**:
- Durante a divisão de salas, pelo menos 1 a 2 celulares por grupo atuarão como Pontes.
- Os *Nós Ponte* estarão presentes no *Lobby* E na sub-sala correspondente simultaneamente.
- Como o `FireproofService` baseia as atualizações em CIDs (Content Identifiers), quando o *Nó Ponte* ouve uma alteração no Lobby, ele a envia para a sub-sala, e vice-versa. Dados duplicados serão ignorados pela arquitetura agnóstica do formato CAR/Fireproof. 

## 3. Requisitos para a Implementação

### 3.1. Mudanças no `NetworkService.js`
- Introduzir limites lógicos de salas (ex: `MAX_PEER_PER_ROOM = 15`).
- Lógica de auto-particionamento (quando gerar o ID da sub-sala e convidar via sinalização P2P).
- Criar a flag de *NodeBridge* (para o node que deverá manter 2 instâncias do objeto Trystero para fazer a ponte).

### 3.2. Sincronização Inteligente no Fireproof
- Validar se escutar múltiplos Trystero Adapters simultaneamente é custoso e se o Fireproof consegue reconciliar blocos CID passados de um Trystero Adapter 1 (*Lobby*) para Trystero Adapter 2 (*SubRoom*).
- Prevenir *Echo loops* (O Bridge envia a msg para a sub-sala, e a sub-sala ecoa de volta para ele e ele envia novamente ao lobby).

### 3.3. Mitigação do Backup na Nuvem (Amnésia)
- Se a rede estiver puramente com Light Nodes nas sub-salas, precisaremos eleger aleatoriamente um *Promotor* em caso de longa duração, de forma a garantir que de $T$ em $T$ minutos, pelo menos uma cópia via Supabase ocorra independentemente do grau de isolamento do indivíduo.

## 4. Próxima Ação Requerida
Pesquisar a limitação de manter 2 'Rooms' do Trystero num celular sem causar *overhead* no `ServiceWorker` e se o padrão de Gossip proposto se assemelha a uma Árvore Hierárquica, modelando em pequeno teste (POC).

---
**Status:** Aguardando início de POC (Prova de Conceito).
