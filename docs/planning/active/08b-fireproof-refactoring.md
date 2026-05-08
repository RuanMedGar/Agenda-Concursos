# 08b - 🏗️ Refatoração: FireproofService (Exportação CAR e Adapters)

**Labels:** `refactoring`, `architecture`, `database`
**Status:** 🚧 PARCIAL (Event-driven ready)
**Prioridade:** Média-Alta

## 📝 Descrição
O `FireproofService.js` acumula lógica de baixo nível para exportação de deltas Merkle (formato CAR) e polyfills de compatibilidade entre versões do Fireproof. Essas responsabilidades devem ser extraídas para manter o serviço focado em persistência de alto nível.

## 🎯 Objetivos
- [ ] Extrair a lógica de caminhada no grafo Merkle (`_findLinks`) e exportação CAR para um utilitário `CarUtils.js`.
- [ ] Implementar **Storage Adapters** para isolar as engines do Fireproof e Supabase, permitindo a troca de provedores sem afetar o serviço.
- [ ] Mover os polyfills de compatibilidade para um arquivo de inicialização ou wrapper especializado.
- [ ] Reduzir o acoplamento direto com o `NetworkService` (usar apenas eventos para sinalização).

## ✅ Critérios de Aceite
- Redução do tamanho do `FireproofService.js` em pelo menos 40%.
- Lógica binária (CAR) isolada em submódulo específico.
- Subsistema de Nuvem (Supabase) desacoplado via interface genérica de Storage.
