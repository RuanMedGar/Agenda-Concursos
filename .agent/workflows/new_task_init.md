---
description: Inicialização de Nova Tarefa Corrente (Migration to Current Task)
---

Este workflow deve ser invocado sempre que o usuário declarar uma nova "Current Task" baseada em um arquivo de planejamento existente na pasta `docs/planning/`.

### 🚀 Passos de Execução

1. **Identificação**: Determine o arquivo `.md` alvo (ex: `09-cloud-delay.md`).
2. **Branching**:
   - Crie uma nova branch git baseada na `main`.
   - Nome: `feat/<slug-da-tarefa>` ou `fix/<slug-da-tarefa>`.
3. **Migração de Arquivo**:
   - Mova o arquivo de planejamento para `docs/planning/active/current-task/`.
   - // turbo: `mv docs/planning/active/<arquivo>.md docs/planning/active/current-task/`
4. **Atualização da Documentação Nativa**:
   - **`task.md`**: Extraia o checklist do arquivo original e resete o estado (todos `[ ]`).
   - **`implementation_plan.md`**: Popule com o objetivo, descrição e notas técnicas do arquivo original. Marque `request_feedback = true`.
   - **`testing_plan.md`**: Resete para refletir os novos critérios de aceite.
   - **`walkthrough.md`**: Limpe o conteúdo anterior, mantendo apenas a estrutura básica de cabeçalhos.
5. **Persistência**:
   - Realize um commit inicial com a mensagem: `docs: inicializar tarefa <nome-da-tarefa>`.
6. **Notificação**: Informe ao usuário que a branch foi criada e o ambiente de documentação está pronto para o `implementation_plan`.

### ⚠️ Regras Importantes
- **NUNCA** apague o arquivo original, apenas mova-o para `current-task`.
- **NUNCA** sobrescreva o `current-task` sem antes garantir que o trabalho anterior foi commitado e enviado para a `main`.