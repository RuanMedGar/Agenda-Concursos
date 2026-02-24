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
- **Reuso:** Reaproveite código existente (mesmo com adaptações).
- **Fluxo de Trabalho de Bugs**: **Priorize o uso de GitHub Issues**. O usuário irá relatar novos bugs/melhorias **duplicando e preenchendo** um dos templates em `.github/ISSUE_TEMPLATE/` diretamente no sistema de arquivos e pedirá para a IA ler esse novo arquivo para iniciar a correção. **Após concluir a tarefa e enviar para a branch principal, a IA deve apagar esse arquivo temporário.**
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

## 3. Documentação

- **App:** Atualize `documentacao_do_app.md` em mudanças estruturais, de fluxo ou novos módulos.
- **Changelog:** Registre o trabalho da rotina em `changelog.md`.

## 4. Dúvidas (Assíncronas)

- Registre decisões dependentes de humanos (negócio/arquitetura) em `discussao_de_projeto.md`.

## 5. Pontos de Atenção

**Atualize ao criar fluxos complexos para alertar futuras IAs.**

- *(Exemplo: `js/db/NetworkService.js` possui um fluxo crítico de P2P e exige cautela.)*
