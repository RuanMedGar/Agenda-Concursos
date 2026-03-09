# 12 - 💡 Feature: Troca Dinâmica QR vs Leitor (Sincronia)

**Labels:** `enhancement`, `ux`, `networking`

## Motivação
No modal de sincronização, a interface deve ser inteligente o suficiente para alternar entre mostrar o QR Code de destino e o leitor de câmera. Se o usuário clica para "Ler QR", o QR atual deve sumir para dar lugar ao leitor de câmera, otimizando o espaço da tela.

## Requisitos
1. Adicionar lógica de `switch` visual no Modal de Sincronia.
2. Botão "Ler QR": oculta a imagem do QR Code e exibe o container do scanner.
3. Botão "Mostrar meu QR": volta à visualização do código original.

## Arquivos Afetados
- `js/main.js` (ou componente específico de modal se for extraído)
- `index.html` (estrutura do modal de status/sincronia)
