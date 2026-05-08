# 08d - 🛡️ Estabilidade: Orquestrador de Retentativas P2P e Logs

**Labels:** `stability`, `p2p`, `core`
**Status:** ⏳ PENDENTE
**Prioridade:** Média

## 📝 Descrição
A sincronização P2P é inerentemente instável devido à natureza volátil das conexões WebRTC e Torrent. Atualmente, falhas de sincronização (ex: timeout em delta sync) não possuem um mecanismo centralizado de recuperação e re-agendamento.

## 🎯 Objetivos
- [ ] Criar um `SyncOrchestrator` para gerenciar a fila de sincronizações pendentes.
- [ ] Implementar política de **Exponential Backoff** para retentativas de download de blocos CAR.
- [ ] Centralizar logs técnicos de rede em um buffer circular para facilitar o debug via UI ("Ver Logs do Sistema").
- [ ] Implementar detecção de "Sync Stalled" (sincronização travada) com reset automático da conexão.

## ✅ Critérios de Aceite
- Falhas temporárias de rede não interrompem permanentemente a sincronização do banco.
- O modal de "Estado da Conexão" exibe informações detalhadas sobre retentativas em curso.
- Logs técnicos acessíveis na UI refletem o estado do orquestrador.
