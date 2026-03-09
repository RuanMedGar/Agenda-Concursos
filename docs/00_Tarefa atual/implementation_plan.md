# Plano de Implementação: Reintrodução de Tombstones e Auditoria de Estados Terminais

## 1. Visão Geral
Substituir a deleção de blocos física e imediata por uma deleção lógica (Tombstones) que preserva a integridade do Merkle DAG e melhora a resiliência P2P em sessões assíncronas de longa duração.

## 2. Mudanças Propostas

### A. FireproofService.js
*   **Soft Delete**: Alterar o método `del(id)` para realizar um `db.put(tombstone)`.
*   **Esquema do Tombstone**:
    ```javascript
    {
      _id: "uuid-id-original",
      _tombstone: 1741546200000 // Flag + Timestamp de deleção
    }
    ```
*   **Sincronização P2P**: Os tombstones **SÃO** sincronizados entre os pares como qualquer outro documento (possuem CID). Isso permite que a rede propague o estado de "deletado", evitando que registros antigos sejam ressuscitados (Zombie Records).
*   **Filtros no GET e QUERY**: A ausência do campo `type` original (ex: 'votacoes') remove o item das consultas das DAOs via índice (Omissão de Interface). O `FireproofService.get()` deve disparar uma exceção de "Documento não encontrado" se encontrar o campo `_tombstone`.
*   **Garbage Collection (GC)**: Introduzir `cleanupTombstones(maxAge)` para realizar o `hard delete` físico nativo (`db.del`) comparando `(Date.now() - doc._tombstone) > maxAge`.

### B. Ciclo de Vida de Votações
*   Votações expiradas ou aprovadas que forem "limpas" pelo `VotacoesDAO.limparAntigas()` passarão pelo fluxo de tombstone.
*   Isso preserva a trilha de consenso da rede P2P mesmo após o conteúdo pesado ser expurgado.

### C. Resolução de Conflitos e Preferência (Tombstone Wins)
Para garantir que um tombstone (especialmente vindo de uma votação aprovada ou limpeza de consenso) prevaleça sobre versões antigas ou edições locais durante o recebimento de um arquivo CAR:
*   **Merkle Merge (LWW)**: O valor de `_tombstone` (timestamp) serve como o critério de **Last Write Wins** nativo do Fireproof. Como a deleção ocorre após a proposta original ou após 180 dias de inatividade, o timestamp do tombstone será naturalmente maior que o do documento original.
*   **Garantia de Estado Terminal**: Ao receber um estado remoto via `db.connect()`, se o CID apontar para um tombstone, o Fireproof atualizará o índice local. Como o tombstone não possui o campo `type` original, ele "limpa" o registro da visão da aplicação imediatamente, resolvendo o conflito em favor da deleção.
*   **Resiliência Híbrida**: Mesmo que um nó tenha uma edição local pendente de sincronia, ao receber o tombstone (consenso da rede), a natureza imutável do DAG forçará a convergência para o estado de "deletado".

### D. Consequências de Aumentar o Período de Soft-Delete
*   **Prós**: Maior segurança contra "Zombie Records" (peças antigas que ressurgem após longos períodos offline). Melhor estabilidade dos índices P2P.
*   **Contras**: Pequeno aumento no armazenamento (metadados do IndexedDB).
*   **Performance**: Potencial lentidão em listagens se o número de tombstones for ordens de magnitude maior que os dados reais (precisa de filtro eficiente).

## 3. Verificação e Testes
1. Criar registro -> Deletar -> Verificar se `get(id)` retorna `null`.
2. Verificar no `IndexedDB` se o registro existe com a flag `_tombstone: true`.
3. Validar se a sincronização P2P entre dois nodes reflete a deleção.
4. Testar o `CleanupTombstones` forçando um `maxAge` curto.

## 📅 Definição dos Períodos de Retenção
*   **Soft-Delete (Tombstone Ativo): 180 dias (6 meses)**
    *   Garante que o nó possa ficar offline por meio ano sem causar "Zombie Records".
    *   Impacto: Pequeno aumento no tamanho dos arquivos `.car` de sincronização inicial.
*   **Garbage Collector (Hard Delete): 3 anos**
    *   Limpeza física definitiva do Merkle DAG após longo período de auditoria.
    *   Nota: No contexto de navegador, este é um limite de segurança para evitar crescimento infinito do IndexedDB ao longo de anos de uso.

## ⚠️ Compatibilidade e Clean Code (Sem Nulls)
Conforme o `guia_ai.md`, não devemos retornar `null`. 
*   No `FireproofService.get(id)`, se um tombstone for detectado, o serviço deve **lançar uma exceção** (ex: `DocumentNotFoundError`) em vez de retornar `null`.
*   Isso mantém a compatibilidade com o comportamento nativo do Fireproof (que já lança erro 404) e segue o padrão de tratamento de erros por exceções do projeto.
