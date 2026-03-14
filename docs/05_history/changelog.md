# 🎉 Novidades da Agenda Residência

---
## v20260313 (Batch Import & PPI Consistency)
- **IDs Determinísticos de Perfis:** Resolvemos o problema de duplicação de cotas (PPI, PCD, etc) em redes P2P. Agora, perfis são mapeados com IDs estáveis baseados no certame, garantindo que múltiplos peers não gerem registros conflitantes para a mesma cota.
- **Correção no Fluxo de Importação:** Corrigido um erro de referência (`btnRebindInst`) que impedia a visualização da aba de rascunhos após o processamento da IA no Importador em Lote.
- **Idempotência de Dados:** O motor de votação agora valida vínculos de instituição e programas de forma mais rigorosa antes de permitir o avanço para a etapa de validação.
- **PWA Full-Offline:** Atualizamos o Service Worker para incluir todos os novos módulos de importação e processamento de IA, garantindo suporte completo mesmo sem conexão.

---
## v20260309 (P2P Delta Sync & CRDT Convergence)
- **Delta Sync Otimizado:** Reescrevemos o motor P2P no `FireproofService`. Agora, ao invés de transferir todo o banco sempre que um usuário se conecta, o aplicativo calcula um "Delta" cirúrgico. Transferimos apenas a diferença em blocos compactos do arquivo (formato CAR), trazendo extrema velocidade de sinc e economizando pacote de dados celulares.
- **Isolamento de Corridas WebRTC:** Remodelamos os canais `NOSTR` e `TORRENT`. O código identifica inteligentemente qual canal encontrou um super-nó primeiro ("Single-Channel Survivor") e corta a redundância dos dois abrirem simultâneamente para evitar o suicídio da malha (`[object RTCErrorEvent]`).
- **Bloqueio Anti-Gossip:** Criamos um mecanismo defensivo para que a rede não sofra com Loop de ecos (Gossip Loop) caso a malha receba uma mesma raiz simultânea — mantendo os dispositivos performáticos sob stress de sincronia massiva.
- **Autonomia da Árvore P2P (Merkle DAG):** Correção do "Bug da primeira ramificação". Dispositivos com meses de uso e divergências complexas (Ex: Alice adicionou 5 documentos e Bob 5 em lugares diferentes) se conectam lindamente, convergem de modo unificado e estabilizam num Root master! 🚀

---
## v20260307 (Modal de Rede e Operação Offline)
- **Modal de Conexão Centralizado:** Acabou a timeline hardcoded. O painel de rede agora foi refatorado para um Componente Dinâmico em Javascript (com 4 modos nativos e encapsulados: Busca, P2P, Nuvem e Offline).
- **Radar de Fantasmas:** A interface de conexão agora separa de forma elegante os Peers Ativos e Sincronizados (Verde) e os Peers Recentes/Desconectados (com registro de "vistos há X minutos").
- **Offline Implacável (PWA):** Resolvidos os bloqueios de cache de CDN externo (CORS). O aplicativo inteiro (incluindo o banco de dados) agora é imediatamente baixado em background na primeira visita e passa a funcionar **100% isolado da internet** até dentro de um avião.
- **Microinterações:** Botões de reconexão e download de logs incorporados nativamente ao novo modal. E a injeção do CSS visual de `p2p-status.css` foi padronizada.

---
## v20260303 (Redesign da UI de Votações)
- **Visual Reformulado:** Cartões de votação remodelados com design moderno, dinâmico e suporte a animações visuais.
- **Diff Inteligente:** Ao invés de blocos crus de JSON, as propostas agora geram visuais comparativos amigáveis de "Dado Removido" vs "Dado Adicionado" (Diff Container).
- **Conselho Transparente:** As estatísticas e narrativas de quórum agora dizem extamente o real status da votação (Faltam 2 votos, Rejeição Ganhando, etc).
- **Modularização de CSS:** A parte CSS foi isolada em `votacao-card.css` para maior facilidade de manutenção futura.
- **Interatividade:** Adicionadas funções para animação de clique, loading de votos, e desfazimento dinâmico de opiniões já submetidas.
- **Diagnostics:** Implementada exportação de logs do sistema na Central de Conexão, permitindo copiar para o clipboard ou baixar como arquivo .txt.

---
## v20260303 (Conexão Híbrida & Bateria)
- **Modos de Rede:** Nova central de "Conexão de Rede" com suporte híbrido (Direto + Nuvem). Nunca mais perca sincronia, mesmo se estiver sozinho na sala.
- **Inteligência de Bateria:** Os celulares agora entram em "Sleep Mode" automaticamente ao irem para segundo plano, poupando energia sem desconectar você do fluxo de dados.
- **Supernodes:** Seus dispositivos desktop agora atuam como pilares da rede, sustentando a malha e permitindo que os dispositivos móveis descansem.
- **UX Refinada:** Linha do tempo visual detalhando cada etapa da conexão e novos rótulos amigáveis para facilitar o entendimento técnico.

---
## v20260302 (Versão Alpha)
- **Segurança P2P (Alpha):** Iniciada implementação do "Sistema Imune" com filtros básicos de integridade e rejeição de payloads malformados.
- **Transparência:** Criada linha do tempo transparente evidenciando qual a versão em uso e as novidades mais recentes (esta tela!).
- **Correções:** Melhorias gerais na velocidade e correções no controle de expiração de votos do pareamento local.

---
## v20260301 (Consolidação e Refinamento)
- **Perfil Profissional:** Reorganização da página "Minhas Informações", incluindo limpeza de informações redundantes e um layout mais atrativo.
- **Identidade Viva:** O nome, sobrenome e foto/emoji agora atualizam dinamicamente a sua barra lateral em tempo real.
- **Sincronia Visual:** Aprimorados os feedbacks táteis ao parear dispositivos (QR Codes centralizados, animações de progresso e confirmação).
- **Estatísticas:** A tela de resultados recebeu melhor dimensionamento e mais clareza para a contagem de "Vagas Selecionadas".
- **Modo Offline:** O aplicativo em background (PWA) foi atualizado para carregar de forma mais rápida mesmo quando não há sinal de internet.

---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
