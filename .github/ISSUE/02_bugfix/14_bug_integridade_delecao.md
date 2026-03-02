# 14 - 🐛 Bug: Dependências Quebradas (Integridade na Deleção)

**Labels:** `bug`, `data-integrity`, `critical`

## Descrição do Problema
Atualmente, ao deletar um objeto (ex: um Programa), o sistema realiza a exclusão sem verificar se existem outros objetos que dependem dele (ex: outros Programas que o têm como pré-requisito, ou Editais que o oferecem). Isso causa quebras na UI e inconsistências no banco de dados, pois as foreign keys (IDs) passam a apontar para documentos inexistentes (ou marcados como deletados).

## Cenários Críticos
1. **Programas vs Pré-requisitos**: Deletar Clínica Médica enquanto Cardiologia ainda exige Clínica Médica como pré-requisito.
2. **Certames vs Editais**: Deletar um Edital que possui vários Certames vinculados.
3. **Programas vs Vagas**: Deletar um Programa que está sendo ofertado em um Edital ativo.

## Análise Técnica (Integridade Referencial)
No modelo descentralizado (Fireproof), não temos 'Foreign Keys' nativas que impedem o delete. Precisamos implementar:
1. **Pre-delete Hook**: Nos DAOs, antes de chamar `FireproofService.del()`, verificar se há dependentes usando métodos como `buscarDependentes()` ou `buscarEmUso()`.
2. **Restrição ou Cascata**: Decidir se o delete deve ser BLOQUEADO (lançar erro informando os dependentes) ou se deve ser em CASCATA (deletar dependentes também - perigoso). ATENÇÂO: usuário falando: acho que para algumas coisas deve ser bloquear e outras deve ser cascata. perguntar ao usuário o que ele quer dizer com isso.

por exemplo: se um certame é deletado, todas as suas etapas e subtapas também deveriam ser. bem como os perfis que dele fazem parte. 
No entanto. 

Se uma instituição, no entanto, é deletada, apagar todos os certames que um dia fizeram referência a ela pode ser danoso. 

deve ser discutido caso a caso.

3. **Impacto do Soft Delete**: Como implementamos Soft Delete, a referência órfã persiste nos documentos antigos. O `buscarPorId` retornará 404, o que quebra a exibição de nomes em tabelas.

## Sugestão de Resolução
1. Criar uma utilidade `IntegridadeService` que varre os DAOs em busca de dependências.
2. Bloquear o botão de excluir na UI ou exibir um aviso: "Não é possível excluir X pois ele é pré-requisito de Y".
3. Implementar o check no servidor/serviço para impedir a operação via código.
