# Testing Plan - Delay na Transição para Modo Nuvem

## Cenários de Teste

### 1. Oscilação Rápida (Sucesso)
- **Ação**: Reduzir peers para 0 e restaurar para 1+ em menos de 30 segundos.
- **Esperado**: O sistema não deve invocar a nuvem nem exibir erro de isolamento. Deve registrar log de "Suspensão de isolamento".

### 2. Isolamento Real (Fallback)
- **Ação**: Reduzir peers para 0 e aguardar > 60 segundos.
- **Esperado**: Após o grace period, o sistema deve ativar o modo nuvem e atualizar a UI para "Modo Nuvem".

### 3. Feedback Visual
- **Ação**: Abrir modal de conexão durante o grace period.
- **Esperado**: Exibir contagem regressiva ou aviso de reconexão iminente.
