# 22 - 📄 Docs: Manual de Uso (Central de Ajuda)

**Labels:** `documentation`, `ux`

## Descrição da Documentação
Expandir o manual de uso para ser uma central de ajuda completa e educativa. O objetivo é explicar de forma simples "Por que o app é diferente?" e "Como contribuir?".

## Tópicos a Abranger
1. **O que é P2P?**: Explicar por que não há servidor e por que o app funciona "sozinho" no browser.
2. **Soberania do Usuário**: Como os dados (IndexedDB e Fireproof) residem no aparelho dele e como o backup (.car) garante que ele é dono do banco de dados.
3. **Fluxo de Sugestão**: Passo a passo de como propor uma correção em um edital/certame.
4. **Sistema de Votação**: O que significa o "consenso" e como as mudanças são aceitas pela comunidade.
5. **Sincronia entre Dispositivos**: Como usar o QR Code (estilo PairDrop) para levar seus favoritos e checklists para outro celular sem criar contas.
6. **FAQ**: Perguntas frequentes (Ex: "Onde meus dados ficam?", "O app é gratuito para sempre?", "E se eu limpar o cache?").

## Requisitos Técnicos
1. Escrever o conteúdo educativo em Markdown.
2. Criar uma página `/ajuda` ou `/manual` integrada ao roteamento (`Router.js`).
3. Adicionar link de fácil acesso na Sidebar e na tela "Sobre".
4. Integrar com a Issue #28 (Onboarding) para que o manual seja a "leitura complementar" do tour inicial.
