# 🎉 Novidades da Agenda Residência

---
## v20260313 (Batch Import & PPI Consistency)
- **IDs Determinísticos de Perfis:** Resolvemos o problema de duplicação de cotas (PPI, PCD, etc) em redes P2P. Agora, perfis são mapeados com IDs estáveis baseados no certame, garantindo que múltiplos peers não gerem registros conflitantes para a mesma cota.
- **Correção no Fluxo de Importação:** Corrigido um erro de referência (`btnRebindInst`) que impedia a visualização da aba de rascunhos após o processamento da IA no Importador em Lote.
- **Idempotência de Dados:** O motor de votação agora valida vínculos de instituição e programas de forma mais rigorosa antes de permitir o avanço para a etapa de validação.
- **PWA Full-Offline:** Atualizamos o Service Worker para incluir todos os novos módulos de importação e processamento de IA, garantindo suporte completo mesmo sem conexão.


