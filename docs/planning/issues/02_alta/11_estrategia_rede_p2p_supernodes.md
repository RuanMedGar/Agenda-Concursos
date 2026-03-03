# Definição e Otimização da Estratégia de Conexão de Rede e Bateria

> **Aviso de Implementação**: Por restrição de cotas e para garantir o acompanhamento estrito das entregas, **toda modificação validada na base de código correspondente a uma Fase abaixo deve ser acompanhada de uma marcação ☑ (checkbox) neste arquivo**, e em seguida, o assistente deverá realizar um `git commit` imediatamente na branch específica deste recurso, garantindo que o progresso seja salvo etapa por etapa. **Não** deve haver merge pull para a branch `main`.


**Contexto**: A Conexão de Rede (P2P + Nuvem) tende a cair frequentemente em dispositivos móveis (devido ao SO suspender o PWA) e gasta muita bateria com conexões ativas de sinalização. Precisamos de uma arquitetura que equilibre a necessidade de descoberta de pares com a economia de recursos nativa dos celulares, usando o Supabase estritamente como fallback.

## 1. A Corrida Inicial (Parallel Signaling)
- **Tática**: Quando o app entra em *foreground*, iniciamos a sinalização no Nostr e Torrent simultaneamente.
- **Vantagem**: Menor tempo de descoberta. Aquele que conectar primeiro assume a condução do handshake do WebRTC.

## 2. Supernodes vs. Light Nodes (Desmame de Sinalização)
Diferenciamos os clientes para otimizar a bateria na rede:
- **Supernodes (Desktops / Dispositivos na Tomada)**: Mantêm conexões de sinalização abertas (Nostr e Torrent) permanentemente. Eles servem de "porteiros" e conectores (relays P2P) para toda a malha.
- **Light Nodes (Smartphones rodando na Bateria)**: Executam a *Corrida Inicial*. Ao encontrar um par (preferencialmente um Supernode) e estabelecer a conexão WebRTC direta, o dispositivo **desconecta ativamente** do Nostr e do Torrent.
- Se o Light Node não encontrar um Supernode, entra em **Single-Channel Survivor** (mantém apenas a rede de sinalização mais rápida aberta com polling intermitente/duty cycling).

## 3. A Malha P2P (Gossip)
- As comunicações (dados de formulário, votos, chats) fluem majoritariamente por **WebRTC**, que é muito mais leve em consumo de energia. O Supernode introduz Light Nodes entre si usando conexões diretas P2P.

## 4. O Supabase: Rede de Segurança e Sincronização Silenciosa
O Supabase atuará como fallback extremo, removendo do usuário a carga de gerenciar sincronizações manuais. Existem duas frentes de ação silenciosa:

- **Isolamento Total de Light Nodes**: Mantemos rigorosamente o comportamento atual de fallback. Quando um Light Node tenta a Corrida Inicial e não encontra *nenhum* par P2P (nenhum Supernode ou outro Light Node), ele se declara isolado. Somente neste cenário de isolamento ele pede os dados faltantes ao Supabase (para continuar atualizado) e **logo em seguida envia suas alterações locais** para o Supabase. Assim que ele reencontrar a malha P2P, o Supabase volta a ser abandonado.
- **O Gatilho Oportunista (Supernode em Rede Frágil)**: Os Light Nodes (celulares) **NÃO** realizam backup no Supabase enquanto possuírem conexão P2P viva; eles delegam essa responsabilidade aos Supernodes via WebRTC (gasto extra zero).
  - *A Condicional (Rede Frágil)*: O Supernode pega as alterações locais dos celulares e as despacha em lote para o Supabase **se e somente se** avaliar que a rede atual está "frágil" (ex: queda acentuada no número de pares conectados ou o Supernode percebe que é a última âncora viva daquela sala). Se a rede estiver densa e saudável, esse arquivamento a frio é adiado.

## 5. Plano de Implementação Detalhado (Passo a Passo)

A seguir está a diretriz técnica de como implementaremos isso estruturalmente no código do projeto:

### Fase 1: Identificação de Nó (Supernode vs. Light Node) ☑
**Arquivos de impacto:**
- `js/utils/deviceUtils.js` (a criar ou expandir)
- `js/db/services/IdentityService.js` (para acoplar o tipo do nó à identidade anunciada)

**O que fazer:**
1. Criar uma rotina para classificar o aparelho do usuário no startup:
   - Checar de forma robusta se a plataforma é **Desktop/PC** (geralmente Supernode) ou **Mobile** (geralmente Light Node).
   - *Decisão Adotada*: **Todo celular é forçosamente um Light Node.** Mesmo que o celular esteja conectado à tomada, o sistema operacional irá matar e suspender a rede no background da mesma forma de forma impiedosa, ferindo a malha P2P se ele for a âncora. Portanto, Supernodes são estritamente para desktop/nav. de computador.
2. Injetar o status (`isSupernode: boolean`) nos dados de metadados do Trystero anunciados no pareamento ou trocados logo após o handshake WebRTC inicial. Desse modo, a malha saberá rapidamente quem são seus "pilares".

### Fase 2: Corrida Inicial & Configuração Base do Trystero ☑
**Arquivos de impacto:**
- `js/db/services/TrysteroService.js`
- `js/config/*` (se houver configuração de relays/trackers)

**O que fazer:**
1. Modificar o construtor ou a função init (`joinRoom`) da rede P2P para não ser linear. As instâncias usando Nostr e usando Torrent (ou qualquer outra estratégia no array) devem ser inicializadas simultaneamente (disparo não obstrutivo via `Promise.all` ou callbacks independentes).
2. Guardar a referência viva de cada Tracker e Relay no estado do `TrysteroService`.
3. Disparar um timer de segurança global (`const isolationTimeout = setTimeout(...)`) de 3 minutos. Se o timer estourar e a quantidade de pares conectados via WebRTC for `0`, a rede assume o estado de **Isolamento Total**. Se a quantidade for `> 0` antes do estouro, cancelamos esse timer.

### Fase 3: Desmame Dinâmico e "Single-Channel Survivor" no Mobile ☑
**Arquivos de impacto:**
- `js/db/services/TrysteroService.js` (Gerenciamento do ciclo de vida da sala/room)

**O que fazer:**
1. Escutar o evento de novo par (`onPeerJoin` do Trystero). 
2. No momento em que um Light Node se conecta com um Supernode via WebRTC com sucesso, iniciar a rotina `gracefulTeardown()`:
   - Identificar qual "estratégia" da corrida nos trouxe aquele contato.
   - Forçar explicitamente a desconexão ou fechamento do WebSocket de sinalização (Tracker/Relay) que não estiver mais em uso. *(Nota técnica: teremos que avaliar como a biblioteca Trystero gerencia a derrubada dos WebSockets originais sem perder as vias WebRTC `DataChannel` estabelecidas. Pode ser necessário ajustar o wrapper interno se a biblioteca não oferecer um gatilho direto fácil para fechar "apenas" o servidor STUN/Signaling)*.
3. Se o Light Node só encontrou *outros Light Nodes*, ativaremos o _Single-Channel Survivor_: nós matamos as outras estratégias, mas deixamos apenas uma aberta fazendo polling a cada poucos minutos para novos integrantes, economizando bateria o máximo que der sem murar a sala.

### Fase 4: Integração com Supabase (O Fallback Extremo) ☑
**Arquivos de impacto:**
- `js/db/services/TrysteroService.js`
- `js/db/services/SupabaseService.js`
- `js/db/services/SyncService.js` ou equivalente que faz a ponte entre local e nuvem.

**O que fazer:**
1. **Comportamento no Isolamento Total:**
   - O `isolationTimeout` que citamos na Fase 2 estoura no celular.
   - O `TrysteroService` emite um evento (ex: `network:status` `isolated`).
   - O controlador do app orienta o `SupabaseService` a fazer *pull* das modificações recentes (para o usuário receber os formulários novos).
   - Em seguida, o banco Fireproof lê as suas pendências internas não unificadas e instrui o `SupabaseService` a fazer um *push* (enviar para nuvem).
   - O Trystero continua rodando em background (em low duty-cycle). Assim que um `onPeerJoin` surgir provando que a rede reviveu, a flag desliga.
2. **Gatilho Oportunista em Redes Frágeis (Apenas para Supernodes):**
   - O Supernode manterá um listener de contagem contínua de pares. 
   - Essa função consolida os dados P2P locais e aciona o push via SDK do Supabase em lote. Assim, a sala em modo de emergência não perde nenhum dado sem que nenhum Light Node gaste meio mAh de bateria subindo pacotes.

### Fase 5: Manejando a Queda (O Fio da Navalha do PWA) ☑
**Arquivos de impacto:**
- `sw.js` (Service Worker)
- `js/main.js` ou `js/db/services/TrysteroService.js` (listeners de window/document)

**O que fazer:**
1. **Derrubada Graciosa no Background**: Como é impossível (pelas restrições rigorosas da Apple/Google de economia de bateria) manter um socket ou um WebRTC ativo infinitamente num PWA que entra em background sem recorrer a gambiarras ruins (como tocar áudio vazio ou manter a tela ligada):
   - Adicionar listeners nativos `document.addEventListener('visibilitychange')`.
   - Quando o status passar para `hidden`, dar a instrução ao `TrysteroService` para interromper ativamente e avisar os pares com os quais tem WebRTC: *"Estou dormindo"*. Isso evita que o celular fique pendurado zumbi na rede.
2. **Reconexão Rápida (O Retorno)**: Quando voltar a `visible`, aciona imediatamente a "Corrida Inicial" (Fase 2). A experiência deve fazer parecer que nunca houve queda; o app simplesmente busca um Supernode nas vizinhas instantaneamente.
3. **Background Sync para Offline**: Estudar a implementação nativa de `periodicSync` ou `Background Sync API` no `sw.js` para uma função bem específica: caso o usuário abra e feche o app no modo offline (Isolamento Total), o Service Worker pode ser autorizado pelo sistema operacional a acordar mais tarde, sozinho, quando o dispositivo pegar sinal Wi-Fi, exclusivamente para dar o "push" naquelas mudanças agendadas no Fireproof para o Supabase.

*OBS do Brainstorm: Outras saídas não normativas como Screen Wake Lock e Audio Invisível foram avaliadas e explicitamente **descartadas** por serem tóxicas à experiência do usuário e à sua bateria.*

### Fase 6: Interface e UX de Rede ☑
**Arquivos de impacto:**
- `js/components/NetworkModal.js` ou equivalente que gere o modal invocado pelo Pill de rede no header.
- `js/pages/AboutPage.js` (Remover menção/status de rede daqui).

**O que fazer:**
1. A interface de rede ("Status da Rede") não deve ser replicada como uma seção grande na página 'Sobre'. Toda essa interface vai ficar restrita ao **Modal de Rede**, que deve ser acessado clicando no "pill" de status no cabeçalho do app.
2. Os Badges de rede (Nostr, Torrent, Supabase) precisam refletir fielmente o novo fluxo (*Corrida, Desmame, Isolamento*). As cores sugeridas são:
   - **Verde (Sucesso)**: Conectado e fluindo com sucesso com outros usuários.
   - **Amarelo (Atenção)**: Em busca de sinal ou sincronizando (Corrida Inicial).
   - **Vermelho (Inativo)**: Desconectado para poupar bateria (Sleep), falha de rede ou isolamento sem sinal.
3. O pill do cabeçalho também deve refletir um resumo desse estado geral (ex: amarelo ao acordar o celular e tentar reconectar, para que o usuário sinta que "algo está acontecendo").
