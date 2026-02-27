# 💾 Resiliência Híbrida (Vínculo Supabase)

**Labels:** `enhancement`, `fireproof`, `reliability`, `hybrid-p2p`

## Qual a motivação desta funcionalidade?
Para que o app ganhe tração e confiança dos usuários, não podemos depender exclusivamente da presença simultânea de peers no início. O uso do Supabase como uma camada de backup passiva garante que os dados (Merkle DAG) persistam mesmo que todos os usuários saiam do ar, sem abrir mão da arquitetura descentralizada para a lógica de negócio.

## Sugestão Técnica (Hybrid P2P Persistence)
1. **Passive Sink**: O Fireproof pode integrar um adaptador para salvar snapshots do banco em um bucket do Supabase Storage.
2. **Backbone Relay**: Utilizar o Supabase como um nó que sempre "ouve" as propostas e as armazena, servindo como uma fonte de verdade histórica quando a rede P2P estiver vazia.
3. **Sinalização Estável**: Usar o canal de Realtime do Supabase como estratégia de fallback para o Trystero quando os trackers de Torrent falharem.
4. **Login PWA**: Vincular o `userId` de forma persistente (Supabase Auth) para facilitar o suporte a múltiplos dispositivos simultâneos (Issue #07).
