# 31 - 📱 Feature: Botão de Instalação do PWA na Interface

**Labels:** `enhancement`, `pwa`, `ux`

## Qual a motivação desta funcionalidade?
Atualmente, se o navegador não sugerir ativamente a instalação do PWA, o usuário pode não saber que é possível instalar o "Agenda Residência" como um aplicativo no seu dispositivo (celular ou desktop). Precisamos providenciar um botão visível na interface que, quando clicado, acione o prompt de instalação nativo do navegador para o PWA.

## Requisitos Técnicos
1. **Interceptar `beforeinstallprompt`**: Adicionar um `event listener` global para o evento `beforeinstallprompt`. Ao disparar, precisamos impedir o comportamento padrão e guardar a referência do evento.
2. **Exibir o Botão**: Somente mostrar o botão de "Instalar App" (pode ser na Sidebar ou no Menu Perfil) caso o evento `beforeinstallprompt` tenha sido interceptado e o app ainda não esteja instalado.
3. **Acionar o Prompt**: Ao clicar no botão, executar o método `prompt()` do evento guardado. Em seguida, processar o resultado da promessa (`userChoice`) para identificar se o usuário aceitou a instalação.
4. **Ocultar Botão Pós-Instalação**: Se instalado (ou ao disparar o evento `appinstalled`), o botão deve sumir definitivamente da UI para evitar confusão.
