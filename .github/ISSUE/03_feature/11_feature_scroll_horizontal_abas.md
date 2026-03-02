# 11 - 💡 Sugestão de Melhoria - UX das Abas no Mobile

**Labels:** `enhancement`, `ui`, `mobile`

## Qual a sua sugestão?
Na página de Votações (que possui muitas abas), a tela não deveria ser rolada horizontalmente por completo. A rolagem horizontal (overflow-x) deveria ser restrita apenas ao contêiner que agrupa os nomes/botões das abas, mantendo o conteúdo principal estável.

## Por que isso seria útil?
Ao ser obrigado a rolar a página inteira no eixo X, o usuário perde muito da usabilidade de layout no mobile e pode quebrar a estabilidade de outros componentes. Restringir o scroll apenas ao elemento de navegação superior (.tabs) é uma prática comum que resolve isso.
