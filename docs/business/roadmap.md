# 🗺️ Roadmap de Lançamento (Sincronizado)

Este documento centraliza as tarefas pendentes, o progresso arquitetural e a visão de longo prazo para o projeto **Agenda Residência**.

---

## 🚀 1. Backlog de Execução (Alpha)

### 🔴 1.1. PRIORIDADE 0 (Crítico & Segurança)
Lógica de sobrevivência da rede e proteção de dados.
- [ ] **06. Mitigação de Comportamentos Maliciosos (Pendências)** 🛡️ - [*Planejamento*](../planning/active/06a-security-backlog.md)
- [ ] **21. Resumos Técnicos de Infra** 📄 - [*Planejamento*](../planning/backlog/research/21_resumos_tecnicos_infra.md)

### 🟠 1.2. PRIORIDADE 1 (Alta - Arquitetura & Core)
Refatoração estrutural para escalabilidade.
- [ ] **08. Refatoração dos Services Core** 🏗️ - **EM CURSO** (~60%)
    - [ ] **08a. IdentityService (UI Decoupling)** - [*Planejamento*](../planning/active/08a-identity-refactoring.md)
    - [ ] **08b. FireproofService (CAR/Adapters)** - [*Planejamento*](../planning/active/08b-fireproof-refactoring.md)
    - [ ] **08c. Injeção de Dependências & Classes** - [*Planejamento*](../planning/active/08c-dependency-injection.md)
    - [ ] **08d. Orquestrador de Retentativas e Logs** - [*Planejamento*](../planning/active/08d-p2p-orchestrator.md)
- [ ] **09. Delay na Transição para Nuvem** 🛡️ - [*Planejamento*](../planning/active/09-cloud-delay.md)
- [ ] **11. Categorização Inteligente de Vagas** 🏷️ - [*Planejamento*](../planning/active/11-vacancy-categorization.md)
- [ ] **12. Skeleton Loaders (UX de Carregamento)** 🦴 - [*Planejamento*](../planning/active/12_skeleton_loaders.md)
- [ ] **07. Certames Populares e Seguidores** 🌟 - [*Feature*](../planning/backlog/07-popular-certames.md)

### 🟡 1.3. PRIORIDADE 2 (Média - UX & Engajamento)
Melhorias na interação do usuário.
- [ ] **13. Notificações Push PWA** 🔔 - [*Planejamento*](../planning/backlog/13-push-notifications.md)
- [ ] **28. Notificações de Participação** 💬 - [*Planejamento*](../planning/backlog/28-participation-notifications.md)

### 🔵 1.4. PRIORIDADE 3 (Baixa & POCs)
Explorações técnicas e evoluções secundárias.
- [ ] **20. POC: Atualização Offline P2P** 🔄 - [*Planejamento*](../planning/backlog/20-p2p-update-poc.md)
- [ ] **18. Backup Independente Offline (CAR Files)** 💾 - [*Planejamento*](../planning/backlog/research/18_backup_independente_offline.md)
- [ ] **19. POC: MLD Datalog (Queries Avançadas)** 📊 - [*Planejamento*](../planning/backlog/research/19_poc_mld_datalog.md)

---

## 💡 2. Visão de Evolução (Long Prazo)

Metas estratégicas para tornar o ecossistema robusto.
- **Governança P2P**: Implementar sistema de reputação e quórum variável.
- **Auditoria Visual**: Dashboards para inspeção de histórico de propostas.
- **Sincronia Permanente (UCAN)**: Exploração de permissões determinísticas fora da nuvem central.
- **Gamification (Rewards)**: Incentivos para contribuidores de bases de dados.

---

## 💤 3. Someday / Maybe (Pausados)
- [ ] **02. PDF de Cronograma via Blob** (Adiado em favor da UI Web).
- [ ] **04. Identidade por Chaves Criptográficas** (Pausado até estabilização do IdentityService).
- [ ] **27. Reinício de Proposta na Edição**.

[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../architecture/index.md) | [🔥 Fireproof](../architecture/fireproof-db.md) | [🧲 Trystero](../architecture/p2p-network.md) | [🤖 Guia da IA](../development/ai-guidelines.md)
