# 07 - 🧹 Refatoração: Expansão do Módulo de Utilidades (Utils) e Limpeza do Main

**Labels:** `refactoring`, `clean-code`, `architecture`

## Descrição do Problema
Como notado de forma assertiva durante o desenvolvimento da `feature/changelog-pwa`, pequenas funções de utilidade global costumam ficar "perdidas" ou engessadas no `js/main.js` (que hoje já passa das 800 linhas) ou dentro das classes das Páginas. 

Nosso diretório `js/utils/` começou tímido, mas provou ser ótimo para armazenar arquivos inertes e "Puras" (sem estados), que prestam serviço ao ecossistema inteiro. 

Seguindo o princípio de *Single Responsibility* (SRP) e do *Clean Code*, precisaremos promover uma refatoração arquitetural "enxugando" o `main.js` e as *Pages*, movendo lógicas de suporte puramente táticas para arquivos especialistas na pasta `js/utils/`.

## Lógicas Candidatas para ir ao `js/utils/`

1. **`js/utils/logger.js`**:
   - Mover os quase ~100 linhas relativas ao `setupLogs()`.
   - Essa "utilidade" captura `console.log`, `warn` e `error` nativos e imprime no modal visual, sendo fundamental para o APP mas poluindo a classe central de boot (`App` no main.js).

2. **`js/utils/pwaManager.js`**:
   - Centralizar todas as rotinas que escutam os eventos de vida do Service Worker (`updatefound`, `installed`) e que interceptam o prompt nativo de instalação do `beforeinstallprompt`. A inicialização chamaria só `PWAManager.init()`.

3. **`js/utils/constants.js` (ou `config.js`)**:
   - Remover os "Magic Numbers" polvilhados nos arquivos: os limites de payloads P2P de (ex: `50000` bytes do *IntegridadeService*), as strings de *Room* do Trystero (`APP_ID = 'agenda-residencia-sync'`), e tempos de pooling. Ficarão todos num local de configuração fácil de alterar caso mudemos a estrutura da sub-rede.

4. **`js/utils/ui-helpers.js`**:
   - Lógicas globais visuais simples e repetidas: formatadores de badges, handlers para botões de abrir/fechar sidebar, manipulações que são comuns em toda página mas que não se qualificam como "Componente Complexo" da pasta `components/`.

5. **`js/utils/schemaValidation.js`**:
   - Em adição e suporte à *Issue Crítica nº 06 (Sistema Imune P2P)*. Os métodos puros que pegarão um Objeto e checarão: "tem ID String?", "tem as keys XYZ?", em Vanilla JS, deveriam residir idealmente num modulo específico isolado e puramente testável dentro de Utils, deixando o `IntegridadeService.js` no papel de Service *chamador*, e não de validador hardcoded.

## Critérios de Aceite
- O arquivo `js/main.js` deve sofrer uma redução drástica (Ideal: menos de ~400 linhas), focando exclusivamente no *boot* geral e *bootstrap* dos módulos vitais (Banco de Dados, Rotas e Sessão).
- Arquivos de *utils* não devem possuir ciclos de dependência reversa onde eles requerem arquivos maiores de Páginas para funcionar (Devem ser dependências de folha puras/downwards).
- Nenhum import de rotas e rotinas de PWA deve quebrar após remanejamento e os `Toasts` visuais devem funcionar como antes.
