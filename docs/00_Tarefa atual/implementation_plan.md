# Plano de Implementação: Refinamentos de UX e UI Premium

Este documento detalha o plano técnico para a execução dos ajustes visuais e melhorias de usabilidade na branch `feat/visual-refinements`.

---

## 🎨 1. Modal de Estado de Conexão (NetworkHealth)
### Problema: 
A lista de "Últimos Usuários Vistos" (Peers Recentes) cresce indefinidamente, poluindo o modal.
### Solução:
- No método de renderização da lista em `ConnectionModal.js` (ou `NetworkStatusUI`), aplicar um `.slice(0, 3)` no array de peers recentes antes do map.
- Garantir que a persistência no `LocalStorage` via `NetworkService` também respeite este limite ou limpe periodicamente.

## 🔍 2. Unificação de Filtros e Busca
### Objetivo: 
Padronizar a experiência de filtragem em `Certames`, `Instituições` e `Programas`.
### Componentes:
- **Div de Filtro Minimizável**:
    - Adicionar um botão de "Collapse/Expand" no cabeçalho do filtro.
    - Usar animações CSS (max-height + transition) para um efeito suave.
    - Persistir o estado (aberto/fechado) na sessão do browser.
- **Filtro de Ano (Dinâmico)**:
    - Remover `select` fixo de anos.
    - Usar `input type="number"` ou seletor estritamente de **Ano** (datepicker minimalista sem dia/mês).
    - Aceitar entrada direta de texto (ano).
- **Filtro de Status (Estrela)**:
    - Substituir dropdown de status por um ícone de estrela (`ph-star`) clicável.
    - Comportamento: 
        - Estrela vazia (`ph-star`): Mostra tudo.
        - Estrela preenchida (`ph-fill ph-star`): Filtra apenas os seguidos (Bookmarks).
- **Terminologia "Instituição"**:
    - Substituir "Banca" por "Instituição" especificamente nos labels e placeholders dos filtros de busca onde o termo é inconsistente (ex: filtros de busca global por instituição).
    - Corrigir dicas de texto (tooltips/placeholders) que induzem ao erro.
    - Manter "Banca" onde o termo refere-se tecnicamente à banca examinadora/organizadora.

## 📦 3. Responsive Batch Import
### Problema: 
Scroll horizontal incômodo em telas grandes.
### Solução:
- No CSS da `BatchImportPage`, substituir `overflow-x: auto` e larguras fixas por um sistema de `grid` flexível ou `flex-wrap`.
- Ajustar colunas de pré-visualização para que ocupem 100% da largura útil sem estourar o container pai.

## 🗳️ 4. Hierarquia Visual na Votação Granular
### Problema: 
Toggles de sub-itens são maiores que os itens principais.
### Solução:
- Aplicar `transform: scale(0.85)` nos toggles (`input[type="checkbox"]` estilizados) pertencentes aos sub-itens.
- Adicionar um `pading-left` maior para os sub-itens para reforçar a relação de parentesco.
- Garantir que o item pai tenha um estilo mais "ousado" ou cores mais fortes para manter a hierarquia.

---

## 📅 Próximos Passos (Fluxo de Trabalho)
1. Validar este plano com o usuário.
2. **Execução Granular**: Implementar uma tarefa por vez, realizar o commit na branch `feat/visual-refinements` e solicitar feedback antes de prosseguir.
3. Iniciar a implementação pela limpeza definitiva da lista de peers recentes (já iniciado no back-end, validar no front).
4. Padronizar a filtragem entre as 3 páginas core.
