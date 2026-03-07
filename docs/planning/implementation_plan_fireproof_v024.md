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
- **Passagem de Parâmetros**: O conector deve receber o CRDT interno (`db.ledger.crdt`), que possui as propriedades `blockstore` e `loader` necessárias para o funcionamento.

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
