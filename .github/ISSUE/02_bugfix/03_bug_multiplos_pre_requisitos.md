# 03 - 🐛 Bug: Cadastro de múltiplos pré-requisitos — RESOLVIDO ✅

**Labels:** `bug`, `data-model`, `concluded`

## Descrição do Bug
A entidade de programas permitia apenas um único pré-requisito (`preRequisitoId`). Na realidade, programas podem ter múltiplas especialidades de entrada válidas.

## Solução Implementada (branch: feature/multi-select-and-prerequisites)
**Modelo de dados unificado:**
- Campo `preRequisitosIds` (Array) passa a ser o padrão para todos os tipos de programa.
- `preRequisitoId` mantido por retrocompatibilidade (legado).
- `ProgramasDAO.buscarDependentes()` e `verificarCiclo()` já tratavam arrays — sem migração necessária.

**Interface:**
- Componente `SearchableSelect` (multi-seleção) substitui os selects e checkboxes em `ProgramasPage.js` (criação e edição).
- Lógica condicional de exibição simplificada: qualquer tipo que não seja "acesso-direto" exibe o seletor de pré-requisitos.

**Formatação:**
- `formatters.js → formatarCadeiaPreRequisito()` generalizado para ler `preRequisitosIds` em qualquer tipo de programa.
