# Re-refatoração: Atualização e Sincronismo Fireproof (v0.24.12)

**Status:** 🏗️ Em Análise Técnica / Início de Migração  
**Prioridade:** 🔥 CRÍTICA (Estabilização de Dados)  
**Arquivos:** `index.html`, `js/db/services/FireproofService.js`, `js/db/services/NetworkService.js`

---

## 1. Descrição e Descobertas (v0.24.x)
A migração parcial para a v0.24 já foi iniciada no código (via ESM), mas o sistema de sincronismo ainda está operando em "Modo de Isolamento" (workaround manual) porque a arquitetura de conectores mudou drasticamente.

**Descobertas Chave:**
- **Incompatibilidade:** `@fireproof/connect` (v0.17) não funciona com o Core v0.24.
- **Nativo:** O Core v0.24 agora possui o objeto `connect` nativo.
- **Mecânica S3:** Exige um endpoint de `upload` (para assinar CIDs) e um de `download` (S3 direto).

## 2. Objetivos Refinados
- [ ] **Protocolo de Conexão:** Trocar o `SupabaseBackupService` manual pelo `connect.s3()` oficial.
- [ ] **Sincronismo WebRTC:** Adaptar o conector Trystero para trocar `heads` (CID) compatíveis com a v0.24.
- [ ] **Handshake de Assinatura:** Implementar (ou simular) o endpoint `/uploads` que gera a Signed URL para o Supabase Storage.
- [ ] **Unificação de Carregamento:** Centralizar libs no `index.html` via ESM para garantir que o PWA e o App usem a mesma instância.
- [ ] **Ajuste de Referências:** Corrigir `put` (retorno `.id` em vez de `._id`) e `del` (novo comportamento de tombstones v0.24).

## 3. Snippet de Referência (Mecânica v0.24.12)
```js
const s3Info = {
  upload: 'URL_DA_EDGE_FUNCTION_SUPABASE/v1/sign', 
  download: 'https://BUCKET_URL.supabase.co/storage/v1/s3'
};
connect.s3(db, s3Info);
```

## 4. Plano de Ação (Próximos Passos)
1. Criar a Edge Function no Supabase (ou um worker simulado) para assinar as URLs S3.
2. Refatorar `FireproofService.setupSupabaseConnector` para usar o snippet acima.
3. Validar se o P2P (Trystero) ainda consegue reconciliar os deltas com o novo formato de ledger.