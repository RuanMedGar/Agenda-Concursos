# 03 - 🐞 Bugfix: Blur persistente na Sidebar

**Labels:** `bug`, `ui`, `ux`

## Descrição do Problema
Em alguns momentos, ao fechar a Sidebar (especialmente no Mobile), a camada de desfoque (blur) ou o overlay de fundo continua visível sobre o conteúdo principal, impossibilitando a interação com o app mesmo que o menu tenha sumido.

## Requisitos de Correção
1. Revisar o método `toggleSidebar` no `main.js`.
2. Garantir que as classes `no-scroll` e `active` do overlay sejam removidas sincronizadamente.
3. Verificar se há conflitos entre os eventos de `touch` (swipe) e cliques no botão de fechar.

## Arquivos Afetados
- `js/main.js`
- `style.css` (verificar transições de overlay)
