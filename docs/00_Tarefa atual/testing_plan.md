# Plano de Testes: Tombstones e Resiliência P2P

## 1. Testar Soft Delete Local
- [ ] Criar novo registro (Instituição de Teste).
- [ ] Deletar via `FireproofService.del('id-teste')`.
- [ ] Verificar se `get('id-teste')` retorna `null` para a DAO.
- [ ] Inspecionar o IndexedDB (DevTools) e confirmar se o objeto possui `_tombstone: true` e `_d: timestamp`.

## 2. Testar Sincronização de Deleção
- [ ] Peer 1 deleta uma votação finalizada.
- [ ] Peer 2 entra na rede e recebe o Delta Sync.
- [ ] Verificar se o Peer 2 também remove a votação de sua lista local (confirmada a troca de `type: votacoes` para `type: tombstone`).

## 3. Testar Hard Delete (Garbage Collection)
- [ ] Alterar temporariamente o `TTL` (Time To Live) para 1 minuto (60000ms).
- [ ] Criar e deletar um documento.
- [ ] Esperar 1 minuto e recarregar a página (gatilhando `triggerAutoCleanup`).
- [ ] Verificar se o `db.del(id)` nativo foi chamado e o documento sumiu definitivamente do IndexedDB.

## 4. Testar Prevenção de "Zombie Records"
- [ ] Peer A (em standby por 24h) acorda e tenta sincronizar com Peer B que já deletou o registro X.
- [ ] Peer A deve receber o Tombstone para X e sumir com ele localmente, em vez de Peer B receber o dado antigo de A e re-inscrevê-lo.
