# Tech Cheat Sheet - Agenda Residência (v2)

## 📡 Core API
- **Fireproof:** `FireproofService.put(doc)`, `FireproofService.get(id)`, `FireproofService.del(id)`.
- **DAOs:** `criar`, `atualizar`, `buscarPorId`, `deletar`. Use `doc.id` (DAO injeta).
- **VotacaoService:**
  - `propor(entidade, operacao, dadosNovos, entidadeId, criadoPor, justificativa)`.
  - Entidades: `instituicoes`, `certames`, `etapas`, `programas`.
- **Datas:** `new Date().toISOString()`.

## 🎨 UI Components & CSS
- **Módulos:** `base.css`, `layout.css`, `components.css`, `pages.css`, `responsive.css`.
- **Botões:** `.btn-primary`, `.btn-secondary`, `.btn-success`, `.btn-danger`, `.btn-sm`.
- **Cards:** `.card`, `.card-header`, `.card-title`, `.card-body` (sem margins internas extras).
- **Status:** `.vote-status.pending` (v-light), `.approved` (s-light), `.rejected` (d-light).
- **Geral:** `.hidden`, `.cursor-pointer`.

## 📂 Project Structure
- `/js/pages/`: Renderização (ex: `CertamesPage.js`).
- `/js/db/daos/`: Persistência simples.
- `/js/db/`: Lógica core (Network, Fireproof, Votação).

## 💡 Reminiscent Bits
- **PWA:** `sw.js` -> Versione `CACHE_NAME` (`vX`) em mudanças de ativos.
- **Rules:** TDD (Browser-first), Clean Code (No Nulls), MDC (Two Hats).
