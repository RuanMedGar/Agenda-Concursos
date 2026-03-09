# Re-refatoração: Substituição de QRCodeJS por Biblioteca Moderna

**Status:** 📅 Planejado  
**Prioridade:** 🟢 BAIXA  
**Arquivo Relacionado:** `js/pages/PerfilPage.js`

---

## 1. Descrição do Problema
O sistema utiliza a biblioteca `qrcodejs` (v1.0.0) carregada via CDN `cdnjs`. Esta biblioteca é antiga, não recebe atualizações há anos e possui uma API baseada em manipulação direta de DOM que dificulta a integração com fluxos assíncronos modernos.

## 2. Objetivos
- [ ] Substituir o carregamento dinâmico de `https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js` por uma solução ESM moderna (ex: `https://esm.sh/qrcode`).
- [ ] Refatorar a geração do QR Code no `PerfilPage.js` para usar Promises ou retornar um `DataURL/Canvas` diretamente.
- [ ] Centralizar a lógica de geração de QR Code em um utilitário reutilizável em vez de injetar scripts no DOM.

## 3. Impactos Conhecidos
- Melhoria na performance de carregamento da página de Perfil.
- Código mais limpo e padronizado com o restante dos módulos ESM da aplicação.
