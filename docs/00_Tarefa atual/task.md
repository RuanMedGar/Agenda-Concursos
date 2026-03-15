# Tarefa: 🧹 Refatoração: Expansão do Módulo de Utilidades (Utils) e Limpeza do Main

## 🎯 Objetivo
Promover uma refatoração arquitetural "enxugando" o `main.js` e as *Pages*, movendo lógicas de suporte puramente táticas para arquivos especialistas na pasta `js/utils/`, seguindo os princípios de SRP (Single Responsibility Principle) e Clean Code.

## 🛠️ Problema Atual
O arquivo `js/main.js` cresceu além do ideal (passando de 800 linhas), contendo lógicas mistas de inicialização, PWA, logs e helpers UI. Isso dificulta a manutenção e torna o código menos testável.

## 📋 Checklist de Execução

### ~~1. Desacoplamento de Logs~~
- ~~[x] Criar `js/utils/logger.js`.~~
- ~~[x] Mover lógica de interceptação de console e exibição visual do `main.js`.~~
- ~~[x] Inicializar via `Logger.init()` no boot do app.~~

### ~~2. Gestão Centralizada de PWA~~
- ~~[x] Criar `js/utils/pwaManager.js`.~~
- ~~[x] Mover listeners de Service Worker e lógica de `beforeinstallprompt`.~~
- ~~[x] Centralizar a gestão da flag `deferredPrompt`.~~

### ~~3. Configurações e Constantes~~
- ~~[x] Criar `js/utils/constants.js`.~~
- ~~[x] Mover "Magic Numbers" e strings de configuração (Limites P2P, IDs de Room, Timouts).~~
- ~~[x] Substituir referências hardcoded por constantes exportadas.~~

### ~~4. Helpers de UI Global~~
- ~~[x] Criar `js/utils/ui-helpers.js`.~~
- ~~[x] Mover formatadores de badges e handlers genéricos de sidebar/UI.~~
- ~~[x] Unificar comportamentos visuais repetitivos entre páginas.~~

### ~~5. Validação de Esquemas (Puras)~~
- ~~[x] Criar `js/utils/schemaValidation.js`.~~
- ~~[x] Implementar validações de estrutura de objetos (ex: Propostas P2P).~~
- ~~[x] Isolar verificações do `IntegridadeService.js` para torná-lo um "Consumer" de validações.~~

### ~~6. Limpeza Final~~
- ~~[x] Reduzir `js/main.js` para focá-lo apenas em bootstrap de módulos vitais.~~
- ~~[x] Garantir que não existam ciclos de dependência reversa (Utils dependendo de Pages).~~

## ⚠️ Fora de Escopo (Out of Scope)
- ❌ **Refatoração de Services complexos**: O foco é em lógicas de suporte e helpers, não no motor de banco de dados ou rede em si.
- ❌ **Mudança de Design**: A interface deve permanecer idêntica; trata-se de uma refatoração puramente estrutural.

## Status 
- ~~[x] **Plano de refatoração definido.**~~
- ~~[x] **Logger movido para utils.**~~
- ~~[x] **PWA Manager implementado.**~~
- ~~[x] **Main.js reduzido e testado.**~~
- ~~[x] **PageUtils implementado e integrado.**~~
- ~~[x] **Global UI Cleanup centralizado no Router.**~~
