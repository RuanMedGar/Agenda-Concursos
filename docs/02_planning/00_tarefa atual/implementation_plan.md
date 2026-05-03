# Plano de Implementação: Suporte a Exames Unificados (ENARE, PSU-MG, etc.)

Este documento descreve a refatoração necessária para permitir que um único Certame (Processo Seletivo) seja compartilhado por múltiplas Instituições, e que uma Instituição participe de múltiplos Certames.

## Contexto e Motivação
Atualmente, o sistema assume uma relação de 1:1 entre Certame e Instituição. Na realidade, muitos processos são unificados. 

### A Mudança de Lógica
O sistema atual define uma "Oferta de Vagas" apenas pela combinação de **Certame + Programa**. No entanto, em exames unificados (como o ENARE), um mesmo Programa (ex: Cardiologia) é oferecido por **múltiplas instituições** dentro do mesmo Certame.

Para suportar isso, a "unidade básica" de uma vaga no sistema passará a ser o trio:
> **(Certame + Programa + Instituição)**

Isso permite que o sistema diferencie, por exemplo, as 5 vagas de Cardiologia do Hospital A das 3 vagas de Cardiologia do Hospital B, mesmo que ambas pertençam ao mesmo edital unificado.

## Mudanças Propostas

### 1. Entidade `Certame` (Processo Seletivo)
- **Campos Novos**:
    - `isUnificado`: Boolean.
    - `nome`: String (ex: "ENARE 2026").
- **Campos Alterados**:
    - `instituicoesIds`: Array de Strings (**Obrigatório, mínimo 1**). Lista de todas as instituições que participam deste processo.

### 2. Entidade `CertameProgramas` (Vagas/Ofertas)
- **Campos Novos**:
    - `instituicaoId`: **Obrigatório**. Vincula a vaga específica a um hospital/instituição participante.

### 3. Entidade `Etapas` (Cronograma)
- **Campos Novos**:
    - `instituicoesParticipantes`: Array de IDs (opcional).
- **Lógica de Exibição**:
    - **Comum a todos (Vazio)**: Etapas que valem para todo o certame (ex: Prova Objetiva, Inscrições).
    - **Específica por Instituição (Com IDs)**: Etapas que pertencem a apenas um ou mais hospitais (ex: Prova Prática específica, Matrícula).
- **Exemplo**: No ENARE, a "Prova Objetiva" tem o array vazio (Comum a todos), enquanto a "Matrícula no Hospital X" teria o ID do Hospital X no array (Específica).

---

## Impacto em DAOs e Serviços

### `CertamesDAO`
- Criar índice para busca por `nome`.
- Atualizar `listarPorInstituicao` para buscar certames onde a instituição esteja presente no array `instituicoesIds` OU possua ofertas vinculadas.

### `CertameProgramasDAO`
- Adicionar suporte a filtro por `instituicaoId`.

### `IntegridadeService`
- Atualizar validações de schema para refletir a nova obrigatoriedade de `instituicaoId` nas ofertas.

---

## Impacto na Interface (UI)

### 1. Lista de Certames (`CertameListView`)
- Exibir `nome` do certame em destaque.
- Adicionar badge "Unificado" quando `isUnificado === true`.

### 2. Detalhes do Certame (`CertameDetailView`)
- **Visão Geral**: Exibir cronograma **Comum a todos** em destaque no topo.
- **Seção "Instituições Participantes"**:
    - Uma lista ou tabela de instituições vinculadas ao certame.
    - Cada instituição atua como um "contêiner" que agrupa:
        - Suas **Vagas/Programas**.
        - Suas **Etapas Específicas** (ex: datas de matrícula daquela unidade).

### 3. Formulários
- **`CertameForm`**: Incluir campos para `nome` e toggle `isUnificado`.
- **`VagasForm`**: Adicionar seletor de Instituição ao propor novas vagas.

---

## Plano de Migração
- Script para preencher o campo `instituicaoId` em todas as `CertameProgramas` existentes usando o `instituicaoId` do certame pai.

## Próximas Tarefas

### Fase 1: Camada de Dados (DAOs e Schemas)
- [ ] **Schemas**: Atualizar `schemaValidation.js` com os novos campos (`isUnificado`, `nome`, `instituicoesIds`, `instituicoesParticipantes`).
- [ ] **DAOs**: 
    - Atualizar `CertamesDAO` (suporte a array de IDs).
    - Atualizar `CertameProgramasDAO` (obrigatoriedade de `instituicaoId`).
    - Atualizar `EtapasDAO` (campo `instituicoesParticipantes`).
- [ ] **Integridade**: Ajustar `IntegridadeService` para as novas validações.

### Fase 2: Migração de Dados
- [ ] Criar script de migração para popular `instituicaoId` em ofertas existentes.
- [ ] Converter o campo `instituicaoId` de certames antigos para o array `instituicoesIds`.
- [ ] Validar integridade do banco após migração.

### Fase 3: Formulários e Cadastro
- [ ] **CertameForm**: Adicionar campos de Nome, Unificado e seleção de múltiplos hospitais.
- [ ] **VagasForm**: Implementar seletor de instituição obrigatório.
- [ ] **EtapaForm**: Adicionar seletor para marcar etapas como "Específicas por Instituição".

### Fase 4: Interface e Visualização (UX)
- [ ] **CertameListView**: Atualizar renderização de títulos e inclusão de badges.
- [ ] **CertameDetailView**: Implementar a estrutura de Blocos Institucionais.
- [ ] **Filtros**: Ajustar a `CertamesPage` para que a busca por instituição funcione no novo modelo.
