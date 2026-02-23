# Discussão de Projeto

Este arquivo é destinado para que:
1. As **Inteligências Artificiais (IAs)** documentem suas incertezas ou impeditivos pontuais de negócio.
2. Os **Mantenedores / Engenheiros de Software Humanos** analisem os tópicos listados e apliquem esclarecimentos que possibilitem decisões a serem tomadas com segurança.

**Instrução à IA**: Sempre que você, como agente inteligente, esbarrar em uma dúvida de regra de negócio, ou mesmo no caso de documentações inconclusivas em que continuar seria perigoso para o fluxo, pare o que estiver fazendo e documente detalhadamente o questionamento aqui na seção "Em Aberto". Notifique os humanos através do chat. Finalize sua proposição a assinando com sua respectiva data de criação. Caso o humano edite esse arquivo, você deve discutir e descrever nessa página o que ele propor, mas nunca implementar diretamente.

---

Tópico 1 - Para o projeto ser de fato funcional, eu preciso que os usuários sejam capazes de indicar certames que querem acompanhar. Esses certames específicos que o usuário quer acompanhar podem constituir um filtro na própria página de certames. No entanto, não quero que essas informações de quais certames eles acompanham sejam salvas no banco de dados compartilhado. Sugiro criar um outro banco menor, local, apenas com esses dados que devem ficar disponíveis somente para esse usuário. Esse banco pode ser util ainda para salvar o id do usuário e informações de perfil, bem como outras informações personalizadas que vierem no futuro. O que acha disso? Não implemente nada. Estamos apenas discutindo. Só implemente quando eu de fato ordenar. 

*   **Atualização (2026-02-23):** O usuário sugeriu utilizar **IndexedDB** diretamente em vez de Fireproof para este banco auxiliar.
    *   *Análise da IA:* O uso de IndexedDB puro é muito pertinente. Como não precisamos das funcionalidades de prova criptográfica ou replicação P2P para dados privados de acompanhamento, o IndexedDB oferece uma solução robusta, padrão do navegador, com maior capacidade que o `localStorage` e total garantia de isolamento. É ideal para "favoritos" e configurações de perfil.


---
    
---

## Tópicos Fechados / Resolvidos:

> *(Aba destinada à documentação de debates que já obtiveram o consenso de negócio necessário proveniente de humanos).*
