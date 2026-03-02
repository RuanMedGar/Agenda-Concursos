# 🗺️ Roadmap de Lançamento (Alpha)

Este documento centraliza as tarefas pendentes para a versão **Alpha** da Agenda Residência, ordenadas por criticidade.

---

## 🚀 1. Backlog Alpha (Prioridades)

### 🔴 1.1. CRÍTICO (Core e Estabilidade)
- [ ] **1. Estabilização da Rede (Trystero)** 🌐
  - *Foco:* Garantir que a conexão P2P seja perene e resiliente a trocas de aba e hibernação mobile.
- [ ] **2. Novo Layout de Votações** 🗳️
  - *Foco:* Redesenhar a interface de propostas para melhor legibilidade e usabilidade (Review Visual).
- [ ] **3. Autorização de Sincronia P2P** 🔐
  - *Foco:* Diálogo de confirmação para aceitar base de dados de terceiros.
- [ ] **4. Auditoria de Expiração** ⏳
  - *Foco:* Remover a validade das votações (votos não expiram mais).
- [ ] **5. Sistema Imune P2P e Cura por Consenso** 🛡️
  - *Foco:* Impedir o recebimento de bad-data (validação de schema estrita), alertar nós vizinhos sobre comportamento anômalo e mecanismo onde um nó doente apaga os dados baseados na opinião da rede (Consenso ≥ 3).

### 🟠 1.2. ALTA (UX e Performance)
- [ ] **6. Refatoração Arquitetural e Utils** 🧹
  - *Foco:* Seguir diretrizes de arquivos < 300 linhas, movendo funções utilitárias (logger, pwa, helpers globais) do `main.js` para `js/utils/`. (Veja: *issue 07_refatoracao_utils_e_main*)
- [ ] **7. Cadastro em Lote (Batch/IA)** 🦾
  - *Foco:* Importação via PDF/Edital -> JSON -> Validação automática.
- [ ] **8. Ano em Branco por Padrão** 📅
  - *Local:* Filtros da lista de Certames (não deve vir preenchido).
- [ ] **9. Certames: Categorização de Vagas** 🏥
  - *Foco:* Listar vagas por especialidade, apenas se a categoria existir no dado.
- [ ] **10. Virtualização de Listas** ⚡
  - *Foco:* Renderizar centenas de itens sem queda de performance.

### 🟡 1.3. MÉDIA (PWA e Engajamento)
- [ ] **11. Notificações PWA (Service Worker)** 🔔
  - *Foco:* Implementar notificações push para novos votos e editais.
- [ ] **12. Otimização Android Moderno** 📱
  - *Foco:* Corrigir alerta de "versão antiga do Android" otimizando manifest/start_url.
- [ ] **13. Aba "Meus Votos"** 👤
  - *Foco:* Listar propostas e votos criados pelo próprio usuário recentemente.
- [ ] **14. Simulação de Testes Maliciosos** 🧪
  - *Foco:* Scripts para testar limites de payload e inundação de rede.

---

## 📐 2. Diretrizes de Arquitetura (Clean Code)
*Para manter a manutenabilidade em ambiente distribuído.*

- **Tamanho de Arquivo**: Limite sugerido de **300 linhas**. Acima de 500 linhas requer refatoração imediata.
- **Responsabilidade Única (SRP)**: Cada módulo deve gerenciar uma única entidade ou lógica core.
- **Funções Curtas**: Média de **20 a 50 linhas** por função para legibilidade rápida.
- **Formatação**: Máximo de **120 caracteres** por linha (evitar scroll horizontal).

---

## ✅ 3. Concluído Recentemente
- [x] **Mitigação de Payload (Size Limits)** (500KB cap implementado: NetworkService.js)
- [x] **Remoção de Scroll Simulado** (Foco em scroll nativo de sistema)
- [x] **Humanização de Propostas** (Autor, Emoji e Nome em Toasts)

---
*Última Atualização: 2026-03-02 17:50*
