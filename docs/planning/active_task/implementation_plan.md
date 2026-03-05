# Plano de Refatoração: Trystero Modular Adapter (v0.22.0)

Este plano visa modernizar a camada de rede P2P, atualizando o Trystero para a versão mais recente e separando a lógica de transporte da lógica de aplicação.

## Arquitetura Proposta

```mermaid
graph TD
    App[main.js] --> NS[NetworkService.js]
    NS --> TA[TrysteroAdapter.js]
    FS[FireproofService.js] --> TA
    TA --> TLib[Trystero v0.22.0]
    TLib --> WebRTC[Native RTCPeerConnection]
    TLib --> Nostr[Nostr Relays]
    TLib --> Torrent[WebTorrent Tracker]
```

## Objetivos
1. **Upgrade para v0.22.0**: Aproveitar a implementação nativa de `RTCPeerConnection` (mais leve e estável).
2. **Modularização**: Extrair a gestão de "Salas e Ações" para um componente reutilizável.
3. **Desacoplamento**: Reduzir o tamanho do `NetworkService.js` movendo lógicas de transporte para um `Adapter`.
4. **Eficiência Energética**: Implementar o novo controle de pausa/retomada de reconexão de relays.

## Proposed Changes

### [Component Name] Camada de Dependências
#### [MODIFY] [index.html](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/index.html)
- Atualizar `trystero` para `0.22.0` no `importmap`.

### [Component Name] Novo Adaptador P2P
#### [NEW] [TrysteroAdapter.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/TrysteroAdapter.js)
- Interface genérica para criar salas e registrar ações.
- Gestão centralizada de IDs de aplicação e nomes de sala.
- Encapsulamento da lógica de Nostr vs Torrent vs Supabase.

### [Component Name] Orquestração de Rede
#### [MODIFY] [NetworkService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/NetworkService.js)
- Enxugar o arquivo delegando a criação de ações ao `TrysteroAdapter`.
- Focar em: Estado da UI, Gerenciamento de Peers (PeersMap) e Orquestração de Resiliência (Cloud Fallback).
- Integrar `pauseRelayReconnection()` quando o app estiver em background.

#### [MODIFY] [FireproofService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/FireproofService.js)
- Ajustar `setupTrysteroConnector` para utilizar a nova interface do `TrysteroAdapter`.

### [Component Name] Eficiência e Bateria
- Implementar `pauseRelayReconnection()` no `NetworkService.stop()`.
- Implementar `resumeRelayReconnection()` no `NetworkService.reconnect()`.

## Detalhes do TrysteroAdapter.js
O adaptador servirá como uma ponte puramente técnica. Ele não guardará estado de negócio (como `peersMap`), apenas as referências das salas e os métodos para disparar mensagens. Isso permite que outros serviços (como o Fireproof) usem o transporte sem depender do `NetworkService`.

## Plano de Verificação

### Testes Manuais
- [ ] Verificar conexão entre dois dispositivos (Nostr).
- [ ] Verificar fallback para Torrent se Nostr falhar.
- [ ] Testar modo background (verificar se as conexões de relay pausam corretamente).
- [ ] Confirmar que o sincronismo do Fireproof continua funcionando após o upgrade.

### Monitoramento
- Observar logs de console para garantir que o `simple-peer` não está mais sendo carregado (via inspeção de rede/tamanho do bundle se possível).
