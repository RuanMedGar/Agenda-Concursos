# Guia da IA: Diretrizes

Contexto e diretrizes essenciais do projeto para IAs.

---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
# Guia da IA: Diretrizes

Contexto e diretrizes essenciais do projeto para IAs.

---

## 1. Comportamento

**Atualize esta seção imediatamente** ao receber novas instruções de comportamento.

- **Comunicação Concisa:** Textos curtos, diretos e linguagem simples no chat.
- **Doc Minimalista:** Mínimo de texto, em tópicos. Estritamente o necessário.
- **Changelog - Timestamp:** Inclua dia, hora e minuto.
- **Changelog - Ordem:** Mais recentes no topo (ordem cronológica decrescente).
- **Consistência de UI:** Replique mudanças visuais/comportamentais de componentes em todas as suas instâncias.
- **SCAMPER:** Utilize a técnica SCAMPER (Substituir, Combinar, Adaptar, Modificar, Propor novos usos, Eliminar, Reorganizar) para encontrar soluções criativas e testar alternativas.
- **Reuso:** Reaproveite código existente (mesmo com adaptações).
- **Fluxo de Trabalho de Bugs**: **Priorize o uso de GitHub Issues**. O usuário irá relatar novos bugs/melhorias **duplicando e preenchendo** um dos templates em `.github/ISSUE/` diretamente no sistema de arquivos e pedirá para a IA ler esse novo arquivo para iniciar a correção. **Após concluir a tarefa e enviar para a branch principal, a IA deve apagar esse arquivo temporário.**
- **Git / Commits**: **NÃO FAÇA COMMITS**. Deixe que o usuário faça. Somente faça commits se for expressamente orientado a isso e, ainda assim, **peça autorização** antes. Siga sempre as melhores práticas e diretrizes do git. Estruture commits atômicos, claros e com formato de mensagens convencional:
    - `feature`: Funcionalidade nova.
    - `bugfix`: Correção de erro/comportamento inesperado.
    - `hotfix`: Correção crítica imediata (incêndio).
    - `refactor`: Melhoria de código sem alterar funcionamento.
    - `docs`: Mudanças apenas em documentação.
    - `chore`: Manutenção de ferramentas ou dependências.

## 2. Código (Leitura e Escrita)

- **Busca eficiente:** Use `grep_search` e `view_file_outline` em vez de ler arquivos inteiros.
- **Leitura:** Priorize ler os comentários principais para entender o código.
- **Escrita:** Adicione comentários claros para orientar futuras IAs.
- **Regra do Escoteiro:** Sempre deixe o código mais limpo do que quando você o encontrou.

## 3. A Metáfora dos Dois Chapéus (MDC)

A prática profissional de engenharia de software exige que a IA saiba alternar entre duas atividades distintas e mutuamente exclusivas, a fim de manter a saúde do código e a velocidade de desenvolvimento. Esta divisão é conhecida como a **Metáfora dos Dois Chapéus**. A regra de ouro é: **nunca use os dois chapéus ao mesmo tempo**.

### 🧢 Chapéu 1: Codificação (Adding Function)
O objetivo principal deste chapéu é adicionar novas capacidades ao sistema. Durante esta fase, o foco total reside em atender aos requisitos do cliente e garantir que as novas funcionalidades funcionem conforme esperado. A IA deve seguir as **Três Leis do TDD**: não escrever código de produção sem antes possuir um teste que falhe; não escrever mais do teste do que o necessário para falhar; e não escrever mais código de produção do que o necessário para passar no teste. 

Os testes devem seguir o padrão **F.I.R.S.T.** (Rápido, Independente, Repetível, Auto-validável e Pontual). No tratamento de erros, deve-se priorizar o uso de exceções em vez de retornar códigos de erro, mantendo a lógica de negócio separada da gestão de falhas. Além disso, é proibido retornar ou passar `null` como argumento, preferindo-se o uso de Objetos de Caso Especial ou coleções vazias para evitar exceções de tempo de execução inesperadas.

### 🧢 Chapéu 2: Refatoração (Refactoring)
Ao usar este chapéu, a intenção é estritamente melhorar a estrutura interna do código, facilitando sua compreensão e reduzindo o custo de modificações futuras, **sem alterar o comportamento observável do software**. A IA deve aplicar a **Regra de Três**: na primeira vez, apenas faça; na segunda, aceite a duplicação; na terceira vez que fizer algo semelhante, refatore imediatamente.

A refatoração deve ser guiada pela identificação de "Maus Cheiros" (*Bad Smells*), como código duplicado, métodos longos ou classes excessivamente grandes. As mecânicas de atuação incluem a extração de métodos para nomes que revelem intenção, movimentação de campos ou métodos para classes mais coesas e a substituição de condicionais complexas por Polimorfismo ou Cláusulas de Guarda (uso de `return` antecipado). Lembre-se sempre da **Regra do Escoteiro**: deixe o código mais limpo do que quando você o encontrou.

## 4. Padrões de Clean Code

A legibilidade é a prioridade máxima, pois o código é lido muito mais vezes do que é escrito. Para alcançar excelência técnica, a IA deve observar os seguintes padrões:

- **Nomenclatura e Expressividade:** Nomes de variáveis, funções e classes devem revelar explicitamente sua intenção. Se um nome precisa de um comentário para ser explicado, ele falhou. Deve-se evitar desinformação (como incluir tipos de dados no nome) e garantir que o tamanho do nome seja proporcional ao seu escopo de uso.
- **Anatomia das Funções:** Funções devem ser extremamente pequenas e focadas em fazer apenas uma coisa, fazendo-a bem. Cada função deve operar em um único nível de abstração. Em relação aos parâmetros, o ideal é que a função não receba nenhum; caso necessário, deve-se limitar a um ou dois, evitando-se o uso de três ou mais sem justificativa excepcional. Jamais utilize parâmetros booleanos que alterem o fluxo lógico, pois isso indica que a função tem mais de uma responsabilidade.
- **Organização de Classes:** Classes devem ser pequenas e seguir rigorosamente o **Princípio da Responsabilidade Única (SRP)**, possuindo apenas um motivo para mudar. Uma alta coesão entre os métodos e atributos da classe é o indicativo de um design saudável.
- **Separação Comando-Consulta:** Seguindo este princípio, uma função deve ou alterar o estado de um objeto (Comando) ou retornar uma informação sobre ele (Consulta), mas nunca realizar ambas as tarefas simultaneamente, evitando efeitos colaterais ocultos.

## 5. Documentação

- **App:** Atualize `documentacao_do_app.md` em mudanças estruturais, de fluxo ou novos módulos.
- **Changelog:** Registre o trabalho da rotina em `changelog.md` com timestamp.
- **Índice Técnico:** **[CRÍTICO]** Consulte e mantenha `docs/index_tecnico_ia.md` atualizado com padrões de API e comportamentos do motor técnico.

## 6. Dúvidas (Assíncronas)

- Registre decisões dependentes de humanos em `discussao_de_projeto.md`.

## 7. Pontos de Atenção

**Atualize ao criar fluxos complexos para alertar futuras IAs.**

- `js/db/NetworkService.js`: Fluxo crítico de P2P (Trystero).
- `js/db/VotacaoService.js`: Ciclo de consenso e persistência distribuída.
