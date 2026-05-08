# Implementation Plan - Delay na Transição para Modo Nuvem

## Objetivo
Evitar o acionamento imediato do modo nuvem (Supabase) quando o número de pares P2P cai para zero, mitigando o impacto de oscilações na rede WebRTC.

## Mudanças Propostas

### Core / Network
- **[MODIFY] NetworkService.js**: 
    - Introduzir um `isolationTimer` (setTimeout) quando `peerCount` chega a 0.
    - O timer deve aguardar 45 segundos (média do grace period) antes de disparar o `recoverFromCloud` ou mudar o estado para isolado.
    - Se `peerCount > 0` for detectado antes do timer expirar, o timer deve ser cancelado via `clearTimeout`.

### UI / Componentes
- **[MODIFY] ConnectionModal.js** (ou equivalente):
    - Exibir uma contagem regressiva ou indicador de "Aguardando Reconexão" quando em Grace Period.

## Verificação
- Simular queda de rede (desconectar de salas Trystero) e observar se o modo nuvem demora os 45s para ativar.
- Reconectar rapidamente e verificar se a transição para nuvem foi abortada.
