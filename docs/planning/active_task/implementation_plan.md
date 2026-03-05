# Plano de Refatoração: Resiliência Fireproof + Supabase (Isolamento)

Este plano visa garantir que, caso o usuário esteja offline da rede P2P (Isolamento Total), o sistema consiga persistir e recuperar o estado do banco de dados via Supabase Storage/Database de forma transparente.

## Objetivos
1. **Gatilho de Isolamento**: Reduzir o tempo de detecção de isolamento de 3 minutos para 60 segundos para maior agilidade.
2. **Snapshot Automático Corrigido**: Implementar o upload do arquivo CAR (`exportToCAR`) junto com o CID no `SupabaseService.saveSnapshot`.
3. **Recuperação com Download de Blocos**: Atualizar `recoverFromCloud` para baixar o arquivo CAR (`downloadSnapshot`) e importá-lo (`importFromCAR`) se os blocos locais estiverem ausentes.
4. **Integridade e Cooldown**: Sincronizar os períodos de cooldown entre P2P e Cloud para evitar redundância excessiva.

## Arquitetura de Resiliência

```mermaid
graph TD
    User[Usuário] --> DB[Fireproof Local]
    DB --> NS[NetworkService Detecta PeerCount=0]
    NS --> IS[Gatilho de Isolamento - 3 min]
    IS --> SS[SupabaseService.saveSnapshot]
    SS --> Cloud[Supabase Cloud]
    User -- Reabre App --> NS2[NetworkService]
    NS2 -- Sem Pares --> FS[FireproofService.recoverFromCloud]
    FS --> Cloud
```

## Proposed Changes

### [Component Name] Serviços de Banco e Nuvem
#### [MODIFY] [FireproofService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/FireproofService.js)
- Fortalecer `recoverFromCloud()` para lidar com falhas de rede.
- Otimizar `_checkFragileNetwork` no `NetworkService` para invocar o backup de forma mais eficiente.

#### [MODIFY] [SupabaseService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/SupabaseService.js)
- Revisar `saveSnapshot` e `getLatestRoot` para garantir rapidez e baixo consumo de dados.

#### [MODIFY] [NetworkService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/NetworkService.js)
- Ajustar `startIsolationTimer` para 60 segundos (Fase de Reconhecimento Rápido).
- Garantir que o `_checkFragileNetwork` dispare o backup com CAR blob (via `exportToCAR`).

## Plano de Verificação

### Testes Manuais
- [ ] Simular isolamento (desativar Wi-Fi após carga inicial) e verificar se o snapshot é enviado ao Supabase após o timeout.
- [ ] Limpar IndexedDB, abrir o app sem outros pares online e verificar se os dados são restaurados via Supabase automaticamente.
- [ ] Testar cenário híbrido: Peer A (Cloud) + Peer B (Cloud) -> Se encontram via P2P -> Verificar merge.
