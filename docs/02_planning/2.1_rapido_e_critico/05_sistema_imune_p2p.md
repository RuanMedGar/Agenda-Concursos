# 05 - 🛡️ Sistema Imune P2P: Validação de Schema e Cura por Consenso

**Labels:** `security`, `p2p`, `architecture`, `critical`

## Descrição do Problema
Como o Agenda Residência opera sem um servidor centralizado, a integridade da rede depende da confiança mútua e da correção dos dados trafegados. Uma das maiores vulnerabilidades em sistemas P2P é o envenenamento de cache ou injeção de dados malformados (seja por um nó malicioso ou por um cliente rodando uma versão dessincronizada/com bugs).

Objetos não-normalizados (ex: propostas sem IDs essenciais, tipos errados, scripts injetados) podem se espalhar pela rede infectando bancos de dados locais. É fundamental que a rede possua um **Sistema Imune**.

## Comportamento Esperado (O Sistema Imune)

1. **Rejeição e Bloqueio da Infecção (Filtro Zero)**:
   - Ao receber qualquer proposta ou pacote de sincronização, o nó legítimo valida os dados contra um Schema rigoroso.
   - Se o objeto não estiver normalizado (erros grotescos, falta de propriedades), o nó honesto **ignora** o dado, impedindo sua gravação no próprio IndexedDB e cortando a corrente de replicação.

2. **Reputação e Alerta à Rede**:
   - O nó que detectou a anomalia alerta silenciosamente os demais pares na rede sobre o comportamento do peer emissor, sinalizando perda de confiança (temporária ou permanente, dependendo da gravidade).

3. **Cura Direcionada (Anticorpos)**:
   - O nó honesto envia de volta ao emissor "infectado" uma proposta técnica de deleção do dado não-conforme, sinalizando o exato problema.

4. **Regeneração por Consenso (Para nós bem-intencionados)**:
   - Se um nó bem-intencionado (mas com banco infectado por um erro próprio ou bug) recebe o alerta/proposta de deleção, ele não deleta às cegas (para evitar ataques de deleção), mas entra em estado de *Dúvida*.
   - O nó questiona a rede: *"Este objeto X é inválido/não-normalizado?"*
   - Obtenção de Consenso: Se 3 ou mais pares diferentes concordarem e validarem que o objeto é efetivamente um erro de Schema, o próprio nó extirpa a anomalia do seu IndexedDB local, encerrando a infecção no ponto de origem.

## Arquivos Potencialmente Afetados
- `js/db/services/NetworkService.js` (Gerenciamento de envio de alertas e sistema de reputação leve)
- `js/db/services/IntegridadeService.js` (Implementação do motor de validação de Schema e checagem de consenso)
- `js/db/services/VotacaoService.js` (Modificação do processo de recepção e ignição da cura/alerta)

## Requisitos de Implementação
- Criar funções de validação rápida (Schema validation) sem bibliotecas pesadas de terceiros (usando Vanilla JS).
- Adicionar tipos de mensagens específicas no protocolo Trystero: `alert_schema_error` e `query_schema_consensus`.
- Garantir que alertas não entrem em *loop* infinito (usar TTL ou IDs de alerta vistos).
