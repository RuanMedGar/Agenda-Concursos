# 14/15 - 🗳️ Feature: Abas "Minhas Votações" e "Seguidos"

**Labels:** `enhancement`, `ux`

## Motivação
Usuários que propõem muitas mudanças (Certames, Instituições) precisam acompanhar o status de suas próprias propostas de forma rápida. Além disso, é importante centralizar as votações das quais o usuário já participou (em andamento) e o feedback recente de suas ações. Em paralelo, destacar propostas de certames que o usuário segue é vital para engajamento rápido.

## Requisitos
- [x] ~~**Nova Tab Principal (👑 Minhas Votações)**: Criar a aba "👑 Minhas Votações" e posicioná-la como a **primeira aba** na tela de Votações, substituindo o papel isolado da aba "Aguardando" (`votado`), já que ela vai englobar participações em andamento de qualquer forma.~~
- [x] ~~**Nova Tab Dinâmica (Seguidos)**: Remover o "filtro" (dropdown) de seguidos da UI atual e transformá-lo em uma aba dinâmica, que aparece como a segunda guia da tela quando o usuário possui certames favoritados.~~
- [x] ~~**Critérios de Inclusão em 'Minhas Votações'**: Uma votação entrará nesta aba se:~~
   ~~- Foi criada pelo usuário atual (`v.criadoPor === usuarioId`).~~
   ~~- OU o usuário participou da votação e ela está `pendente` (`v.votos.some(...)`).~~
- [x] ~~**Regra de Retenção (6 Horas)**:~~
   ~~- Votações `pendente` na categoria 'Minhas' aparecem normalmente.~~
   ~~- Votações já concluídas (`aprovada`, `rejeitada`) continuam visíveis nesta aba se tiverem sido atualizadas/finalizadas há no máximo **6 horas**.~~
- [x] ~~**Ordenação e Agrupamento Visual**:~~
   ~~- **Prioridade (Topo)**: Criadas pelo próprio usuário (também ordenadas por relevância e tempo restante).~~
   ~~- **Prioridade 2 (Base)**: Criadas por outros, das quais o usuário apenas participou (e está aguardando conclusão ou virou histórico de 6h).~~
   ~~- Inserir um divisor visual simples separando os dois grupos (ex: `— Participações em Andamento e Recentes —`).~~
- [x] ~~**Contagem Dinâmica**:~~
   ~~- Atualizar a lógica dos contadores nas *badges* das abas para respeitar os novos recortes (Minhas tem seu contador, Seguidos tem o seu `⚠️` de pendência prioritária).~~
- [x] ~~**Limpeza Visual**: Remover a aba "Expirada", pois o sistema resolve a expiração para aprovação/rejeição (maioria simples).~~

## Arquivos Afetados
- `js/pages/VotacoesPage.js`
