---
description: Resolução de Branches Muito Distintas (Merge Complexo)
---

# Protocolo de Resolução de Divergência Profunda

Use este workflow quando as branches local e remota divergiram drasticamente ou quando o merge simples é arriscado.

## Passo 1: Análise de Divergência
1. Gere um relatório das principais diferenças entre as branches:
   - Estrutura de arquivos e pastas.
   - Mudanças em serviços núcleo (Core Services).
   - Alterações em dependências ou APIs.
   - Discrepâncias em documentação técnica ou roadmap.

## Passo 2: Criação do Documento de Análise
1. Crie (ou atualize) o arquivo `docs/technical/DETAILED_MERGE_ANALYSIS.md`.
2. Liste cada ponto de conflito com:
   - **Local**: O que a versão local propõe.
   - **Remoto/Main**: O que o GitHub possui.
   - **Resolução Proposta**: Qual lógica deve prevalecer ou como fundir.

## Passo 3: Validação do Plano pelo Usuário
1. Apresente o resumo do `DETAILED_MERGE_ANALYSIS.md` ao usuário.
2. **NÃO escreva código** até que o usuário valide a estratégia de resolução para cada ponto.

## Passo 4: Implementação Passo-a-Passo
1. Resolva um arquivo/módulo por vez.
2. Após cada arquivo resolvido, valide se a funcionalidade central permanece estável.
3. Marque o item como resolvido no `DETAILED_MERGE_ANALYSIS.md` apenas **APÓS** a implementação concluída.

## Passo 5: Consolidação Final
1. Remova o arquivo de análise (ou arquive-o).
2. Sincronize com o GitHub via `git push origin [branch] --force-with-lease` (se necessário sobrescrever após merge manual).
