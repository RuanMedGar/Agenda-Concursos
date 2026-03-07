# Plano de Implementação: Sincronismo Nativo v0.24 (Supabase S3)

Este plano visa substituir a exportação manual de snapshots por integração nativa via `connect.s3` do Fireproof, utilizando Supabase Storage e Edge Functions para assinatura.

**Nota:** A detecção de isolamento e os gatilhos de rede frágil já existem no `NetworkService.js` e são capturados pelo `main.js`. Este plano foca em substituir os processos manuais de backup/recuperação dentro desses gatilhos pelo conector `connect.s3` nativo.

## User Review Required

> [!IMPORTANT]
> Requer a criação e deploy da Supabase Edge Function `fireproof-s3-sign`.

## Proposed Changes

### Supabase Infrastructure

#### [NEW] [index.ts](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/supabase/functions/fireproof-s3-sign/index.ts)
- Receber `path` e `method`.
- Gerar `createSignedUploadUrl` via Supabase SDK.

### Database Services

#### [MODIFY] [FireproofService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/FireproofService.js)
- Importar `connect` de `@fireproof/core`.
- Refatorar `recoverFromCloud` para utilizar o conector S3 nativo em vez de download manual de CAR.
- Integrar `connect.s3` no gatilho de rede frágil (substituindo upload manual de CAR).
- Ajustar sincronismo P2P para o modelo de Ledger (heads).

#### [MODIFY] [SupabaseService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/SupabaseService.js)
- Adicionar suporte para handshake de assinatura.

## Verification Plan

### Manual Verification
- Verificar se novos documentos geram uploads automáticos para o bucket `snapshots`.
- Limpar dados locais e validar restauração via nuvem.
