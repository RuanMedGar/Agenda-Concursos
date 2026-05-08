# Documentação Técnica: Agenda Residência

Bem-vindo à documentação técnica do **Agenda Residência**. Este documento fornece uma visão panorâmica e detalhada sobre o funcionamento interno, a arquitetura distribuída e as tecnologias que sustentam esta aplicação.

## 1. Visão Geral e Filosofia

O **Agenda Residência** é um aplicativo projetado para gerenciar cronogramas de processos seletivos de Residências Médicas de forma totalmente descentralizada. Diferente de aplicações tradicionais, este sistema não possui um backend centralizado ou uma autoridade única de dados. 

A filosofia do projeto baseia-se na **colaboração P2P (Peer-to-Peer)**, onde cada usuário é também um nó da rede. 

Para garantir a **tração inicial e a persistência dos dados** (Resiliência Híbrida), o sistema utiliza um servidor de apoio (Supabase) como uma camada de persistência passiva (Passive Sink) e relay de sinalização. Isso significa que o app funciona P2P, mas tem um porto seguro para onde os dados "escorrem" para evitar perdas totais. O sistema também permite **Backups Manuais (.car)** offline para total soberania do usuário.

## 2. Estrutura Narrativa do Código (`js/`)

O código-fonte está organizado de forma a separar claramente as responsabilidades de interface, lógica de negócio e infraestrutura de rede:

- **`/components`**: Abriga os elementos visuais reutilizáveis. Aqui encontramos o `Router`, que gerencia a navegação sem recarregar a página, o `Toast` para notificações temporárias, e o `EtapaTree`, um componente complexo que renderiza a hierarquia de marcos dos certames de forma recursiva.
- **`/db`**: É o coração da aplicação. Contém os "Serviços Core" que lidam com a inteligência do sistema.
  - `FireproofService`: Gerencia a integração com o banco de dados Fireproof, garantindo que os dados comunitários sejam salvos localmente e sincronizados entre os dispositivos.
  - `NetworkService`: Utiliza a biblioteca Trystero para estabelecer conexões WebRTC e BitTorrent entre os usuários, permitindo a troca de mensagens na rede sem intermediários.
  - `VotacaoService`: Orquestra o algoritmo de consenso, garantindo que uma alteração só seja definitiva após a validação dos outros pares conectados.
- **`/db/daos`**: Contém os *Data Access Objects* (DAOs). Cada arquivo aqui é responsável por uma entidade específica (Instituições, Certames, Programas), isolando as operações de leitura e escrita da lógica visual.
- **`/pages`**: Representa as telas individuais da aplicação (Agenda, Perfil, Votações, etc.), carregadas sob demanda pelo roteador.
- **`main.js`**: O ponto de entrada que orquestra a inicialização de todos os serviços acima assim que a página é carregada por completo.

## 3. Descentralização e o Ciclo de Vida da Informação

A persistência de dados no Agenda Residência não é imediata para garantir a integridade da rede comunitária. Toda alteração estrutural segue um fluxo de **Votação e Consenso**:

1.  **Geração da Proposta**: Quando um usuário deseja adicionar ou editar um dado, o sistema cria uma "Proposta". Esta proposta é uma intenção de mudança que aguarda aprovação.
2.  **Propagação P2P**: O `NetworkService` anuncia essa proposta para todos os usuários online no momento. O identificador único (`uid`) da proposta circula pela rede.
3.  **Processo de Consenso**: Outros usuários visualizam a proposta e emitem seus votos. O sistema monitora o quórum necessário para aceitação.
4.  **Escrita Final (DAO)**: Somente após o consenso ser atingido, a lógica do `VotacaoService` autoriza o respectivo `DAO` a realizar a gravação definitiva no banco de dados Fireproof.

> [!IMPORTANT]
> Esta arquitetura impede que um único usuário mal-intencionado altere dados públicos arbitrariamente, mantendo a "verdade" do sistema pautada no consenso da maioria.

## 4. Stack Tecnológico

A escolha das tecnologias foi pautada na leveza e na capacidade de rodar inteiramente no navegador do usuário:

- **Vanilla JavaScript (ES6+)**: O projeto evita frameworks pesados para garantir performance e simplicidade de manutenção no longo prazo.
- **Trystero (Epistulae Oedipae)**: Uma abstração poderosa para WebRTC que permite criar redes P2P complexas sem sacrificar a facilidade de desenvolvimento.
- **Fireproof (Ignifugus) & IndexedDB**: Utilizamos uma abordagem híbrida de banco de dados. O **Fireproof** lida com os dados comunitários e sincronizados, enquanto o **IndexedDB** armazena preferências e dados privados.
- **Supabase (Reliability Layer)**: Integrado como um nó passivo de arquivamento (S3/Storage) para backups automáticos do Merkle DAG e como **fallback estrategico para sinalização WebRTC** (Trystero), resolvendo instabilidades de conexão.
- **Ambiente de Desenvolvimento**: O projeto deve ser servido via HTTP para permitir o uso de ES Modules. O usuário utiliza o plugin **Live Server** no endereço: `http://127.0.0.1:5500/Agenda-Residencia/`.

Para um aprofundamento técnico nestas bibliotecas, consulte nossos **[Resumos Técnicos](file:///d:/Bridge/Codex/Agenda-Residencia/docs/resumos_tecnicos.md)**.
- **Tailwind CSS**: Utilizado para uma estilização rápida e responsiva, mantendo o design moderno com transparências (*Glassmorphism*).

## 5. Fluxo de Arquitetura

O diagrama abaixo ilustra como os dados fluem desde a interação inicial do usuário até a persistência final:

```mermaid
graph TD
    UI[Interface do Usuário] -- Dispara Proposta --> VS[VotacaoService]
    VS -- Anuncia via WebRTC --> NS[NetworkService - Trystero]
    NS -- Recebe Votos dos Peers --> VS
    VS -- Atinge Quórum --> DAO[DAO da Entidade]
    DAO -- Escrita Definitiva --> FP[(Fireproof DB)]
    FP -- Sync Reativo --> UI
```

Cada etapa deste fluxo é acompanhada por logs de sistema que podem ser visualizados no terminal embutido do app, facilitando a depuração de problemas de rede ou de sincronia de dados.
