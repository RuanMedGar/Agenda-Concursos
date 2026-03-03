# 27 - 🗳️ Feature: Reedição de Propostas Incompletas (Reiniciar Votação)

**Labels:** `feature`, `voting`, `ux`

## Qual a motivação desta funcionalidade?
Às vezes uma proposta de votação é enviada faltando informações. Em vez de simplesmente descartar, queremos permitir que o autor (ou o sistema) edite a proposta incompleta para adicionar dados e reiniciar o ciclo de votação.

## Regras de Negócio
1. **Adição Apenas**: Permitir adicionar novos dados à proposta.
2. **Proibição de Exclusão**: Não é permitido excluir dados já propostos para evitar manipulação de votos anteriores.
3. **Reinício**: Ao editar, o status da votação volta para `pendente` e os votos anteriores são zerados (ou marcados como obsoletos) para uma nova rodada de quórum.

## Requisitos Técnicos
1. **Validação de Autor**: Verificar se quem edita tem permissão.
2. **Histórico**: Armazenar que a votação foi reiniciada.
3. **UI de Edição**: Reutilizar formulários de criação com os dados atuais populados.
