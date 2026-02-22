# Documentação do App: Agenda Residência

> **🔗 Link oficial:** [agendaresidencia.netlify.app](https://agendaresidencia.netlify.app/)
> **📦 Repositório:** [github.com/RuanMedGar/Agenda-Resid-ncia](https://github.com/RuanMedGar/Agenda-Resid-ncia)
> **☁️ Hospedagem:** Netlify (deploy automático a cada push na branch `main`)

Este documento fornece às Inteligências Artificiais e humanos, um panorama geral rápido sobre o funcionamento, as características arquiteturais e as regras de negócio do aplicativo **Agenda Residência**. Essa leitura ajuda a garantir que manutenções futuras sejam feitas alinhadas à arquitetura do sistema.

---

## 1. O Que É o App?

O **Agenda Residência** é um aplicativo voltado para a construção e gestão do cronograma de Residências Médicas. A grande diferença desta aplicação para sistemas tradicionais é a sua **natureza colaborativa e descentralizada**.

Não existe um servidor central tradicional (Backend ou API centralizada) efetuando controle dos dados. Em vez disso, o sistema baseia-se fortemente em conexões **P2P (Peer-to-Peer)** e persistência em bancos de dados locais no navegador do próprio usuário.

## 2. Entidades Principais

A interface se divide nas seguintes entidades de domínio:

- **Instituições**: Responsáveis pelas residências (ex: Hospitais, Universidades).
- **Certames**: O evento de seleção em si (ex: Processo Seletivo do Ano X para a Instituição Y).
- **Programas**: As vagas e especialidades oferecidas num certame (ex: Cardiologia, Pediatria).
- **Votações**: Entidade que representa o núcleo de colaboração e tomada de decisão descentralizada no app.

## 3. Topologia e Descentralização

O sistema lida com dados que pertencem e interessam primariamente à comunidade atuante no ecossistema de residências, utilizando assim um forte mecanismo de consenso:

- Ações que criam, alteram ou deletam dados do domínio principal (como Certames e Instituições) não são efetuadas imediatamente.
- Toda ação gera uma **Proposta** ou **Votação** no sistema.
- Utiliza a biblioteca **Trystero** gerindo a camada de comunicação (via P2P) e interconectando os usuários conectados online.
- As votações propagadas pela rede permitem que outros usuários aprovem ou rejeitem propostas.
- Alcançando as condições de aprovação predeterminadas, o dado é efetivado e persistido localmente através dos objetos DAO de cada entidade (ex: `ProgramasDAO.js`), sendo salvo em *IndexedDB*.

## 4. Stack Tecnológico

1. **Frontend Puro**: Utilização de Vanilla JS, manipulação de DOM nativa, `index.html` básico, organizado nativamente em módulos ES6 (`js/main.js`).
2. **Armazenamento Descentralizado e Local**: Construção integral sem Backend convencional, dependendo fortemente de IndexedDB como base de leitura e P2P para sincronização.
3. **Padrão de Acesso a Dados (DAO)**: A abstração de busca e persistência é gerenciamento por arquivos baseados no padrão DAO (ex: `ProgramasDAO.js`, `VotacoesDAO.js`), isolando por completo as regras de busca e armazenado interno.
4. **CSS e Estetização**: Uso do **Tailwind CSS** (via CDN - como suporte rápido de design system e espaçamento), e arquivo `style.css` customizando recursos mais pesados, definindo identidade, variáveis ou efeito global de design.
5. **Roteamento Customizado Single Page**: A navegação gerida pela classe `Router` capta trocas de `#hash` na URL, despachando eventos e mudando views de forma fluída no DOM sem recarregar a tela inteira.

## 5. Autenticação e Identidade de Usuário

Replicando um comportamento Web3 sem dependências externas custosas, a identificação dos *Peers* é baseada num apelido (*nickname*) único e temporário escolhido pelo usuário no 1º acesso (registrado localmente pelo `indexedDB`). Os provedores do nó e a transmissão P2P lidam com a autoria das propostas sem controle governado de identidades (não há "Log in/senha").

## 6. Lógica de UI/UX Fundamental

Manutenções na UI devem respeitar e utilizar os padrões estabelecidos:

- **Tema e Identidade**: Tema escuro, texturas baseadas em _glassmorphism_, tipografia coesa e uso expressivo de emoções gráficas/emojis e mensagens toast para feedback em tela.
- **Estruturação de Layout**: Uso de Menu Lateral expansível/retrátil.
- **Badges de Notificação**: O sistema varre constantemente (ex: um Polling ou por eventos reativos da rede) por Votações pendentes para que o usuário seja alertado a olhar as novidades e propostas ativas dos outros *Peers*.
- **Telemetria de Rede UI**: Informação visível no *footer* da barra lateral indicando o Status real da abstração de rede Trystero e o quantitativo numérico (Nº de *Peers* em si conectados).

## 7. Mensagem Crítica Para Arquivos e IAs Modificadores

**Lembre-se:** A ausência de um repositório centralizado requer cuidado. Caso sua tarefa seja criar um evento ou preencher novos dados no ecossistema, **você NÃO deve escrever rotinas que tentem salvar esse dado localmente de forma autoritária.** Esse projeto funciona unicamente como uma malha participativa; a inserção ocorre ao se estruturar uma *Votação* e propaga-la usando a interface exposta no modulo de conectividade `NetworkService`, e que eventualmente consumada se tornará um DAO persistido em massa.

## 8. Diagrama do Banco de Dados (IndexedDB)

Abaixo encontra-se a modelagem de dados que reflete os *Object Stores* localizados em `js/db/ResidenciaDB.js`. O identificador principal (`id`) é gerado automaticamente como chave primária de todas as tabelas.

```mermaid
erDiagram
    INSTITUICOES ||--o{ CERTAMES : organiza
    INSTITUICOES {
        string id PK
        string sigla "Índice Único"
        string uf "Índice"
        string nome
    }
    
    CERTAMES ||--o{ ETAPAS : possui
    CERTAMES ||--|{ CERTAME_PROGRAMAS : "oferece (N:N)"
    CERTAMES {
        string id PK
        string instituicaoId FK
        number ano "Índice"
        number semestre "Índice"
    }
    
    ETAPAS {
        string id PK
        string certameId FK
        string etapaPaiId FK "Autorelacionamento"
        string nome
        date dataInicio
        date dataFim
    }
    
    PROGRAMAS ||--|{ CERTAME_PROGRAMAS : "pertence a (N:N)"
    PROGRAMAS {
        string id PK
        string especialidade "Índice Único"
        string preRequisitoId FK
        boolean acessoDireto "Índice"
    }

    CERTAME_PROGRAMAS {
        string id PK
        string certameId FK
        string programaId FK
    }

    VOTACOES {
        string id PK
        string uid "Global ID (Único)"
        string status "Índice"
        string entidade "Índice"
        string operacao
        json dados
    }
```

## 9. Arquitetura e Diagrama de Classes

O fluxo do sistema e modularidade se dão entre os controladores de interface (Views/Pages), os gerenciadores de dados locais (DAO) e a malha de conectividade cooperativa (Network e Votação). 

```mermaid
classDiagram
    class App {
        +init()
        +setupUsuario()
        +setupSidebar()
        +setupBadges()
        +setupLogs()
    }

    class Router {
        +init()
        +handleRoute(hash)
        +loadPage()
    }

    class NetworkService {
        +init()
        +conectar()
        +enviarMensagem(tipo, dados)
        +onMessage()
    }

    class VotacaoService {
        +init()
        +proporAlteracao(entidade, operacao, dados)
        +votar(votacaoId, voto)
        +verificarConsenso(votacaoId)
        +efetivarAlteracao(votacao)
    }

    class ResidenciaDB {
        +dbName
        +dbVersion
        +open()
        +transaction()
    }

    class DAOs_Aplicacao {
        <<Camada de Acesso>>
        +listar()
        +buscarPorId(id)
        +salvar(dados)
        +deletar(id)
    }

    App --> Router : Instancia Roteador
    App --> VotacaoService : Inicia Serviços P2P
    VotacaoService --> NetworkService : Submete ao Trystero
    VotacaoService --> DAOs_Aplicacao : Consulta/Efetiva Voto
    DAOs_Aplicacao --> ResidenciaDB : Inicia Transações DB
    Router --> DAOs_Aplicacao : Fornece Dados as Telas
```

## 10. Estrutura de Pastas e Arquivos

- **`/docs`**: Documentação referencial (Guias de IA, Changelog, Discussões, Arquitetura).
- **`index.html`**: Entrypoint e tela base (Sidebar, Modais e Áreas de renderização).
- **`style.css`**: Estilização base, *glassmorphism* e variáveis do projeto.
- **`/js/main.js`**: Ponto de partida lógico do aplicativo, configurador de views e do P2P.
- **`/js/pages/`**: Páginas do sistema injetadas dinamicamente via Roteador.
- **`/js/components/`**: Módulos globais e serviços independentes do DOM (como o `Router`).
- **`/js/db/`**: Banco Local (IndexedDB) e Serviços de Rede (P2P).
- **`/js/db/daos/`**: Todas as abstrações e rotinas de acesso às entidades de negócio.
- **`/js/utils/`**: Funções utilitárias comuns.
