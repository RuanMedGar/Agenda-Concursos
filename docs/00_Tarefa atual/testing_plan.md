# Plano de Testes — Issue #10 (Batch IA Parser)

Este plano descreve como validar a nova funcionalidade de importação em lote de editais via IA.

## 🧪 1. Testes Unitários e Funcionais (Serviços)

### `FileService`
- [ ] Testar extração de texto de PDF (Texto real, não imagem).
- [ ] Testar extração de DOCX com formatação simples.
- [ ] Validar comportamento quando arquivos corrompidos ou não suportados são enviados.

### `AIProcessorService`
- [ ] Simular retorno JSON da IA com schema correto.
- [ ] Testar erro em caso de retorno JSON malformado (limpeza de markdown).
- [ ] Validar master prompt com diferentes provedores (Gemini, Groq, OpenAI).

### `StringUtils` (Similaridade)
- [ ] Testar match exato (1.0).
- [ ] Testar match por substring ("USP SP" v. "Universidade de São Paulo").
- [ ] Validar threshold de similaridade (> 0.85) para programas de residência comuns.

## 📱 2. Testes de Interface (UI)

### Fluxo de Importação (`BatchImportPage`)
- [ ] **Aba 1 (Input):** Carregamento de APIs Keys (BYOK) salvas no LocalStorage.
- [ ] **Aba 2 (Draft):** Verificação de preenchimento automático de IDs de instituições e programas ao abrir o rascunho.
- [ ] **Aba 2 (Edição):** Validar que alterações manuais em campos de rascunho atualizam o estado interno corretamente.
- [ ] **Aba 3 (Validação):** Exibição de alertas de erro (ex: data final < data início).
- [ ] **Aba 3 (Ação):** Botão "Corrigir Agora" executando a normalização automática sem erros de UI.

## ⚡ 3. Testes P2P e Consenso (Rede)

### `VotacaoService`
- [ ] Propor um lote (Batch Create) e validar broadcast na rede.
- [ ] Receber um voto "Sim" parcial (desmarcando um item do lote) por um peer secundário.
- [ ] Validar que ao atingir o consenso, o item desmarcado NÃO entra no banco (`db.put`).
- [ ] Validar criação correta de registros em cascata no `CertamesDAO`, `EtapasDAO` e `CertameProgramasDAO`.

## 📈 4. Critérios de Aceite
- [ ] O edital completo deve ser importado em menos de 1 minuto (incluindo tempo de IA).
- [ ] Pelo menos 80% das instituições conhecidas devem ser vinculadas automaticamente via similaridade.
- [ ] O erro de JSON malformado deve ser tratado com mensagem amigável para o usuário.
- [ ] A votação de lote deve permitir aprovado/rejeitado granularmente sem quebrar o consenso.
