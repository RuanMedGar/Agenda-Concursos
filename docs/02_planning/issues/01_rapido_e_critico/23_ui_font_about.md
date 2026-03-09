# 23 - 🎨 UI: Ajuste de Tipografia na Página Sobre

**Labels:** `ui`, `bug`, `quick-win`

## Qual o problema?
Atualmente, as fontes na página "Sobre" (About) estão pequenas demais em comparação com o resto da aplicação, dificultando a leitura, especialmente em dispositivos móveis.

## Requisitos
1. **Ajuste de `font-size`**: Aumentar a base de texto para `1rem` ou `0.95rem`.
2. **Espaçamento**: Melhorar o `line-height` para facilitar a legibilidade.
3. **Consistência**: Garantir que o estilo herde as variáveis globais de `--text-color`.

## Onde mexer?
- `js/pages/AboutPage.js` (CSS inline ou classes aplicadas).
- Verificar se há estilos específicos em `css/pages.css`.
