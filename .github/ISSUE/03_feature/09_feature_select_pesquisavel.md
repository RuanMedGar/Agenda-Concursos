# 09 - 💡 Feature: Componente Select Pesquisável — IMPLEMENTADO ✅

**Labels:** `enhancement`, `ui`, `concluded`

## Descrição
Substituir selects e checkboxes em listas de especialidades por um componente pesquisável com suporte a múltipla seleção.

A lista de especialidades médicas no Brasil é massiva. Apresentar todas de uma vez em checkboxes destrói a usabilidade.

## Implementação (branch: feature/multi-select-and-prerequisites)
Componente `SearchableSelect` criado em `js/components/SearchableSelect.js`:

- Busca textual em tempo real dentro do dropdown
- Suporte a seleção única e múltipla via config
- Gera `<input type="hidden">` para compatibilidade com FormData
- Integrado em:
  - `ProgramasPage.js` → seleção de pré-requisitos (criação e edição)
  - `CertamesPage.js` → seleção de programa na oferta de vagas
- Estilizado em `style.css` com micro-animações e scrollbar customizado
