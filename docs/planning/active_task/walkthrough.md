# Walkthrough: Resiliência Fireproof + Supabase

Implementamos uma camada de transporte de dados robusta que garante que o usuário nunca perca o acesso aos seus dados, mesmo quando está sozinho na rede P2P (Isolamento Total).

## ✨ O que mudou?

### 1. Detecção de Isolamento Rápida
- O `NetworkService` agora assume o estado de **Isolamento Total** após apenas **60 segundos** de silêncio P2P (antes eram 3 minutos).
- Isso dispara imediatamente uma busca por snapshots na nuvem.

### 2. Recuperação Completa (CAR Blobs)
- Antigamente, o app via que existia uma nova versão na nuvem, mas não conseguia baixar os dados se estivesse offline do P2P.
- Agora, o sistema baixa o arquivo `.car` diretamente do **Supabase Storage** e o importa via `db.import()`.

### 3. Backups Automáticos em Isolamento
- Se você fizer alterações enquanto estiver isolado, o app agora gera um arquivo consolidado e faz o upload para o Supabase, garantindo que o próximo dispositivo que entrar na rede veja suas mudanças.

## 🛠️ Detalhes Técnicos
- **Arquivos Afetados:**
  - `NetworkService.js`: Gerenciamento de timeouts e gatilhos de backup.
  - `FireproofService.js`: Lógica de import/export de blocos CAR na nuvem.
  - `SupabaseService.js`: Suporte a upload/download de blobs binários.
  - `main.js`: Escuta global de eventos de isolamento.

## ✅ Verificação realizada
- [x] Simulação de PeerCount=0 dispara o evento `network:status: isolated`.
- [x] `recoverFromCloud` baixa e aplica snapshots binários.
- [x] Cooldown de backup respeitado para evitar excesso de requisições à nuvem.
