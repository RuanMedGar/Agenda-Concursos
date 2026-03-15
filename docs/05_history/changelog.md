# 🎉 Novidades da Agenda Residência
 
 ---
## v20260315 (Arquitetura Modular & Cleanup)
- **Reorganização Estrutural (JS)**: Componentes agora divididos logicamente em `/ui` (átomos genéricos como Modal, Toast, Bulhas) e `/features` (órgãos de negócio como EtapaTree, Forms, Views), facilitando a manutenção e escala.
- **Arquitetura CSS de 5 Camadas**: Migramos do antigo `components.css` massivo para um sistema modular segmentado em `Base`, `Layout`, `Components`, `Features` e `Pages`.
- **Identidade Visual Profissional**: Unificação sob a paleta Azure Professional e adoção da tipografia Atkinson Hyperlegible para máxima acessibilidade.
- **Limpeza Global**: Remoção de arquivos de conflito (`.sync-conflict`) e migração da infraestrutura Supabase para uma branch dedicada (`edge-funcion`), mantendo o repositório principal limpo.
- **Core Cleanup**: Refatoração profunda no `main.js` e controladores de página para uso padronizado de `PageUtils`.

---
## v20260313 (Batch Import & PPI Consistency)
- **IDs Determinísticos de Perfis:** Resolvemos o problema de duplicação de cotas (PPI, PCD, etc) em redes P2P. Agora, perfis são mapeados com IDs estáveis baseados no certame, garantindo que múltiplos peers não gerem registros conflitantes para a mesma cota.
- **Correção no Fluxo de Importação:** Corrigido um erro de referência (`btnRebindInst`) que impedia a visualização da aba de rascunhos após o processamento da IA no Importador em Lote.
- **Idempotência de Dados:** O motor de votação agora valida vínculos de instituição e programas de forma mais rigorosa antes de permitir o avanço para a etapa de validação.

