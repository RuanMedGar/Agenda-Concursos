# Implementação Futura: Ciclo de Vida e Status de Certames

## O Problema Atual
Durante as fases iniciais do projeto, criamos o campo estático `status` nos certames (com o valor padrão de `inscricoes_abertas`). No entanto, a falta de ferramentas para a edição ou cálculo desse valor tornou o campo obsoleto (código morto). Decidimos removê-lo completamente da base de dados e da UI para manter o sistema limpo.

## Proposta de Solução (Para Implementação Futura)

Quando a plataforma exigir um acompanhamento mais sofisticado do andamento dos processos seletivos, não devemos usar um campo estático que exija atualização manual de cada usuário. Devemos optar por **Status Calculado**.

### 1. Status Baseado no Cronograma (Calculado em Tempo Real)
Em vez de gravar `status: 'encerrado'` no banco de dados, o Frontend (`CertameDetailView.js` e tabelas) deve deduzir o status do edital **on the fly**, lendo as datas do Array `cronograma`:
- **Se Data Atual < Data Inscrições:** "Aguardando Inscrições" (Amarelo)
- **Se Data Atual ENTRE Início e Fim das Inscrições:** "Inscrições Abertas" (Verde)
- **Se Data Atual > Fim Inscrições E < Data da Prova:** "Em Andamento / Provas" (Azul)
- **Se Data Atual > Data Resultado Final (ou mais de 1 ano do início):** "Encerrado" (Cinza)

### 2. Ação Requerida (Gatilhos de UI)
Essa abordagem permite criar badges dinâmicos não apenas de status geral, mas de "Próximo Passo", como:
- *"Faltam 3 dias para a Prova Prática"*
- *"Inscrições encerram hoje!"*

### 3. Vantagens
1. **Zero Manutenção Manual:** Ninguém precisa abrir o formulário para trocar de "aberto" para "encerrado".
2. **Confiabilidade:** O sistema será auto-atualizado com o passar dos dias.
3. **P2P Seguro:** Evita conflitos de rede onde um nó tenta mudar o status para encerrado e outro tenta manter aberto. A verdade absoluta será o tempo atual (`Date.now()`) vs as datas do Cronograma aprovado.
