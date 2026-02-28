# Changelog

Este arquivo mantém um registro histórico de todas as mudanças relevantes realizadas no projeto pela equipe (seja de humanos e de Inteligências Artificiais). 

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/). Ele prioriza as últimas alterações sempre adicionadas ao topo, sendo divididas por tags indicativas como `[Adicionado]`, `[Alterado]`, `[Removido]` e `[Corrigido]`.

---
## [2026-02-28 02:40] - Expansão de Base de Conhecimento
- **Técnico:** Criado `docs/technical/tech_cheat_sheet.md` (Snippets, Componentes, Tokens).
- **Git:** Criado `docs/planning/git_branches.md` para mapeamento de branches.

---
## [2026-02-28 02:30] - Gestão de Conhecimento
- **Git:** Criado `docs/planning/git_branches.md` para mapeamento persistente de branches.
- **Sentinela:** Integrada regra de Index para arquivos >1500 linhas (aplicado em `CertamesPage.js`).

---
## [2026-02-28 02:25] - Modularização CSS v5
- **Estruturação:** Divisão do `style.css` em módulos (`base`, `layout`, `components`, etc.).
- **Otimização:** Limpeza de estilos redundantes e centralização em `/css/`.
- **PWA:** Atualização do Service Worker para cachear novos módulos (v5).

---
## [2026-02-28 02:20] - Refatoração CSS e Identidade Visual v4
- **Refactor 2.0:** Sistematização de tokens (cores, sombras, bordas) no `style.css`.
- **Identidade Visual:** Atualização para azul corporativo (#2258a9) em todo o sistema.
- **Eficiência:** Unificação de seletores de tabelas mobile e botões.
- **PWA:** Novos ícones PNG e atualização do Service Worker para cache v4.

---
## [2026-02-27 18:45] - Hotfix: Correção de Navegação em Certames

### [Corrigido]
- **Navegação de Tabela:** Corrigido bug onde cliques em linhas da tabela de certames redirecionavam para a página errada (Minha Agenda) devido a espaços adicionais nas URLs de hash (`# / certames`).
- **Compartilhamento:** Corrigida a URL gerada pelo botão de compartilhamento que também continha espaços inválidos.

---

### [Adicionado]
- **Feature 21 (Nome Descritivo Backup):** A formatação do download do JSON de backup agora inclui o nome do usuário, a data e a hora atual (`backup_agenda_residencia_<usuario>_<YYYY-MM-DD>_<HHMMSS>.json`). Isso ajuda a evitar que usuários sem querer sobrescrevam arquivos antigos ou não saibam distinguir os backups.

### [Alterado]
- **Migração de Issues:** Todas as documentações de tarefas e features em `.github/ISSUE/` foram convertidas de YAML (.yml) para Markdown (.md), otimizando a legibilidade e organização para consulta local. Os templates antigos (`blobimpressão`, etc.) mal nomeados foram limpos.

---
## [2026-02-25 14:10] - Expansão de Documentação e Diretrizes de Engenharia

### [Alterado]
- **Guia da IA:** Integração global de princípios de Clean Code, Refactoring e a "Metáfora dos Dois Chapéus" (MDC) para elevar a qualidade técnica e sustentabilidade do código.
- **Documentação do App:** Reestruturação profunda para detalhar a hierarquia de diretórios (js/) e fluxos internos de serviços (Network, Votação, Fireproof), convertendo tópicos curtos em explicações narrativas de sentido completo. Inclui Diagrama Mermaid da Arquitetura.
- **Milestones:** Expansão detalhada das metas e evoluções planejadas para governança, UX e segurança.

### [Adicionado]
- **Detalhamento Core:** Documentação técnica dos componentes `Router` e `EtapaTree`.

---

## [2026-02-24 00:20] - Upgrade da Interface de Apoio (PIX)

### [Adicionado]
- **Interface PIX Avançada:** Nova seção de doação com QR Code e Copia e Cola.
    - Integração com API de geração de QR Code dinâmico.
    - Botão de cópia rápida com feedback visual direto no botão (interação "wow").
    - Layout arredondado e minimalista seguindo as novas diretrizes de consistência.

---

## [2026-02-24 00:05] - Padronização Global e Refinamento de Menus Kebab

### [Corrigido]
- **Menus Kebab:** Correção da visibilidade e funcionalidade dos menus kebab (⋮) em tabelas. Resolvido o problema de corte (overflow) e sobreposição (z-index), garantindo que os menus flutuem corretamente sobre o conteúdo das linhas.

### [Alterado]
- **Design Minimalista (Emoji Only):** Os itens dos menus kebab agora exibem apenas emojis (✏️, 🗑️, ➕), removendo o rótulo textual para uma interface mais limpa e moderna. Acessibilidade preservada via atributo `title`.
- **Padronização e Consistência:** Refatoração completa de `CertamesPage`, `InstituicoesPage`, `ProgramasPage` e `EtapaTree` para garantir que todos utilizem a mesma estrutura HTML, CSS e comportamento de eventos.
- **Restauração Estética:** Reversão para a estética visual aprovada no commit `ef7be63` (fonte `1.2rem`, cores e transições).

### [Adicionado]
- **Regra de Consistência:** Inclusão da diretriz "Consistência de Interface Sempre" no `guia_da_ia.md`, formalizando que qualquer refinamento de componente deve ser replicado globalmente.

---


## [2026-02-23 10:10] - Consolidação Fireproof e Remoção IndexedDB

### [Removido]
- **IndexedDB Legado:** O motor de banco de dados original (`ResidenciaDB.js`) foi completamente removido do projeto.
- **Lógica de Migração:** Removida a rotina de shadow migration no `FireproofService.js` que movia dados do IndexedDB legado, uma vez que o sistema agora opera exclusivamente sobre Fireproof.

### [Alterado]
- **Documentação:** Atualizado `documentacao_do_app.md` para refletir o Fireproof como único motor de persistência e sincronização.

### [Corrigido]
- **Erro "Votação não encontrada":** Resolvido bug de sincronização onde documentos salvos com `id` mas sem `_id` geravam chaves incompatíveis no Fireproof. Agora o `FireproofService` garante que o `id` da aplicação seja usado como chave primária (`_id`), permitindo que propostas recebidas via rede sejam encontradas instantaneamente para votação em todos os peers.
- **Erro de Codificação CBOR:** Resolvido o erro `unsupported type: Date` ao criar propostas. Todos os campos de data no `VotacaoService` e nos DAOs agora utilizam explicitamente o formato `.toISOString()` para garantir compatibilidade com o motor de persistência do Fireproof.

### [Corrigido]
- **Foco nos Filtros:** Resolvido bug onde a digitação nos campos de busca (Instituições e Programas) era interrompida após cada letra devido à re-renderização total do container. Agora, apenas os resultados são atualizados, preservando o foco e a posição do cursor.

### [Adicionado]
- **Dashboard de Rede Integrado:** O modal de status P2P agora exibe a lista de pares conectados e vistos recentemente diretamente, sem necessidade de cliques adicionais.
- **Contador de Pares:** O ícone flutuante de rede agora exibe um badge com o número total de peers conectados em tempo real.

---


## [2026-02-23 09:35] - Refatoração de UI e Regras de Governança

### [Alterado]
- **Instituições como Tabela:** A página de Instituições foi convertida de cards para visualização em tabela (seguindo o padrão dos Programas), proporcionando uma leitura mais densa e organizada.
- **Padronização de Formulários:** Removida a indicação textual "(opcional)" dos labels em todo o sistema. Agora, apenas campos obrigatórios são sinalizados com um asterisco (`*`).
- **Limitação de Justificativa:** O campo de justificativa em todas as propostas agora tem um limite máximo de 140 caracteres, incentivando mensagens objetivas.

### [Resolvidos]
- ~~Contador de peers no ícone flutuante.~~ (Adicionado em 2026-02-23)
- ~~Perda de foco nos filtros após digitar uma letra.~~ (Corrigido em 2026-02-23)
- ~~Lista de pares integrada no modal de status de rede.~~ (Refatorado em 2026-02-23)
- ~~Página "Sobre" e Regras de Governança.~~ (Criada em 2026-02-23)
- ~~Filtro de busca na página de Instituições.~~ (Adicionado em 2026-02-23)
- ~~UI Minimalista: Logs e Status movidos para botão flutuante.~~ (Refatorado em 2026-02-23)
- ~~Autocompletar na seleção de Instituição em Certames.~~ (Implementado em 2026-02-23)
- ~~As instituições são exibidas na página de instituições ainda usando cards.~~ (Convertido para tabela em 2026-02-23)
- ~~O máximo de caracteres na justificativa deve ser 140.~~ (Limitado em 2026-02-23)
- ~~Padronização de labels: indicação (opcional) vs asterisco.~~ (Padronizado apenas com * para obrigatórios em 2026-02-23)
- ~~Página de programas exibindo abas e cards ao invés de sessões e tabelas.~~ (Corrigido em 2026-02-23)
- ~~Perda de ID na edição de etapas e outros objetos.~~ (Corrigido em 2026-02-23)
- ~~Filtro de pesquisa disparando com menos de 3 letras.~~ (Corrigido em 2026-02-23)

---

## [2026-02-23 09:25] - Justificativa Obrigatória em Propostas

### [Adicionado]
- **Justificativa Obrigatória:** O campo de justificativa agora é obrigatório para qualquer proposta (criação, edição ou exclusão).
- **Validação de Conteúdo:** Adicionada regra que exige no mínimo 5 caracteres para garantir que o motivo seja minimamente explicado.
- **Feedback na UI:** Campos marcados com indicador de obrigatoriedade e validações via Toast em todos os formulários (`Instituições`, `Certames`, `Programas` e `Etapas`).
- **Autocompletar em Certames:** O dropdown de Instituições foi substituído por um campo de busca inteligente (datalist), facilitando a seleção em listas extensas e padronizando a experiência de filtros.

---

## [2026-02-23 08:55] - Correção de Bugs de Persistência e UI

### [Corrigido]
- **Perda de IDs na Edição:** Resolvido bug crítico em todos os DAOs (`EtapasDAO.js`, `CertamesDAO.js`, `InstituicoesDAO.js`, `ProgramasDAO.js` e `CertameProgramasDAO.js`) onde o ID do objeto era perdido ou sobrescrito por `undefined` durante operações de atualização (`atualizar`). Agora o ID é injetado explicitamente após o merge dos dados.
- **Índice Corrompido no DB:** Corrigido erro de digitação em `ResidenciaDB.js` que tentava criar o índice `idx_certame_pai` na store de `certames` em vez da store de `etapas`.
- **Filtro de Programas:** O campo de busca na página de Programas agora respeita a regra de disparar somente após o 3º caractere, evitando lentidão na interface em catálogos extensos.
- **VotacaoService:** Corrigida chamada de método inexistente `EtapasDAO.listarPorCertame` para o nome correto `EtapasDAO.buscarPorCertame`.

---

## [2026-02-22 16:18] - Deploy no Netlify

### [Adicionado]
- Publicação do app em [agendaresidencia.netlify.app](https://agendaresidencia.netlify.app/) via Netlify com deploy automático a partir do repositório GitHub.
- Link oficial e informações de hospedagem adicionados ao topo de `documentacao_do_app.md`.

## [2026-02-22 15:57] - Correção do NetworkService P2P

### [Corrigido]
- Reescrita completa de `NetworkService.js` seguindo a abordagem comprovada do `medchat.html`: import do pacote base Trystero via unpkg, conexão única e estável, sem cycling de estratégias, sem relays customizados, APP_ID fixo e consistente.

### [Removido]
- Exclusão de `NetworkService.old` e `NetworkService.old2` (versões anteriores não-funcionais com múltiplas estratégias e cycling agressivo).

## [2026-02-22 15:43] - Atualização de Diretrizes

### [Adicionado]
- Inserção da diretriz comportamental "Ordenação Recente Primeiro" definindo que as alterações no changelog devem estar com as mais novas grafadas no topo.

## [2026-02-22 15:42] - Documentação de IAs

### [Alterado]
- Refatoração da arquitetura movendo todos os arquivos `*DAO.js` para a nova subpasta `js/db/daos/`, e atualização dos respectivos imports em todo o sistema (`pages/`, `main.js`, documentação etc.) para maior organização.

### [Adicionado]
- Inserção de diretriz exigindo o mínimo de texto possível e estruturação em tópicos para simplificação de documentações geradas pela IA.
- Inclusão da nova seção **Diretrizes Comportamentais** em `guia_da_ia.md`, onde IAs deverão atualizar as regras de comportamento fornecidas pelo usuário em tempo real.
- Criação inicial de arquivos padronizados de documentação visando guiar o fluxo das Inteligências Artificiais colaboradoras: `guia_da_ia.md`, `changelog.md` e `discussao_de_projeto.md`.
- Adição da base documental explicativa referente à arquitetura do projeto e características descentralizadas no novo guia `documentacao_do_app.md`.

### [Alterado]
- Normalização e padronização (layout, hierarquia de títulos, coerência gramatical em português e referenciamento interno) integrando todos os quatro documentos recém-criados em `docs/`.
