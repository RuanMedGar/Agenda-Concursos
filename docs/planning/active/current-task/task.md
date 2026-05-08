# Task Checklist: Delay na Transição para Modo Nuvem

- [ ] Implementar o **Grace Period** (carência de 30-60s) no `NetworkService.js`
- [ ] Criar estado intermediário "Tentando Reconectar P2P" na UI
- [ ] Implementar cancelamento do `isolationTimer` ao encontrar novos pares
- [ ] Adicionar contagem regressiva visual no modal de conexão
- [ ] Registrar logs técnicos de suspensão de isolamento
- [ ] Validar comportamento em oscilações rápidas de rede
