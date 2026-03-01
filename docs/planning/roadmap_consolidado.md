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

---

## � 3. Prioridades para Versão Alpha (Draft 2.0)
*Mapeamento crítico baseado nas 42 issues levantadas para garantir estabilidade, segurança e usabilidade básica.*

### 🔴 3.1. CRÍTICO (Estabilidade e Segurança Fundamental)
- **[BUG #14] Integridade Referencial na Deleção:** Implementar o `IntegridadeService` para impedir ou cascatar deleções órfãs (ex: deletar programa com pré-requisitos ativos).
- **[SEC #32] Identidade por Chaves Criptográficas:** Migrar de UUID simples para Par de Chaves (Web Crypto API). Assinar digitalmente cada voto e proposta.
- **[SEC #02/35] Mitigação de Maliciosos:** Implementar limites de payload e "Ban Local" para peers que inundem a rede ou enviem dados inválidos.
- **[BUG #36] Acessibilidade Mobile:** Corrigir botões flutuantes (FABs) que ficam ocultos ou inacessíveis em dispositivos móveis.
- **[SEC #14-feat] Autorização de Sincronia:** Adicionar diálogo de "Aceitar Conexão" ao parear dispositivos (evitar sequestro de dados por código).

### � 3.2. ALTA (Escalabilidade e UX Central)
- **[DATA #01/27] Resiliência Híbrida (Supabase):** Implementar backup global opcional via Supabase para garantir que dados não se percam caso todos os peers fiquem offline simultaneamente.
- **[PERF #05/10] Virtualização de Listas:** Otimizar o render da página de Certames para suportar centenas de itens sem queda de FPS.
- **[UX #08/29] UI Cards Mobile:** Substituir tabelas densas por visualização em Cards em telas pequenas em todas as páginas.
- **[GOV #03] Ordenação Inteligente de Votos:** Priorizar na fila o que tem mais seguidores ou o que está mais próximo de expirar.
- **[UX #33] Skeleton Loaders Globais:** Implementar estados de carregamento (shimmer) para evitar "pulos" de layout (CLS) durante o carregamento do Fireproof.

### � 3.3. MÉDIA (Engajamento e PWA)
- **[UX #28] Onboarding Interativo:** Guia rápido para novos usuários entenderem o conceito P2P e consenso.
- **[FEAT #15] Aba "Minhas Votações":** Visão centralizada de todas as propostas feitas pelo próprio usuário.
- **[PWA #04/31] PWA Install Button:** Prompt customizado de instalação dentro do app (melhorar conversão).
- **[PWA #06/30] PWA Start URL Otimizada:** Garantir que o app abra sempre na última página ou na Agenda principal.
- **[FEAT #07/24] Certames Populares:** Indicador visual de tendências baseado no número de seguidores na rede.

### 🟢 3.4. BAIXA (Futuro e Visão)
- **[DATA #20/23] Mídia e Impressão:** Geração de PDF do cronograma e anexos leves via Blob P2P.
- **[LOG #13] Central de Diagnóstico:** Exportação detalhada de logs para depuração técnica avançada por usuários.
- **[UX #11] Scroll Abas:** Melhorar navegação por abas em telas muito estreitas.

---

## 💬 4. Discussão de Projeto e Incertezas
*Espaço para IAs documentarem dúvidas de negócio e Mantenedores aplicarem esclarecimentos.*

### 📂 Log de Debates:

#### [2026-03-01] - Arquitetura de Sincronia
- **Questão:** Decidimos remover o leitor de câmera interno e usar o nativo do celular para maior estabilidade.
- **Resolução:** Implementado via URL params (`?sync=CODE`).

#### [2026-03-01] - Prioridade da Versão Alpha
- **Incerteza:** Devemos lançar a Alpha sem o par de chaves criptográficas (Issue #32)? 
- **Decisão:** Não. A segurança da identidade é o que separa um brinquedo de uma ferramenta colaborativa séria. O Soft Wipe das identidades UUID atuais é aceitável na transição para a Alpha.

#### [2026-02-27] - Transição MDC (Zettelkasten p/ Workflows)
- **Questão:** Como operacionalizar as regras de "Dois Chapéus" (Refact vs Code)?
- **Resolução:** Criado `.agent/workflows/` como motor de execução em vez de apenas documentação passiva.

---
*Última Atualização: 2026-03-01 03:25*

