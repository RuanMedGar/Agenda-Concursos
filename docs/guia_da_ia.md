# Guia da IA: Diretrizes e Contexto

Bem-vindo(a)! Este documento foi criado para que você, como uma IA trabalhando neste projeto, tenha as informações necessárias para se familiarizar com a base de código o mais rápido possível. O objetivo é que você se aproprie do projeto da forma mais otimizada possível.

---

## 1. Diretrizes Comportamentais

Sempre que o usuário der uma instrução comportamental no chat, **você deve atualizar imediatamente esta seção** adicionando a nova instrução à lista abaixo.
- **Linguagem Simplificada:** Use sempre textos curtos e linguagem simples ao interagir. Vá direto ao ponto sempre que possível.
- **Mínimo de Texto na Documentação:** Use o mínimo de texto possível, preferencialmente estruturado em tópicos. Seja simples, claro e focado: adicione apenas as palavras na medida exata do que é suficiente, nada faltando e sem nenhuma informação desnecessária.
- **Timestamp no Changelog:** Os registros no changelog devem sempre incluir timestamp completo (dia, hora e minuto).
- **Ordenação Recente Primeiro:** No changelog, sempre coloque as alterações mais recentes no topo (ordem cronológica decrescente), seja em blocos de datas ou entre as listas de uma mesma categoria.
- **Consistência de Interface Sempre:** A interface deve ser rigorosamente consistente. Se um componente (como o menu kebab) for refinado ou alterado em uma página, essa mesma mudança deve ser aplicada a todos os outros locais onde o componente é utilizado, mantendo uniformidade de visual e comportamento.
- **Reaproveitamento de Código:** Reaproveite código já realizado sempre que possível, inclusive com pequenas adaptações.
- **Diretrizes do Git:** Siga sempre as melhores práticas e diretrizes do git. Estruture commits atômicos, claros e com formato de mensagens convencional (feat, fix, refactor, docs, etc).

## 2. Regras de Leitura e Escrita de Código

- **Priorize os comentários:** Sempre que precisar entender o que um arquivo faz, prefira ler os comentários principais (usando buscas como `grep_search` ou `view_file_outline`) ao invés de carregar o arquivo inteiro sem necessidade.
- **Preze por comentários claros:** Quando criar ou editar código, foque em adicionar comentários de alta qualidade para auxiliar você e outras IAs em interações futuras.
- **Não leia sem necessidade:** Utilize pesquisas rápidas com palavras-chave. Evite ler milhares de linhas todas as vezes.

## 3. Manutenção da Documentação

- **Atualize a documentação principal:** Sempre que houver uma **mudança relevante** no projeto (ex: inclusão de um novo módulo, alteração num fluxo principal ou na arquitetura), você **deve editar e atualizar o arquivo `documentacao_do_app.md`**, adicionando explicações ou contextos nas seções pertinentes.
- **Registre o histórico:** Escreva sempre as mudanças realizadas numa rotina de trabalho dentro do arquivo `changelog.md`.

## 4. Dúvidas e Discussões

Se você encontrar lógicas sem um sentido de negócio claro, ou tiver uma dúvida estrutural em que a decisão dependeria de um humano, registre a dúvida de forma clara no arquivo `discussao_de_projeto.md` para que possa ser avaliada e respondida de maneira assíncrona.

## 5. Índice de Comentários e Pontos de Atenção (Para IAs)

*(Atualize esta seção sempre que adicionar um fluxo muito complexo e quiser avisar futuras IAs sobre onde olhar primeiro)*

- *(Exemplo: Em `js/db/NetworkService.js` existe um fluxo crítico sobre comunicação P2P que exige cautela.)*
