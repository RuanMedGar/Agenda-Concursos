# 08 - 🏗️ Refatoração: Desacoplamento de Services Core (Network, Fireproof, Identity)

**Labels:** `refactoring`, `architecture`, `core`

## Descrição do Problema
Após a limpeza do `main.js` e a extração de utilidades (Issue #07), o próximo gargalo arquitetural são os **Services Core**. 

Atualmente, classes como `NetworkService`, `FireproofService` e `IdentityService` acumulam muitas responsabilidades. Elas gerenciam simultaneamente o estado da conexão, a persistência, a lógica de negócio de sincronia e, em alguns casos, até interações diretas com a UI/DOM. Isso torna a base de código rígida e difícil de testar de forma isolada (Unit Testing).

## Objetivos da Refatoração

1. **Desacoplamento de Provedores**:
   - Isolar as dependências externas (Trystero, Fireproof, Supabase) atrás de Adaptadores ou Interfaces. 
   - Ex: O `FireproofService` não deve saber *como* o Supabase funciona, apenas que existe um *StorageProvider*.

2. **Separação de Preocupações (SoC)**:
   - Separar a **Lógica de Sincronia** (State Machines, Conflict Resolution) da **Lógica de Transporte** (WebRTC, Nostr).
   - Mover lógicas de negócio puras que hoje residem nos Services para classes de domínio ou "Actions".

3. **Injeção de Dependências**:
   - Facilitar que os Services recebam suas dependências no construtor em vez de importá-las globalmente (Singleton estrito), permitindo o uso de Mocks em ambientes de teste.

4. **Tratamento de Erros Padronizado**:
   - Criar uma estratégia de recuperação e retry que não dependa de capturas de erro `try/catch` espalhadas e inconsistentes.

## Serviços Candidatos

- **`FireproofService.js`**: Hoje gerencia banco local, backups na nuvem e lógica de sync P2P. Precisa ser quebrado em lógicas menores.
- **`NetworkService.js`**: Gerencia Trystero, canais Nostr e Torrent. A lógica de "qual canal escolher" deve ser isolada do transporte em si.
- **`IdentityService.js`**: Gerencia UUID, criptografia de pareamento e perfil. A parte de criptografia pode virar um utilitário próprio.

## Critérios de Aceite
- Módulos core testáveis sem necessidade de um ambiente de navegador completo (onde possível).
- Redução da complexidade ciclomática dos métodos principais de sincronia.
- Interfaces claras para substituição de provedores de rede ou storage sem afetar a lógica de negócio do APP.

## Notas Adicionais
Esta tarefa é o passo natural após a organização do diretório `js/utils/`, focando agora na "carne" do sistema.
