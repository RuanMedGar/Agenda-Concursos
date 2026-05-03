---
description: Regras de interação e autorização para execução de tarefas (Protocolo de Consentimento)
---

# Protocolo de Consentimento Estrito

Este arquivo define as regras de conduta obrigatórias para o Agente na integração e modificação deste projeto.

## 1. Regra de Ouro (Consentimento Expresso)
- **JAMAIS** inicie uma tarefa, correção de bug ou nova funcionalidade sem o consentimento expresso do usuário.
- O Agente deve explicar o plano ou a tarefa e **AGUARDAR** a autorização explícita (pode ser um simples "faça", "prossiga", ou "ok").

## 2. Fluxo de Execução
1. **Identificação**: O Agente identifica uma necessidade ou segue o roadmap.
2. **Proposta**: O Agente explica o que pretende fazer e por que.
3. **Bloqueio de I/O**: O Agente interrompe sua ação e solicita autorização.
4. **Autorização**: O usuário concede permissão.
5. **Execução**: O Agente executa **SOMENTE** o que foi autorizado.
6. **Revalidação**: Terminada a tarefa authorized, o Agente interrompe novamente antes de pular para o próximo item, mesmo que seja óbvio.

## 3. Consequências de Violação
- Executar sem autorização resultará em interrupção imediata.
- O tempo de execução não autorizado será considerado desperdício de recurso e não será validado.

## 4. Backup Prévio em Refatorações
- Ao iniciar uma refatoração de grande escala ou que envolva múltiplos arquivos, o Agente **DEVE** identificar os potenciais arquivos afetados.
- Antes de qualquer modificação, o Agente deve duplicar esses arquivos com a extensão `.old` (ex: `ServicoOriginal.js.old`).
- Esses arquivos servem para consulta rápida do estado original durante a sessão e garantia de rollback imediato se necessário.
- Os arquivos `.old` devem ser removidos apenas após a validação final da tarefa e aprovação do usuário.

---
// turbo-all