# 💡 Visão e Evoluções Planejadas (Milestones)

Este documento detalha o planejamento estratégico e as futuras funcionalidades que visam aprimorar a experiência, a segurança e a transparência do **Agenda Residência**. As melhorias aqui listadas representam o compromisso com a evolução contínua da plataforma.

---

## 1. Governança e UX

A governança é o pilar que sustenta a confiança em um sistema descentralizado. Nossas metas nesta área concentram-se em tornar o processo de decisão mais robusto e a interface mais amigável:

- **Refinamento do Algoritmo de Consenso**: Atualmente, o sistema utiliza um modelo de quórum simplificado. Planejamos implementar um sistema de reputação baseado no histórico de contribuições dos usuários, onde usuários veteranos e bem-avaliados possam ter um peso maior na validação de dados críticos.
- **Painel de Auditoria Visual**: Criar uma interface dedicada onde qualquer usuário possa auditar o histórico de votações de uma entidade. Isso deve incluir quem propôs, quais foram as justificativas apresentadas e como cada peer votou, garantindo transparência total.
- **Micro-interações de Feedback**: Expandir o uso de animações leves e feedback tátil (no mobile) para confirmar ações da rede, tornando a experiência P2P tão fluida quanto uma aplicação centralizada.

## 2. Expansão da Sincronia de Dados

- **Suporte a Mídia**: Explorar a possibilidade de anexar imagens simples (como editais e comunicados oficiais) às etapas dos certames, utilizando armazenamento descentralizado ou fragmentação de dados via Trystero para não sobrecarregar os dispositivos locais.
- **Notificações Push Progressivas**: Implementar um sistema de notificações baseado no Service Worker que alerte o usuário sobre o início de prazos de inscrição ou alterações importantes em certames favoritados, mesmo quando o aplicativo não está em primeiro plano.

## 3. Segurança e Robustez

- **Criptografia de Propostas**: Garantir que o conteúdo das propostas em trânsito pela rede P2P seja criptografado, permitindo que apenas peers autenticados e ativos na rede possam decifrar e validar o conteúdo, aumentando a proteção contra interceptações maliciosas.
- **Modo Offline Resiliente**: Aprimorar a capacidade da aplicação de enfileirar propostas criadas enquanto o usuário está sem conexão com a internet, realizando a propagação automática assim que o `NetworkService` detectar a reconexão à rede global.

---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
