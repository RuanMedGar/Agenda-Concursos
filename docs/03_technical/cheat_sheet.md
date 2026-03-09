# 📋 Cheat Sheet — Agenda Residência

Referência rápida de APIs, componentes e estrutura.

---

## 📡 APIs dos Serviços Core

**Fireproof (via FireproofService):**
- `FireproofService.put(doc)` — escrita
- `FireproofService.get(id)` — leitura por ID
- `FireproofService.del(id)` — deleção

**DAOs:** Métodos padrão: `criar`, `atualizar`, `buscarPorId`, `deletar`.
Use sempre `doc.id` (o DAO injeta o mapeamento do `_id` interno do Fireproof).

**VotacaoService:**
- `propor(entidade, operacao, dadosNovos, entidadeId, criadoPor, justificativa)`
- Entidades válidas: `instituicoes`, `certames`, `etapas`, `programas`

**Datas:** Sempre use `new Date().toISOString()`.

---

## 🎨 UI Components & CSS

**Módulos CSS:** `base.css`, `layout.css`, `components.css`, `pages.css`, `responsive.css`

**Botões:** `.btn-primary`, `.btn-secondary`, `.btn-success`, `.btn-danger`, `.btn-sm`

**Cards:** `.card`, `.card-header`, `.card-title`, `.card-body`

**Status de Votação:** `.vote-status.pending`, `.approved`, `.rejected`

**Utilitários:** `.hidden`, `.cursor-pointer`

---

## 📂 Estrutura de Pastas (`js/`)

| Pasta | Responsabilidade |
|---|---|
| `/js/pages/` | Renderização de telas (ex: `CertamesPage.js`) |
| `/js/db/daos/` | Persistência por entidade |
| `/js/db/` | Serviços core: Network, Fireproof, Votação |
| `/js/components/` | Componentes visuais reutilizáveis (Router, Toast, EtapaTree) |

---

## 💡 Regras Rápidas

- **PWA:** Ao mudar CSS/JS, incremente `CACHE_NAME` (`vX`) em `sw.js`.
- **Clean Code:** TDD (Browser-first), Sem Nulls, Use Exceções, SRP.
- **MDC:** Dois Chapéus — nunca code e refatore ao mesmo tempo.
- **Tamanho:** Arquivos < 300 linhas. Acima de 500 → refatoração imediata.
