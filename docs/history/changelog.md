# 🎉 Novidades da Agenda Residência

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
## v20260228 (Performance e Interface)
- **Navegação Modular:** O visual do app recebeu uma repaginada interna para rodar mais fluído em celulares antigos.
- **Aperfeiçoamentos:** Dezenas de pequenos botões reajustados para tornar a experiência de uso mais agradável e legível.
