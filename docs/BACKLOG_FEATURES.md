# Backlog de Funcionalidades (Sessões Futuras)

Este documento lista as melhorias identificadas na revisão da `v1.2.0` que serão tratadas em sessões futuras.

## 🎨 UI/UX & Design

### 1. Suporte a Dark Mode (Modo Escuro)
- **Descrição:** Implementar suporte nativo a tema escuro.
- **Tarefas:**
    - Criar variáveis semânticas no `:root` (ex: `--bg-card`, `--bg-sidebar`).
    - Adicionar media query `@media (prefers-color-scheme: dark)`.
    - Implementar botão de toggle de tema na sidebar.
    - Garantir contraste adequado em todos os estados de status (`hoje`, `perigo`, etc).

### 2. Skeletons de Carregamento Reais
- **Descrição:** Melhorar a percepção de performance substituindo mensagens de texto por loaders visuais.
- **Tarefas:**
    - Substituir o texto "Carregando..." no método `mount` das páginas por componentes de Skeleton.
    - Padronizar o estilo de shimmer animation já existente no CSS.

## 🏗️ Refatoração & Manutenção

### 3. Modularização do CSS
- **Descrição:** O arquivo `style.css` atingiu um tamanho crítico (>2300 linhas). É necessário separá-lo para facilitar a manutenção.
- **Tarefas:**
    - Extrair `base.css` (variáveis, resets, layout global).
    - Criar `components.css` (botões, modais, cards, kebab-menu).
    - Criar diretório `css/pages/` com estilos específicos para cada view.

## 🐛 Correções de Bugs (Hotfixes)

### 4. Correção de Espaços no Hash de URL
- **Descrição:** Em `CertamesPage.js`, a geração de hashes para links de detalhes e compartilhamento contém espaços extras que podem quebrar o roteamento em alguns navegadores.
- **Localização:** `js/pages/CertamesPage.js` (linhas ~667 e ~770).
- **Tarefa:** Remover espaços em branco de `"# / certames ? id = ... "`.
