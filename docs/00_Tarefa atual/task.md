# Tarefa: Reintrodução de Tombstones e Auditoria de Estados Terminais

## 🎯 Objetivo
Reintroduzir o sistema de Tombstones (Soft Delete) no `FireproofService` para garantir que exclusões sejam propagadas corretamente entre peers P2P e evitar falhas de integridade ("Not found: CID") durante a inicialização do app.

## 🛠️ Problema Atual
Atualmente, o `del(id)` do Fireproof remove o bloco nativamente. Se um peer de uma sessão anterior (ex: celular em standby por 24h) acordar, ele pode tentar acessar um CID que já foi expurgado, causando erros fatais que travam a UI.

## 📋 Checklist de Execução
- [x] Definir o Plano de Implementação Técnico (`implementation_plan.md`).
- [x] Implementar `softDelete` no `FireproofService` (subsistuir `db.del` por `db.put(tombstone)`).
- [x] Filtrar tombstones nos métodos `get()` e `query()`.
- [x] Implementar Garbage Collection (GC) com TTL ajustável para limpeza física periódica.
- [x] Ajustar `VotacoesDAO.limparAntigas()` para lidar com os novos tombstones.
- [ ] Validar resiliência P2P com nodes entrando em tempos distintos.

## Status 
- [x] **Plano de implementação aprovado e codificado.**
- [ ] **Aguardando validação dos testes.**
