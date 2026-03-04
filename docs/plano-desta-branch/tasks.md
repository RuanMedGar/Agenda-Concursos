# Tasks: Fireproof via Trystero WebRTC

Checklist de implementação para a refatoração do transporte do Fireproof.

## 📋 Checklist

- [x] Planejamento e Arquitetura
    - [x] Criar diretório de documentação da branch
    - [x] Mapear APIs de transporte do Fireproof v0.24.12
    - [x] Desenhar o protocolo de troca de blocos/CARs via Trystero
    - [x] Definir estratégia de "Backpressure" e Fragmentação (WebRTC MTU)
- [x] Implementação do Adaptador
    - [x] Criar o `TrysteroTransport` (embutido no Service) para o Fireproof
    - [x] Implementar o `send` e `receive` de blocos/deltas (Chunked CAR)
    - [x] Garantir que o handshake inicial troque as raízes (Root CIDs) corretamente
- [x] Refatoração do `FireproofService.js`
    - [x] Substituir o `fp-delta` simples pela nova infraestrutura de transporte
    - [x] Otimizar o consumo de memória durante a troca de CAR files
- [x] Verificação e Testes
    - [x] Validar sincronização entre duas abas locais (P2P Program Sync OK)
    - [x] Testar persistência offline -> online
    - [x] Monitorar logs de integridade do IPLD post-sincronia
