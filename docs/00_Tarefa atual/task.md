# Tarefa: 🧹 Refatoração: Expansão do Módulo de Utilidades (Utils) e Limpeza do Main

## 🎯 Objetivo
Promover uma refatoração arquitetural "enxugando" o `main.js` e as *Pages*, movendo lógicas de suporte puramente táticas para arquivos especialistas na pasta `js/utils/`, seguindo os princípios de SRP (Single Responsibility Principle) e Clean Code.

## 🛠️ Problema Atual
O arquivo `js/main.js` cresceu além do ideal (passando de 800 linhas), contendo lógicas mistas de inicialização, PWA, logs e helpers UI. Isso dificulta a manutenção e torna o código menos testável.

## 📋 Checklist de Execução

### 1. Desacoplamento de Logs
- [ ] Criar `js/utils/logger.js`.
- [ ] Mover lógica de interceptação de console e exibição visual do `main.js`.
- [ ] Inicializar via `Logger.init()` no boot do app.

### 2. Gestão Centralizada de PWA
- [ ] Criar `js/utils/pwaManager.js`.
- [ ] Mover listeners de Service Worker e lógica de `beforeinstallprompt`.
- [ ] Centralizar a gestão da flag `deferredPrompt`.

### 3. Configurações e Constantes
- [ ] Criar `js/utils/constants.js`.
- [ ] Mover "Magic Numbers" e strings de configuração (Limites P2P, IDs de Room, Timouts).
- [ ] Substituir referências hardcoded por constantes exportadas.

### 4. Helpers de UI Global
- [ ] Criar `js/utils/ui-helpers.js`.
- [ ] Mover formatadores de badges e handlers genéricos de sidebar/UI.
- [ ] Unificar comportamentos visuais repetitivos entre páginas.

### 5. Validação de Esquemas (Puras)
- [ ] Criar `js/utils/schemaValidation.js`.
- [ ] Implementar validações de estrutura de objetos (ex: Propostas P2P).
- [ ] Isolar verificações do `IntegridadeService.js` para torná-lo um "Consumer" de validações.

### 6. Limpeza Final
- [ ] Reduzir `js/main.js` para focá-lo apenas em bootstrap de módulos vitais.
- [ ] Garantir que não existam ciclos de dependência reversa (Utils dependendo de Pages).

## ⚠️ Fora de Escopo (Out of Scope)
- ❌ **Refatoração de Services complexos**: O foco é em lógicas de suporte e helpers, não no motor de banco de dados ou rede em si.
- ❌ **Mudança de Design**: A interface deve permanecer idêntica; trata-se de uma refatoração puramente estrutural.

## Status 
- [x] **Plano de refatoração definido.**
- [ ] **Logger movido para utils.**
- [ ] **PWA Manager implementado.**
- [ ] **Main.js reduzido e testado.**
