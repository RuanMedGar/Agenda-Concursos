# Tarefa: 🦾 Automação — Cadastro em Lote (Batch/IA)

## 🎯 Objetivo
Habilitar a extração automatizada de editais completos (períodos, vagas e especialidades) a partir de arquivos PDF ou textos puros utilizando Inteligência Artificial (BYOK - Bring Your Own Key) e garantir a integridade dos dados via consenso P2P.

## 🛠️ Problema Atual
O cadastro de novos editais é manual, lento e sujeito a erros de digitação. Já existe uma estrutura básica no `BatchImportPage.js`, mas faltam validações de schema, automação de vínculos (similaridade) e polimento de UX.

## 📋 Checklist de Execução

### 1. Inteligência de Vínculos (Similaridade)
- [x] Utilizar `js/utils/stringUtils.js` -> `similaridade` para mapear nomes de instituições extraídas para IDs no banco local.
- [x] Aplicar a mesma lógica para **Programas/Especialidades**, vinculando nomes extraídos (ex: "Clínica Med.") aos nomes padronizados (ex: "Clínica Médica").
- [x] Implementar auto-vínculo imediato ao carregar o rascunho.

### 2. Validação e Integridade
- [x] Implementar `SchemaValidatorService` para checar regras de negócio (Datas consistentes, Vagas > 0, etc).
- [x] Exibir mensagens de erro específicas na aba de "Validação" com botões de "Correção Rápida".
- [x] Garantir que o `VotacaoService.proporLote` envie os dados higienizados para a rede.

### 3. Melhorias de UI/UX
- [x] Melhorar exibição de logs de processamento e sincronização de estilos.
- [ ] Implementar visualização de "Diferenças" mais clara antes do commit final.
- [x] Corrigir race-conditions de `async/await` no `BatchImportPage.js` (especialmente no `autoCorrectData`).
- [ ] Sincronizar estilos do `prototype_batch_import.html` com o componente principal.

### 4. Consenso e P2P
- [x] Validar o fluxo de "Aprovação Granular" (onde um par pode rejeitar apenas um item do lote sem invalidar o edital).
- [x] Corrigida máquina de estados de votação P2P para suportar lotes.
- [x] Implementado fallback de busca por nome para instituições em lotes P2P.
- [ ] Testar persistência final no `CertamesDAO` após aprovação do lote.

## ⚠️ Fora de Escopo (Out of Scope)
- ❌ **OCR de PDFs Scaneados:** O sistema suporta apenas PDFs de texto e DOCX. Editais salvos como imagem não serão processados nativamente nesta fase.

## Status 
- [x] **Plano de implementação definido.**
- [x] **Extração básica funcional.**
- [x] **Refatoração de similaridade e validação concluída.**
