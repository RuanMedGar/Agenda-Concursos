# 08a - 🏗️ Refatoração: IdentityService (Desacoplamento de UI)

**Labels:** `refactoring`, `architecture`, `identity`
**Status:** ⏳ PENDENTE
**Prioridade:** Alta

## 📝 Descrição
O `IdentityService.js` atualmente viola o princípio de responsabilidade única (SoC) ao gerenciar a lógica de pareamento P2P e, simultaneamente, abrir modais e manipular o DOM. Isso impede testes unitários e acopla a lógica de identidade à interface Web.

## 🎯 Objetivos
- [ ] Remover as importações de `modal.js` e `QRCode`.
- [ ] Converter o fluxo de pareamento para um sistema baseado em eventos (`CustomEvent` ou EventEmitter).
- [ ] Criar uma camada de interface (ex: `IdentityUIHandler.js`) que escuta os eventos do serviço e exibe os modais correspondentes.
- [ ] Isolar a geração de QR Code em um utilitário ou componente de UI.

## ✅ Critérios de Aceite
- O arquivo `IdentityService.js` não deve conter referências a `document`, `window.modal` ou elementos de style/HTML.
- O serviço deve ser testável como lógica pura (Headless).
- O pareamento deve continuar funcionando de forma transparente para o usuário final.
