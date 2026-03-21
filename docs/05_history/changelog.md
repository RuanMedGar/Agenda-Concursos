# 🎉 Novidades da Agenda Residência
 
 ---
## v20260321 (Visual & UX Refinements)
- **Universalização de Filtros**: Sistema de filtragem e busca padronizado para `Certames`, `Instituições` e `Programas`, garantindo navegação fluida entre páginas de busca.
- **Filtros Minimizáveis**: Introduzida a capacidade de recolher o container de filtros para priorizar o conteúdo principal em telas menores ou após a seleção.
- **Consistência Semântica**: Migração global do termo "Banca" para "Instituição", alinhando a interface com a terminologia oficial dos processos seletivos.
- **Melhorias em Placeholders**: Buscas sem resultados no `SearchableSelect` agora exibem mensagens de erro e sugestões mais claras (ex: "Instituição não encontrada").
- **Layout Desktop Otimizado**: Ajuste na página de `Importação em Lote` para remover scrolls horizontais indesejados no desktop.
- **Filtragem de Favoritos (Status)**: Filtro de certames agora inclui ícone de estrela para isolar rapidamente certames seguidos/favoritados.
- **Estabilidade P2P**: Refinamentos no `NetworkService` para melhor rastreabilidade de conexões e identificação de usuários ativos.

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

