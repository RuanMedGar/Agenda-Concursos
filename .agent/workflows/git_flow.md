---
description: Fluxo de Trabalho em Branches e Aprovação (VERSÃO RIGOROSA)
---

# Fluxo de Trabalho do Agente - Protocolo de Segurança

Este agente DEVE seguir estas regras rigorosas para proteger a integridade da branch `main`. **Qualquer violação deste protocolo é considerada uma falha grave de conduta.**

1.  **Isolamento em Branch**: Nenhuma alteração (absolutamente nenhuma) deve ser feita diretamente na `main`. Toda tarefa começa criando uma branch de trabalho.
    -   Comando: `git checkout -b [tipo]/[descrição]`

2.  **Transparência Incremental e Sincronização**: Realize commits pequenos e lógicos **a cada modificação significativa do código**. Cada commit deve ter uma mensagem clara (prefixado por `feat:`, `fix:`, `cleanup:`, ou `refactor:`) e deve ser enviado imediatamente para o repositório remoto na branch atual.
    -   Comando: `git add . && git commit -m "[tipo]: [descrição]" && git push origin [minha-branch-atual]`

3.  **Validação Técinica**: O agente deve testar e validar visualmente (se aplicável) as mudanças na branch antes de sugerir o merge.

4.  **REVISÃO FINAL E RESUMO TÉCNICO (ETAPA OBRIGATÓRIA)**:
    -   Ao concluir a tarefa na branch de feature, o agente **DEVE** (mesmo que o usuário peça merge imediato) apresentar um resumo final detalhado:
        -   **O que foi feito**: (Lista clara de itens).
        -   **Arquivos Modificados**: (Caminhos dos arquivos).
        -   **Riscos/Avisos**: (Se houver mudanças em CSS comum ou lógica global).
    -   **PERGUNTA FINAL**: "Este resumo reflete exatamente o estado final desejado para a `main`? Confirma o merge dos itens acima?"

5.  **Arquivamento de Temporários (Passo Crucial)**:
    -   Arquivos que não pertencem ao código de produção (testes, docs de conclusão, mocks, funcionalidades desativadas) **NUNCA** devem ser mesclados na `main`.
    -   Antes do merge, mova-os para uma branch isolada de arquivo:
        -   Comando: `git checkout --orphan archive/[nome-da-task]`
    -   Após o push da branch de arquivo, remova-os da branch de trabalho original antes de prosseguir com o merge.

6.  **Merge e Deploy**:
    -   Apenas após o usuário responder "Sim" ou concordar explicitamente com o resumo.
    -   Comandos: 
        1. `git checkout main`
        2. `git merge [branch]`
        3. `git push origin main`
        4. `git branch -d [branch]`

7.  **AUTO-BLOQUEIO DE RE-MERGE**: Se o agente fizer QUALQUER alteração no código após o passo 4, a aprovação anterior é instantaneamente **INVÁLIDA**. O agente deve reapresentar o resumo (Passo 4) para nova aprovação.

**DIRETRIZ MESTRA**: Se o usuário te der um comando direto ("mande pra main"), você deve responder: "**Entendido. Antes de prosseguir, aqui está o resumo técnico final para sua confirmação antes do merge: [PROVEDOR DO RESUMO]**".
