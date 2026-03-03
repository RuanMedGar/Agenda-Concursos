# 10 - 🦾 Automação: Cadastro em Lote (Batch/IA)

**Labels:** `feature`, `automation`, `ia`

## Qual a motivação desta funcionalidade?
O cadastro manual de editais e certames é moroso e sujeito a erros. Queremos permitir que o usuário faça o upload de um PDF ou cole o texto de um edital e que o sistema identifique as datas e vagas automaticamente.

## Requisitos Técnicos
1. **Parser de Texto**: Implementar lógica de extração de padrões em textos longos.
2. **Integração com IA (Opcional/Futuro)**: Interface para processamento via LLM (JSON output).
3. **Validação Manual**: Tela para o usuário conferir o que foi extraído antes de salvar no banco.

## Passos para Implementação
- [ ] Criar modal de "Importação em Lote".
- [ ] Desenvolver serviço de mapeamento PDF -> JSON.
- [ ] Implementar validação de schema antes do `db.put()`.
