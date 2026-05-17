# Checklist de Tarefas: Unificação da Central de Ajuda & Sobre

Este checklist descreve minuciosamente cada etapa para a consolidação e unificação total da Central de Ajuda e da página Sobre em uma única interface modularizada e robusta.

---

## 1. Movimentação e Preparação dos Subcomponentes
- [x] Mover/renomear o arquivo `js/pages/about/ProjetoSection.js` para `js/pages/ajuda/ProjetoSection.js`
- [x] Mover/renomear o arquivo `js/pages/about/MedCollabSection.js` para `js/pages/ajuda/MedCollabSection.js`
- [x] Mover/renomear o arquivo `js/pages/about/AutorSection.js` para `js/pages/ajuda/AutorSection.js` (ou confirmar se já existe e está íntegro em `js/pages/ajuda/AutorSection.js`)
- [x] Revisar as importações relativas e garantir que não há erros de caminho nos arquivos movidos

---

## 2. Composição da Nova Central Unificada (`AjudaPage.js`)
- [x] Atualizar o cabeçalho de importações em [AjudaPage.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/pages/AjudaPage.js) para incluir os componentes de apresentação:
  - `AutorSection`
  - `ProjetoSection`
  - `MedCollabSection`
- [x] Importar o componente global `modal` de `../components/ui/Modal.js`
- [x] Atualizar o método `render()` para compor a nova estrutura HTML:
  - [x] Cabeçalho estilizado: Central de Ajuda & Apresentação
  - [x] Bloco inicial: Seções de Apresentação Colapsáveis (`ProjetoSection`, `AutorSection`, `MedCollabSection`)
  - [x] Bloco intermediário: Card destacado de atalho para o Tour Interativo
  - [x] Bloco de Ajuda: Painéis colapsáveis (`FaqSection`, `RegrasSection`, `FuncionalidadesSection`, `PrivacidadeSection`, `ConexaoSection`)
  - [x] Bloco de PWA: Card contextual para instalação do aplicativo (com ID `about-pwa-card` e botão `btn-install-pwa-about`)
  - [x] Rodapé integrado: Links de licenças e o botão de Changelog (`btn-show-changelog`)
- [x] Atualizar o método `setupListeners()` para dar suporte às novas interações:
  - [x] Listener do botão de reiniciar tour (`btn-restart-tour`) via import dinâmico do `UserOnboarding.js`
  - [x] Listener do link de doação no FAQ (`link-open-donate`)
  - [x] Listener do card de instalação PWA (`btn-install-pwa-about` utilizando o evento `window.deferredPrompt`)
  - [x] Listeners individuais para cada pergunta do FAQ (Accordion lógico)
  - [x] Listeners dos cabeçalhos das seções colapsáveis (Tanto de Apresentação quanto de Ajuda) para controle de estados de visibilidade (`this.uiDetails`)
  - [x] Listener para exibir o modal de versões (`btn-show-changelog`)
- [x] Implementar o método `abrirChangelog()` na classe `AjudaPage`:
  - [x] Abrir modal com indicador de progresso
  - [x] Fazer requisição HTTP (fetch) para `./docs/05_history/changelog.md`
  - [x] Realizar parse simples de Markdown para marcação HTML
  - [x] Integrar o módulo de ofuscação `../utils/ui-obfuscator.js` nas strings textuais
  - [x] Renderizar o resultado final na modal e tratar possíveis erros de rede amigavelmente

---

## 3. Simplificação do Roteador (`Router.js`)
- [x] Abrir o roteador [Router.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/components/features/Router.js)
- [x] Remover a linha de importação de `AboutPage` no topo
- [x] Excluir o `case 'sobre'` da estrutura de roteamento `switch(route)`
- [x] Validar que apenas `case 'ajuda'` gerencie a visualização unificada de `AjudaPage`
- [x] Garantir que o comportamento padrão de rotas inválidas permaneça estável

---

## 4. Ajuste da Sidebar no Menu Principal (`index.html`)
- [x] Abrir a página principal [index.html](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/index.html)
- [x] Localizar o item de navegação antigo da página Sobre (linha ~126)
- [x] Atualizar o atributo `href` do link de `#/sobre` para `#/ajuda`
- [x] Atualizar o atributo `data-page` de `sobre` para `ajuda`
- [x] Substituir o texto "Sobre" para "Ajuda" (ou "Ajuda & Sobre")
- [x] Confirmar se o container de instalação do PWA (`install-pwa-container`) continua com posicionamento absoluto correto no menu

---

## 5. Limpeza de Diretórios e Arquivos Obsoletos
- [x] Excluir definitivamente o arquivo físico obsoletado [AboutPage.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/pages/AboutPage.js)
- [x] Deletar a pasta `js/pages/about/` inteira do repositório, garantindo que nenhum lixo de código permaneça

---

## 6. Validação e Homologação
- [ ] Testar a navegação da aplicação inteira a partir do menu lateral
- [ ] Verificar se as seções do projeto, autor e MedCollab carregam no topo com perfeita integridade visual
- [ ] Testar o colapso (abrir e fechar) de todos os painéis e accordions
- [ ] Testar o funcionamento de todos os modais disparados na aba (Changelog, Doação, Onboarding)
- [ ] Confirmar a responsividade e ajuste estético da página em resoluções desktop e mobile
