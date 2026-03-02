# 30 - 📱 Feature: Definir Página Inicial do PWA

**Labels:** `enhancement`, `pwa`, `ux`

## Qual a motivação desta funcionalidade?
Atualmente, ao abrir o aplicativo instalado como PWA, ele pode abrir na última página acessada ou em uma página padrão genérica. Precisamos investigar a possibilidade técnica de forçar a tela inicial ao abrir o aplicativo pelo ícone da tela inicial do celular (PWA), para garantir uma experiência mais controlada e previsível (por exemplo, sempre abrir na "Minha Agenda" ou "Dashboard").

## Requisitos Técnicos
1. **Investigar manifest.json**: Analisar se o parâmetro `start_url` no arquivo `manifest.json` do PWA é respeitado de forma confiável pelo Android e iOS.
2. **Tratamento de Rota (Router.js)**: Validar se a rota especificada no `start_url` inicia corretamente o roteamento da SPA (ex: `start_url: "/#/"` ou `start_url: "/#/agenda"`).
3. **Teste Cross-Browser**: Confirmar comportamento no Chrome/Edge (Android) e Safari (iOS).
4. **Implementação**: Ajustar o `manifest.json` e, se necessário, o redirecionamento inicial no `main.js` ou `Router.js` para garantir que a inicialização do PWA respeite essa definição sem prejudicar o uso em abas normais do navegador.
