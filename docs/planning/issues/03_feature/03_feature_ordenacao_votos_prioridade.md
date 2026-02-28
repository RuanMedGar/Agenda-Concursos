# 03 - 🗳️ Feature: Ordenação Inteligente de Votacões

**Labels:** `enhancement`, `ux`, `p2p`

## Qual a motivação desta funcionalidade?
Atualmente, as votações pendentes são mostradas em uma lista simples. Para um usuário que segue apenas alguns certames, pode ser difícil encontrar os votos que realmente importam para ele em meio a centenas de propostas de outros certames.

## Requisitos Técnicos
1. **Prioridade por Seguidores:** Colocar no topo as votações de certames que o usuário marcou como "seguido" (estrela).
2. **Prioridade por Tempo:** Votações próximas de expirar (quórum quase batido ou timer acabando) devem subir na lista.
3. **Prioridade por Tipo:** Votos de "Exclusão" (mais sensíveis) devem ter destaque visual ou de ordenação sobre "Criação".
4. **Filtro de Visualização:** Permitir que o usuário alterne entre "Todos os Votos" e "Votos de Certames Seguidos".

## Passos para Implementação
- Alterar o `VotacoesPage.js` para incluir a lógica de `sort()` baseada nos critérios acima.
- Integrar com o `StorageService.listarSeguidos()` para obter os IDs de interesse do usuário.
