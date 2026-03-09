# Plano de Implementação: Sincronização de Delta P2P

Este plano detalha a transição de um modelo de "Full Push" para um modelo de "Delta Negotiation" para preservar banda e aumentar a escala da rede, utilizando os recursos nativos do Merkle DAG do Fireproof e o transporte eficiente do Trystero.

## 1. Mudanças no Protocolo Trystero (`NetworkService.js`)
Atualmente usamos `fp-get-block` para solicitar a totalidade dos blocos de uma raiz. Vamos evoluir para uma negociação baseada em deltas:

- **Ações**:
  - `fp-announce`: Broadcast da raiz local atual e heads.
  - `fp-request-delta`: Solicitação direta `{ from: string|null, to: string }`.
- **Fluxo**:
  1. Peer A (atualizado) anuncia sua raiz `to`.
  2. Peer B (desatualizado) verifica se não possui a raiz `to`.
  3. Peer B envia `fp-request-delta(from: localRoot, to: to)` diretamente para Peer A.
  4. Peer A calcula o delta entre `from` e `to` e envia o arquivo CAR resultante.

## 2. Source Tracking & Selection
Para permitir que o peer escolha sua fonte, o `NetworkService` manterá um mapa temporário:
- **Mapa**: `rootPeers: { [rootCID]: Set<peerId> }`
- **Lógica**:
  1. Ao receber um `fp-announce`, associa o `peerId` àquela raiz.
  2. Se múltiplas fontes possuírem a mesma raiz, prioriza peers com melhor histórico de latência ou sorteia para distribuir carga.

## 3. Gossip Propagation (Replicação em Cascata)
Para garantir que a raiz se espalhe sem sobrecarregar o autor original:
1. **Confirmação de Import**: Assim que o `FireproofService` termina de aplicar um delta via `applyHead`.
2. **Re-anúncio seletivo**: Se a nova raiz for diferente da anterior, o peer dispara um novo `fp-announce`.
3. **Efeito Malha**: Isso permite que novos pares sincronizem a partir de vizinhos que já completaram o download.

## 4. State Convergence
A estrutura de CRDT do Fireproof garante que:
1. **Multi-Head Support**: Os anúncios podem conter múltiplos heads se houver forks momentâneos.
2. **Deterministic Merge**: `db.connect(remoteHeads)` resolve conflitos automaticamente assim que o transporte delta entrega os blocos faltantes.

## 5. Lógica de Caminhada no Grafo (Delta Calculation)
Operação nativa no `blockstore` para identificar blocos órfãos no receptor.

### Algoritmo `getDeltaBlocks(targetRoot, stopAtRoots[])`
1. **Fila de Busca (BFS)**: Inicia com o `targetRoot`.
2. **Set de Exclusão**: Popula inicialmente com `stopAtRoots` (ex: a raiz local de quem solicitou).
3. **Iteração**:
   - Enquanto houver CIDs na fila:
     - Se o CID já estiver no Set de Exclusão, ignora.
     - Busca o bloco binário no `blockstore`.
     - Extrai links (CIDs filhos) do bloco e adiciona à fila.
     - Marca o CID atual no Set de Exclusão e emite o bloco para o `CarWriter`.
4. **Resiliência**: Se um bloco intermediário faltar, interrompe e solicita via fallback.

## 6. Workflow Técnico
1. **Modificar `FireproofService.js`**:
   - Implementar `getDeltaBlocks(fromRoot, toRoot)` usando a API de blocos interna.
   - Atualizar `onBlockRequested` para processar o parâmetro `from`.
   - Robustecer `importFromCAR` para lidar com imports parciais que não trocam a raiz principal imediatamente.
2. **Modificar `NetworkService.js`**:
   - Adicionar as novas ações Trystero.
   - Implementar o `requestDelta(remoteRoot, localRoot, peerId)`.
   - Integrar o tracking de `rootPeers` para evitar solicitações redundantes.

## 7. Verificação
- **Métrica de Banda**: Comparar bytes transferidos entre um "Full Export" e um "Delta Export" após a edição de um único documento.
- **Cenário de Escala**: Testar com 3 abas abertas: Aba 1 edita, Aba 2 apanha o delta de 1, Aba 3 apanha o delta de 2 (Gossip).
- **Integridade**: Garantir que as consultas (`db.query`) funcionem imediatamente após o `applyHead` do delta.
