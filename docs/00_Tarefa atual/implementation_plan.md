# Plano de Implementação Técnico — Refatoração e Limpeza de Arquitetura

Este documento detalha o plano para extrair lógicas utilitárias do `js/main.js` para módulos especialistas em `js/utils/`.

## ✅ Módulo 1: Logger (Interceptação de Console) [CONCLUÍDO]
**Destino**: `js/utils/logger.js`
- **O que sai do Main**: Funções que envelopam `console.log`, `info`, `warn` e `error`.
- **Interface**: 
  ```javascript
  export const Logger = {
    init: () => { ... },
    showLogModal: () => { ... }
  }
  ```

## ✅ Módulo 2: PWA Manager [CONCLUÍDO]
**Destino**: `js/utils/pwaManager.js`
- **O que sai do Main**: Eventos de `beforeinstallprompt`, `updatefound`, e lógica de instalação.
- **Interface**:
  ```javascript
  export const PWAManager = {
    init: () => { ... },
    install: async () => { ... },
    isInstallable: () => { ... }
  }
  ```

## ✅ Módulo 3: Configurações e Constantes [CONCLUÍDO]
**Destino**: `js/utils/constants.js`
- **O que sai de todo o App**: 
  - `P2P_MAX_PAYLOAD = 50000`
  - `TRYSTERO_ROOM = 'agenda-residencia-sync'`
  - `SYNC_INTERVAL = 30000`
- **Benefício**: Facilidade de ajuste fino da rede P2P em um único local.

## ✅ Módulo 4: UI Helpers [CONCLUÍDO]
**Destino**: `js/utils/ui-helpers.js`
- **O que sai das Pages/Main**:
  - `updateBadgeValue(id, value)`
  - `toggleSidebar()`
  - `formatDateShort(date)`

## ✅ Módulo 5: Schema Validation [CONCLUÍDO]
**Destino**: `js/utils/schemaValidation.js`
- **Objetivo**: Funções puras que validam se um objeto recebido via P2P segue a estrutura esperada (Propriedades obrigatórias, tipos de dados).
- **Exemplo**: `isValidProposal(obj)`, `isValidProfile(obj)`.

---

## 🧪 Estratégia de Verificação
1.  **Boot Stress Test**: Garantir que o app inicializa corretamente sem erros de importação após as extrações.
2.  **PWA Test**: Provocar uma atualização de Service Worker e validar se o manager intercepta e avisa o usuário.
3.  **Logs Test**: Executar `console.error` em uma página e verificar se aparece corretamente no modal de logs (agora via Utils).
4.  **Integridade**: Validar que as comunicações P2P continuam funcionando com as constantes movidas.

---

## 📅 Roadmap de Refatoração
1.  **Migração dos Logs** — ✅
2.  **Criação do Constants.js** — ✅
3.  **Implementação do PWAManager** — ✅
4.  **Extração de UI Helpers** — ✅
5.  **Extração de Schema Validations** — ✅
6.  **Finalização e Revisão do Main.js** — ✅
