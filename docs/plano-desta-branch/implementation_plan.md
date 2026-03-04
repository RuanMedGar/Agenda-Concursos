# Implementation Plan: Fireproof via Trystero WebRTC

Este plano descreve como integraremos o Fireproof diretamente com o canal de dados do Trystero, permitindo que o banco de dados busque e envie blocos (CIDs) diretamente entre peers, sem depender de um servidor de storage centralizado para reconciliação básica.

## � Objetivo
Eliminar a dependência de um storage central para a sincronização básica entre peers. O Fireproof deve ser capaz de solicitar e receber os blocos de dados (CIDs) diretamente dos outros navegadores conectados na mesma sala do Trystero.

## ⚙️ Funcionamento Desejado

### 🧬 Glossário P2P
*   **CID (Content Identifier)**: Endereço único (hash) de um bloco de dados. Funciona como o "ponteiro" para o que precisamos buscar.
*   **CAR (Content Addressable Archive)**: O pacote físico contendo os bytes dos blocos vinculados aos CIDs. É o que será trafegado via rede.

### 🔄 Fluxo de Sincronia
1. **Anúncio de Raiz**: Sempre que o banco local mudar, ele emite seu novo `root CID` via Trystero.
2. **Reclamação de Blocos**: Se um peer recebe um `root CID` que ele não conhece, ele tenta dar um `load` nesse CID.
3. **Transporte Customizado**: O Fireproof, ao tentar carregar um CID que não está no IndexedDB local, pergunta aos peers via ação `fp-get-block`.
4. **Resposta de Dados (Fragmentada)**: O peer responde com o arquivo **CAR**. 
    *   **CRÍTICO**: Devido aos limites do WebRTC (~16KB/pacote no Trystero/SimplePeer), o arquivo CAR será fragmentado em "chunks" com um protocolo simples de `sequence` e `final` para garantir a reconstrução no destino sem estourar o buffer do canal de dados.

## �🛠️ Mudanças Propostas

### 📋 [Componente] Fireproof / Trystero Bridge

#### [MODIFY] [FireproofService.js](file:///home/ruanmedgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/FireproofService.js)
- Implementar um `CustomStore` do Fireproof que utilize o transporte CAR via Trystero.
- Registrar ações no Trystero para solicitar (CID) e entregar (CAR) blocos.
- Implementar fragmentação de pacotes para respeitar os limites do WebRTC.

#### [MODIFY] [NetworkService.js](file:///home/ruanmedgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/NetworkService.js)
- Expor canais dedicados ou métodos utilitários para transferência de payloads binários.
- Implementar mecanismo de **Chunking** para suportar o limite de MTU do WebRTC.

## 🧪 Plano de Verificação

### Testes Manuais
1. Abrir o app em duas abas do navegador (Incognito vs Normal).
2. Criar um certame na Aba A.
3. Verificar se a Aba B recebe o certame e consegue abrir os detalhes (o que exige carregar blocos adicionais).
4. Desligar a internet e verificar se a sincronia local P2P continua funcionando.

## 📊 Critérios de Sucesso
- Sincronização offline-first funcionando entre duas abas sem internet externa.
- Zero erros de "IPLD Metadata" ao navegar por dados recebidos via P2P.
