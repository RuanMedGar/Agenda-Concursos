# Tarefa Atual: P2P Sharding V3 - Injeção de Inteligência

**ID da Tarefa**: `task-p2p-sharding-v3`  
**Status**: 🚧 EM DESENVOLVIMENTO  
**Prioridade**: 🔴 ALTA (Core Infrastructure)

## 📝 Descrição
Refinar a lógica de rede P2P portando as melhorias de resiliência e escalabilidade da V2 para uma branch limpa (V3). O foco é garantir que o app suporte centenas de usuários através de sharding dinâmico e proteção de dispositivos móveis.

## 🛠️ Requisitos
1.  **Proteção Mobile**: Celulares não podem ser sobrecarregados por conexões WebRTC.
2.  **Escalabilidade**: A rede deve permitir fragmentação (Sharding) para reduzir tráfego.
3.  **Resiliência**: Manter a sincronização via Cloud (Supabase) como fallback transparente quando o P2P isolar.
4.  **Deduplicação**: Protocolo Gossip para propagar dados sem loops.

## 📂 Arquivos Envolvidos
- `js/utils/deviceUtils.js`: Lógica de classificação de hardware.
- `js/db/services/NetworkService.js`: Motor de rede principal.
- `js/db/services/TrysteroAdapter.js`: Camada de abstração do Trystero.
- `js/db/services/FireproofService.js`: Sincronia de banco e deltas.

## ✅ Checkpoint de Progresso
- [x] Limpeza do ambiente e sincronia com `origin/main`.
- [x] Criação da branch `feat/p2p-sharding-v3-clean`.
- [x] Implementação do Sistema de Tiers (Hardware Scoring).
- [x] Implementação do Mobile Shield (Connection Limit).
- [x] Implementação de Deduplicação de Mensagens (Gossip).
- [x] Implementação de Orquestração por Densidade (Fase 2.1: Monitoramento).
- [x] Implementação de Persistência por Quorum (Fase 2.2: QuorumACK).
- [x] Implementação de Checkpoint de Segurança (Fase 2.3).
- [x] Implementação de Orquestrador de Splitting (Fase 3.1: Decisão Local).
- [x] Implementação de Gerenciamento de Pontes (Fase 3.2: Bridge Election).
- [x] Autossuficiência Fractal (Onda 4: Resiliência Extrema).
- [ ] Testes de carga simulados.

## 📌 Critério de Aceite
- O app deve classificar o dispositivo corretamente no log.
- Celulares não devem exceder 6 conexões WebRTC.
- Dados devem se propagar entre pares via saltos (Gossip).
- Ao atingir o limite de densidade, o usuário deve migrar para um shard dinâmico.
