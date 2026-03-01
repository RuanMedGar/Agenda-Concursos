---
description: Fluxo de Trabalho em Branches e Aprovação
---

# Fluxo de Trabalho do Agente

Para garantir a integridade do código e o controle do usuário sobre as alterações, este agente DEVE seguir estas regras rigorosas ao realizar tarefas de codificação:

1. **Criação de Branch**: Toda nova funcionalidade, correção ou refatoração deve começar em uma branch separada (ex: `feature/nome-da-tarefa`).
   - Comando: `git checkout -b feature/nome-da-tarefa`

2. **Desenvolvimento e Commit**: As alterações devem ser feitas na branch de feature, com commits pequenos e descritivos.
   - Comando: `git add . && git commit -m "descrição das mudanças"`

3. **Validação**: O agente deve verificar se o código funciona conforme o esperado e não quebra outras partes do sistema.

4. **SOLICITAÇÃO DE APROVAÇÃO (CRÍTICO)**: Antes de realizar qualquer `merge` ou `push` para a branch `main`, o agente **DEVE obrigatoriamente** perguntar ao usuário se ele aprova as alterações.
   - O agente deve fornecer um resumo do que foi feito.

5. **Merge e Limpeza**: Somente após a aprovação explícita do usuário, o agente prossegue com o merge e a remoção da branch temporária.
   - Comando (após aprovação): `git checkout main && git merge feature/nome-da-tarefa && git push origin main && git branch -d feature/nome-da-tarefa`

**Importante**: Nunca assuma que o usuário quer um merge imediato para a branch estável (`main`).
