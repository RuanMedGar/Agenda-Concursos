# Plano de Implementação: Separação Funcional dos Modos P2P e Nuvem

## Objetivo
Refatorar o sistema de sincronização para que ele se comporte de forma mutuamente exclusiva ou condicional dependendo da disponibilidade da rede (P2P vs Cloud). Atualmente o sistema tenta fazer P2P, e usa como fallback o Cloud, mas a regra deve ser explícita:
- **Modo P2P**: as mudanças (blocos/CIDs) são enviadas puramente para os outros pares.
- **Modo Nuvem (Fallback/Isolado)**: as mudanças (via serialização CAR) são enviadas exclusivamente para o Supabase.

Isso traz previsibilidade e reduz concorrência desnecessária entre o tráfego da sala Trystero e o tráfego HTTP para o Supabase (reduzindo os requests ao Supabase quando em uma rede P2P saudável).

## Análise do Estado Atual

No `FireproofService.js` (linha ~205-235), atualmente temos:
```javascript
if (root && room) {
    const peers = Object.keys(peersMap || {});
    if (peers.length > 0) {
        // ENVIAR P2P
        sendUpdateAll({ root });
    } else {
        // MODO ISOLADO: ENVIAR PARA A NUVEM 
        // (apenas se this.cloud = true)
        if (this.cloud) {
            // salva car no supabase
        }
    }
}
```
E no `NetworkService.js` (linhas 1-100), existe a variável de estado `isCloudMode`. Quando a rede não acha pares, a conexão cai, ou **quando a rede é identificada como frágil/instável ("fragile")**, ele invoca os fallbacks de Nuvem.

**Problema conceitual atual**: O `FireproofService` verifica `peers.length > 0` internamente. É melhor que o sistema leia um estado explícito (`isCloudMode`) do `NetworkService` ou adote um "Switching de Modos" bem definido controlado pelo ciclo de vida da rede, evitando vazamento lógico. As responsabilidades estão ligeiramente misturadas.

## Etapas da Implementação (Plano)

### 1. Refatorar o Controle de Modos no `NetworkService.js`
- Exportar uma flag ou método claro indicando o modo de operação atual (`getSyncMode()` retornando `'p2p'` ou `'cloud'`).
- O `NetworkService` avalia se estamos em modo Nuvem (ex: ocorreu o timeout do Trystero e nenhum peer entrou) ou P2P.

### 2. Modificar o Workflow no `FireproofService.subscribe`
- Substituir a checagem manual de `peers.length > 0` e `this.cloud` por uma consulta direta ao modo atual de operação:
  - Se `modo === 'p2p'`:
    - Envia a atualização P2P usando `sendUpdateAll({ root })`.
    - Não faz upload ao Supabase (economia de banda/requisições).
  - Se `modo === 'cloud'`:
    - Chama `exportToCAR()` e envia para `SupabaseService.saveSnapshot(root, carBlob)`.
    - Evita tentar propagar P2P indevidamente.

### 3. Modificar o Gatilho do Download (Cloud -> Local)
- No `NetworkService.js`, ao entrar explicitamente no *Modo Nuvem*, se ele não tinha estado mais recente, deve engatilhar `FireproofService.recoverFromCloud()` (que já faz download e importação de CAR usando `SupabaseService.downloadSnapshot()`).
- Hoje, isso deve ser chamado explicitamente para carregar os dados se o Trystero ficar isolado.

### 4. Gestão de Transição de Estados
- O que acontece quando o aplicativo começa isolado (Modo Nuvem ativo) e logo depois entra um Peer na rede (vira Modo P2P)?
  - O Trystero detecta a entrada do peer (`peerJoined`).
  - O modo no `NetworkService` alterna para `'p2p'`.
  - A sincronização vira via Torrent/WebRTC automaticamente nos próximos `puts`.
  - Seria bom o novo peer e o nó antigo fazerem um sync da raiz atual para garantir alinhamento inicial.

### 5. Atualização da Interface (UI Timeline)
- Manter a UI de conexão (Nostr/Torrent/P2P vs Nuvem) perfeitamente alinhada com as transições desse modo, mostrando "Modo P2P (X pares)" ou "Modo Nuvem (Backup S3/Supabase)".

## O que NÃO deve ser modificado
- O motor de serialização CAR (já funcional, `importFromCAR` e `exportToCAR`).
- O `TrysteroAdapter` e a forma de gerar as conexões RTC.

## Checklist de Aprovação para iniciar o código:
- [ ] Arquivo destino da lógica P2P vs Nuvem e validações de mudança de estado.
- [ ] O `FireproofService` só deve delegar ao Supabase se explicitamente em Modo Nuvem.
- [ ] Ação tomada quando a rede restabelece (P2P retoma, Nuvem pausa novos exports).
