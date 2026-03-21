# 🗺️ Roadmap e Visão de Evolução (Alpha & Além)

Este documento centraliza o planejamento estratégico, as tarefas pendentes para a versão **Alpha** e a visão de longo prazo para o ecossistema do **Agenda Residência**.

---

## 🚀 1. Backlog Alpha (Prioridades Imediatas)

Estas são as issues críticas para estabilizar a base do sistema antes do lançamento público.

### 🔴 1.1. CRÍTICO (Segurança e Core)
- [ ] **04. Identidade por Chaves Criptográficas** 🔐 - [*Issue 04*](issues/01_rapido_e_critico/04_chaves_cripto_identidade.md)
- [x] **01. Refatoração Fireproof v0.24 (Sincronismo S3)** 🏗️ - (Concluído em 2026-03-04)
- [ ] **05. Sistema Imune P2P (Validação e Consenso)** 🛡️ - [*Issue 05*](issues/01_rapido_e_critico/05_sistema_imune_p2p.md)
- [ ] **06. Mitigação de Comportamentos Maliciosos** 🛡️ - [*Issue 06*](issues/01_rapido_e_critico/06_mitigacao_maliciosos.md)

### 🟠 1.2. ALTA (Performance e Arquitetura)
- [x] **07. Refatoração Utils e Limpeza do Main** 🧹 - (Concluído em 2026-03-15)
- [x] **08. Desacoplamento de Services Core** 🏗️ - (Iniciado em 2026-03-21)
- [ ] **09. Unicidade de Instância (Web Locks)** 🆔 - (Feito em 2026-03-21)
- [ ] **10. Cadastro em Lote (Batch/IA)** 🦾 - [*Issue 10*](issues/02_alta/10_cadastro_lote_ia.md)

### 🟡 1.3. MÉDIA (UX e Engajamento)
- [ ] **13. Notificações Push para Certames** 🔔 - [*Issue 13*](issues/03_media/13_notificacoes_push_pwa.md)
- [ ] **14. Onboarding Interativo (Welcome Guide)** ✨ - [*Issue 14*](issues/03_media/14_onboarding_interativo.md)

---

## 💡 2. Milestones e Evoluções Planejadas (Visão)

Melhorias estratégicas que visam aprimorar a experiência, a segurança e a transparência do projeto a longo prazo.

### 2.1. Governança e Transparência
- **Refinamento do Algoritmo de Consenso**: Implementar um sistema de reputação baseado no histórico de contribuições, onde usuários veteranos tenham maior peso na validação.
- **Painel de Auditoria Visual**: Interface dedicada para auditar o histórico de votações (quem propôs, justificativas e votos por peer).
- **Micro-interações de Feedback**: Animações e feedback tátil (mobile) para confirmar ações da rede em tempo real.

### 2.2. Expansão de Dados e Conectividade
- **Suporte a Mídia**: Explorar anexo de imagens (editais) via armazenamento descentralizado ou fragmentação Trystero.
- **Notificações Push Progressivas**: Alertas via Service Worker para prazos e alterações em certames favoritados.
- **Modo Offline Resiliente**: Propagação automática de propostas enfileiradas assim que a rede for detectada.

### 2.3. Robustez de Segurança
- **Criptografia de Propostas**: Garantir que o conteúdo das propostas em trânsito seja acessível apenas por peers autenticados.
- **Detecção de Shards**: Melhorar a visibilidade de onde os dados estão residindo na malha P2P global.

---

## ✅ 3. Concluído Recentemente (Março 2026)
- [x] **Unicidade de Instância (Web Locks)**: Impede múltiplas conexões P2P do mesmo navegador.
- [x] **Refinamentos Visuais e UX**: Unificiação de filtros e melhorias de layout desktop.
- [x] **Migração Core v0.24.12**: Novo motor de sincronismo S3.
- [x] **SSOT Documentation**: Centralização de conhecimento técnico.
- [x] **Mitigação de Payload (500KB)**: Proteção P2P contra flood.

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
