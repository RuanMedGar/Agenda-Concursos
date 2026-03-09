# 01 - 🛡️ Resiliência Híbrida (Supabase Reliability Layer)

**Labels:** `enhancement`, `architecture`, `reliability`, `hybrid-p2p`

## Qual a motivação desta funcionalidade?
Para que o app ganhe tração e resiliência, precisamos de um "porto seguro" para os dados enquanto a rede P2P ainda é pequena. O uso do Supabase como uma camada híbrida garante que os dados (Merkle DAG) persistam mesmo sem peers ativos e que a sinalização WebRTC tenha um fallback estável.

## Requisitos Técnicos
1. **Passive Storage Sink**: Utilizar o Supabase Storage para salvar snapshots do Merkle DAG (.car) automaticamente como um nó passivo.
2. **Backbone Relay**: Implementar um "Always-ON Node" (pode ser via Edge Functions ou um nó headless) que escuta propostas e votos, garantindo a disponibilidade dos dados históricos mesmo quando todos os browsers estão fechados.
3. **Trystero Fallback (Signaling)**: Implementar o Supabase Realtime como um 'signaling server' alternativo para o Trystero. Isso resolve o problema de conexões instáveis via trackers BitTorrent/Nostr.
4. **Resgate Automático**: Ao abrir o app, se não houver peers, o sistema deve "escanear" o Supabase em busca do root CID mais recente para reconstituir o estado local.

## Filosofia
O Supabase atua como o "mar" para onde o "rio" (P2P) escoa. A lógica de consenso permanece descentralizada, mas a infraestrutura ganha a robustez de um servidor de apoio.

## Contexto Adicional
Perguntar ao usuário para definir melhor quando e como acionar o supabase. É por número de membros simutaneamente conectados? É periódico? É baseado em algum evento específico?
