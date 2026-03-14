# Plano de Testes — Sistema de Educação do Usuário (Onboarding + Manual)

Este plano descreve como validar a jornada de aprendizado do usuário no app.

## 🧪 1. Testes de Onboarding (Primeiro Acesso)

### Inicialização
- [ ] Limpar `localStorage` e recarregar: o tour deve aparecer na primeira tela.
- [ ] Validar que o tour NÃO aparece se `agenda_onboarding_done` estiver como `true`.
- [ ] Testar fechamento prematuro: o usuário deve ser perguntado se deseja pular ou se o tour deve ser lembrado depois.

### Passos do Tour
- [ ] Validar se os diálogos do tour estão apontando corretamente para os elementos da UI (Anchor checking).
- [ ] Testar navegação Próximo/Anterior dentro do tour.
- [ ] Validar o passo de "Votação" simulando um clique guiado.

## 📱 2. Testes da Central de Ajuda

### Navegação
- [ ] Acessar `/ajuda` via Sidebar.
- [ ] Acessar `/ajuda` via link na página "Sobre".
- [ ] Testar âncoras internas: clicar em um link no sumário deve rolar a página para a seção correta.

### Conteúdo
- [ ] Validar se todas as imagens/ilustrações carregam corretamente.
- [ ] Checar links externos (GitHub do Trystero, MDN do IndexedDB).

## ⚡ 3. Testes de Tooltips Contextuais (InfoBubbles)

### Interação
- [ ] Clicar no `(?)` ao lado do Status de Rede: deve abrir popup com explicação P2P.
- [ ] Validar se o link "Saiba Mais" dentro do popup leva ao Manual na seção correta.
- [ ] Testar tooltips em mobile (Toque longo vs Toque simples).

### Integridade
- [ ] Garantir que o `HelpMap` tem definições para todos os IDs usados no código.
- [ ] Testar fallback: se uma `InfoBubble` for chamada com um ID inexistente, não deve quebrar a UI (exibir "Ajuda não encontrada").

## 📈 4. Critérios de Aceite
- [ ] 100% das âncoras de "Saiba Mais" nos tooltips devem funcionar.
- [ ] O tour deve ser concluído sem erros de console mesmo se o elemento alvo ainda estiver carregando.
- [ ] O manual deve ser legível em telas a partir de 320px de largura.
- [ ] A inclusão do sistema de ajuda não deve aumentar o bundle inicial do JS em mais de 15KB (gzip).
