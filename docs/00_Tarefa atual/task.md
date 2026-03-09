# Tarefa: Implementação de Delta Sync P2P (Eficiência de Banda)

## 🎯 Objetivo
Substituir o envio total de blocos (Full Sync) por uma negociação de deltas seletiva entre pares específicos usando Trystero e o grafo de Merkle do Fireproof.

## 🛠️ Problema Atual
Atualmente, o `FireproofService` envia todos os blocos do banco de dados local sempre que um peer solicita sincronia, confiando na inteligência de descarte do receptor. Isso causa consumo excessivo de banda conforme o banco de dados cresce.

## 🚀 Solução Proposta
Implementar uma negociação em três etapas:
1. **RequestDelta**: O par desatualizado solicita a diferença entre sua raiz local e a raiz anunciada.
2. **DAG Traversal**: O par atualizado percorre o Merkle DAG para identificar os blocos únicos do delta.
3. **Targeted Delivery**: Envio de um arquivo CAR minimalista via canal privado Trystero.

## 📋 Critérios de Aceite
- [ ] Remoção de `yield* blockstore.entries()` (envio total).
- [ ] Implementação de algoritmo de busca em profundidade (DFS) no Merkle DAG para achar o delta.
- [ ] Uso de mensagens diretas (`peerId` específico) no Trystero para a negociação.
- [ ] Implementação de **Gossip Propagation**: Peers atualizados re-anunciam a raiz para a malha.
- [ ] Implementação de **Source Selection**: Peer escolhe deliberadamente de quem baixar o delta.
- [ ] Verificação de que apenas os blocos novos são transferidos.
