# 08 - 🏗️ Refatoração: Desacoplamento de Services Core (Network, Fireproof, Identity)

**Labels:** `refactoring`, `architecture`, `core`
**Status:** 🚧 EM CURSO (~40%)
**Última Atualização:** 2026-03-21

## 📝 Descrição do Problema
Após a limpeza do `main.js` e a extração de utilidades (Issue #07), o próximo gargalo arquitetural são os **Services Core**. 

Atualmente, classes como `NetworkService`, `FireproofService` e `IdentityService` acumulam muitas responsabilidades. Elas gerenciam simultaneamente o estado da conexão, a persistência, a lógica de negócio de sincronia e, em alguns casos, até interações diretas com a UI/DOM. Isso torna a base de código rígida e difícil de testar de forma isolada (Unit Testing).

## 🛠️ Objetivos e Progresso

### 1. Desacoplamento de Provedores
- [x] Isolar as dependências externas (Trystero) atrás de Adaptadores. (Feito via `TrysteroAdapter.js`)
- [ ] Isolar a engine do Fireproof e Supabase atrás de Storage Adapters.
- [ ] **Gargalo:** Remover importações diretas de bibliotecas externas nos services (ex: `QRCode` no `IdentityService`).

### 2. Separação de Preocupações (SoC)
- [x] Mover monitoramento de rede (Heartbeat, Mobile Wakeup) para lógica isolada.
- [ ] **Complexidade:** Quebrar o `NetworkService.js` (>1.2k linhas) em `NetworkTransport`, `GossipProtocol` e `DensityManager`.
- [ ] **Crítico:** Remover manipulação de UI (Modais) do `IdentityService.js` e converter para um sistema de eventos (`p2p-sync-request`).
- [ ] Isolar as lógicas de Polyfill do Fireproof (Delta Sync) em utilitários de extensão do banco.

### 3. Injeção de Dependências & Testabilidade
- [ ] Converter os Singleton Services em Classes que recebem dependências (Adapter, Logger, DB) via construtor.
- [ ] Criar mocks para `NetworkTransport` para permitir testes unitários em ambientes sem WebRTC.
- [ ] Adicionar testes automatizados para a `Sync Engine` sem depender do browser local.

### 4. Tratamento de Erros Padronizado
- [ ] Implementar um `Orchestrator` de retentativas para operações de sync P2P que falharem.
- [ ] Centralizar logs técnicos para facilitar o debug de malha em produção.

## 📂 Serviços Candidatos (Status)

- **`FireproofService.js`**: Reativo via eventos, mas ainda contém lógica densa de exportação CAR que deve ser extraída.
- **`NetworkService.js`**: Atualmente o maior monólito do sistema. Precisa de splittting funcional.
- **`IdentityService.js`**: Maior violação de SoC (Acoplado a `modal.js` e `QRCode`).

## ✅ Critérios de Aceite (Atualizados)
- [ ] Módulos core testáveis via Jest/Node sem navegador.
- [ ] `IdentityService` puramente lógico (sem acesso ao DOM/Modal).
- [ ] Redução do tamanho do `NetworkService` para menos de 500 linhas.
- [ ] Interfaces claras para substituição de provedores de rede (ex: trocar Trystero por Nostr puro) sem afetar o APP.

## 📌 Notas Adicionais
O `TrysteroAdapter` foi o primeiro passo bem sucedido rumo à Onda 4 de arquitetura. O próximo foco deve ser o **IdentityService** por ser o mais urgente em termos de quebra de arquitetura (UI dependência) e o **NetworkService** pela complexidade técnica.
