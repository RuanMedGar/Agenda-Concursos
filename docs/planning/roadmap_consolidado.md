# 🗺️ Roadmap de Planejamento e Visão Estratégica

Este documento é o **Fonte de Única Verdade (SSoT)** para o planejamento, discussão de negócio e visão de futuro da **Agenda Residência**. Ele consolida as metas de curto prazo, milestones estratégicos e o log de discussões de arquitetura.

---

## 🧭 1. Visão e Milestones Estratégicos
A **Agenda Residência** visa ser a ferramenta definitiva, descentralizada e colaborativa para médicos em fase de especialização.

### 🛡️ Governança e Transparência
- **Algoritmo de Consenso 2.0:** Migrar do quórum simples para um sistema de reputação baseado em contribuições.
- **Painel de Auditoria Visual:** Interface para auditar quem propôs, justificou e como os pares votaram.
- **Quórum de Reputação:** Implementar pesos diferenciados para usuários veteranos e bem-avaliados.

### 🔄 Expansão da Sincronia de Dados
- **Resiliência Híbrida (Estudo):** Explorar Supabase ou soluções similares para persistência global opcional, mantendo o core P2P offline.
- **Mídia Descentralizada:** Suporte a anexos leve (editais/comunicados) via Blobs ou fragmentação P2P.
- **Notificações Push Progressivas:** Alertas via Service Worker para prazos de inscrição e alterações em certames favoritados.

### 🔒 Segurança e Robustez
- **Criptografia de Propostas:** Garantir que dados em trânsito P2P sejam acessíveis apenas por peers ativos e autenticados.
- **Modo Offline Resiliente:** Aprimorar o enfileiramento (queue) de propostas criadas sem internet para propagação automática.

---

## ✅ 2. Concluído (Recentemente)

- **[v1.5.0] Consolidação Visual e Identidade:**
  - Sidebar dinâmica (Nome/Emoji/Foto em tempo real).
  - Central de Sincronia unificada e profissional.
  - Auditoria de Cache v6.1 e PWA.
- **[HOTFIX] Navegação e UI:**
  - Correção de hashes com espaço em Certames.
  - Correção de datas em eventos únicos (EtapaTree).
  - Sincronia simplificada via QR Code nativo.
  - Identificação por nome nas propostas de votação.

---

## 🚀 3. Prioridades de Desenvolvimento

### 🔴 Alta Prioridade (Imediato)
- **[UI/UX] Polimento da Agenda Progressiva:** Melhorar transições de status da linha do tempo.
- **[PERFORMANCE] Virtualização de Listas:** Otimizar o render de Certames para bancos de dados grandes.
- **[SEC] Autorização de Sincronia:** Adicionar fluxo de confirmação (Accept/Decline) ao parear dois dispositivos.

### 🟡 Média Prioridade (Próximas Sessões)
- **[FEATURE] Certame Previsto vs Publicado:** Status visual para distinguir editais em fase de anúncio dos já publicados.
- **[UX] Certames Recentes:** Seção ou destaque para editais adicionados nos últimos 7 dias.
- **[FEATURE] Ordenação Dinâmica de Votos:** Ordenar por volume de seguidores, tempo restante ou urgência.

### 🟢 Baixa Prioridade / Backlog
- **[FEATURE] Data Retention Policy:** Limpeza automática de dados locais de votos expirados/rejeitados.
- **[FEATURE] Filtro de Prioridade Seguida:** Na aba de votação, mostrar primeiro o que afeta sua Agenda pessoal.
- **[UX] Feedback Tátil:** Micro-animações para confirmações de ações de rede (P2P).

---

## 💬 4. Discussão de Projeto e Incertezas
*Espaço para IAs documentarem dúvidas de negócio e Mantenedores aplicarem esclarecimentos.*

### 📂 Log de Debates:

#### [2026-03-01] - Arquitetura de Sincronia
- **Questão:** Decidimos remover o leitor de câmera interno e usar o nativo do celular para maior estabilidade.
- **Resolução:** Implementado via URL params (`?sync=CODE`).

#### [2026-02-27] - Transição MDC (Zettelkasten p/ Workflows)
- **Questão:** Como operacionalizar as regras de "Dois Chapéus" (Refact vs Code)?
- **Resolução:** Criado `.agent/workflows/` como motor de execução em vez de apenas documentação passiva.

---
*Última Atualização: 2026-03-01 03:15*
