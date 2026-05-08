# 08c - 🏗️ Arquitetura: Classes e Injeção de Dependências

**Labels:** `architecture`, `testing`, `core`
**Status:** ⏳ PENDENTE
**Prioridade:** Alta

## 📝 Descrição
Atualmente, os serviços core (Network, Fireproof, Identity) são definidos como objetos literais exportados (Singletons). Isso dificulta o isolamento de dependências, impossibilita múltiplos contextos de execução e torna os testes unitários frágeis.

## 🎯 Objetivos

### 1. Migração para Estruturas de Classe
- [ ] Converter `NetworkService` para `class NetworkService`:
    - Injetar instâncias de `Core`, `Messaging` e `Resilience` via construtor.
- [ ] Converter `FireproofService` para `class FireproofService`:
    - Receber o adaptador de banco de dados (`StorageAdapter`) como dependência.
- [ ] Converter `IdentityService` para `class IdentityService`:
    - Eliminar dependência direta de `localStorage` e modais da UI.
- [ ] Converter `VotacaoService` para `class VotacaoService`:
    - Desacoplar da rede, recebendo um `NetworkProvider` genérico.

### 2. Injeção de Dependências (DI)
- [ ] Utilizar o padrão de injeção via construtor para facilitar a substituição por "Mocks" em ambiente de teste.
- [ ] Criar um arquivo de inicialização (`bootstrap.js` ou similar) responsável por instanciar os serviços e injetar suas dependências na ordem correta, resolvendo problemas de dependência circular.

### 3. Testabilidade e Isolamento
- [ ] Garantir que os serviços possam ser instanciados e testados de forma isolada (Headless) sem depender de variáveis globais como `window`, `navigator` ou `document`.
- [ ] Implementar interfaces de contrato (TypeScript-like via JSDoc) para garantir que diferentes provedores (ex: Trystero vs Nostr) possam ser injetados sem alterar a lógica do serviço.

## ✅ Critérios de Aceite
- Todos os serviços core exportam classes e permitem a passagem de dependências via construtor.
- Lógica de sincronização testável de forma isolada, sem necessidade de ambiente de execução completo (DOM).
