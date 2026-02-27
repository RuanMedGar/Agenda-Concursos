---
description: Diretrizes de Testes e Simulações (Browser-First)
---

Este workflow garante que testes não poluam o banco de dados real e usem o ambiente correto.

1. **Evitar Poluição:** **JAMAIS** injete registros de teste no banco real (`Fireproof` ou DAOs).
2. **Testes Visuais:**
   - Use **Mocking em Memória**: Injete dados diretamente nos arrays de estado dos componentes (ex: `this.instituicoes`).
   - Use botões de simulação temporários na UI para popular views.
3. **Isolamento P2P (Storage Shimming):**
   - Para testes de sincronização, use instâncias virtuais (ex: um `Map` simulando `localStorage`).
4. **Ambiente de Execução:**
   - **NUNCA** use scripts CLI (`node`) para testar lógicas de banco/P2P.
   - Sempre crie arquivos `.html` de teste e abra-os com o **Browser Subagent** na porta do Live Server (ex: `http://127.0.0.1:5500`).
5. **Browser Subagent:**
   - Forneça instruções claras de clique.
   - Exija screenshots e logs do console.
