# Changelog

Este arquivo mantém um registro histórico de todas as mudanças relevantes realizadas no projeto pela equipe (seja de humanos e de Inteligências Artificiais). 

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/). Ele prioriza as últimas alterações sempre adicionadas ao topo, sendo divididas por tags indicativas como `[Adicionado]`, `[Alterado]`, `[Removido]` e `[Corrigido]`.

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
