# 🎉 Novidades da Agenda Residência

---
## v20260321 (Visual & UX Refinements)
- Universalização de Filtros: Sistema de filtragem e busca padronizado para Certames, Instituições e Programas.
- Filtros Minimizáveis: Agora é possível recolher os filtros para ganhar espaço em tela.
- Consistência Semântica: Substituição do termo "Banca" por "Instituição".
- Melhorias em Placeholders: Avisos de "não encontrado" mais claros em buscas vazias.
- Layout Desktop Otimizado: Correção de scroll horizontal na página de Importação em Lote.
- Filtragem de Favoritos: Filtro de certames usando ícone de estrela para favoritos.
- Estabilidade P2P: Refinamentos no NetworkService para melhores conexões.

---
## v20260315 (Arquitetura Modular & Cleanup)
- Reorganização Estrutural: Componentes divididos em /ui e /features para melhor manutenção.
- Arquitetura CSS: Sistema modular segmentado em 5 camadas (Base, Layout, etc).
- Identidade Visual: Uso da paleta Azure Professional e tipografia Atkinson Hyperlegible.
- Limpeza Global: Remoção de arquivos de conflito e migração da infraestrutura Supabase.
- Core Cleanup: Refatoração no main.js e controladores usando PageUtils.

---
## v20260313 (Batch Import & PPI Consistency)
- IDs de Perfis: Resolvemos problemas de duplicação em redes P2P usando IDs estáveis.
- Correção na Importação: Corrigido erro de referência em rascunhos no Importador em Lote.
- Idempotência de Dados: Validação mais rigorosa de vínculos de instituição e programas.
