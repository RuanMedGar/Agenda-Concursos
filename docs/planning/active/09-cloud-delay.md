# 09 - 🛡️ Resiliência: Delay na Transição para Modo Nuvem

**Labels:** `stability`, `p2p`, `cloud`, `resilience`
**Status:** ⏳ PENDENTE
**Prioridade:** Alta

## 📝 Descrição do Problema
Atualmente, o sistema ativa o "Modo Nuvem" (Supabase/Backup) imediatamente após o número de pares P2P cair para zero. Como conexões WebRTC são voláteis e podem oscilar (flickering), essa transição imediata causa um uso desnecessário da infraestrutura centralizada e pode gerar confusão na UI com mudanças constantes de estado.

## 🎯 Objetivos
- [ ] Implementar um **Grace Period** (período de carência) de 30 a 60 segundos antes de considerar o nó como "Isolado".
- [ ] Criar um estado intermediário "Tentando Reconectar P2P" antes de acionar o `recoverFromCloud`.
- [ ] Garantir que, se um par P2P for encontrado durante o Grace Period, o cronômetro de nuvem seja cancelado.
- [ ] Otimizar o consumo de API/Dados ao evitar downloads de snapshots da nuvem em quedas de rede momentâneas.

## ✅ Critérios de Aceite
- O app não deve alternar para "Modo Nuvem" se a desconexão P2P durar menos de 30 segundos.
- A UI do modal de conexão deve exibir uma contagem regressiva visual para a ativação da nuvem.
- O log técnico deve registrar "Suspensão de isolamento: Par detectado durante Grace Period" quando houver reconexão rápida.

## 📌 Notas Técnicas
Alterar a lógica no `NetworkService.updatePeerCountUI` e possivelmente introduzir um `isolationTimer` no `network-state.js`.
