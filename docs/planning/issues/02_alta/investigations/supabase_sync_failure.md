# Investigação de Falha Silenciosa no Sync do Supabase

**Data:** 2026-03-04
**Problema:** A aplicação entra em "Isolamento Total" e sinaliza que o backup na nuvem foi validado ou salvo com sucesso (emitindo logs como `"Estado da nuvem é idêntico ao estado local"`). Entretanto, não há nenhum tráfego HTTP de POST/PUT de arquivos localmente e o Dashboard do Supabase confirma que nada é inserido na tabela `snapshots` ou no bucket `snapshots`.

## Cenário
1. O par fica sem conexões WebRTC e Torrent (0 pares).
2. O `NetworkService` aguarda o timer (3 min / 5 seg no teste) e declara Isolamento Total.
3. O trigger aciona `FireproofService.recoverFromCloud()`.
4. É feita uma consulta HTTP `GET` para a tabela `snapshots` buscando a raiz atual.

## Análise de Logs do Comportamento Bugado
Durante a tentativa de correção na branch de teste (agora descartada), a seguinte sequência foi observada pelo Subagente de Navegador:

```text
[warning][.../NetworkService] ⏳ 3 minutos sem pares. Estado assumido: ISOLAMENTO TOTAL.
[warning][.../Global] ☁️ Isolamento Ativo. Buscando snapshot de emergência no Supabase...
[log][.../Supabase] ✅ Camada de resiliência inicializada.
[error][https://ylxrlzrcueqfpqhcbrgz.supabase.co/rest/v1/snapshots?select=cid&order=created_at.desc&limit=1] Failed to load resource: the server responded with a status of 406 ()
[warning][.../Cloud Recovery] ⛵ Estado da nuvem é idêntico ao estado local.
[log][.../Toast] Estado Isolado: Sync com Nuvem Ativo.
```

## Pontos Críticos Investigados

### 1. O Erro 406 (Not Acceptable)
O erro HTTP 406 estava acontecendo na requisição de leitura (`getLatestRoot`).
O código originalmente usava `.single()`, o que força o header `Accept: application/vnd.pgrst.object+json`. Se a tabela está vazia, o PostgREST devolve 406.
Nós tentamos usar apenas `.limit(1)`:
```javascript
const { data, error } = await this.client
    .from('snapshots')
    .select('cid')
    .order('created_at', { ascending: false })
    .limit(1);
```
**Contradição:** O erro 406 PERMANECEU mesmo com a alteração do código testada via Browser Agent. Isso indica que possivelmente:
* A) O cache do App (Service Worker ou Vite) serviu o código antigo para o navegador.
* B) A biblioteca do Supabase adiciona o header `Accept` de forma estrita de outra maneira.
* C) A resposta 406 na verdade vem porque o Supabase não aceita leitura pública anônima sem configuração explícita de RLS para Leitura no PostgREST.

### 2. A Falsa Identidade ("Nuvem é idêntica ao estado local")
A lógica no `FireproofService.recoverFromCloud()`:
```javascript
const latestRoot = await SupabaseService.getLatestRoot();
const currentRoot = await this.getRootCID();

if (latestRoot && latestRoot !== currentRoot) {
    // Faz download
} else {
    // ESTE É O BLOCO QUE EXECUTOU
    console.log('[Cloud Recovery] ⛵ Estado da nuvem é idêntico ao estado local.');
    // ...
    // push preventivo (?)
}
```
Se a tabela está vazia (ou gera erro tratado ocultamente retornando `null`) e o Banco de Dados Local também está vazio (retorna `null`), o JS avalia a condição como falsa e entra no `else`. 
Aí o log acusa que está tudo bem (pois `null === null`), embora os dados nunca tenham sido persistidos no Supabase inicialmente.

### 3. A ausência de Upload Físico
No bloco de `else` acima, o sistema tentava exportar um arquivo para a nuvem preventivamente:
```javascript
const finalRoot = await this.getRootCID();
if (finalRoot) {
    const carBlob = await this.exportToCAR();
    await SupabaseService.saveSnapshot(finalRoot, carBlob);
}
```
Como a base local (nos testes vazios) estava sem `finalRoot`, o `if (finalRoot)` retornou falso. Assim, ele pulou a exportação para o Supabase e silenciosamente disse que a sincronização estava "Ativa", deixando a nuvem intocada, causando o "falso sucesso" visual.

## Plano de Investigação e Correção (Detalhado)

Conforme estabelecido na nossa estratégia de resolução, a investigação será dividida em etapas granulares. O objetivo não é codificar imediatamente uma solução, mas isolar e validar cada etapa da sincronização para identificar o exato ponto de falha. A cada avanço, marcaremos a etapa correspondente como concluída neste documento.

### Etapa 1: Iniciar Estado de Isolamento Total e Teste Básico de Conectividade
**Objetivo:** Investigar se a aplicação consegue estabelecer a conexão e se as permissões (RLS e Bucket Policies) do Supabase estão corretas, isoladas de qualquer lógica do Fireproof.
- [x] 1.1. Abrir a aplicação em uma aba do navegador no `localhost`.
- [x] 1.2. Mocar/Forçar o `NetworkService` a assumir "Isolamento Total" (reduzindo o timer ou chamando o método de recuperação diretamente via console).
- [x] 1.3. Antes que a rotina normal do `FireproofService` tente enviar dados, injetar uma chamada `SupabaseService.saveSnapshot` via console do DevTools.
- [x] 1.4. O payload a ser enviado deve ser um Blob contendo um arquivo de texto simples (ex: `teste_conexao.txt` com string `"Teste de Isolamento"`).
- [x] 1.5. Utilizar um `CID` fictício e rastreável, como `CID_TESTE_123`.
- [x] 1.6. Inspecionar a aba **Network** do navegador:
    - [x] 1.6.a. Verificar se a requisição de upload (POST/PUT) para a URL do Storage (`/storage/v1/object/snapshots/...`) retorna HTTP 200/201.
    - [x] 1.6.b. Verificar se a requisição de inserção (POST) para a URL da Tabela (`/rest/v1/snapshots`) retorna HTTP 200/201.
- [x] 1.7. Acessar o Dashboard do Supabase (manualmente ou inferir pelos logs) para confirmar que o arquivo `teste_conexao.txt` existe fisicamente no bucket `snapshots`.
- [x] 1.8. Verificar se há uma linha correspondente na tabela `snapshots` contendo `cid: CID_TESTE_123`.

**Conclusões da Etapa 1:**
* Escrita validada: A inserção do registro na tabela `snapshots` e o envio do arquivo `.car` ("CID_TESTE_123.car") para o Storage funcionaram perfeitamente (`HTTP 201 Created`).
* O SupabaseService registrou os logs "Arquivo persistido" e "Backup global atualizado", confirmando que a aplicação possui as permissões (`anon_key` / RLS) necessárias para **escrever dados** no Supabase. O problema não é bloqueio de gravação.

### Etapa 2: Validar a Geração Local de Arquivos CAR e Registros CID
**Objetivo:** Avaliar se a camada local (`FireproofService.js`) está efetivamente consolidando os dados em um arquivo empacotado (`.car`) não corrompido e derivando um CID (Content Identifier) válido, que não seja `null`.
- [x] 2.1. Criar um dado fictício na aplicação (ex: favoritar um certame ou criar uma votação).
- [x] 2.2. Executar manualmente via console a função `FireproofService.exportToCAR()`.
- [x] 2.3. Executar manualmente via console a função `FireproofService.getRootCID()`.
- [x] 2.4. Inspecionar o retorno das duas requisições no console JavaScript:
    - [x] 2.4.a. O retorno de `getRootCID` deve ser uma string CID válida (ex: `bafy...`). *Falhou: Retornou null.*
    - [x] 2.4.b. O retorno de `exportToCAR` deve ser um objeto `Blob` válido, com `size` maior que 0. *Falhou: Disparou Exception.*
- [x] 2.5. Implementar temporariamente um snippet no console que force o download (`<a>` tag) do Blob retornado. *(Cancelado devido ao erro na 2.4)*
- [x] 2.6. Inspecionar o arquivo `.car` baixado localmente para atestar que não está vazio/corrompido (tamanho razoável para os dados criados no passo 2.1). *(Cancelado devido ao erro na 2.4)*

### Subetapa 2.5 (Bônus): Inspecionar Introspecção do Fireproof Local
**Objetivo:** Já que a geração de CID e exportação falharam, inspecionamos o formato real do objeto "banco de dados" em memória para descobrir se estamos chamando funções obsoletas/inexistentes.
- [x] 2.5.1. Acessar a página via navegador e abrir o console de desenvolvedor.
- [x] 2.5.2. Rodar um script de introspecção JavaScript listando todas as chaves raiz varrendo `FireproofService.db`.
- [x] 2.5.3. Procurar referências aos subobjetos `main` e procurar qualquer função que contenha `export`.
- [x] 2.5.4. Investigar a árvore CRDT interna (`db._crdt`) em busca da real localização do Root CID.

**Conclusões da Etapa 2 e Subetapa 2.5:**
* **Falha Crítica do Código Atual:** O método `FireproofService.getRootCID()` falha porque tenta acessar `db.main.cachedRoot()`. A nossa introspecção provou que **`db.main` não existe** na raiz do objeto desta versão.
* **Erro de Exportação Explicado:** A tentativa de invocar `exportToCAR()` aciona um `TypeError` pela mesma razão: não existe função alguma chamada `export()` na raiz da instância `db`, nem em seus vizinhos acessíveis. O método `db.export()` ou foi extirpado do bundle minificado IIFE via CDN ou exige uma inicialização diferente.
* **A Descoberta:** O CID de estado que estamos procurando (`bafy...`) provavelmente está residindo dentro das profundezas não-documentadas de `db._crdt.clock`.
* **MUDANÇA DE PARADIGMA (Abordagem A vs B):** Confirmamos via documentação que a API monolítica para exportação de CAR no Fireproof Browser foi depreciada. A tentativa de fazer "Engenharia Reversa" (ler o CRDT manualmente, exportar blobs, fazer PUT via SupabaseJS) causa complexidade desnecessária e quebra de contratos.
* **Próxima Ação Decidida:** O usuário optou pela **Abordagem A (Nativa)**. Vamos abandonar a exportação manual de blobs (`exportToCAR`) e o proxy manual no `SupabaseService.js`. Em vez disso, usaremos o conector oficial do Fireproof (ex: `connect.s3`) e o plugaremos na compatibilidade S3 do Supabase Storage. As próximas etapas do plano refletem esta reestruturação rumo ao código nativo.

### Etapa 3: Integração do Connect Module na Aplicação
**Objetivo:** Carregar os pacotes corretos do módulo `connect` do Fireproof na aplicação vanilla frontend para habilitar o uso de gateways de nuvem nativos.
- [ ] 3.1. Identificar no `index.html` ou em ESM imports do `FireproofService.js` como adicionar a biblioteca complementar `use-fireproof/connect` (ou variante CDN suportada, ex `esm.sh/@fireproof/connect`).
- [ ] 3.2. Disponibilizar a função de conexão nativa globalmente ou dentro do contexto do serviço local de dados.

### Etapa 4: Configurar Credenciais e Roteamento S3/Supabase (Custom Native Connector)
**Objetivo:** Obter credenciais AWS-S3 compatíveis do projeto Supabase e instanciar a conexão automatizada nativa sem reescrever proxies manuais.
- [ ] 4.1. Localizar as chaves de acesso S3 nativas no Dashboard Supabase (`Storage` -> `S3 credentials`).
- [ ] 4.2. Injetar com segurança no `FireproofService.js` o inicializador `const connection = connect.s3(db, { uploadUrl, bucket, credentials, ... })`.
- [ ] 4.3. Garantir que as credenciais providas no client-side possuam RLS ou Auth adequados para não abrir brechas, ou utilizar Edge Functions como proxy Auth se estritamente necessário.
- [ ] 4.4. Apagar lógicas antigas obsoletas de `SupabaseService.js` (como a função de leitura de Tabela `snapshots` usando PostgREST `.single()`) e o timer manual de import/export isolado que causava a falsa resposta de "IDÊNTICO".

### Etapa 5: Validação End-to-End da Sincronização S3
**Objetivo:** Deixar o mecanismo reativo nativo atuar sem a nossa lógica antiga bugada e monitorar se o dashboard populou os chunks.
- [ ] 5.1. Criar dados na aplicação (favoritar certame).
- [ ] 5.2. Observar a aba `Network` para ver se o módulo `connect.s3` tenta enviar requisições PUT/POST binárias diretamente para o Storage do Supabase.
- [ ] 5.3. Verificar se o Fireproof lida intermitente com o download caso puxe os mesmos dados de outra aba abrindo instâncias locais paralelas (Cross-Tab sync). 
- [ ] 5.4. Excluir dados em uma instância e assegurar que a re-conexão propaga as exclusões como esperado pelo comportamento de replica nativo.

