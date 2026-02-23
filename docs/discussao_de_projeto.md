# Discussão de Projeto

Este arquivo é destinado para que:
1. As **Inteligências Artificiais (IAs)** documentem suas incertezas ou impeditivos pontuais de negócio.
2. Os **Mantenedores / Engenheiros de Software Humanos** analisem os tópicos listados e apliquem esclarecimentos que possibilitem decisões a serem tomadas com segurança.

**Instrução à IA**: Sempre que você, como agente inteligente, esbarrar em uma dúvida de regra de negócio, ou mesmo no caso de documentações inconclusivas em que continuar seria perigoso para o fluxo, pare o que estiver fazendo e documente detalhadamente o questionamento aqui na seção "Em Aberto". Notifique os humanos através do chat. Finalize sua proposição a assinando com sua respectiva data de criação.

---

## Migração para Fireproof: Persistência Criptográfica e Sincronização Descentralizada

### Contexto
Atualmente, o projeto utiliza **IndexedDB puro** via DAOs e o **Trystero** para a camada de rede P2P. O `VotacaoService` coordena o consenso, onde propostas aprovadas são efetivadas no banco local.

### Proposta: Integração do Fireproof
O [Fireproof](https://use-fireproof.com/) é um banco de dados imutável e verificável que utiliza CIDs (IPFS) para identificar versões do estado.

#### Benefícios Identificados:
1. **Consistência Criptográfica:** Cada alteração gera um novo hash (CID). Isso facilita imensamente a resolução de conflitos e a garantia de que todos os peers estão na mesma versão do dado.
2. **Sincronização Nativa:** O Fireproof possui conectores de rede que abstraem a propagação de deltas.
3. **Simplicidade Documental:** Poderíamos remover boa parte da lógica manual de idempotência no `VotacaoService`.

#### Desafios e Decisões:
- **Rede P2P:** Manter o **Trystero** para a camada de sinalização e mensagens de chat/votação em tempo real, enquanto o Fireproof lida com o estado dos dados (Instituições, Programas, etc).
- **Camada DAO:** Refatorar os DAOs para consumirem o Fireproof em vez do IndexedDB bruto.
- **Votações:** O processo de votação ainda é necessário para *decidir* se um dado deve entrar no banco, mas a *aplicação* do resultado aprovado passaria a ser um commit atômico no Fireproof, que se encarrega de espalhar a atualização pela rede.

### Próximos Passos Sugeridos:
- Esboçar um `FireproofService.js` para gerenciar as instâncias de banco (um para dados, outro talvez para log de votações).
- Criar um protótipo de sincronização de uma entidade simples (ex: `Instituições`) via Fireproof + Trystero.

---
Vou fazer meus comentários abaixo:
    O fireproof deve usar necessariamente IPFS? Não queria ter de fazer isso. Pelo que entendi é totalmente possível usar o fireproof sem IPFS, usando apenas o trystero para sincronização. 
    O fireproof não usa schemas tradicionais  como o indexedDB, como isso impactaria o projeto? Posso continuar usando esse mesmo modelo de DAOs que tenho hoje?

### Minhas Respostas às Dúvidas:

1. **Sobre IPFS vs Trystero:**
   - **Exato!** Embora o Fireproof use o conceito de CIDs (hashes de conteúdo) inspirados no IPFS para integridade, ele **não exige** um nó IPFS ou conexão com essa rede.
   - Ele é agnóstico à camada de transporte. O Fireproof fornece uma API de "Sync" (connectors) onde podemos plugar o **Trystero**. Na prática, os deltas do banco seriam transmitidos via canal de dados P2P do Trystero que já temos hoje.

2. **Sobre Schemas e DAOs:**
   - **Impacto no Schemas:** O Fireproof é um *document-store* (JSON). Diferente do IndexedDB, não precisamos definir um `upgradeneeded` com `objectStoreNames` e índices fixos no código de inicialização. Os índices no Fireproof são criados através de *views* (funções map).
   - **Manutenção dos DAOs:** Podemos (e devemos) manter o modelo de DAOs. A interface pública (`listar`, `salvar`, `deletar`) continuará a mesma para o restante do app. O que muda é apenas o código *dentro* do DAO:
     - **Hoje:** Usa instâncias de `IDBTransaction` e `objectStore`.
     - **Com Fireproof:** Usará chamadas como `db.put()` e `db.query()`.

### Exemplo de como ficaria um DAO com Fireproof:

```javascript
// js/db/daos/InstituicoesDAO.js
export const InstituicoesDAO = {
    async listar() {
        const result = await fireproof_db.query("nome"); // Usa uma view (índice) por nome
        return result.rows.map(r => r.doc);
    },
    async criar(dados) {
        return await fireproof_db.put({ ...dados, type: 'instituicao' });
    }
}
```

**Vantagem Crítica:** Com Fireproof, a "Votação Aprovada" vira um commit que sincroniza automaticamente. Não precisamos mais da lógica de reconciliação manual de "ver se o outro peer já tem esse ID" que o `VotacaoService` faz hoje, pois o Fireproof resolve conflitos de estado através da árvore de CIDs.

---

## Esboço da Nova Arquitetura de Dados

### 1. FireproofService.js (O novo Motor)
Este serviço centralizará as instâncias do Fireproof. Como o Fireproof é baseado em documentos, podemos separar as preocupações:
- `db_operacional`: Armazena Instituições, Certames, Programas e Etapas.
- `db_governança`: Armazena o histórico de propostas e votos (opcional, para auditoria).

### 2. Fluxo de Consenso Atualizado
```mermaid
sequenceDiagram
    participant User
    participant VotacaoService
    participant Trystero
    participant Fireproof
    
    User->>VotacaoService: Propõe Alteração
    VotacaoService->>Trystero: Broadcast Proposta
    Trystero->>VotacaoService: Relata Votos dos Peers
    VotacaoService->>VotacaoService: Atinge Quórum
    VotacaoService->>Fireproof: db.put(novosDados)
    Fireproof->>Trystero: (via conector) Sincroniza deltas
    Fireproof-->>User: Atualiza UI (Live Query)
```

### 3. Estratégia de Migração de Dados (Migration Plan)

Como já temos dados no IndexedDB (ResidenciaMedicaDB), precisamos de um plano de transição seguro:

#### Fase 1: Coexistência (Shadow Mode)
1. Criar o `FireproofService.js`.
2. Ao inicializar, o sistema verifica se há dados no IndexedDB.
3. Se houver, faz um dump inicial para o Fireproof (apenas uma vez).
4. Mantém um flag `fireproof_migrated: true` no localStorage.

#### Fase 2: Refatoração dos DAOs
1. Alterar cada DAO para ler/escrever no Fireproof.
2. A interface JS do DAO é mantida, então as páginas (`InstituicoesPage.js`, etc.) não quebram.

#### Fase 3: Desligamento do IndexedDB
1. Após confirmarmos que a sincronização via Trystero + Fireproof está estável, podemos remover as chamadas ao `ResidenciaDB.js` e deletar o banco antigo.

### Próximos Passos Práticos:
1. Criar `js/db/FireproofService.js`.
2. Adicionar o script do Fireproof via CDN no `index.html`.
3. Implementar o conector Fireproof <-> Trystero.

---
    
---

## Tópicos Fechados / Resolvidos:

> *(Aba destinada à documentação de debates que já obtiveram o consenso de negócio necessário proveniente de humanos).*
