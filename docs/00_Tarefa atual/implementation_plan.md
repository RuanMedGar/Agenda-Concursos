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

# Fase 2: Modais e Componentes de Página

Este tópico detalha a migração de modais legados para o componente central `Modal`, a extração de formulários complexos e a padronização dos controladores de página para reduzir o acoplamento.

## ⚙️ Módulo 6: Consolidação do Sistema de Modais
**Objetivo**: Eliminar manipulações diretas de DOM (`modal-overlay`) e garantir consistência visual no fluxo de entrada.
- **Main.js**: Migrar o `mostrarModalBoasVindas()` para usar `modal.open()`.
- **UIHelpers.js**: Migrar o `showPeersModal()` para usar `modal.open()`.
- **AboutPage.js**: Garantir que o `abrirChangelog()` e `abrirSobre()` usem o componente central.

## ⚙️ Módulo 7.1: Desmembramento da `CertamesPage.js` [EM ANDAMENTO]
**Objetivo**: Reduzir a complexidade do arquivo principal (>1300 linhas).
- **✅ Componentes Já Extraídos**:
  - `CertameForm.js`: Criação e edição de dados gerais.
  - `EtapaForm.js`: Cronograma e marcos.
  - `CertameDetailView.js`: Template principal de detalhes.
- **⏳ Pendente (Fase Atual)**:
  - **Extração de Vagas**: Criar `js/components/forms/VagasForm.js` para gerenciar vagas por programa (Especialidades).
  - **Extração de Perfis**: Criar `js/components/forms/PerfilForm.js` para gerenciar perfis de candidatos.
  - **Limpeza de Bindings**: Migrar a lógica de `bindDetailEvents` para sub-componentes ou helpers.
  - **Utilitários**: Mover filtros de cronograma para `pageUtils.js`.

## ✅ Módulo 7.2: Refatoração da `BatchImportPage.js` [CONCLUÍDO]
**Objetivo**: Organizar o fluxo de trabalho de importação em lote (>1400 linhas).
- **Componentização de Abas**: Renderizadores movidos para `js/components/import/` (`ImportInputTab.js`, `ImportDraftTab.js`, `ImportValidationTab.js`).
- **Isolamento de Domínio**: Criado `js/db/services/BatchNormalizationService.js` para gerenciar auto-correção, vínculos fonéticos e Quick Fixes.
- **Limpeza de Estado**: Controlador de página agora delega renderização e normalização, focando apenas na coordenação do fluxo.

## ⚙️ Módulo 8: Melhoria do Componente Modal (DX)
**Objetivo**: Tornar o uso do Modal menos imperativo, eliminando a busca manual por elementos via `document.getElementById` após abrir modais.
- **Event Delegation**: Permitir passar um mapa de eventos `{ selector: callback }` no `modal.open`.
- **Form Auto-binding**: Método para extrair `FormData` automaticamente.
- **Fragment Support**: Permitir injeção de `DocumentFragment` ou `HTMLElement` em vez de apenas strings HTML.

## ⚙️ Módulo 9: Padronização de Page Controllers
**Objetivo**: Centralizar utilitários duplicados e automatizar o ciclo de vida das páginas (limpeza de memória e UI).
- **Base Utilities (`js/utils/pageUtils.js`)**:
  - `escapeHtml`: Eliminar a duplicação da função de sanitização presente em quase todas as páginas.
  - `setupFAB(action, icon, title)`: Substituir o disparo manual de `CustomEvent('update-fab')` por um helper simples de uma linha.
  - `renderState(container, type)`: Padronizar o HTML de "Carregando" e "Lista Vazia" (CSS e Ícones) em todo o app.
- **Automatic Cleanup (Gestão de unmount)**:
  - **Modal Safe-Close**: Garantir que `modal.close()` seja chamado ao trocar de rota, evitando "modais fantasmas" sobre a nova página.
  - **Memory Safety**: Padronizar a desconexão de `Fireproof.subscribe()` para evitar múltiplos renders e vazamento de memória.
  - **FAB Reset**: Garantir que o botão flutuante seja escondido automaticamente ao navegar para páginas informativas (ex: Sobre).

## ⚙️ Módulo 10: Reorganização da Estrutura de Pastas
**Objetivo**: Melhorar a "discovery" do código e separar componentes genéricos de lógicas de negócio específicas.
- **UI vs Features**: Subdividir `js/components/` em `/ui` (genéricos: Modal, Toast) e `/features` (complexos: ConnectionModal, EtapaTree).
- **Domain Services**: Avaliar a separação em `js/db/services/` entre serviços de Infraestrutura (P2P, Storage) e serviços de Domínio (Votacao, Integridade).

---

# 📂 Avaliação da Estrutura de Pastas (Mental Model)

| Diretório | Status | Observação / Ação |
| :--- | :--- | :--- |
| `js/components/` | ⚠️ Misto | Atualmente mistura componentes atômicos (Toast) com órgãos complexos (ConnectionModal). Proposta: `/ui` vs `/features`. |
| `js/pages/` | ⚠️ Fat Pages | Controladores muito grandes. O Módulo 7 vai atacar isso extraindo sub-componentes. |
| `js/utils/` | ✅ Saudável | Centralização está funcionando bem. Deve continuar crescendo conforme extraímos lógicas do `main.js`. |
| `js/db/` | ✅ Organizado | Divisão DAO/Service é clara. Apenas refinamento semântico no Módulo 10. |
| `js/vendor/` | ✅ Isolado | Bibliotecas externas estão bem localizadas, não poluem o `js/`. |

---

## 🧪 Estratégia de Verificação
1.  **Boot Stress Test**: Garantir que o app inicializa corretamente sem erros de importação após as extrações.
2.  **PWA Test**: Provocar uma atualização de Service Worker e validar se o manager intercepta e avisa o usuário.
3.  **Logs Test**: Executar `console.error` em uma página e verificar se aparece corretamente no modal de logs.
4.  **Integridade do Fluxo**: Validar se o cadastro de um certame do zero (novo modal/form) reflete corretamente no banco IndexedDB.

---

## 📅 Roadmap de Refatoração
1.  **Módulos 1 a 5** — ✅ CONCLUÍDO
2.  **Módulo 6: Consolidação de Modais** — ✅ CONCLUÍDO
3.  **Módulo 7.1: Desmembramento da `CertamesPage`** — 🔄 EM ANDAMENTO
4.  **Módulo 7.2: Refatoração da `BatchImportPage`** — ✅ CONCLUÍDO
5.  **Módulo 8: Melhoria do Modal.js** — ✅ CONCLUÍDO
6.  **Módulo 9: Padronização de Controladores** — 🔄 PENDENTE
7.  **Módulo 10: Reorganização de Pastas** — 🔄 PENDENTE
8.  **Módulo 11: Refatoração do `components.css`** — 🔄 PENDENTE
    - **Objetivo**: O arquivo `components.css` tornou-se massivo e difícil de manter.
    - **Ações**: 
      - Segmentar em arquivos menores por categoria (ex: `forms.css`, `modals.css`, `cards.css`, `buttons.css`).
      - Padronizar variáveis e tokens de design remanescentes.
      - Garantir que estilos específicos de componentes residam perto de seus respectivos arquivos JS ou em subpastas de CSS dedicadas.
