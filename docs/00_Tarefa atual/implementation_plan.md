# Plano de Implementação Técnico — Issue #10 (Batch IA Parser)

Este documento detalha o refinamento da arquitetura para a funcionalidade de **Importação em Lote** do sistema Agenda Residência.

## ⚙️ Arquitetura de Fluxo (Pipeline)

O processo de ingestão de um edital segue as seguintes etapas:

1.  **Ingestão:** Upload de múltiplos arquivos (PDF, DOCX, TXT) via `FileService`.
2.  **Preparação:** Extração de texto plano (pdf.js e mammoth.js).
3.  **Processamento IA:** Chamada ao `AIProcessorService` para geração do JSON estruturado via Master Prompt.
4.  **Refinamento Sônico (Similaridade):** Uso do `js/utils/stringUtils.js` -> `similaridade` para fazer o "Smart Match" de nomes extraídos com registros existentes no banco.
5.  **Revisão do Usuário (Draft):** Ajustes manuais na interface.
6.  **Padrões de Validação:** Checagem de integridade lógica (Datas e Vagas).
7.  **Proposta P2P:** Envio do lote para a rede através de uma votação de tipo `batch_criar`.

---

## 🛠️ Detalhes da Refatoração (`BatchImportPage.js`)

### Vínculo Automático por Similaridade
A função `autoCorrectData()` será aprimorada para:
-   **Instituições:** Se a similaridade for > 0.85, vincular o ID local automaticamente e exibir como "Vínculo Detectado".
-   **Programas:** O mesmo processo será aplicado à lista de especialidades extraídas do edital, mapeando-as para a árvore oficial de programas da residência médica.

```javascript
// Exemplo de integração (js/utils/stringUtils.js)
import { similaridade } from '../utils/stringUtils.js';

// No loop de programas:
const sim = similaridade(p.nome, existing.especialidade);
if (sim > 0.85) p.matchedId = existing.id;
```

### Validação de Integridade Lógica
A aba de Validação (Step 3) deve executar as seguintes checagens:
-   **Consistência de Datas:** `dataInicio` <= `dataFim` para todas as etapas.
-   **Vagas Positivas:** Todas as quantidades devem ser inteiros > 0.
-   **Relacionamentos:** Cada vaga deve estar associada a um programa que conste na lista de programas do certame.

### Redes e P2P (Votação Granular)
O `VotacaoService.proporLote` encapsula o JSON do rascunho. Durante a votação:
-   Os peers da rede podem votar "Sim" ou "Não" para o lote todo ou para itens individuais (Sub-votos).
-   Se um item (ex: Etapa de Inscrição com data errada) for rejeitado por maioria, ele é removido do lote final no momento da aprovação (`_aplicarBatchComplexo`), mas o restante das informações (Vagas e Especialidades) é preservado e inserido.

---

## 🧪 Estratégia de Testes

1.  **Parser Unitário:** Validar que `FileService` extrai o texto corretamente de arquivos "limpos" (texto real).
2.  **Sanidade do Prompt:** Testar se o retorno da IA (OpenAI/Gemini) mantém o schema JSON esperado.
3.  **Similaridade Mockada:** Testar se programas com nomes ligeiramente diferentes (ex: "Gastro" v. "Gastroenterologia") são vinculados corretamente.
4.  **Teste de Integridade P2P:** Simular dois peers votando em um lote, um deles desmarcando um item, para validar a resolução granular final.

---

## 📅 Roadmap de Entrega
1.  **Refatoração do `BatchImportPage.js`** (async/await e similaridade).
2.  **Criação do `SchemaValidatorService`**.
3.  **Melhoria das mensagens de erro na UI**.
4.  **Validação de ponta-a-ponta (P2P)**.
