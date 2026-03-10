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

### 3.4. O Papel do Supernode como Orquestrador
Embora o Sharding salve os Light Nodes, os Supernodes (PCs/Servidores) tornam-se os hubs da rede:
- **Master Bridge:** Por possuírem hardware superior, Supernodes atuam como pontes simultâneas para MÚLTIPLAS sub-salas, servindo como o centro da estrela na topologia adaptativa.
- **Promotor Perpétuo:** Supernodes assumem a tarefa de persistência no Supabase automaticamente (pois estão sempre no WiFi e carregando), desonerando os celulares de qualquer atividade de upload cloud.
- **Agregador de Dados:** O Supernode consolida os deltas Merkle-DAG de diferentes shards, limpando redundâncias antes de realizar o commit final.
- **Balanceamento de Carga:** O Supernode pode sinalizar para a rede quando uma sub-sala está saturada, coordenando a criação de novos shards de forma inteligente.

## 4. Próxima Ação Requerida (POC - Prova de Conceito)
Antes da implementação completa, é necessário validar os seguintes riscos técnicos em um cenário controlado:

### 4.1. Limites de Instância Trystero
- **Objetivo:** Validar se o Trystero permite manter `joinRoom('lobby')` e `joinRoom('sub-1')` simultaneamente em dispositivos móveis sem esgotar descritores de sockets ou sofrer abate pelo OS (iOS/Android).
- **Pesquisa:** Verificar se é possível compartilhar o mesmo *Signaling Provider* (Nostr) entre instâncias para reduzir conexões redundantes.

### 4.2. Overhead em Background & ServiceWorker
- **Objetivo:** Medir o impacto na bateria ao manter dois fluxos de "Heartbeats" (batimentos) ativos.
- **Desafio:** Garantir que o ServiceWorker não entre em suspensão profunda enquanto o nó atua como *Bridge* (Ponte), ou definir uma estratégia de "Ponte Sob Demanda".

### 4.3. Validação de Topologia: Hierarquia vs. Gossip
- **Objetivo:** Testar a propagação Merkle-DAG via saltos (Hops).
- **Cenário de Teste (3 Abas):**
  1. **Aba A (Lobby):** Representa o core da rede/Supernode.
  2. **Aba B (Bridge):** Conecta ao Lobby e abre a "Sub-sala 1".
  3. **Aba C (Light Node):** Conecta-se apenas à "Sub-sala 1" via Aba B.
- **Sucesso:** Se o `FireproofService` da Aba A reconciliar um voto gerado na Aba C (sem conexão direta entre elas), a arquitetura de Sharding é validada.

---
**Status:** Aguardando início de POC (Prova de Conceito).

{outra coisa... e se aa rede estiver saudável demais, com 200 supernodes?}
