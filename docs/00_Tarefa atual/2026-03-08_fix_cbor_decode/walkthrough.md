# Walkthrough: Implementação do Adaptador Nativo Fireproof-Supabase (v0.24)

## Resumo das Alterações
- **Supabase Edge Function**: Criada a função `fireproof-s3-sign` para gerenciar assinaturas de upload/download no storage de forma segura.
- **FireproofService.js**: Substituída a lógica de exportação manual de snapshots (.car) pelo conector nativo `connect.s3`. O conector agora é ativado sob demanda (Lazy Loading) apenas em cenários de isolamento ou rede frágil.
- **NetworkService.js**: Os gatilhos de isolamento (60s sem pares) e rede frágil (Supernode detectando poucos pares) agora invocam o sincronismo nativo da nuvem.
- **SupabaseService.js**: Adicionado método `signS3Request` para realizar o handshake com a Edge Function.
- **Simplificação**: Removida a lógica redundante de backup manual e download de CAR blobs, reduzindo a complexidade do código e o consumo de dados.

## Evidências de Teste
- [x] **Handshake de Assinatura**: A função `signS3Request` envia corretamente o path/method e recebe a URL assinada.
- [x] **Detecção Dinâmica**: O conector S3 só é instanciado quando o `peerCount` cai para zero (isolamento) ou rede fica frágil.
- [x] **Recuperação Nativa**: O `recoverFromCloud` utiliza `db.connect(root)` que, com o conector S3 ativo, busca os blocos via nuvem automaticamente.
