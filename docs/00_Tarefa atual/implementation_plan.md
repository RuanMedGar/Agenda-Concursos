# Plano de Implementação Técnico — Refatoração e Limpeza de Arquitetura

Este documento detalha o plano para extrair lógicas utilitárias do `js/main.js` para módulos especialistas em `js/utils/`.

## ~~✅ Módulo 9: Padronização de Page Controllers [CONCLUÍDO]~~
**Objetivo**: Centralizar utilitários duplicados e automatizar o ciclo de vida das páginas (limpeza de memória e UI).
- ~~**✅ Base Utilities (`js/utils/pageUtils.js`)**:~~
  - ~~`escapeHtml`: Eliminar a duplicação da função de sanitização presente em quase todas as páginas.~~
  - ~~`setupFAB(action, icon, title)`: Substituir o disparo manual de `CustomEvent('update-fab')` por um helper simples de uma linha.~~
  - ~~`renderState(container, type)`: Padronizar o HTML de "Carregando" e "Lista Vazia" (CSS e Ícones) em todo o app.~~
- ~~**✅ Automatic Cleanup (Gestão de unmount)**:~~
  - ~~**Modal Safe-Close**: Garantir que `modal.close()` seja chamado ao trocar de rota, evitando "modais fantasmas" sobre a nova página.~~
  - ~~**Memory Safety**: Padronizar a desconexão de `Fireproof.subscribe()` para evitar múltiplos renders e vazamento de memória.~~
  - ~~**FAB Reset**: Garantir que o botão flutuante seja escondido automaticamente ao navegar para páginas informativas (ex: Sobre).~~

## ~~✅ Módulo 10: Reorganização da Estrutura de Pastas [CONCLUÍDO]~~
**Objetivo**: Melhorar a "discovery" do código e separar componentes genéricos de lógicas de negócio específicas.
- ~~**✅ UI vs Features**: Subdividir `js/components/` em `/ui` (genéricos: Modal, Toast) e `/features` (complexos: ConnectionModal, EtapaTree).~~
- ~~**✅ Domain Services**: Avaliar a separação em `js/db/services/` entre serviços de Infraestrutura (P2P, Storage) e serviços de Domínio (Votacao, Integridade).~~
  - *Nota: Estrutura Services/DAO já estava sólida, foco foi na reorganização dos components.*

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
1.  ~~**Módulos 1 a 5** — ✅ CONCLUÍDO~~
2.  ~~**Módulo 6: Consolidação de Modais** — ✅ CONCLUÍDO~~
3.  ~~**Módulo 7.1: Desmembramento da `CertamesPage`** — ✅ CONCLUÍDO~~
4.  ~~**Módulo 7.2: Refatoração da `BatchImportPage`** — ✅ CONCLUÍDO~~
5.  ~~**Módulo 8: Melhoria do Modal.js** — ✅ CONCLUÍDO~~
6.  ~~**Módulo 9: Padronização de Controladores** — ✅ CONCLUÍDO~~
7.  ~~**Módulo 12: Expansão (Instituições/Programas)** — ✅ CONCLUÍDO~~
8.  ~~**Módulo 10: Reorganização de Pastas** — ✅ CONCLUÍDO~~
9.  ~~**✅ Módulo 11: Refatoração de CSS [CONCLUÍDO]**~~

---

## ~~✅ Módulo 11: Refatoração de CSS e Arquitetura Modular [CONCLUÍDO]~~
**Objetivo**: ~~Fragmentar o arquivo `css/components.css` (atualmente massivo) em uma estrutura modular e escalável.~~
- ~~**✅ Ações**:~~ 
  - ~~**✅ Categorização**: Criar pastas para organizar os estilos:~~
    - ~~`/css/base/`: Reset, variáveis globais (tokens) e tipografia base.~~
    - ~~`/css/components/`: Estilos atômicos (botões, inputs, badges, cards, checkboxes).~~
    - ~~`/css/layout/`: Estrestrutas globais (sidebar, navbar, main-container).~~
    - ~~`/css/features/`: Componentes complexos (Modais, Toasts, EtapaTree).~~
    - ~~`/css/pages/`: Ajustes específicos de página.~~
  - ~~**✅ Unificação de Tokens**: Garantir que cores e espaçamentos usem variáveis do `:root`.~~
  - ~~**✅ Identidade Visual**: Implementação da fonte Atkinson Hyperlegible e paleta Azure Professional.~~

## ~~✅ Módulo 12: Expansão da Modularização (Próximas Páginas) [CONCLUÍDO]~~
**Objetivo**: Aplicar o padrão de refatoração da `CertamesPage.js` nas demais páginas.
- ~~**✅ Alvos**: `InstituicoesPage.js`, `ProgramasPage.js`, `VotacoesPage.js` e `AgendaPage.js`.~~
- ~~**✅ Padronização**:~~
  - ~~**PageUtils**: Uso massivo de `renderState`, `setupFAB`, `bindKebabEvents` e `escapeHtml`.~~
  - ~~**Unmount Simplificado**: Limpeza manual removida (automática via Router).~~
  - ~~**Redução de Código**: Remoção de funções utilitárias locais duplicadas.~~
