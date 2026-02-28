# Tech Cheat Sheet - Agenda Residência (v1)

## 🛠️ DB & Services (Fireproof / Votacao)
- **DAOs:** `criar(dados)`, `buscarPorId(id)`, `atualizar(id, dados)`, `deletar(id)`.
- **Primary Keys:** Fireproof usa `_id`, mas os DAOs injetam `id`. Use sempre `doc.id`.
- **VotacaoService:**
  - `propor(entidade, operacao, dadosNovos, entidadeId, criadoPor, justificativa)`
  - `votar(votacaoId, usuarioId, voto)`
- **Datas:** Use sempre `new Date().toISOString()`.

## 📦 UI Components & Classes
- **Botões:** `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-success`, `.btn-danger`, `.btn-sm`.
- **Cards:** `.card`, `.card-header`, `.card-title`, `.card-body`, `.card-meta`.
- **Status:** `.vote-status.pending` (v-light), `.approved` (s-light), `.rejected` (d-light).
- **Modais:** `.modal-overlay`, `.modal`, `.modal-header`, `.modal-title`, `.modal-close`.

## 🎨 CSS Tokens (css/base.css)
- **Cores:** `--primary`, `--primary-dark`, `--success`, `--danger`, `--warning`, `--neutral`.
- **Backgrounds:** `--bg-light` (app), `--surface` (cards/modais).
- **Bordas/Sombras:** `--border`, `--shadow-sm`, `--shadow-md`.

## 📂 Pasta Structure
- `/js/pages/`: Componentes de página (renderização).
- `/js/db/daos/`: Camada de persistência específica por entidade.
- `/css/`: Módulos CSS segregados.
- `/docs/planning/issues/`: Backlog de tarefas em execução.

## ⚠️ Regras Cruciais
- **TDD:** Teste falho primeiro. Use arquivos `.html` dedicados para teste via Browser.
- **Clean Code:** Funções pequenas, sem `null`, use Exceções.
- **PWA:** Atualize `CACHE_NAME` em `sw.js` após qualquer mudança em arquivos estáticos.
