# Task: Implementação do Adaptador Nativo Fireproof-Supabase (v0.24)

- [x] Fase de Infraestrutura (Handshake)
    - [x] Criar `supabase/functions/fireproof-s3-sign/index.ts`
    - [x] Deploy bem-sucedido via Dashboard
    - [x] Orientar deploy e URLs assinadas
- [x] Fase de Refatoração do Service (Hybrid Sync)
    - [x] Monitoramento de `peerCount` e gatilho de isolamento (já existente)
    - [x] Migrar `recoverFromCloud` para `connect.s3`
    - [x] Integrar `connect.s3` no gatilho de rede frágil do `NetworkService.js`
    - [x] Adaptar Trystero para troca de heads (Ledger model)
    - [x] Remover sistema de backup manual (CAR blobs)
- [x] Fase de UI e Feedback
    - [x] Atualizar status do Radar de Conexão (`cloud` timeline indicando sincronismo nativo)
- [/] Verificação e Testes
    - [ ] Testar persistência automática
    - [ ] Testar recuperação de dados em novo dispositivo [ ]
