# Plano de Implementação: Redesign do Modal de Conexão à Rede

## Objetivo
Agora que temos a segregação de modos (Nuvem / P2P) firmemente implementada no nível de serviços (`FireproofService` e `NetworkService`), a comunicação dessa mudança para o usuário final deve ser redesenhada. A arquitetura de interface do "Modal de Conexão à Rede" precisa refletir os dois principais *Modos de Sincronização*: P2P Distribuído e Cloud Fallback (Resiliência).

## Problema Atual
A interface do Modal está chumbada no `index.html`. Ela exibe uma "timeline" de conexões (Nostr -> Torrent -> Signaling -> Resgate) que transmite uma visão de baixo nível (etapas técnicas de infraestrutura) em vez de focar no *Modo de Operação* em si, que é o que importa para a UX do aplicativo. Além de que adicionar mais lógica a ele faria o `index.html` crescer desnecessariamente.

## Etapas do Plano de Ação

### 1. Desacoplar a Camada Visual (Modularização)
- Extrair o bloco de código HTML do `<div id="status-modal-overlay">` dentro do `index.html`.
- Criar um novo componente web Vanilla JS: `js/components/ConnectionModal.js`.
- O modal será instanciado globalmente ou acoplado ao `NetworkService`, controlando sua própria injeção no DOM, eventos de fechar, e atualizações de UI (event listeners para state changes).

### 2. Propor o "Mock" e Redesign (Visão Clara de Status)
- Substituir a "Timeline de Resiliência" confusa por um painel de **Modo Atual**:
  - **Modo P2P (Verde)**: Informa visivelmente "Sincronização em Rede Aberta".
    - **Lista de Usuários Ativos**: Mostrar a relação completa dos usuários conectados na sala (Nome e Avatar/Emoji do próprio usuário).
    - **Usuários Fantasmas (Recentes)**: Trazer os usuários que caíram recentemente (que já guardamos no localStorage) e usar um estado desbotado + o emoji de fantasma (👻) para separá-los claramente da contagem/estado ativo real e demonstrar rastreamento offline.
  - **Modo Nuvem (Azul)**: Informa visivelmente "Sincronização no Modo Nuvem (Isolado)". Foca no fato de que está puxando e enviando blocos para o backup central de resiliência.
  - **Buscando... (Laranja)**: Estado inicial indicando varredura.
  - **Offline / Sem Conexão (Vermelho)**: Estado crítico indicando que o Trystero falhou completamente e o Supabase está inacessível. O aplicativo está 100% isolado, operando apenas com dados em cache no dispositivo local.
- Atualizar dinamicamente o design sem a dependência pesada de `data-val` ou quatro steps estáticos.

### 3. Integração e Remoção de Lixo do Index
- O `main.js` ou inicializador carregará o `new ConnectionModal()`.
- A API do `NetworkService.updateTimeline()` e `NetworkService.updatePeerCountUI()` precisará delegar as chamadas para métodos da API pública do modal, ou alternativamente, emitir "Eventos de Domínio" (e.g. `window.dispatchEvent(new CustomEvent('network-status-changed', ...))`).

### 4. Implementação Sugerida e Prototipação
1. Começar escrevendo o componente visual (`ConnectionModal.js`) criando um HTML modular.
2. Injetar comportamento CSS/Tailwind moderno para tornar o "Status Badge" mais elegante e claro.
3. Depois de aprovado, ligar o `NetworkService` a ele.

> **Status Atual da Tarefa**:
> ✅ Branch `feat/redesign-connection-modal` criada.
> ✅ Mock em andamento para aprovação do design de módulos.
