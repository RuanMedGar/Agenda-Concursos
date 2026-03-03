# 09 - 🗳️ Feature: Ordenação Inteligente de Votacões

**Labels:** `enhancement`, `ux`, `p2p`

## Qual a motivação desta funcionalidade?
Atualmente, as votações pendentes são mostradas em uma lista simples. Para um usuário que segue apenas alguns certames, pode ser difícil encontrar os votos que realmente importam para ele em meio a centenas de propostas de outros certames.

## Requisitos Técnicos
- [x] ~~**Prioridade por Seguidores (Resolvido nas Abas)**: Certames que o usuário marcou como seguidos saíram do pool e ganharam a aba própria em outra feature.~~
- [x] ~~**Prioridade por Tipo:** Aplicar a regra onde "Edição" é a mais prioritária, seguida de "Criação", com "Deleção" (mais sensível, demanda mais consenso prolongado) por último na ordenação visual para propostas de um mesmo ciclo/aba.~~
- [x] ~~**Prioridade por Tempo (Desempate):** Para itens do mesmo tipo operadcional, as votações mais próximas de expirar continuam subindo para o topo (cronômetro pressionando decisão).~~
- [x] ~~**Filtro de Visualização:** O alternador antigo foi totalmente removido, o usuário agora viaja entre "Todos os Votos" (Aba Comunidade) e "Seguidos" por abas fixas.~~

## Passos para Implementação
- [x] ~~Alterar o `VotacoesPage.js` para incluir a lógica final de `sort()` baseada em Operação > Expiração.~~
