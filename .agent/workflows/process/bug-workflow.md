---
description: Fluxo de trabalho para correção de bugs e implementação de melhorias
---

Este workflow segue a diretriz de "Priorização de Planejamentos Guiados" do projeto.

1. O usuário relatará um bug ou melhoria criando um arquivo baseado em um template em `docs/planning/issues/`.
2. Leia o conteúdo do novo arquivo de issue.
3. Elabore um plano de ação contendo:
   - Diagnóstico do problema.
   - Arquivos a serem modificados.
   - Testes a serem realizados.
4. Execute as alterações seguindo os padrões de Clean Code do projeto.
5. Verifique a correção.
6. Atualize o `changelog.md` seguindo o workflow específico.
7. Após a conclusão e autorização do usuário, apague o arquivo temporário de issue em `docs/planning/issues/`.
