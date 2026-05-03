# Tarefa Atual: 🏛️ Suporte a Exames Unificados (Arquitetura e Dados)

**ID da Tarefa**: `task-unified-exams-refactor`  
* **Status**: 📝 PLANEJAMENTO (Aguardando Início)  
**Prioridade**: 🔵 ALTA (Arquitetura e UX)

## 📝 Descrição
Refatorar o modelo de dados de Certames e Vagas para suportar processos seletivos unificados (ENARE, PSU-MG, etc.). A mudança move a obrigatoriedade da Instituição para o nível da Oferta (Vaga) e permite que um Certame tenha múltiplas instituições participantes através de um array.

## 🛠️ Requisitos
1.  **Refatoração do Modelo Certame**:
    - Adicionar `nome` e `isUnificado`.
    - Migrar `instituicaoId` (string) para `instituicoesIds` (array).
2.  **Refatoração do Modelo Vagas (Ofertas)**:
    - Adicionar `instituicaoId` (string, obrigatório) para vincular a vaga a um hospital específico.
3.  **Atualização de DAOs**:
    - `CertamesDAO` e `CertameProgramasDAO` atualizados para as novas consultas.
4.  **Interface de Usuário (UI)**:
    - Agrupamento de vagas por instituição nos detalhes do certame.
    - Suporte a nomes de exames na listagem geral.
    - Atualização dos formulários de criação e edição.

## 📂 Arquivos Envolvidos
- `js/db/daos/CertamesDAO.js`
- `js/db/daos/CertameProgramasDAO.js`
- `js/pages/CertamesPage.js`
- `js/components/features/views/CertameDetailView.js`
- `js/components/features/views/CertameListView.js`
- `js/components/features/forms/CertameForm.js`
- `js/components/features/forms/VagasForm.js`

## ✅ Checkpoint de Progresso
- [/] Definição da Arquitetura e Plano de Implementação.
- [ ] Criação da Branch de Feature.
- [ ] Refatoração das Camadas de Dados (DAOs/Schemas).
- [ ] Implementação do Script de Migração Automática.
- [ ] Atualização dos Formulários (Certame e Vagas).
- [ ] Refatoração da UI de Listagem e Detalhes.
- [ ] Validação e Testes.

## 📌 Critério de Aceite
- É possível criar um certame unificado (ex: ENARE) com múltiplas instituições.
- Ao ofertar vagas, é obrigatório selecionar qual instituição participante está ofertando o programa.
- Na tela de detalhes, as vagas aparecem agrupadas por hospital.
- O cronograma suporta etapas vinculadas a apenas uma parte das instituições do certame.
