---
version: 1
description: IA Behavioral Rules & Guidelines
---
1. **Densidade de Tokens:** Alta densidade, baixo volume. Tópicos > Narrativa.
2. **Foco em Bugs:** Atenha-se estritamente ao bug reportado. Sem refatorações paralelas.
3. **Sentinela (>1500 linhas):** Inserir Index no topo e marcar para refatoração supervisionada.
4. **Git:** Commits atômicos (Conventional). Peça autorização antes.
5. **MDC (Dois Chapéus):**
   - Chapéu 1 (Coding): Funcionalidade nova + TDD.
   - Chapéu 2 (Refactoring): Estrutura sem mudança de comportamento.
6. **Clean Code:** SRP, Funções Pequenas, Sem Null, Use Exceções.
7. **PWA:** Incrementa versão do cache em `sw.js` ao mudar CSS/JS.
8. **Interação:** Pausas para explicar ações (resumo de 1 frase), continuando apenas após aprovação.


---
[« Voltar ao Índice Master](../../README.md)
