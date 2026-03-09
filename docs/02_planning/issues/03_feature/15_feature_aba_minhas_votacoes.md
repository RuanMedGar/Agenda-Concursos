# 15 - 🗳️ Feature: Aba "Minhas Votações"

**Labels:** `enhancement`, `ux`

## Motivação
Usuários que propõem muitas mudanças (Certames, Instituições) precisam acompanhar o status de suas próprias propostas sem ter que procurá-las na lista geral.

## Requisitos
1. Criar uma Tab (aba) específica na página de Votações chamada "Minhas Propostas".
2. **Exibição Condicional**: Esta aba só deve aparecer no menu superior se o usuário tiver pelo menos 1 proposta ativa (pendente ou recém-concluída).
3. Listar as propostas filtrando pelo `usuarioId` do autor (armazenado no doc da votação).

## Arquivos Afetados
- `js/pages/VotacoesPage.js`
- `js/db/daos/VotacoesDAO.js`
