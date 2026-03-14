# Tarefa: ✨ Sistema de Educação do Usuário (Onboarding + Manual)

## 🎯 Objetivo
Reduzir a barreira de entrada e educar o usuário sobre os conceitos inovadores do app (P2P, Local-first, Votação Descentralizada) através de um tour interativo e uma Central de Ajuda detalhada.

## 🛠️ Problema Atual
O Agenda Residência utiliza tecnologias que rompem com o modelo tradicional de "conta e servidor". Usuários novos podem ficar confusos sobre como os dados são salvos, por que não precisam de login e como funciona a rede P2P de médicos.

## 📋 Checklist de Execução

### 1. Central de Ajuda (Manual)
- [ ] Criar a rota `/ajuda` no `Router.js`.
- [ ] Implementar a página de Manual com conteúdo Markdown sobre P2P, Soberania de Dados, Consenso e Backups.
- [ ] Adicionar botão de acesso na Sidebar e na página "Sobre".

### 2. Onboarding Interativo (Tour)
- [ ] Escolher e integrar uma engine de tour (Ex: Shepherd.js ou customizada).
- [ ] Implementar os passos do tour: Identidade (UUID), Ícone de Rede e Propostas de Votos.
- [ ] Garantir que o tour dispare apenas no primeiro acesso (via `localStorage`).
- [ ] Adicionar opção "Refazer Tutorial" no menu de ajuda.

### 3. Tooltips Contextuais (Educação JIT)
- [ ] Criar o componente utilitário `InfoBubble(termId)`.
- [ ] Criar o mapeamento centralizado de termos em `js/utils/help-map.js`.
- [ ] Espalhar ícones `(?)` em pontos críticos: Status WebRTC, Root CID no Dashboard e Fluxo de Votação.

### 4. Polimento e UX
- [ ] Integrar ilustrações educativas nas seções do manual.
- [ ] Garantir responsividade total do manual e do tour em dispositivos mobile.
- [ ] Validar acessibilidade (Aria-labels nos tooltips e tour).

## ⚠️ Fora de Escopo (Out of Scope)
- ❌ **Suporte via Chat em tempo real:** A ajuda é estática e educativa, não um suporte técnico direto.
- ❌ **Tradução para outros idiomas:** Inicialmente apenas em Português (PT-BR).

## Status 
- [x] **Plano de sistema definido/unificado.**
- [ ] **Infraestrutura de ajuda (rota/página) em desenvolvimento.**
- [ ] **Engine de onboarding em fase de testes.**
