# Plano de Implementação Técnico — Sistema de Educação do Usuário

Este documento detalha a implementação das camadas de ajuda e onboarding para o Agenda Residência.

## ⚙️ Camada 1: Onboarding Interativo

### Arquitetura
O sistema será disparado pelo `main.js` ao detectar que o usuário não possui a flag `onboarding_completed` no `localStorage`.

### Fluxo de Passos
1.  **Welcome**: "Sua agenda é 100% sua". Foco em soberania.
2.  **Identidade**: Apontar para o ID no perfil. Explicar que não há senha, apenas sua identificação única.
3.  **Rede**: Focar no ícone de conexão. Explicar que você troca dados diretamente com outros médicos.
4.  **Colaboração**: Mostrar o botão de propor alteração. Explicar o consenso.

---

## ⚙️ Camada 2: Central de Ajuda & Manual

### Estrutura de Rotas (`Router.js`)
- Adicionar `/ajuda` mapeada para `AjudaPage.js`.
- O conteúdo será segmentado por âncoras (`#p2p`, `#backups`, `#votos`) para permitir links diretos dos tooltips.

### Mapeamento de Termos (`js/utils/help-map.js`)
Um dicionário centralizado para os tooltips contextuais:
```javascript
export const HelpMap = {
  'p2p': {
    title: 'O que é P2P?',
    summary: 'Conexão direta entre navegadores sem servidor central.',
    link: '/ajuda#p2p'
  },
  'cid': {
    title: 'Root CID',
    summary: 'O identificador único da versão atual do seu banco de dados.',
    link: '/ajuda#fireproof'
  }
}
```

---

## 🛠️ Detalhes de Componentização

### Componente `InfoBubble`
- Um pequeno elemento HTML que renderiza um `(?)`.
- Ao clicar, abre um `Modal` ou `Toast` persistente com o sumário do `HelpMap` e o link "Ler Manual completo".

### Persistência do Estado
- `localStorage.setItem('agenda_onboarding_done', 'true')` após conclusão.
- Função `App.resetOnboarding()` para limpar a flag e recarregar a página.

---

## 🧪 Estratégia de Testes

1.  **Primeiro Acesso**: Limpar LocalStorage e validar se o tour inicia automaticamente.
2.  **Navegação**: Verificar se os links dos tooltips caem nas âncoras corretas do manual.
3.  **Responsividade**: Testar o tour em telas mobile (elementos podem ficar escondidos pelo teclado ou sidebar).
4.  **Performance**: Garantir que o carregamento da biblioteca de tour não atrase o First Paint do app.

---

## 📅 Roadmap de Entrega
1.  **Setup de Rota e Manual Base** (Markdown).
2.  **Implementação do HelpMap e InfoBubbles**.
3.  **Engine de Tour Integrada**.
4.  **Polimento Visual e Ilustrações**.
