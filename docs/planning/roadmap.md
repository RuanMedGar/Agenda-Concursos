# 🗺️ Roadmap de Lançamento (Alpha)

Este documento centraliza as tarefas pendentes para a versão **Alpha** da Agenda Residência, ordenadas por criticidade e vinculadas aos seus respectivos arquivos de issue, organizados por pastas.

---

## 🚀 1. Backlog Alpha (Prioridade por Arquivo)

### 🔴 1.1. CRÍTICO (Estabilidade e Segurança Fundamental)
- [ ] **1. Integridade Referencial na Deleção** 
  - *Arquivo:* `docs/planning/issues/01_critico/01_integridade_delecao.md`
  - *Foco:* Impedir ou cascatar deleções órfãs (ex: deletar programa com pré-requisitos ativos).
- [ ] **2. Identidade por Chaves Criptográficas** 
  - *Arquivo:* `docs/planning/issues/01_critico/02_identidade_chaves_cripto.md`
  - *Foco:* Migrar de UUID simples para Par de Chaves (Web Crypto API). Assinar digitalmente cada voto.
- [ ] **3. Mitigação de Maliciosos** 
  - *Arquivo:* `docs/planning/issues/01_critico/03_mitigacao_maliciosos.md`
  - *Foco:* Implementar limites de payload e "Ban Local" para peers que inundem a rede ou enviem dados inválidos.
- [ ] **4. Acessibilidade Mobile (FABs)** 
  - *Arquivo:* `docs/planning/issues/01_critico/04_mobile_fabs_accessibility.md`
  - *Foco:* Corrigir botões flutuantes que ficam ocultos ou inacessíveis em dispositivos móveis.
- [ ] **5. Autorização de Sincronia P2P** 
  - *Arquivo:* `docs/planning/issues/01_critico/05_autorizacao_sincronia_p2p.md`
  - *Foco:* Adicionar diálogo de "Aceitar Conexão" ao parear dispositivos para evitar sequestro de dados.

### 🟠 1.2. ALTA (Escalabilidade e UX Central)
- [ ] **6. Resiliência Híbrida (Supabase)** 
  - *Arquivo:* `docs/planning/issues/02_alta/06_resiliencia_hibrida_supabase.md`
  - *Foco:* Backup global opcional para garantir que dados não se percam caso todos os peers sumam.
- [ ] **7. Virtualização de Listas (Performance)** 
  - *Arquivo:* `docs/planning/issues/02_alta/07_virtualizacao_listas_performance.md`
  - *Foco:* Otimizar o render da página de Certames para suportar centenas de itens sem queda de FPS.
- [ ] **8. UI Cards Mobile** 
  - *Arquivo:* `docs/planning/issues/02_alta/08_ui_cards_mobile.md`
  - *Foco:* Substituir tabelas densas por visualização em Cards em telas pequenas em todas as páginas.
- [ ] **9. Ordenação Inteligente de Votos** 
  - *Arquivo:* `docs/planning/issues/02_alta/09_ordenacao_votos_prioridade.md`
  - *Foco:* Priorizar na fila o que tem mais seguidores ou o que está mais próximo de expirar.
- [ ] **10. Skeleton Loaders Globais** 
  - *Arquivo:* `docs/planning/issues/02_alta/10_skeleton_loaders_globais.md`
  - *Foco:* Implementar estados de carregamento (shimmer) para evitar "pulos" de layout (CLS).

### 🟡 1.3. MÉDIA (Engajamento e PWA)
- [ ] **11. PWA Install Prompt** 
  - *Arquivo:* `docs/planning/issues/03_media/11_pwa_install_prompt.md`
  - *Foco:* Prompt customizado de instalação dentro do app para melhorar conversão.
- [ ] **12. PWA Start URL Optimization** 
  - *Arquivo:* `docs/planning/issues/03_media/12_pwa_start_url_optimization.md`
  - *Foco:* Garantir que o app abra sempre na última página ou na Agenda principal.
- [ ] **13. Onboarding Interativo** 
  - *Arquivo:* `docs/planning/issues/03_media/13_onboarding_interativo.md`
  - *Foco:* Guia rápido para novos usuários entenderem o conceito P2P e consenso.
- [ ] **14. Aba "Minhas Votações"** 
  - *Arquivo:* `docs/planning/issues/03_media/14_aba_minhas_votacoes.md`
  - *Foco:* Visão centralizada de todas as propostas feitas pelo próprio usuário.
- [ ] **15. Certames Populares** 
  - *Arquivo:* `docs/planning/issues/03_media/15_certames_populares_indicador.md`
  - *Foco:* Indicador visual de tendências baseado no número de seguidores na rede.

### 🟢 1.4. BAIXA (Futuro e Visão)
- [ ] **16. PDF e Impressão de Cronograma** 
  - *Arquivo:* `docs/planning/issues/04_baixa/16_pdf_impressao_cronograma.md`
  - *Foco:* Geração de PDF do cronograma personalizado para o usuário.
- [ ] **17. Central de Diagnóstico (Logs)** 
  - *Arquivo:* `docs/planning/issues/04_baixa/17_central_diagnostico_logs.md`
  - *Foco:* Exportação de logs para depuração técnica avançada por usuários.
- [ ] **18. Scroll Horizontal de Abas** 
  - *Arquivo:* `docs/planning/issues/04_baixa/18_scroll_horizontal_abas.md`
  - *Foco:* Melhorar navegação por abas em telas muito estreitas.

---

## 🧭 2. Visão e Milestones Estratégicos (Lista de Tarefas)
*Itens derivados da visão estratégica convertidos em metas operacionais.*

- [ ] **Governança/Algoritmo de Consenso 2.0:** Migrar para um sistema de reputação baseado no histórico.
- [ ] **Painel de Auditoria Visual:** Interface dedicada para auditar o histórico de votações de uma entidade.
- [ ] **Quórum de Reputação:** Implementar pesos diferenciados para usuários veteranos e bem-avaliados.
- [ ] **Suporte a Mídia P2P:** Anexar imagens simples (editais) via fragmentação de dados P2P.
- [ ] **Notificações Push Progressivas:** Sistema baseado no Service Worker para alertas de prazos.
- [ ] **Criptografia de Propostas em Trânsito:** Proteção de payloads pela rede WebRTC.
- [ ] **Modo Offline Resiliente:** Enfileiramento e propagação automática de propostas offline.
- [ ] **Micro-interações de Feedback:** Animações e feedback tátil para confirmar ações da rede.

---

## 💬 3. Discussão de Projeto e Incertezas
*Espaço para IAs documentarem dúvidas de negócio e Mantenedores aplicarem esclarecimentos.*

### 📂 Log de Debates:

#### [2026-03-01] - Prioridade da Versão Alpha
- **Incerteza:** Devemos lançar a Alpha sem o par de chaves criptográficas (Issue #02)? 
- **Decisão:** Não. A segurança da identidade é o que separa um brinquedo de uma ferramenta colaborativa séria. O Soft Wipe das identidades UUID atuais é aceitável na transição para a Alpha.

#### [2026-03-01] - Arquitetura de Sincronia
- **Questão:** Decidimos remover o leitor de câmera interno e usar o nativo do celular para maior estabilidade.
- **Resolução:** Implementado via URL params (`?sync=CODE`).

#### [2026-02-27] - Transição MDC (Workflows)
- **Questão:** Como operacionalizar as regras de "Dois Chapéus"?
- **Resolução:** Criado `.agent/workflows/` como motor de execução.

---
*Última Atualização: 2026-03-01 03:30*
