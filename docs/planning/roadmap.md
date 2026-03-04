# 🗺️ Roadmap de Lançamento (Alpha)

Este documento centraliza as tarefas pendentes para a versão **Alpha** da Agenda Residência, agora com correspondência 1:1 com as issues.

---

## 🚀 1. Backlog Alpha (Prioridades)

### 🟢 1.1. RÁPIDO & FÁCIL (Quick Wins)
- [ ] **02. Impressão de Cronograma via Blob** 💡 - *Issue 02*

### 🔴 1.2. CRÍTICO (Segurança e Core)
- [ ] **04. Identidade por Chaves Criptográficas** 🔐 - *Issue 04*
- [ ] **05. Sistema Imune P2P (Validação e Consenso)** 🛡️ - *Issue 05*
- [ ] **06. Mitigação de Comportamentos Maliciosos** 🛡️ - *Issue 06*

### 🟠 1.3. ALTA (Performance e Arquitetura)
- [ ] **07. Refatoração Utils e Limpeza do Main** 🧹 - *Issue 07*
- [ ] **08. Virtualização de Tabelas Grandes** ⚡ - *Issue 08*
- [ ] **09. UI Cards Mobile (Tabelas)** 📱 - *Issue 09*
- [ ] **10. Cadastro em Lote (Batch/IA)** 🦾 - *Issue 10*
- [ ] **11. Categorização de Vagas (Especialidade)** 🏥 - *Issue 11*
- [ ] **12. Skeleton Loaders Globais** 🎨 - *Issue 12*
- [ ] **26. Redesign do Modal de Conexão (P2P)** 🌐 - *Issue 26*
- [ ] **27. Reedição e Reinício de Votações** 🗳️ - *Issue 27*

### 🟡 1.4. MÉDIA (UX e Engajamento)
- [ ] **13. Notificações Push para Certames** 🔔 - *Issue 13*
- [ ] **14. Onboarding Interativo (Welcome Guide)** ✨ - *Issue 14*
- [ ] **15. Popularidade e Seguidores de Certames** 💡 - *Issue 15*
- [ ] **28. Preferências de Notificação e Participação** ⚙️ - *Issue 28*

### ⚪ 1.5. BAIXA & BACKLOG (Futuro)
- [ ] **16. Sincronia Permanente (UCAN)** 🔄 - *Issue 16*
- [ ] **17. Manual de Uso (Central de Ajuda)** 📄 - *Issue 17*
- [ ] **18. Backup Independente Offline (.car)** 💾 - *Issue 18*
- [ ] **19. PoC com M-LD (Datalog)** 💡 - *Issue 19*
- [ ] **20. PoC Atualização Offline (P2P Update)** 💡 - *Issue 20*
- [ ] **21. Resumos Técnicos de Infraestrutura** 📚 - *Issue 21*
- [ ] **22. Derivações: Framework de Processos Seletivos** 📝 - *Issue 22*
- [ ] **29. Mensagens do Autor (Áudio/Vídeo)** 🎙️ - *Issue 29*
- [ ] **30. Gamificação e Recompensas P2P** 🏆 - *Issue 30*

---

## 📐 2. Diretrizes de Arquitetura (Clean Code)
*Para manter a manutenabilidade em ambiente distribuído.*

- **Tamanho de Arquivo**: Limite sugerido de **300 linhas**. Acima de 500 linhas requer refatoração imediata.
- **Responsabilidade Única (SRP)**: Cada módulo deve gerenciar uma única entidade ou lógica core.
- **Funções Curtas**: Média de **20 a 50 linhas** por função para legibilidade rápida.
- **Formatação**: Máximo de **120 caracteres** por linha (evitar scroll horizontal).

---

## ✅ 3. Concluído Recentemente
- [x] **03. Otimização Android Moderno e Manifest** 📱 - *Issue 03*
- [x] **23. Ajuste de Fontes: Página Sobre** 🎨 - *Issue 23*
- [x] **24. Modal de Changelog Auto-Update** 🔄 - *Issue 24*
- [x] **25. Renomear "Marcos" para "Etapas"** 📝 - *Issue 25*
- [x] **Redesign da UI de Votações** (Diff inteligente, feedback de quórum, modularização CSS, desfazimento)
- [x] **Exportação de Logs** (Botões para copiar e baixar logs do sistema em .txt)
- [x] **Estilização de Barras de Rolagem** (Customização global com suporte a Firefox e variáveis de tema)
- [x] **Auditoria de Expiração** (Validade de votações removidas)
- [x] **Mitigação de Payload (Size Limits)** (500KB cap implementado: NetworkService.js)
- [x] **Remoção de Scroll Simulado** (Foco em scroll nativo de sistema)
- [x] **Humanização de Propostas** (Autor, Emoji e Nome em Toasts)

---
*Última Atualização: 2026-03-03 13:10*

---
[« Voltar ao Índice Master](../README.md) | [🗺️ Roadmap](roadmap.md) | [🚀 Próxima Sessão](SESSION_NEXT.md) | [🌿 Git Branches](git_branches.md)
