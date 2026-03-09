# 24 - 🔄 PWA: Exibição de Changelog após Atualização

**Labels:** `pwa`, `ux`, `enhancement`

## Qual a motivação desta funcionalidade?
Atualmente, quando o Service Worker instala uma nova versão, o usuário recebe um Toast informando que há novidades. Queremos que, ao recarregar a página após uma atualização, o Modal de Changelog apareça automaticamente para "jogar as novidades na cara" do usuário.

## Requisitos Técnicos
1. **Flag de Atualização**: Armazenar no `localStorage` uma flag (ex: `update_pending_changelog: true`) quando o SW detectar e instalar uma nova versão.
2. **Gatilho de Exibição**: No `main.js`, após o `init()`, verificar se a flag existe. Se sim, abrir o modal de changelog e limpar a flag.
3. **Persistência**: Garantir que o modal não apareça em todos os refreshes, apenas no primeiro após o update.
