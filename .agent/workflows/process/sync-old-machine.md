---
description: Sincronizar repositório em máquinas antigas descartando mudanças locais
---

Este workflow deve ser usado quando o usuário informar que está em uma "máquina antiga" ou solicitar uma atualização "limpa" (sem merge) do projeto.

1. Navegar até a raiz do repositório Git.
// turbo
2. Buscar as atualizações do servidor:
   `git fetch origin`
// turbo
3. Forçar a versão local a ser idêntica à do servidor (BRANCH: main):
   `git reset --hard origin/main`
// turbo
4. Limpar arquivos não rastreados (opcional, se solicitado):
   `git clean -fd`
