# Documentação: Agenda Residência

> **🔗 Link:** [agendaresidencia.netlify.app](https://agendaresidencia.netlify.app/)
> **📦 Repo:** [github.com/RuanMedGar/Agenda-Resid-ncia](https://github.com/RuanMedGar/Agenda-Resid-ncia)
> **☁️ Host:** Netlify (deploy via `main`)

## 1. O App

App P2P para cronogramas de Residências Médicas. Sem backend central. Dados persistem via DB local e rede P2P.

## 2. Entidades

- **Instituições**: Hospitais/Universidades.
- **Certames**: Processos seletivos.
- **Programas**: Especialidades/vagas do certame.
- **Votações**: Propostas submetidas à rede para consenso.

## 3. Descentralização (Trystero)

- Modificar dados não é imediato; exige submeter uma **Votação**.
- **Trystero** faz a comunicação P2P dos peers.
- Aprovado o consenso, a persistência DAO finaliza a gravação.
- **ATENÇÃO:** Nunca salve alterações no domínio arbitrariamente. Use a interface P2P (`NetworkService`) para gerar propostas.

## 4. Stack Técnico

- **Front:** Vanilla JS, DOM nativo, módulos ES6.
- **Rede P2P:** Trystero.
- **DBs Locais:**
  - **Fireproof:** Dados comunitários/públicos. Sincronia P2P via Trystero (`FireproofService`).
  - **IndexedDB:** Dados privados do usuário (favoritos, configs). Jamais compartilhados(`StorageService`).
- **Dados (DAO):** Isolamento de negócio e persistência na pasta `/daos`.
- **CSS:** Tailwind (CDN) + `style.css` (Glassmorphism, padronização).
- **Navegação:** Roteador hash custom SPA via classe `Router`.

## 5. UI/UX Base

- **Design:** Tema escuro, glassmorphism, emojis e toasts UI.
- **Sidebar:** Expansível com status de conexão P2P no rodapé.
- **Consistência:** Atualizou a UI de um componente, replique em *todos* os demais lugares.
- **Notificações:** Badge UI verificando Votações pendentes da rede ativa.

## 6. Modelos de Dados

Fireproof é JSON based. Entidades usam `type`:
- `instituicoes`: sigla, nome, uf
- `certames`: instituicaoId, ano, semestre
- `etapas`: certameId, etapaPaiId, nome, dataInicio, dataFim, ordem
- `programas`: especialidade, preRequisitoId, acessoDireto
- `votacoes`: uid, status, entidade, operacao, dados

## 7. Fluxo de Arquitetura

`App` inicia os Serviços -> Interação UI dispara proposta -> `VotacaoService` propaga via `NetworkService` (Trystero) -> Consenso P2P -> Salvamento via `DAO` (Fireproof). Telas atualizam lendo do `DAO` via `Router`.

## 8. Git Flow

- **Branch `main`:** Sagrada. Lida o deploy de produção.
- Use branches para tudo. Deleção após merge.
- **Padrão:** `feature/nome`, `bugfix/nome`, `refactor/nome`, `docs/nome`.
