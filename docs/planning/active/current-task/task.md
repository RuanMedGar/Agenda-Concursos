# Task Checklist: Delay na Transição para Modo Nuvem

- [x] Implementar o **Grace Period** (carência de 30-60s) no `NetworkService.js`
- [x] Criar estado intermediário "Tentando Reconectar P2P" na UI
- [x] Refatorar contador de isolamento para suportar Grace Period elástico
- [x] Implementar UI de "Modo Resiliência" com contagem regressiva no ConnectionModal
- [x] Sincronizar atrasos entre lógica de rede e cronômetro visual
- [x] Garantir que reconexão P2P aborte a transição para nuvem
- [x] Otimizar resiliência para dispositivos móveis (Session Continuation)
- [x] Padronizar constantes e remover magic numbers
