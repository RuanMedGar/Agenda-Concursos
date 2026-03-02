# 29 - 📱 UI: Visualização "Card-Like" para Tabelas no Mobile

**Labels:** `enhancement`, `ux`, `mobile`

## Qual a motivação desta funcionalidade?
Atualmente as tabelas do sistema (Instituições, Programas, Certames) exibem um scroll horizontal em telas menores (mobile). Embora funcional, não é a melhor experiência de usuário. Assim como foi feito com sucesso na lista de "Votações", precisamos converter as linhas das tabelas em uma visualização de "Cards" (cartões) quando o usuário estiver acessando via smartphone.

## Requisitos Técnicos
1. **Media Query CSS**: Utilizar `@media (max-width: 768px)` para aplicar as mudanças exclusivamente em telas mobile.
2. **Reestruturação Flexbox/Grid**: Mudar o `display: table-row` para um formato de card (`display: block` ou `flex`), colocando bordas ao redor de cada "linha" e espaçamento adequado.
3. **Data Labels**: Utilizar pseudo-elementos (`::before`) em conjunto com o atributo `data-label` nas tags `<td>` para exibir o nome da coluna caso necessário.
4. **Menus Kebab (Ações)**: Garantir que o botão de ações (⋮) fique posicionado no canto superior direito ou inferior direito de cada card.

## Páginas Afetadas
- `CertamesPage.js` (Especial atenção aos perfis e ofertas do edital)
- `ProgramasPage.js`
- `InstituicoesPage.js`
