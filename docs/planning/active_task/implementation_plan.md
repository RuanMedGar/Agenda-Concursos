# Implementation Plan - Bloqueio de Conclusão Antecipada

O usuário não deve ser capaz de concluir uma etapa antes que ela tenha iniciado. Isso garante a integridade dos dados e reflete a realidade do progresso do usuário.

## Mudanças Propostas

### 1. `js/pages/AgendaPage.js`

- **Novo Método**: `_etapaJaIniciou(etapa)`
  - Lógica: Comparar `new Date()` com `etapa.dataHoraUnica` ou `etapa.dataInicio`.
  - Se ambas forem nulas, assume-se que iniciou.
  - Se for apenas data (sem hora), considera o início às 00:00 do dia local.

- **Renderização (`renderAgendaItem`)**:
  - Adicionar atributo `disabled` e classe CSS visual (opcional) ao botão `btn-check-etapa` se `!_etapaJaIniciou(etapa)`.
  - Melhorar o `title` do botão para explicar por que está desabilitado.

- **Eventos (`bindEvents`)**:
  - No handler de `.btn-check-etapa`, adicionar um guard clause:
    ```javascript
    if (!this._etapaJaIniciou(etapa)) {
        Toast.error('Esta etapa ainda não iniciou e não pode ser concluída.');
        return;
    }
    ```

## Verificação

1.  **Cenário Futuro**: Uma etapa com `dataInicio` amanhã deve exibir o botão "Concluir" desabilitado.
2.  **Cenário Presente (Data)**: Uma etapa com `dataInicio` hoje deve permitir a conclusão.
3.  **Cenário Presente (Hora)**: Uma etapa com `dataHoraUnica` hoje, mas em horário futuro, deve estar bloqueada até o horário chegar.
4.  **Cenário Passado**: Etapas passadas devem permitir a conclusão (caso o usuário tenha esquecido de marcar).

## Riscos

- **Timezones**: O uso de `new Date()` e `toLocaleDateString` deve ser consistente com o restante do app.
- **UX**: O usuário pode ficar confuso se o botão apenas sumir ou desabilitar sem explicação. O `title` (tooltip) e o Toast ajudam.
