# Tasks: Fireproof via Trystero WebRTC

Checklist de implementação para a refatoração do transporte do Fireproof.

## 📋 Checklist

- [] Planejamento e Arquitetura
    - [] Criar diretório de documentação da branch
    - [] Mapear APIs de transporte do Fireproof v0.24.12
    - [] Desenhar o protocolo de troca de blocos/CARs via Trystero
    - [] Definir estratégia de "Backpressure" e Fragmentação (WebRTC MTU)
- [ ] Implementação do Adaptador
    - [ ] Criar o `TrysteroTransport` para o Fireproof
    - [ ] Implementar o `send` e `receive` de blocos/deltas
    - [ ] Garantir que o handshake inicial troque as raízes (Root CIDs) corretamente
- [ ] Refatoração do `FireproofService.js`
    - [ ] Substituir o `fp-delta` simples pela nova infraestrutura de transporte
    - [ ] Otimizar o consumo de memória durante a troca de CAR files
- [ ] Verificação e Testes
    - [ ] Validar sincronização entre duas abas locais
    - [ ] Testar persistência offline -> online
    - [ ] Monitorar logs de integridade do IPLD post-sincronia
