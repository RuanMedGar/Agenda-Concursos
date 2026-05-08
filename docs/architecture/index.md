# Arquitetura — Agenda Residência

Visão técnica do sistema: filosofia, estrutura de código, fluxo de dados e stack.

---

## 1. Visão Geral e Filosofia

O **Agenda Residência** gerencia cronogramas de processos seletivos de Residências Médicas de forma **totalmente descentralizada**. Não há backend centralizado nem autoridade única de dados. Cada usuário é também um nó da rede (Peer-to-Peer).

**Resiliência Híbrida:** O sistema utiliza o **Supabase** como camada passiva (*Passive Sink*) e relay de sinalização, garantindo persistência global sem perder a soberania P2P.

---

## 2. Estrutura do Código (`js/`)

| Pasta | Responsabilidade |
|---|---|
| `/components` | UI Reutilizável: `Router`, `Toast`, `EtapaTree`. |
| `/db` | Serviços core: `FireproofService`, `NetworkService`, `VotacaoService`. |
| `/db/daos` | *Data Access Objects*: Isolam leitura/escrita por entidade. |
| `/pages` | Telas individuais carregadas sob demanda. |
| `main.js` | Orquestrador de inicialização. |

---

## 3. Fluxo de Dados e Consenso

Toda alteração estrutural no sistema segue este fluxo:
1. **Geração da Proposta** (Local).
2. **Propagação P2P** (via Trystero).
3. **Quórum de Votação** (via VotacaoService).
4. **Escrita Imutável** (via Fireproof).

---

## 4. Stack Tecnológico

- **Vanilla JS (ES6+)**: Performance sem dependências pesadas.
- **Fireproof**: Banco de dados Merkle CRDT local-first.
- **Trystero**: Camada de transporte WebRTC distribuída.
- **Supabase Edge Functions**: Gateway seguro para assinaturas S3.

---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
