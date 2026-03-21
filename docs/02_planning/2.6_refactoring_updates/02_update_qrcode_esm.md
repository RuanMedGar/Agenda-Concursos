# Re-refatoração: Substituição de QRCodeJS por Biblioteca Moderna

**Status:** ✅ CONCLUÍDO (2026-03-21)
**Prioridade:** 🟢 BAIXA  
**Arquivo Relacionado:** `js/pages/PerfilPage.js`, `js/utils/qrUtils.js`

---

## 1. Descrição do Problema
O sistema utilizava anteriormente a biblioteca `qrcodejs` (v1.0.0) carregada via CDN. Esta biblioteca era antiga e baseada em manipulação direta de DOM.

## 2. Objetivos Alcançados
- [x] Substituir o carregamento dinâmico por uma solução ESM moderna via Import Map (`https://esm.sh/qrcode@1.5.4`).
- [x] Criar utilitário centralizado `js/utils/qrUtils.js` para padronizar a geração de QR Codes.
- [x] Refatorar `PerfilPage.js` para usar o novo utilitário com suporte a Promises.
- [x] Limpeza de importações não utilizadas em `IdentityService.js`.

## 3. Impactos
- Redução de scripts legados no DOM.
- Padronização visual dos QR Codes com as cores da marca (`#2258a9`).
- Código 100% modular e assíncrono.
