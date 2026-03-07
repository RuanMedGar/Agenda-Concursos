# Plano: Serialização CAR Nativa para Backup Supabase (Opção B)

## 🔬 Análise da Arquitetura Interna do Fireproof v0.24

### Como o Fireproof armazena dados internamente

O Fireproof v0.24 **não expõe** métodos `export()` / `import()` publicamente.
Internamente, ele usa a seguinte estrutura:

```
LedgerShell (db)
  └─ LedgerImpl (db.ref / db.ledger)
       └─ CRDTImpl (crdt)
            ├─ clock: CRDTClock (head[], applyHead)
            └─ blockstore: EncryptedBlockstore (V)
                 └─ loader: Loader
                      ├─ carLog: CarLog[] (referências a arquivos .car)
                      ├─ cidCache: LRU (blocos em memória)
                      ├─ attachedStores: AttachableStore
                      │    ├─ local(): { car, file, meta, wal }
                      │    └─ remotes(): attached gateways
                      └─ entries(): AsyncIterator<{ cid, bytes }>
```

### APIs internas relevantes (verificadas no código-fonte)

| Caminho | Tipo | Descrição |
|:---|:---|:---|
| `db.crdt.blockstore.loader.entries()` | `AsyncGenerator<{cid, bytes}>` | Itera **todos os blocos** armazenados localmente |
| `db.crdt.clock.head` | `CID[]` | Array de CIDs que formam o "cabeçalho" atual |
| `db.crdt.allDocs()` | `{result, head}` | Retorna todos os documentos + head |
| `db.crdt.changes(since, opts)` | `{result, head}` | Retorna mudanças desde um head |
| `db.crdt.blockstore.getBlock(cid)` | `Block` | Busca um bloco individual |
| `loader.attach(gateway)` | — | Conecta um gateway remoto para sincronização |

### Como o Fireproof serializa em CAR internamente

Usa `@ipld/car` (v5.4):
```js
import * as CarBufferWriter from '@ipld/car/buffer-writer';

// 1. Calcula tamanho total
let size = headerSize;
for await (let {cid, bytes} of blockstore.entries()) {
    size += CarBufferWriter.blockLength({cid, bytes});
}

// 2. Cria o buffer e escreve
let buffer = new Uint8Array(size);
let writer = CarBufferWriter.createWriter(buffer, {headerSize});
for (root of roots) writer.addRoot(root);
for await (let {cid, bytes} of blockstore.entries()) {
    writer.write({cid, bytes});
}
writer.close();
// buffer agora contém o arquivo .car completo
```

Para leitura:
```js
import { CarReader } from '@ipld/car/reader';
let reader = await CarReader.fromBytes(carBytes);
for await (let block of reader.blocks()) {
    // block.cid, block.bytes
}
let roots = await reader.getRoots();
```

---

## ⚠️ Problemas Identificados

### 1. Blocos são criptografados
O Fireproof v0.24 usa `keyedCrypto().codec()` para encriptar/decriptar blocos.
O `loader.entries()` retorna blocos **decriptados** (já passaram pelo codec).
Mas para backup/restauração, precisamos garantir que o codec seja consistente.

### 2. entries() depende de integridade
Se o `clock.head` aponta para blocos que não existem, `entries()` pode falhar.
O export só funciona se o banco estiver **saudável**.

### 3. Restauração requer mais do que blocos
Restaurar um banco a partir de CAR requer:
- Os blocos (dados)
- O head (metadados)
- A chave de criptografia (keybag)

Sem o head correto, os blocos são inúteis.

### 4. attach() não é import()
O método `attach()` conecta um **gateway remoto** (S3, etc.).
Não é uma forma de "importar" dados de um arquivo CAR local.

---

## ✅ Plano de Implementação

### Fase 1: Export CAR Robusto

**Objetivo**: Criar um `exportToCAR()` que use a API interna correta.

```
[MODIFY] FireproofService.js :: exportToCAR()
```

**Implementação**:
```js
async exportToCAR() {
    if (!this.db) await this.init();
    await this.db.ready();

    const crdt = this.db._crdt || this.db.crdt || this.db.ledger?.crdt;
    if (!crdt) throw new Error('No CRDT engine found');

    // 1. Coletar head (roots) e blocos
    const roots = [...crdt.clock.head];
    const blocks = [];

    for await (const block of crdt.blockstore.loader.entries()) {
        blocks.push({ cid: block.cid, bytes: block.bytes });
    }

    if (blocks.length === 0) {
        console.warn('[Fireproof] Nenhum bloco para exportar.');
        return null;
    }

    // 2. Serializar usando @ipld/car
    const { CarWriter } = await import('https://esm.sh/@ipld/car@5.4.2/writer');
    const { writable, out } = CarWriter.create(roots);

    // Escrever blocos em paralelo com coleta do stream de saída
    const chunks = [];
    const readPromise = (async () => {
        for await (const chunk of out) {
            chunks.push(chunk);
        }
    })();

    for (const block of blocks) {
        await writable.write(block);
    }
    await writable.close();
    await readPromise;

    return new Blob(chunks, { type: 'application/car' });
}
```

**Dependência**: Nenhuma adicional necessária.
`@ipld/car@5.4.2` já é dependência transitiva do `@fireproof/core-blockstore` e está
carregado pelo CDN (esm.sh). Basta usar dynamic import:
```js
const { CarWriter } = await import('https://esm.sh/@ipld/car@5.4.2/writer');
const { CarReader } = await import('https://esm.sh/@ipld/car@5.4.2/reader');
```

### Fase 2: Import CAR Robusto

**Objetivo**: Criar um `importFromCAR()` que insira blocos + aplique o head.

```
[MODIFY] FireproofService.js :: importFromCAR()
```

**Implementação**:
```js
async importFromCAR(carBlob) {
    if (!this.db) await this.init();
    await this.db.ready();

    const crdt = this.db._crdt || this.db.crdt || this.db.ledger?.crdt;
    if (!crdt) throw new Error('No CRDT engine found');

    const carBytes = new Uint8Array(await carBlob.arrayBuffer());

    // 1. Ler o CAR
    const { CarReader } = await import('https://esm.sh/@ipld/car@5.4.2/reader');
    const reader = await CarReader.fromBytes(carBytes);

    // 2. Inserir blocos no blockstore local
    for await (const block of reader.blocks()) {
        crdt.blockstore.loader.cidCache
            .get(block.cid.toString())
            .once(() => block);
    }

    // 3. Pegar as roots do CAR e aplicar como novo head
    const roots = await reader.getRoots();
    if (roots.length > 0) {
        await crdt.clock.applyHead(roots, crdt.clock.head || []);
    }

    console.log(`[Fireproof] ✅ CAR importado: ${roots.length} roots, blocos restaurados.`);
}
```

> [!WARNING]
> O `cidCache` é um cache LRU em memória, não é o IndexedDB.
> Para persistência real, os blocos precisam ser commitados via `blockstore.transaction()`.
> **Alternativa mais segura**: Usar `loader.handleDbMetasFromStore()` ou reproduzir
> o fluxo de `commit()` com os blocos importados.

### Fase 3: Backup Snapshot Completo

**Objetivo**: O `saveSnapshot` no Supabase deve incluir:
1. O CID da raiz (head) → tabela `snapshots`
2. O arquivo .car com todos os blocos → bucket `snapshots`
3. O head completo como metadado → coluna adicional na tabela

```
[MODIFY] SupabaseService.js :: saveSnapshot()
```

Adicionar coluna `head` (jsonb) à tabela `snapshots`:
```sql
ALTER TABLE snapshots ADD COLUMN head jsonb;
```

Salvar head completo:
```js
.insert([{
    cid: rootCID,
    head: JSON.stringify(headArray.map(h => h.toString())),
    created_at: new Date().toISOString()
}])
```

### Fase 4: Recovery Completo

```
[MODIFY] FireproofService.js :: recoverFromCloud()
```

1. Buscar o último snapshot com head do Supabase
2. Baixar o .car do bucket
3. Importar via `importFromCAR()`
4. Verificar integridade com health check

---

## 🚨 Riscos e Limitações

| Risco | Impacto | Mitigação |
|:---|:---|:---|
| Blocos criptografados | CAR pode ser ilegível se keybag mudar | Exportar keybag junto com CAR |
| entries() falha em banco corrompido | Export não funciona pós-corrupção | Health check ANTES de exportar |
| cidCache é LRU em memória | Import pode não persistir | Usar transaction/commit path |
| @ipld/car como dependência extra | +30KB de bundle | Já é usado internamente pelo FP |
| Tamanho do CAR cresce com o tempo | Upload lento no Supabase | `compact()` antes de exportar |

---

## 📊 Comparação com Opção A (Backup JSON)

| Critério | Opção A (JSON) | Opção B (CAR) |
|:---|:---|:---|
| **Simplicidade** | ✅ Trivial | ❌ Complexa |
| **Completude** | ⚠️ Só documentos | ✅ Blocos + estrutura CRDT |
| **Restauração** | ⚠️ Perde histórico | ✅ Restauração total |
| **Tamanho** | ✅ Menor | ⚠️ Maior (inclui árvore) |
| **Dependência interna** | ✅ Nenhuma | ❌ APIs privadas do FP |
| **Risco de quebra** | ✅ Baixo | ❌ Alto (APIs podem mudar) |
| **Funciona se corrompido** | ✅ Sim (allDocs individual) | ❌ Não |

---

## 🎯 Recomendação

**Implementar AMBAS as opções em camadas**:

1. **Camada primária (Opção A)**: JSON dos documentos via `allDocs()` — sempre funciona, é o safety net.
2. **Camada secundária (Opção B)**: CAR nativo via `entries()` — oferece restauração completa quando o banco está saudável.

O `saveSnapshot` decide qual usar:
- Se o banco está saudável → exporta CAR (Opção B)
- Se `entries()` falha → exporta JSON dos docs (Opção A fallback)

---

## Verificação

### Testes Manuais
1. Criar documentos, exportar CAR, destruir banco, importar CAR → dados devem voltar
2. Verificar que queries funcionam após importação
3. Verificar que o head é restaurado corretamente
4. Testar com banco criptografado vs não-criptografado
