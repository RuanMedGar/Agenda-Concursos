# Walkthrough - Correções Visuais e Suporte 1:N

Este walkthrough descreve as mudanças realizadas para melhorar a transparência do sistema de votações e garantir a consistência visual no novo modelo multissetorial.

## Alterações Realizadas

### 1. Onboarding Obrigatório
- **Objetivo**: Garantir que todos os usuários conheçam as regras de colaboração.
- **Mudança**: Removido o botão "Pular guia" e o listener correspondente. Os estilos CSS de pular também foram limpos.
- **Arquivos**: `UserOnboarding.js`, `onboarding.css`.

### 2. Transparência em Votações
- **Objetivo**: Melhorar a clareza sobre quem propôs e qual foi o resultado final.
- **Mudança**:
    - Adicionada a data de criação ao lado do nome do autor.
    - Exibição do total de votos e porcentagem de aprovação em cards encerrados.
- **Arquivos**: `VotacaoCard.js`.

### 3. Suporte Multissetorial (1:N)
- **Objetivo**: Adaptar a interface para certames vinculados a múltiplas instituições (ex: ENARE).
- **Mudança**:
    - `renderContextoRegistro`: Exibe a instituição apenas em votações de nível Instituição/Certame. Para subitens (programas, etapas), exibe apenas "Certame (Ano/Semestre)" para manter o foco.
    - `renderDiffBatch`: Suporta a nova estrutura de `batch.instituicoes` (array) vinda do backend/serviço.
    - `formatarValor`: Resolução de IDs para nomes amigáveis em `certameId` e `instituicoesIds`.
- **Arquivos**: `VotacaoCard.js`.

### 4. FAQ Colapsável e Categorizado
- **Objetivo**: Organizar o grande volume de informações (30+ perguntas) para facilitar a busca do usuário.
- **Mudança**: 
    - FAQ agora dividido em 6 categorias com mais de **35 perguntas**.
    - Novas orientações sobre **proibição de spam/propaganda** e a importância de **excluir dados obsoletos** para manter a integridade da rede.
    - Implementação de **seções colapsáveis** para toda a página de ajuda (FAQ, Regras de Funcionamento, Funcionalidades, etc.), reduzindo drasticamente o comprimento inicial da página.
    - Implementação de títulos de categoria estilizados em `info.css`.
    - Correção de aninhamento de tags HTML para garantir estabilidade visual.

### 5. Padronização e Responsividade (Certames)
- **Objetivo**: Corrigir transposição de limites no mobile e padronizar o visual das novas seções.
- **Mudança**:
    - Refatoração da seção **Hospitais Participantes** para usar a arquitetura padrão `mobile-card` e `mobile-cards-container`.
    - Substituição de tabelas fixas por `table-responsive` no desktop.
    - Implementação de `flex-wrap` e `gap-4` em todos os cabeçalhos de card (`Hospitais`, `Perfis`, `Vagas`) para evitar quebras em telas pequenas.
    - Padronização de badges para `badge-neutral`.
- **Arquivos**: `CertameDetailView.js`.

### 6. Evolução do Filtro de Certames
- **Objetivo**: Permitir buscas mais abrangentes e intuitivas na listagem principal.
- **Mudança**:
    - Adição do campo **"Busca Rápida"** (texto livre) que filtra simultaneamente pelo nome do certame e pelo nome/sigla da instituição principal.
    - Expansão do filtro de **Instituições** (multi-select) para considerar não apenas a instituição principal, mas todas as instituições participantes (Modelo 1:N).
    - Ajuste de labels e layout na grid de filtros para acomodar o novo campo.
- **Arquivos**: `CertamesPage.js`, `CertameListView.js`.

## Validação Realizada

- **Git Flow**: Todas as alterações foram commitadas de forma incremental e integradas com sucesso na branch `main`. O repositório remoto (`origin/main`) está atualizado com as melhorias de design, FAQ e filtragem.

## Próximos Passos
- Solicitar merge para a branch `main` após revisão final.
