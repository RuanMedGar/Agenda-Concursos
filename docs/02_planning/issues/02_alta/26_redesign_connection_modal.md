# 26 - 🌐 UX/Redesign: Nova Interface de Conexão de Rede (P2P Resilience)

**Labels:** `ux`, `ui`, `network`, `redesign`

## Qual a motivação desta funcionalidade?
O modal de conexão atual é funcional, mas pode ser mais intuitivo e visualmente rico para transmitir o estado da rede P2P.

## Requisitos de Design
1. **Identidade Visual**: Mostrar o emoji do usuário e status "Online" de forma proeminente.
2. **Simplificação**: Remover indicadores numéricos de segundos e minutos que poluem a visão.
3. **Timeline Dinâmica**: Substituir o contador textual por uma "Time Bar Countdown" (barra de progresso) para cada etapa da resiliência (Nostr -> Torrent -> Supabase -> Cloud).
4. **Integração**: Mover a seção de "Status Atual" para o topo do modal.
5. **Humanização**: Usar o **emoji de fantasma (👻)** para representar usuários vistos anteriormente que estão inativos no momento.

## Passos para Implementação
- [ ] Redesenhar o layout no HTML/CSS do `index.html`.
- [ ] Atualizar lógica de animação da timeline no `main.js`.
- [ ] Implementar visualização de peers inativos com emoji de fantasma.
