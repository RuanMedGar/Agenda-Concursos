# Redesign da Página "Minha Agenda"

Este plano descreve a reformulação visual e estrutural da página principal de acompanhamento do usuário ("Minha Agenda").

## Objetivo do Redesign
Melhorar a experiência do usuário ao visualizar suas próximas etapas (provas, inscrições, etc.), trazendo um design mais moderno, limpo e hierarquicamente claro.

## Proposed Changes

### 1. Novo Layout de Cartões (Agenda Cards)
- **Cabeçalho do Cartão:** Destacar a instituição e o ano do certame com tipografia forte e cores da marca (primary).
- **Corpo do Cartão:** 
  - Exibir o nome da etapa de forma proeminente.
  - Mostrar a data de forma amigável (ex: "15 de Novembro, 2026").
  - Emblemas (Badges) visuais para o status de tempo (ex: "É Hoje!", "Faltam 3 dias para encerrar","Longe" ).
- **Ações:** 
  - Botão principal para "Concluir" com visual de botão de sucesso (verde).
  - Botão secundário "Ver detalhes" mais sutil.
  - Na aba de concluídas, botão "Reverter" com visual de aviso/secundário.

### 2. Navegação em Abas (Tabs)
Refinar o visual das abas "Pendentes" e "Concluídas" para parecerem *pills* ou segmentos mais modernos, com feedback visual claro de qual aba está ativa.

### 3. Estados Vazios (Empty States)
Melhorar as ilustrações/ícones dos estados vazios ("Nenhum certame favorito" ou "Nenhuma etapa pendente"), encorajando o usuário a explorar a aba de Certames.

## Arquivos Afetados

#### [MODIFY] [AgendaPage.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/pages/AgendaPage.js)
- Atualizar o método `renderAgendaItem` para gerar o novo HTML.
- Atualizar a renderização base da página (abas, header).

#### [MODIFY] [pages.css](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/css/pages.css) ou [components.css](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/css/components.css)
- Adicionar ou modificar as classes `.agenda-card`, `.agenda-status`, etc.

## Verification Plan
1. **Visualização Inicial:** Abrir o mock `tests/mock_minha_agenda.html` no navegador e validar a responsividade e a estética com o usuário.
2. **Integração Funcional:** Após aprovação, integrar no `AgendaPage.js`.
3. **Teste Prático:** Marcar um certame como favorito, visualizar a etapa na agenda, marcar como concluída (verificar se move de aba) e reverter.
