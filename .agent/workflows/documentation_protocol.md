---
description: Protocolo de Documentação de Tarefas Nativa (Markdown no Repositório)
---

Este workflow define que, neste projeto, o sistema de arquivos internos (Artifacts) da IA deve ser ignorado em favor de arquivos Markdown reais dentro do repositório para garantir persistência e transparência no Git.

### 📁 Estrutura de Arquivos
Sempre mantenha os seguintes arquivos na pasta `docs/planning/active_task/`:

1.  **`task.md`**: Checklist detalhado da tarefa atual.
2.  **`implementation_plan.md`**: Plano técnico detalhado (Arquitetura, Mudanças, Verificação).
3.  **`walkthrough.md`**: Relatório de conclusão com evidências das mudanças.

### 📝 Regras de Operação
- **NUNCA** use as ferramentas internas silenciosas de 'Artifacts' se puder escrever nestes arquivos.
- **Sempre** atualize o `task.md` marcando `[x]` ao concluir cada sub-item.
- **Notifique** o usuário via chat sempre que o `implementation_plan.md` estiver pronto para revisão.

### 🚀 Inicialização de Tarefa
1. Crie a pasta `.agent/workflows/active_task/` se não existir.
2. Gere o `implementation_plan.md` inicial.
3. Peça aprovação antes de iniciar a execução.
