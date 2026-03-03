---
description: Sincronização e Comparação Inicial da Sessão (Evitar Conflitos)
---

# Fluxo de Inicialização de Sessão (Protocolo de Sincronia)

Este workflow deve ser acionado **Obrigatoriamente** no início de cada nova sessão de desenvolvimento.

## Passo 0: Revisão de Regras de Branching
Leia obrigatoriamente as instruções do workflow `/git_flow` (usando ferramenta de ler arquivo no `.agent/workflows/git_flow.md`) para garantir que você está ciente das regras de criação de branch para a nova sessão.

## Passo 1: Captura de Estado Remoto
// turbo
1. Execute `git fetch origin` para atualizar as referências remotas sem alterar o código local.

## Passo 2: Comparação Local vs Remoto
// turbo
2. Execute `git status -uno` para verificar se a branch atual está à frente, atrás ou divergiu da `origin`.
3. Execute `git diff HEAD..origin/$(git branch --show-current) --stat` para listar arquivos diferentes.

## Passo 3: Avaliação de Divergência
- **Cenário A: Iguais**: "O código local está em sincronia com o GitHub. Podemos prosseguir."
- **Cenário B: Local Atrás**: "O GitHub tem alterações que você não tem localmente. Deseja fazer `git pull`?"
- **Cenário C: Local à Frente**: "Você tem commits locais não enviados. Deseja fazer `git push` antes de começar?"
- **Cenário D: Divergentes (CONFLITO)**: Se houver mudanças conflitantes ou se as bases forem muito distintas, **PARE** e acione o workflow `/divergent_merge_resolution`.

## Passo 4: Confirmação do Usuário
Ao final da análise, apresente o status ao usuário e aguarde a confirmação de como deseja proceder.
