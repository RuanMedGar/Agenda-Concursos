Na verdade, eu acho que eu não entendi o que esse componentr faz ainda. o que ele significa, onde é implementado. entendi nada sobre isso.

# 15 - 🐛 Bug: UI de Programas e Certames com falhas de comportamento

**Labels:** `bug`, `ui`, `ux`, `enhancement`

## Itens Identificados
Identificados em 2026-02-26. Todos relacionados à branch feature/multi-select-and-prerequisites.

---

### 1. SearchableSelect não aparece ao selecionar Pré-requisito ou Área de Atuação

**Contexto:** `ProgramasPage.js → abrirModalCriacao()`

**Problema:** O componente `SearchableSelect` é renderizado dentro de `#pre-req-group`,
que está inicialmente oculto (`display: none`). Ao trocar o radio button para
"pré-requisito" ou "área de atuação", o grupo aparece — mas o `.bind()` do
SearchableSelect já foi chamado antes do campo estar visível, o que pode causar
problemas de posicionamento do dropdown. Além disso, o grupo de pré-requisito
deveria ser exibido imediatamente quando qualquer tipo que não seja "acesso-direto"
for selecionado.

**Comportamento esperado:** O SearchableSelect deve ser funcional e visível sempre
que o grupo de pré-requisito estiver visível.

---

### 2. Programas não ordenados alfabeticamente

**Contexto:** Vários locais no app.

**Problema:** A listagem de programas não garante ordem alfabética consistente em:
- Tabela principal de `ProgramasPage.js`
- Lista de opções do `SearchableSelect` (criação/edição de programas)
- Lista de opções do `SearchableSelect` na oferta de vagas em `CertamesPage.js`
- Lista de vagas ofertadas dentro do detalhe de um certame

**Comportamento esperado:** Todos os pontos onde programas/especialidades são
listados devem usar `sort((a, b) => a.especialidade.localeCompare(b, 'pt-BR'))`.
O `SearchableSelect` já recebe a lista ordenada — garantir que a fonte (DAO/page)
sempre entregue ordenada.

---

### 3. Vagas do certame sem agrupamento por tipo de programa

**Contexto:** `CertamesPage.js → renderCertameDetails()` → seção "Vagas Ofertadas"

**Problema:** As vagas ofertadas em um certame são listadas de forma plana, sem
distinção de tipo. Quando um certame oferece programas de tipos diferentes
(Acesso Direto, Pré-requisito, Área de Atuação), a lista fica difícil de ler.

**Comportamento esperado:**
- Se houver programas de **tipos mistos**, agrupar com cabeçalhos separadores
  (ex: "🟢 Acesso Direto", "🔵 Pré-requisito", "🟣 Área de Atuação").
- Se **todos** forem do mesmo tipo, não exibir cabeçalho — lista plana normal.
- Dentro de cada grupo, manter ordem alfabética.
