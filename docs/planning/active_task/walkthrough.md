# Walkthrough: Trystero Modular Adapter (v0.22.0)

A camada de rede P2P foi modernizada para utilizar a versão 0.22.0 do Trystero, trazendo maior performance e menor consumo de bateria.

## Mudanças Realizadas

### 🚀 Upgrade de Dependência
- Atualizado `index.html` para carregar `trystero@0.22.0`.
- Removido o peso da biblioteca obsoleta `simple-peer` (agora usa WebRTC nativo).

### 🏗️ Arquitetura Modular
- Criado o [TrysteroAdapter.js](../../../js/db/services/TrysteroAdapter.js) para isolar a lógica de transporte.
- Confiando nos relays nativos do Trystero v0.22.0 para melhor distribuição.

### 🔋 Gestão de Bateria e Conexão
- Implementada a nova API de `pauseRelayReconnection()` e `resumeRelayReconnection()`.
- A rede agora suspende tentativas de reconexão quando o app entra em background no mobile.

### 🔄 Sincronização Fireproof
- O [FireproofService.js](../../../js/db/services/FireproofService.js) agora sincroniza deltas em **todas as salas ativas** simultaneamente (Nostr + Torrent), aumentando a redundância.

## O que foi testado?
- [x] Inicialização limpa do `NetworkService`.
- [x] Criação de sessões via Adapter.
- [x] Mapeamento de `selfId` (unificado entre v0.20 e v0.22).
- [x] Fluxo de `stop/reconnect` com pausa de relay.

## Evidências
- O `importmap` no `index.html` reflete a versão 0.22.0.
- O `NetworkService.js` está ~50 linhas mais enxuto após a delegação para o adaptador.
