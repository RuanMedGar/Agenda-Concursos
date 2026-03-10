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

### 2.1. O Algoritmo Base & Dimensionamento (Light Nodes)
Para garantir a estabilidade em dispositivos móveis (limite de sockets e dissipação térmica), os parâmetros ideais são:

1. **MAX_PEERS_PER_ROOM = 12 (Gatilho de Sharding):**
   - Um celular suporta bem ~11 conexões diretas. Quando um nó é eleito **Bridge**, ele manterá conexões em duas salas (Lobby + Sub), totalizando no máximo 22 conexões WebRTC, o que é o limite seguro para navegadores móveis (Safari iOS / Chrome Android).
2. **MIGRATE_SIZE = 6 (Tamanho da Cisão):**
   - Ao atingir o limite (13º peer entra), metade do grupo (6) migra para a nova `SubRoom`. Isso deixa o Lobby com fôlego (7 pessoas) e a nova sala com espaço para crescer localmente.
3. **BRIDGE_REDUNDANCY = 2 (Resiliência de Movimento):**
   - Como Light Nodes entram em "background" frequentemente, deve haver sempre **dois** nós ponte simultâneos. Se a "Ponte A" desconectar, a "Ponte B" mantém o fluxo de dados Merkle-DAG entre salas até que um novo voluntário assuma o posto de A.
4. **ROOM_DISSOLVE_THRESHOLD = 3 (Gatilho de Dissolução):**
   - Se uma sub-sala cair para 3 membros ou menos, ela é considerada ineficiente. Os membros realizam o "Desacampamento" e retornam o foco exclusivo para o *Lobby* principal.

### 2.2. A Manutenção do Estado (O Problema do Mensageiro)
Para evitar o *Network Split* (cenário onde a Sub-Sala 1 vota, mas o Lobby nunca fica sabendo), devemos manter **Nós Bridges (Ponte)**:
- Os *Nós Ponte* estarão presentes no *Lobby* E na sub-sala correspondente simultaneamente.
- O `FireproofService` concilia as atualizações via CIDs. O *Nó Ponte* atua como um repetidor: o que ele ouve no Lobby, ele anuncia na Sub-Sala, e vice-versa. 

## 3. Requisitos para a Implementação

### 3.1. Mudanças no `NetworkService.js`
- Implementar as constantes de dimensionamento mencionadas acima.
- Lógica de auto-particionamento: eleição de quem migra e quem fica (baseada em `selfId` ou ordem de entrada).
- Gerenciamento de múltiplas instâncias de `room` Trystero para o papel de *NodeBridge*.


### 3.2. Sincronização Inteligente no Fireproof
- Validar se escutar múltiplos Trystero Adapters simultaneamente é custoso e se o Fireproof consegue reconciliar blocos CID passados de um Trystero Adapter 1 (*Lobby*) para Trystero Adapter 2 (*SubRoom*).
- Prevenir *Echo loops* (O Bridge envia a msg para a sub-sala, e a sub-sala ecoa de volta para ele e ele envia novamente ao lobby).

### 3.3. Mitigação do Backup na Nuvem (Amnésia)
- Se a rede estiver puramente com Light Nodes nas sub-salas, precisaremos eleger aleatoriamente um *Promotor* em caso de longa duração. Para preservar recursos, o Promotor deve preferencialmente **estar conectado ao WiFi e à bateria (em carregamento)**. Isso garante que uma vez a cada hora, pelo menos uma cópia via Supabase ocorra independentemente do grau de isolamento do indivíduo.

## 4. Próxima Ação Requerida
Pesquisar a limitação de manter 2 'Rooms' do Trystero num celular sem causar *overhead* no `ServiceWorker` e se o padrão de Gossip proposto se assemelha a uma Árvore Hierárquica, modelando em pequeno teste (POC).

---
**Status:** Aguardando início de POC (Prova de Conceito).
