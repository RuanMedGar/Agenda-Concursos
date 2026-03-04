# Plano de Implementação: Sincronismo Nativo v0.24 (Supabase S3)

**Data:** 2026-03-04  
**Responsável:** Antigravity  
**Contexto:** Substituir a exportação manual de snapshots por integração nativa via `connect.s3`.

---

## 1. Fase de Infraestrutura (Handshake)

O `connect.s3` do Fireproof não envia credenciais S3 diretamente. Ele espera que um endpoint assine a requisição.

- **Tarefa:** Criar `supabase/functions/fireproof-s3-sign/index.ts`.
- **Lógica:** 
  1. Receber `path` e `method` do Fireproof.
  2. Usar o `Supabase SDK` para gerar a `createSignedUploadUrl`.
  3. Retornar a URL para o cliente.

## 2. Fase de Refatoração do Service (Hybrid Sync)

O Fireproof v0.24 opera com um modelo de "Ledger". O WebRTC (via Trystero) deve ser adaptado para trocar os novos `heads` do clock.

- **Tarefa:** Atualizar `js/db/services/FireproofService.js`.
- **Mudanças:**
  1. Importar `connect` de `@fireproof/core`.
  2. No `setupSupabaseConnector`, instanciar `connect.s3(this.db, s3Info)`.
  3. No `setupTrysteroConnector`, garantir que a troca de deltas use `db.connect(root)` para disparar a reconciliação nativa.
  4. Remover o `SupabaseBackupService.metaUpload` manual dentro do `db.subscribe`.

## 3. Fase de UI e Feedback

- **Tarefa:** Atualizar o Radar de Conexão.
- **Mudanças:**
  1. Garantir que a timeline `cloud` reflita o estado real do conector S3 nativo (usando eventos do Fireproof se disponíveis).

## 4. Riscos e Mitigação

- **Risco:** Incompatibilidade de Ledger.
- **Mitigação:** Avisar o usuário que os dados locais atuais do navegador serão "mascarados" por uma nova instância `agenda-residencia-v024` (conforme já visto no código) ou exportar os dados legados antes da troca total.

---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
