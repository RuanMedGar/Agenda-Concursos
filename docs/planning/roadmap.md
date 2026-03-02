# 🗺️ Roadmap de Lançamento (Alpha)

Este documento centraliza as tarefas pendentes para a versão **Alpha** da Agenda Residência, ordenadas por criticidade e vinculadas aos seus respectivos arquivos de issue, organizados por pastas.

---

## 🚀 1. Backlog Alpha (Prioridade por Arquivo)

### 🔴 1.1. CRÍTICO (Estabilidade e Segurança Fundamental)
- [ ] **1. Mitigação de Maliciosos** 
  - *Arquivo:* `docs/planning/issues/01_critico/03_mitigacao_maliciosos.md`
  - *Foco:* Implementar limites de payload e "Ban Local" para peers que inundem a rede ou enviem dados inválidos.
- [ ] **2. Autorização de Sincronia P2P** 
  - *Arquivo:* `docs/planning/issues/01_critico/05_autorizacao_sincronia_p2p.md`
  - *Foco:* Adicionar diálogo de "Aceitar Conexão" ao parear dispositivos para evitar sequestro de dados.

### 🟠 1.2. ALTA (Escalabilidade e UX Central)
- [ ] **3. Resiliência Híbrida (Supabase)** 
  - *Arquivo:* `docs/planning/issues/02_alta/06_resiliencia_hibrida_supabase.md`
  - *Foco:* Backup global opcional para garantir que dados não se percam caso todos os peers sumam.
- [ ] **4. Virtualização de Listas (Performance)** 
  - *Arquivo:* `docs/planning/issues/02_alta/07_virtualizacao_listas_performance.md`
  - *Foco:* Otimizar o render da página de Certames para suportar centenas de itens sem queda de FPS.
- [ ] **5. UI Cards Mobile** 
  - *Arquivo:* `docs/planning/issues/02_alta/08_ui_cards_mobile.md`
  - *Foco:* Substituir tabelas densas por visualização em Cards em telas pequenas em todas as páginas.
- [ ] **6. Ordenação Inteligente de Votos** 
  - *Arquivo:* `docs/planning/issues/02_alta/09_ordenacao_votos_prioridade.md`
  - *Foco:* Priorizar na fila o que tem mais seguidores ou o que está mais próximo de expirar.
- [ ] **7. Skeleton Loaders Globais** 
  - *Arquivo:* `docs/planning/issues/02_alta/10_skeleton_loaders_globais.md`
  - *Foco:* Substituir textos "Carregando..." por componentes de Skeleton (shimmer) reais para evitar "pulos" de layout (CLS).

### 🟡 1.3. MÉDIA (Engajamento e PWA)
- [ ] **8. PWA Install Prompt** 
  - *Arquivo:* `docs/planning/issues/03_media/11_pwa_install_prompt.md`
  - *Foco:* Prompt customizado de instalação dentro do app para melhorar conversão.
- [ ] **9. PWA Start URL Optimization** 
  - *Arquivo:* `docs/planning/issues/03_media/12_pwa_start_url_optimization.md`
  - *Foco:* Garantir que o app abra sempre na Agenda principal.
- [ ] **10. Onboarding Interativo** 
  - *Arquivo:* `docs/planning/issues/03_media/13_onboarding_interativo.md`
  - *Foco:* Guia rápido para novos usuários entenderem o conceito P2P e consenso.
- [ ] **11. Aba "Minhas Votações"** 
  - *Arquivo:* `docs/planning/issues/03_media/14_aba_minhas_votacoes.md`
  - *Foco:* Visão centralizada de todas as propostas feitas pelo próprio usuário.
- [ ] **12. Certames Populares** 
  - *Arquivo:* `docs/planning/issues/03_media/15_certames_populares_indicador.md`
  - *Foco:* Indicador visual de tendências baseado no número de seguidores na rede.

### ⚪ 1.5. BACKLOG GERAL (Outras Features e Melhorias)
- [ ] **13. Votação Visual Dinâmico**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/09_feature_votacao_visual_dinamico.md`
- [ ] **14. Backup Fireproof (Local Path)**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/06_feature_backup_fireproof_no_supabase.md`
- [ ] **15. Identidade Multi-device (Sync Context)**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/07_feature_multi_device.md`
- [ ] **16. POC: M-LD (Multi-writer Local-first)**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/23_feature_poc_m_ld.md`
- [ ] **17. POC: Atualização Offline P2P**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/26_feature_poc_atualizacao_offline_p2p.md`
- [ ] **18. Identidade Visual (Novos Ícones/Logo)**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/37_feature_atualizar_icones_logo.md`
- [ ] **19. Manual de Uso (Documentação)**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/22_docs_manual_de_uso.md`
- [ ] **20. Research Summaries**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/12_issue_research_summaries.md`
- [ ] **21. Derivações do Projeto**
  - *Arquivo:* `docs/planning/issues/05_backlog_geral/25_issue_derivacoes_do_projeto.md`
- [ ] **22. Identidade por Chaves Criptográficas** 
  - *Arquivo:* `docs/planning/issues/01_critico/02_identidade_chaves_cripto.md`
  - *Foco:* Migrar de UUID simples para Par de Chaves (Web Crypto API). Assinar digitalmente cada voto.
- [ ] **23. Suporte a Dark Mode (Modo Escuro)**
  - *Foco:* Implementar tema escuro nativo via variáveis semânticas e toggle na sidebar.
- [ ] **24. Modularização do style.css**
  - *Foco:* Decompor arquivo crítico (>2300 linhas) em CSS modular (base, components, pages).
- [ ] **25. [BUG] Espaços no Hash de URL**
  - *Foco:* Corrigir links de compartilhamento em `CertamesPage.js` removendo espaços extras no fragmento URL.

---

## ✅ 2. Concluído (Histórico Recente)

- [x] **4. Acessibilidade Mobile (FABs)** (`docs/planning/issues/01_critico/04_accessibility_fabs.md`)
- [x] **[BUG] Datas em Eventos Únicos** (`docs/planning/issues/06_concluidas/01_bugfix_datas_eventos_unicos.md`)
- [x] **[BUG] Remoção de Scroll Simulado** (`docs/planning/issues/06_concluidas/02_bugfix_remover_simulacao_scroll.md`)
- [x] **[BUG] Sidebar Blur Persistente** (`docs/planning/issues/06_concluidas/03_bugfix_sidebar_blur_persistente.md`)
- [x] **[UX] Sincronia via QR Code Nativo** (`docs/planning/issues/06_concluidas/12_feature_ux_sincronia_qr.md`)
- [x] **[DOC] Versão e Changelog na About** (`docs/planning/issues/06_concluidas/17_feature_versao_e_changelog_na_about.md`)
- [x] **[v1.5.0] Consolidação Visual e Identidade Dinâmica** (Sidebar, Perfil Profissional).


---

## 🧭 3. Visão e Milestones Estratégicos (Lista de Tarefas)
*Itens derivados da visão estratégica convertidos em metas operacionais.*

- [ ] **Painel de Auditoria Visual:** Interface dedicada para auditar o histórico de votações de uma entidade.
- [ ] **Suporte a Mídia P2P:** Anexar imagens simples (editais) via fragmentação de dados P2P.
- [ ] **Notificações Push Progressivas:** Sistema baseado no Service Worker para alertas de prazos.
- [ ] **Criptografia de Propostas em Trânsito:** Proteção de payloads pela rede WebRTC.
- [ ] **Modo Offline Resiliente:** Enfileiramento e propagação automática de propostas offline.
- [ ] **Micro-interações de Feedback:** Animações e feedback tátil para confirmar ações da rede.

---
*Última Atualização: 2026-03-02 20:07*
