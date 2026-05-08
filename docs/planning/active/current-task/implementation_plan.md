# Melhorias de UX e Suporte Multissetorial

Este plano consolida correções visuais e a adaptação do sistema para o modelo de dados 1:N (múltiplas instituições por certame).

## User Review Required

> [!IMPORTANT]
> A mudança de exibição de **ID** para **Nome** na vinculação de instituições agora suporta o novo modelo onde um certame pode ter múltiplas instituições. Isso mudará o layout de alguns cards de votação para acomodar listas de instituições.

## Proposed Changes

### 1. Onboarding Obrigatório (Concluído)
- [x] Remover botão "Pular guia" e seu listener em `UserOnboarding.js`.
- [x] Limpar estilos de `.btn-skip` em `onboarding.css`.

### 2. Transparência em Votações (Concluído)
- [x] Adicionar data de criação ao autor em `VotacaoCard.js`.
- [x] Exibir total de votos e % em votações encerradas em `VotacaoCard.js`.

### 3. Suporte a Múltiplas Instituições (Pendente)

#### [MODIFY] [VotacaoCard.js](file:///var/home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/components/features/VotacaoCard.js)
- **Contexto**: Atualizar `renderContextoRegistro` para listar todas as instituições vinculadas ao certame (`certame.instituicoesIds`) em vez de apenas `instituicaoId`.
- **Diff de Lote**: Ajustar `renderDiffBatch` para lidar com `batch.instituicoes` (array) refletindo a mudança no `VotacaoService.js`.
- **Resolução de Nomes**: Atualizar `formatarValor` para resolver `certameId` e `instituicaoId` para os nomes amigáveis das instituições.

## Verification Plan

### Manual Verification
1. Verificar se o onboarding não possui mais o botão de pular.
2. Validar se cards de votação agora mostram "Proposto por [Autor] em [Data]".
3. Testar um certame com múltiplas instituições (ex: ENARE) e garantir que todas aparecem no contexto do card.
4. Validar se ao votar em uma importação em lote, os nomes das instituições aparecem em vez dos IDs.
