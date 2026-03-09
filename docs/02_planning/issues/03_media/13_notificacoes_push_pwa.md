# 13 - 🔔 Feature: Notificações Push para Certames

**Contexto**: Como estamos limitando ao máximo as conexões background permanentes por questões de gasto energético do PWA e uso restritivo do Supabase, nós perdemos a capacidade de "escutar" tempo real em segundo plano. Contudo, há necessidades críticas eventuais, como a modificação de datas ou do edital de um Certame.

**Proposta (Issue para o Futuro):**
Investigar uma implementação de notificações Web Push nativas para o usuário final, utilizando uma infraestrutura mista.

## Arquitetura Intencionada

1. **Subscrição do Usuário**: O usuário consente em receber Web Push Notifications. O Service Worker intercepta o request, gera a assinatura de destino (`pushSubscription`) e isso fica salvo localmente e propagado na rede.
2. **O Tomador de Decisão (O Supernode)**: Nós não queremos dar inteligência ao Supabase. Caso haja uma alteração de data num edital, o *próprio* Supernode (via rede P2P) decide que a alteração é crítica e que precisa acordar os Light Nodes adormecidos/isolados.
3. **O Obstáculo do P2P Puro (Por que não WebRTC direto?)**: As fabricantes (Google/Apple) bloqueiam requisições `fetch()` de navegadores direto para os seus servidores de Push por restrições CORS. Além disso, a Chave Privada (VAPID) não pode ficar visível no código client-side do navegador.
4. **O Despacho (Edge Function como "Tubo Surdo")**: Como um frontend não pode disparar um Web Push direto para o celular de outra pessoa, o Supabase é usado estritamente como um "proxy burro". O Supernode faz uma chamada para uma "Edge Function" hospedada no Supabase dizendo: *"Avise estes pares"*. A função, que detém a Chave Privada segura e não possui limite de CORS, apenas assina a requisição e envia para Apple/Google.
5. **O Acordo do Service Worker**: O iOS/Android exibe a Notificação nativa. Ao tocá-la, o Service Worker desperta, inicializa a "Corrida Inicial" da rede P2P para baixar o novo edital do Supernode, ou faz o fetch do Supabase se o painel estiver completamente vazio.

*Nota das limitações de recursos*: Este item não é de prioridade crítica imediata, mas é armazenado aqui para que possamos retomar a discussão de um serviço complementar de Web Push quando precisarmos resolver problemas de urgência passiva.

{acho que temos que dar mais atenção a isso aqui. apesar de gastar mais recurso do supabase... adiciona muito valor ao usuário, que será notificado de mudanças relevantes nos certames que segue}