# Tarefa Atual: 🛠️ Refatoração Modular do NetworkService.js

**ID da Tarefa**: `task-network-service-refactor`  
* **Status**: 🚧 EM CURSO (Desenvolvimento)  
**Prioridade**: 🔴 ALTA (Manutenibilidade e Débito Técnico)

## 📝 Descrição
Dividir o `NetworkService.js` (atualmente com 1.369 linhas) em módulos menores e focados, seguindo o princípio de responsabilidade única. O objetivo é melhorar a legibilidade e manutenção do motor P2P sem quebrar a compatibilidade com os módulos dependentes.

## 🛠️ Requisitos
1.  **Modularização**:
    - Extrair o estado para `network-state.js`.
    - Extrair o ciclo de vida para `network-core.js`.
    - Extrair o gerenciamento de peers para `network-peers.js`.
    - Extrair o protocolo de mensagens para `network-messaging.js`.
    - Extrair sharding para `network-sharding.js`.
    - Extrair resiliência para `network-resilience.js`.
2.  **API Pública Inalterada**:
    - O `NetworkService.js` original deve atuar como um wrapper/proxy que re-exporta tudo, garantindo zero quebra de contrato.
3.  **Verificação Contínua**:
    - Testar a conexão P2P e o fluxo de mensagens após cada extração.

## 📂 Estrutura de Arquivos (Alvo)
- `js/db/services/NetworkService.js` (Wrapper)
- `js/db/services/network/network-state.js`
- `js/db/services/network/network-core.js`
- `js/db/services/network/network-peers.js`
- `js/db/services/network/network-messaging.js`
- `js/db/services/network/network-sharding.js`
- `js/db/services/network/network-resilience.js`

## ✅ Checkpoint de Progresso
- [x] Criação da branch `refactor/network-service`.
- [x] Definição da nova estrutura modular.
- [x] Auditoria do `NetworkService.js` original.
- [x] Passo 3.1: Criar Módulo de Estado Compartilhado.
- [ ] Passo 3.2: Extrair Gerenciamento de Salas.
- [ ] Passo 3.3: Extrair Gerenciamento de Peers.
- [ ] Passo 3.4: Extrair Protocolo de Mensagens.
- [ ] Passo 3.5: Extrair Lógica de Sharding.
- [ ] Passo 3.6: Extrair Resiliência e Segurança.
- [ ] Passo 3.7: Refatorar Raiz `NetworkService.js`.

## 📌 Critério de Aceite
- O arquivo `NetworkService.js` original foi reduzido a um wrapper de <100 linhas.
- A comunicação P2P entre abas continua funcionando perfeitamente.
- Propostas e votos são propagados corretamente na rede.
- Zero alterações necessárias nos arquivos que importam o `NetworkService`.
