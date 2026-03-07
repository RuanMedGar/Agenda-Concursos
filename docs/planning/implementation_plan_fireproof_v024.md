# Plano de Implementação: Sincronismo Nativo v0.24 (Supabase S3)

**Data Atualizada:** 2026-03-07
**Responsável:** Antigravity  
**Contexto:** Substituir a exportação manual de snapshots por integração nativa v0.24.

---

## 🔍 Descobertas Técnicas (Contexto Consolidado)

Durante a implementação, identificamos mudanças críticas na API do Fireproof entre v0.17 e v0.24:

### 1. Separação de Pacotes
- **`@fireproof/core` (v0.24.12)**: Não exporta mais o objeto `connect`.
- **`@fireproof/connect` (v0.17.7)**: Novo local para os conectores. Deve ser importado via esm.sh.

### 2. Mudança no Objeto Database
- Em v0.24, o objeto retornado por `fireproof()` é um "Shell" simplificado.
- **Ausência de `db.connect()`**: O método `connect()` sumiu da classe principal.
- **Polyfill Necessário**: Implementamos `db.connect` no `FireproofService.js` usando `db.ledger.crdt.clock.applyHead([CID])` para manter a compatibilidade com o projeto.

### 3. Conector Customizado (Supabase)
- **`connect.s3` vs `connect.raw`**: No v0.17.7 do conector, o `connect.raw` é o método mais estável para definir lógica customizada de `upload` e `download` via Edge Functions.
- **Passagem de Parâmetros (Bridge)**: O conector v0.17 espera um objeto com uma propriedade `ready` que seja uma **Promise** (não uma função). No v0.24, precisamos passar um "Bridge Object" que mapeie `ready` corretamente e forneça acesso ao `blockstore`.

---

## 🛠️ Conclusões e Soluções de Erros (Post-Mortem)

Abaixo, detalhamos as soluções para os erros críticos encontrados nesta transição:

| Erro | Causa Raiz | Solução Aplicada |
| :--- | :--- | :--- |
| `SyntaxError: connect is not defined` | `@fireproof/core` v0.24 não exporta mais `connect`. | Importar `@fireproof/connect@0.17.7` via `esm.sh` no `deps.js`. |
| `SyntaxError: Requested module ... does not provide an export` | O `importmap` no `index.html` estava obsoleto, apontando para o pacote core. | Atualizar o `importmap` para apontar `fireproof/connect` para o pacote de conectores. |
| `TypeError: Cannot read properties of null (reading 'query')` | O banco era referenciado antes da instância ser criada no `init`. | Garantir `this.db = fireproof('name')` antes de qualquer outra chamada no `FireproofService`. |
| `TypeError: Cannot destructure property 'loader' of 'undefined'` | No v0.24, o objeto `db` é uma shell. O conector exige acesso direto ao CRDT. | Passar `this.db.ledger.crdt` para a função `connect.raw()`. |
| `TypeError: db.connect is not a function` | A API `connect()` foi removida da shell principal no v0.24. | Implementar Polyfill usando `db.ledger.crdt.clock.applyHead([parsedCID])`. |
| `TypeError: loader.ready.then is not a function` | O conector v0.17 espera `ready` como Promise, mas no v0.24 é uma função. | Criar um objeto "Bridge" com `ready: db.ledger.crdt.ready()`. |

### Segurança e Chaves Supabase
- **Chave `anon`**: É pública e segura para uso no front-end junto com **RLS (Row Level Security)**.
- **Isolamento S3**: A segurança de escrita no Storage reside nas **Signed URLs** geradas pela Edge Function, e não na posse da chave anônima.

---

## 1. Fase de Infraestrutura (Handshake) [CONCLUÍDO]

- **Tarefa:** Criar `supabase/functions/fireproof-s3-sign/index.ts`.
- **Status:** Implantado. URL de assinatura funcional.

## 2. Fase de Refatoração do Service (Hybrid Sync) [CONCLUÍDO]

- **Status Técnico:**
  1. `deps.js`: Importa `@fireproof/core` e `@fireproof/connect` separadamente.
  2. `FireproofService.js`:
     - Inicializa `this.db = fireproof(...)`.
     - Implementa o polyfill de `db.connect`.
     - Instancia `connect.raw(this.db.ledger.crdt, ...)` em modo isolado.
     - **Beaconing:** Salva o Root CID explicitamente na tabela `snapshots` do Supabase para descoberta de estado.

## 3. Fase de UI e Feedback [EM ANDAMENTO]

- **Status:** Timeline `cloud` atualizada para "Resgate via Nuvem (Nativo)".

## 4. Próximos Passos e Mitigação

- **Risco:** Cache de Service Worker.
- **Mitigação:** Documentamos no Walkthrough a necessidade de Hard Reload (Shift+F5) para aplicar o novo `importmap` no `index.html`.

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
