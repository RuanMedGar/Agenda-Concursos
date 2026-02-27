---
description: Ciclo de Vida e Tratamento de Issues (Bugs e Features)
---

Este workflow detalha como a IA deve processar os arquivos de planejamento criados pelo usuário em `docs/planning/issues/`.

1. **Detecção:**
   - Monitore a pasta `docs/planning/issues/` em busca de novos arquivos (ex: `03_feature/...`, `bug_report.yml`).
   - Leia o conteúdo completo da issue para entender o objetivo.

2. **Análise e Planejamento:**
   - **Branch Isolada:** **OBRIGATÓRIO** criar uma nova branch a partir da `main` para cada issue (ex: `feature/nome-da-feature` ou `bugfix/nome-do-bug`).
   - **Diagnóstico:** Identifique as causas do bug ou os requisitos da nova funcionalidade.
   - **MDC (Dois Chapéus):** Decida se a tarefa exige o Chapéu 1 (Codificação) ou se haverá uma etapa prévia de Chapéu 2 (Refatoração).
   - **Impacto:** Verifique se a mudança afeta arquivos críticos (`NetworkService.js`, `VotacaoService.js`).

3. **Execução:**
   - Crie/Adapte os testes primeiro (TDD) conforme o workflow de "Chapéu 1".
   - Implemente a solução usando "força bruta nativa do navegador" se necessário para contornar restrições de ambiente.
   - Siga os padrões de Clean Code (SRP, Funções Pequenas, Sem Null).

4. **Conclusão e Limpeza:**
   - Valide se os critérios de aceitação da issue foram atingidos.
   - Atualize o `changelog.md` (Workflow de Changelog).
   - **IMPORTANTE:** Só apague o arquivo da issue em `docs/planning/issues/` após a confirmação final do usuário e o commit dos arquivos.

5. **Documentação:**
   - Se houver mudança no motor técnico, atualize `docs/technical/index_tecnico_ia.md`.
