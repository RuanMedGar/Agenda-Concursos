# 25 - 📝 UX: Renomear "Marcos" para "Etapas" no Cronograma

**Labels:** `ux`, `consistency`, `quick-win`

## Qual a motivação?
Para manter a consistência terminológica com editais de residência médica, o termo "Etapa" é mais adequado do que "Marco" para descrever os eventos de um certame (Inscrições, Prova Objetiva, Resultado Final).

## Requisitos
1. **Refatoração de Texto**: Substituir todas as ocorrências visíveis de "Marco" ou "Marcos" por "Etapa" ou "Etapas".
2. **Componentes Afetados**:
   - `CertamesPage.js` (tabelas e detalhes).
   - `AgendaPage.js`.
   - Modais de criação/edição.
3. **Interno (Opcional)**: Avaliar se vale a pena renomear campos no DB (pode requerer migração, então priorizar a UI primeiro).
