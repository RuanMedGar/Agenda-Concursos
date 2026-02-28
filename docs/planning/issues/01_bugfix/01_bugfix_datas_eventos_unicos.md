# 01 - 🐞 Bugfix: Datas não exibidas em Eventos Únicos

**Labels:** `bug`, `ux`, `critical`

## Descrição do Problema
Atualmente, dentro da página de detalhes de um Certame, as etapas classificadas como "Eventos Únicos" (ex: Prova Objetiva, Resultado Final) não estão exibindo suas respectivas datas para o usuário. Isso prejudica gravemente o acompanhamento do cronograma.

## Requisitos de Correção
1. Identificar no `CertamesPage.js` onde a renderização das etapas acontece.
2. Garantir que o campo `data` (ou `dataHora`) seja formatado e exibido claramente ao lado do título da etapa ou em uma coluna específica.
3. Validar se a formatação (utils/formatters.js) está sendo aplicada corretamente para eventos que possuem horários.

## Arquivos Afetados
- `js/pages/CertamesPage.js`
- `js/db/daos/CertamesDAO.js` (verificar se o dado está vindo no cursor)
