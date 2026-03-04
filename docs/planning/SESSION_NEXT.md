# 🌟 Início da Próxima Sessão

Este documento serve como ponte para a nossa próxima jornada de código, garantindo que não haja perda de contexto entre sessões.

---

## 📍 Onde paramos?
- **Sincronia de Sessão:** Realizada via protocolo `/session_init` (Local e Remoto em paridade em `main`).
- **Consolidação de Planejamento:** O arquivo `BACKLOG_FEATURES.md` foi integrado ao `roadmap.md` e removido para evitar duplicidade bibliográfica.
- **Roadmap Atualizado:** O roadmap agora centraliza as tarefas críticas, incluindo bugs de roteamento e melhorias de UX (Skeletons).

## 🚀 Plano para a Próxima Sessão (Sugestão)

### Prioridade 1: Estabilidade & Integridade de Dados
- **Ref: Issue #01 (Integridade na Deleção):** Implementar o `IntegridadeService` e pre-delete hooks nos DAOs para evitar quebras na UI ao deletar itens com dependências (ex: Editais com Certames, Programas com Pré-requisitos).
- **Ref: Issue #25 (Bug de Hash):** Corrigir os espaços nos links de hash em `CertamesPage.js` para garantir compartilhamento robusto.

### Prioridade 2: Experiência de Usuário "Visual-first"
- **Ref: Issue #10 (Skeleton Loaders Globais):** Substituir estados "Carregando..." por Shimmers reais nos métodos `mount` das páginas, melhorando a percepção de performance (CLS).

### Prioridade 3: Saúde Técnica do Repositório
- **Ref: Issue #24 (Modularização CSS):** Começar a quebra do `style.css` (>2300 linhas) em arquivos menores (`base.css`, `components.css`, `pages/`).

---

## ⭐ BOTÃO DE START (Copie e Cole na próxima sessão)
> "Olá Antigravity! Vamos retomar do arquivo `docs/SESSION_NEXT.md`. Quero começar pela **Prioridade 1** para garantir a integridade dos dados na deleção e depois seguir para os **Skeleton Loaders**."

---
*Documento atualizado em 02/03/2026 às 20:10 (Sessão de Consolidação de Backlog).*

---
[« Voltar ao Índice Master](../README.md) | [🗺️ Roadmap](roadmap.md) | [🚀 Próxima Sessão](SESSION_NEXT.md) | [🌿 Git Branches](git_branches.md)
