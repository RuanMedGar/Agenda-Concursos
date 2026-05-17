# Refatoração Unificada: Integração Total na Central de Ajuda (AjudaPage.js)

Para simplificar drasticamente a navegação e o gerenciamento de páginas do ecossistema, removeremos completamente a página de "Sobre" (`AboutPage.js` e a rota `sobre`) e consolidaremos todo o seu conteúdo e funcionalidades diretamente na **Central de Ajuda** (`AjudaPage.js`), que passará a ser a única central informativa de ajuda e apresentação do projeto.

Para isso, **moveremos** os componentes já criados e isolados sob `js/pages/about/` para o diretório `js/pages/ajuda/`, integrando-os na `AjudaPage.js`.

## Objetivos
1. Mover os submódulos informativos (`AutorSection.js`, `ProjetoSection.js` e `MedCollabSection.js`) de `js/pages/about/` para `js/pages/ajuda/`.
2. Integrar todas as seções (Projeto, Autor, MedCollab, FAQ, Regras, Funcionalidades, Privacidade, Conexão, PWA e Changelog) em uma única página composta: `AjudaPage.js`.
3. Ajustar o roteador `Router.js` removendo completamente a rota `sobre` e mantendo apenas a rota `ajuda`.
4. Atualizar o menu lateral (`index.html`) para substituir o link "Sobre" por "Ajuda" (apontando diretamente para `#/ajuda`).
5. Remover definitivamente os arquivos antigos obsoletos (como `AboutPage.js` e o diretório `js/pages/about/` após mover seus arquivos).

---

## Mudanças Propostas

### 1. Movimentação de Subcomponentes para o Diretório `ajuda/`
- **Origem:** `js/pages/about/`
- **Destino:** `js/pages/ajuda/`
- **Arquivos a mover:**
  - `AutorSection.js` (Sobre o Ruan)
  - `ProjetoSection.js` (O que é a Agenda)
  - `MedCollabSection.js` (MedCollab e Telegram)

### 2. Composição da Nova Central Unificada (`AjudaPage.js`)
- **Arquivo:** [AjudaPage.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/pages/AjudaPage.js)
- **Estrutura de Renderização:**
  - **Cabeçalho:** Central de Ajuda & Apresentação
  - **Parte 1 (Sobre o Projeto - Colapsáveis):** Renderização das seções colapsáveis `ProjetoSection` (aberta por padrão para apresentação rápida), `AutorSection` (fechada por padrão) e `MedCollabSection` (fechada por padrão).
  - **Parte 2 (Guia/Tour):** Botão para disparar o Tour Interativo de boas-vindas.
  - **Parte 3 (Ajuda/Collapsibles):** Seções colapsáveis (`FaqSection`, `RegrasSection`, `FuncionalidadesSection`, `PrivacidadeSection`, `ConexaoSection`).
  - **Parte 4 (PWA Install):** Card contextual de instalação do aplicativo PWA (migrado do About).
  - **Parte 5 (Rodapé & Changelog):** Rodapé da rede MedCollab com links de licenças e o botão de histórico de versões (Changelog) com modal reativo.

### 3. Simplificação do Roteador (`Router.js`)
- **Arquivo:** [Router.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/components/features/Router.js)
- **Ação:**
  - Remover completamente o `case 'sobre'` e a importação/uso do `AboutPage`.
  - Manter exclusivamente a rota `ajuda` apontando para a `AjudaPage`.

### 4. Atualização da Sidebar/Menu (`index.html`)
- **Arquivo:** [index.html](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/index.html)
- **Ação:**
  - Substituir o link `#/sobre` (Sobre) por `#/ajuda` (Ajuda) com o ícone de interrogação/informação e texto "Ajuda".

### 5. Limpeza de Arquivos Obsoletos
- **Ação:** Deletar os arquivos e pastas que se tornaram obsoletos:
  - [AboutPage.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/pages/AboutPage.js)
  - Diretório `js/pages/about/` (após a movimentação dos arquivos)

---

## Checklist de Implementação
- [x] Mover submódulos `AutorSection.js` (se necessário), `ProjetoSection.js` e `MedCollabSection.js` de `js/pages/about/` para `js/pages/ajuda/`
- [x] Implementar a nova página integrada `AjudaPage.js` com Changelog Modal e PWA Install integrados
- [x] Atualizar o roteador `Router.js` para remover a rota `sobre` e manter apenas `ajuda`
- [x] Atualizar a sidebar em `index.html` para direcionar a `Ajuda`
- [x] Remover arquivos e diretórios obsoletos (`AboutPage.js` e pasta `js/pages/about/`)
- [ ] Validar a integridade visual, colapso de seções e modais (Changelog, Doação, Onboarding) na página integrada
