# 14 - ✨ Onboarding Interativo (Guia de Boas-Vindas)

**Labels:** `enhancement`, `ux`, `onboarding`

## Qual a motivação desta funcionalidade?
O Agenda Residência utiliza conceitos inovadores (P2P, Votação Descentralizada, Fireproof) que podem ser complexos para o usuário comum. Um guia interativo na primeira visita ajuda a "explicar sem cansar", garantindo que o usuário entenda o valor da soberania dos dados e da colaboração.
{comentário do usuário: poderia até usar aquelas ilustrações open source que todo site usa. talvez tenha aqui: https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://github.com/yurimutti/recursos-frontend&ved=2ahUKEwiFirzX-4KTAxX2FbkGHbNwNZwQFnoECB0QAQ&usg=AOvVaw1ssnPkRuwFicnz9riNMROq}
## Requisitos Técnicos
1. **Engine de Tour**: Implementar um sistema simples de "Overlay Tutorial" (pode ser customizado ou via lib leve como Shepherd.js ou Intro.js).
2. **Passos Iniciais**:
    - **Identidade**: Explicar que o nome é apenas visual e o UUID é a chave real.
    - **Rede P2P**: Explicar o ícone de status e como os peers trocam dados.
    - **Votação**: Mostrar como sugerir uma alteração de data/etapa em um edital.
3. **Persistência**: Gravar no `localStorage` que o usuário já viu o guia para não o incomodar novamente, mas permitir reiniciar via página "Sobre".
4. **Tooltips Contextuais**: Adicionar ícones de ajuda `(?)` em termos técnicos.
