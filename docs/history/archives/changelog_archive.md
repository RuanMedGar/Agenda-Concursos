# Changelog Archive
Histórico de versões anteriores a 27/02/2026.

---

### [2026-02-27 18:45] - Hotfix: Conteúdo Parcial (Navegação)
- **Navegação de Tabela:** Corrigido bug onde cliques em linhas da tabela de certames redirecionavam para a página errada.
- **Compartilhamento:** Corrigida a URL gerada pelo botão de compartilhamento.

---

### [Adicionado]
- **Feature 21 (Nome Descritivo Backup):** A formatação do download do JSON de backup agora inclui o nome do usuário, a data e a hora atual.

### [Alterado]
- **Migração de Issues:** Todas as documentações de tarefas e features em `.github/ISSUE/` foram convertidas de YAML para Markdown.

---
## [2026-02-25 14:10] - Expansão de Documentação e Diretrizes de Engenharia
- **Guia da IA:** Integração global de princípios de Clean Code e MDC.
- **Documentação do App:** Reestruturação profunda (Diagrama Mermaid).
- **Milestones:** Expansão das metas.
- **Detalhamento Core:** Documentos de `Router` e `EtapaTree`.

---
## [2026-02-24 00:20] - Upgrade da Interface de Apoio (PIX)
- **PIX Avançada:** QR Code dinâmico + Copia e Cola com feedback visual.

---
## [2026-02-24 00:05] - Padronização Global e Refinamento de Menus Kebab
- **Menus Kebab:** Correção de visibilidade e funcionalidade (z-index).
- **Design Minimalista:** Emojis apenas.
- **Consistência:** Refatoração de Certames, Instituicoes e Programas.
- **Regra de Consistência:** Formalizada no guia_da_ia.md.

---
## [2026-02-23 10:10] - Consolidação Fireproof e Remoção IndexedDB
- **Remoção:** IndexedDB legado (`ResidenciaDB.js`) excluído.
- **Correção IDs:** Resolvido bug de sincronização entre `id` e `_id`.
- **CBOR Fix:** Datas em ISOString para compatibilidade.
- **UX:** Foco preservado nos filtros durante digitação.
- **Rede:** Dashboard integrado e contador de peers.

---
## [2026-02-23 09:35] - Refatoração de UI e Regras de Governança
- **Tabelas:** Instituições convertidas de cards para tabela.
- **Forms:** Padronização de labels (asterisco para obrigatórios).
- **Limites:** Justificativa limitada a 140 chars.

---
## [2026-02-23 09:25] - Justificativa Obrigatória em Propostas
- **Obrigatoriedade:** Campo justificativa agora é obrigatório (mín 5 chars).
- **Autocomplete:** Dropdown inteligente para Instituições.

---
## [2026-02-23 08:55] - Correção de Bugs de Persistência e UI
- **Fix IDs:** DAOs garantem integridade do ID pós-merge.
- **Cascata:** Deleção de etapas limpa subetapas.

---
## [2026-02-22 16:18] - Deploy no Netlify
- **Netlify:** App publicado em agendaresidencia.netlify.app.

---
## [2026-02-22 15:57] - Correção do NetworkService P2P
- **P2P:** Reescrita estável via Trystero unpkg.

---
## [2026-02-22 15:42] - Documentação de IAs
- **Mapeamento:** Criação de `guia_da_ia.md`, `changelog.md` e `documentacao_do_app.md`.
