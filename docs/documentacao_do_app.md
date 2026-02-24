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
- Alcançando as condições de aprovação predeterminadas, o dado é efetivado e persistido através dos objetos DAO de cada entidade (ex: `ProgramasDAO.js`), sendo salvo no **Fireproof**.

## 4. Stack Tecnológico

1. **Frontend Puro**: Utilização de Vanilla JS, manipulação de DOM nativa, `index.html` básico, organizado nativamente em módulos ES6 (`js/main.js`).
2. **Armazenamento Descentralizado**: Baseado em **Fireproof**, permitindo persistência local e sincronização P2P determinística.
3. **Padrão de Acesso a Dados (DAO)**: Abstração de persistência via DAOs (ex: `ProgramasDAO.js`), isolando as regras de negócio do motor de banco de dados.
4. **CSS e Estetização**: Uso do **Tailwind CSS** (via CDN - como suporte rápido de design system e espaçamento), e arquivo `style.css` customizando recursos mais pesados, definindo identidade, variáveis ou efeito global de design.
5. **Roteamento Customizado Single Page**: A navegação gerida pela classe `Router` capta trocas de `#hash` na URL, despachando eventos e mudando views de forma fluída no DOM sem recarregar a tela inteira.

## 5. Autenticação e Identidade de Usuário

Replicando um comportamento Web3, a identificação dos *Peers* é baseada num apelido (*nickname*) único e temporário escolhido pelo usuário no 1º acesso (registrado localmente pelo Fireproof).

## 6. Lógica de UI/UX Fundamental

Manutenções na UI devem respeitar e utilizar os padrões estabelecidos:

- **Tema e Identidade**: Tema escuro, texturas baseadas em _glassmorphism_, tipografia coesa e uso expressivo de emoções gráficas/emojis e mensagens toast para feedback em tela.
- **Estruturação de Layout**: Uso de Menu Lateral expansível/retrátil.
- **Badges de Notificação**: O sistema varre constantemente (ex: um Polling ou por eventos reativos da rede) por Votações pendentes para que o usuário seja alertado a olhar as novidades e propostas ativas dos outros *Peers*.
- **Consistência de Interface**: Toda refinamento ou alteração estética/funcional em um componente compartilhado (como o menu de ações "kebab") deve ser obrigatoriamente replicado em todas as instâncias do sistema para manter a uniformidade visual e de comportamento.
- **Telemetria de Rede UI**: Informação visível no *footer* da barra lateral indicando o Status real da abstração de rede Trystero e o quantitativo numérico (Nº de *Peers* em si conectados).

## 7. Mensagem Crítica Para Arquivos e IAs Modificadores

**Lembre-se:** A ausência de um repositório centralizado requer cuidado. Caso sua tarefa seja criar um evento ou preencher novos dados no ecossistema, **você NÃO deve escrever rotinas que tentem salvar esse dado localmente de forma autoritária.** Esse projeto funciona unicamente como uma malha participativa; a inserção ocorre ao se estruturar uma *Votação* e propaga-la usando a interface exposta no modulo de conectividade `NetworkService`, e que eventualmente consumada se tornará um DAO persistido em massa.

## 8. Persistência (Fireproof)

O sistema utiliza o **Fireproof**, um banco de dados descentralizado baseado em documentos e árvores de Merkle (IPFS-style). 

- **Docs-based**: Cada entidade (Instituição, Certame, etc) é um documento JSON com um campo `type`.
- **Sincronização**: O estado é sincronizado via deltas de CID através do Trystero.
- **Imutabilidade**: Cada alteração gera um novo snapshot, garantindo integridade.

### Modelagem de Dados
- **Instituições**: `{ type: 'instituicoes', sigla, nome, uf }`
- **Certames**: `{ type: 'certames', instituicaoId, ano, semestre }`
- **Etapas**: `{ type: 'etapas', certameId, etapaPaiId, nome, dataInicio, dataFim, ordem }`
- **Programas**: `{ type: 'programas', especialidade, preRequisitoId, acessoDireto }`
- **Votações**: `{ type: 'votacoes', uid, status, entidade, operacao, dados }`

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

    class FireproofService {
        +db
        +put(doc)
        +get(id)
        +query(field)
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
    DAOs_Aplicacao --> FireproofService : Persistência Documental
    Router --> DAOs_Aplicacao : Fornece Dados as Telas
```

## 10. Estrutura de Pastas e Arquivos

- **`/docs`**: Documentação referencial (Guias de IA, Changelog, Discussões, Arquitetura).
- **`index.html`**: Entrypoint e tela base (Sidebar, Modais e Áreas de renderização).
- **`style.css`**: Estilização base, *glassmorphism* e variáveis do projeto.
- **`/js/main.js`**: Ponto de partida lógico do aplicativo, configurador de views e do P2P.
- **`/js/pages/`**: Páginas do sistema injetadas dinamicamente via Roteador.
- **`/js/components/`**: Módulos globais e serviços independentes do DOM (como o `Router`).
- **`/js/db/`**: Motor de persistência (Fireproof) e Serviços de Rede (P2P).
- **`/js/db/daos/`**: Todas as abstrações e rotinas de acesso às entidades de negócio.
- **`/js/utils/`**: Funções utilitárias comuns.

## 11. Estrutura de Branches (Git)

O projeto adota um modelo baseado no **GitHub Flow**, focado em simplicidade, estabilidade e entrega contínua. 

### Regras de Ouro
1. **`main` é sagrada:** A branch `main` sempre deve conter código testado e funcional. O deploy para o Netlify escuta diretamente esta branch para publicar em produção. Nunca faça commits diretos aqui.
2. **Criação de Branches para tudo:** Toda nova implementação, correção ou mudança de documentação deve ser feita em uma branch dedicada.

### Padrão de Nomenclatura das Branches
- `feature/nome-da-feature`: Para implementar novas funcionalidades ou telas (Ex: `feature/pwa`, `feature/perfil-usuario`).
- `bugfix/nome-do-bug`: Para correções de erros e falhas técnicas (Ex: `bugfix/botao-invisivel`).
- `refactor/nome`: Para refatoração de código e melhoria de arquitetura sem mudar ou criar funcionalidades (Ex: `refactor/otimizacao-dao`).
- `docs/nome`: Para adições exclusivas aos guias ou arquivos `.md` do projeto.

### Fluxo de Trabalho (Workflow)
1. Certifique-se de estar na `main` atualizada (`git checkout main` e `git pull`).
2. Crie sua branch a partir dela (`git checkout -b feature/minha-feature`).
3. Desenvolva, faça commits curtos e semânticos.
4. Quando tudo estiver concluído, a branch será mesclada na `main` (idealmente via Pull Request para revisão e histórico).
5. Após a mesclagem, a branch de trabalho pode (e deve) expirar e ser deletada para manter a listagem limpa.
