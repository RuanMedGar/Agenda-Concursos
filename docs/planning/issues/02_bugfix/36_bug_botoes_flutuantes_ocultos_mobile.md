# 36 - 🐛 Bug: Botões Flutuantes Ocultos Abaixo da Tela Visível no Mobile

**Labels:** `bug`, `ui`, `mobile`

## Qual a motivação desta funcionalidade?
Foi reportado que os botões flutuantes (Floating Action Buttons - FABs) da aplicação, como o botão de adicionar (`+`) ou de status da rede, às vezes ficam posicionados abaixo da área visível (viewport) em dispositivos móveis. Esse comportamento prejudica o uso de ações rápidas porque os botões ficam sobrepostos pela própria barra de navegação do dispositivo ou fora da margem da janela do navegador.

## Possíveis Causas
1. **Viewport units (vh) incoerentes:** Celulares costumam recalcular o `100vh` considerando a barra de navegação/pesquisa.
2. **`bottom` e `padding-bottom` fixos:** O CSS na classe `.floating-btn` (ou container `.sidebar-actions`) pode estar muito rente ao fundo sem considerar o recuo das abas (Mobile Tab Bar) ou do conteúdo esticado.

## Requisitos Técnicos
1. **Auditoria de `position: fixed`**: Revisar `style.css` procurando referências a `.floating-actions`, `.sidebar-actions` e `.floating-btn`.
2. **Safe Area Insets**: Caso seja um PWA em tela cheia no iOS/Android, garantir que propriedades como `env(safe-area-inset-bottom)` sejam testadas ou adicionar um valor de `bottom` seguro maior (ex: `bottom: 2rem` para `bottom: 5rem` no mobile).
3. **Z-index e sobreposição**: Garantir que as novas posições desses botões não batam de frente com Cards e Tabelas.
4. **Resolução Cross-browser**: Testar se o botão não tampa informações essenciais ou fica embaixo das interfaces nativas do Safari / Chrome Android.
