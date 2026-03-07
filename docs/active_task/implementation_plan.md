# Plano de Implementação: Sincronismo Cloud v0.24 (Supabase)

## 🔬 Arquitetura Real do Fireproof v0.24 (Verificada)

> [!IMPORTANT]
> O pacote `@fireproof/connect` (v0.17.x) é **incompatível** com `@fireproof/core@0.24.12`.
> A API `loader.ready` mudou de Promise (v0.17) para função (v0.24), quebrando o conector.

### Descoberta: Pacotes Corretos

| Pacote | Versão | Função |
| :--- | :--- | :--- |
| `use-fireproof` | 0.24.12 | **Pacote Unificado Real** (Contém `toCloud`) |
| `@fireproof/core` | 0.24.12 | Core do banco (Merkle CRDT) |

### Exports do gateway cloud (`core-gateways-cloud`)
```
CloudGateway, SimpleTokenStrategy, defaultSimpleTokenStrategy, hashForToCloudBase, toCloud
```

### Exports do pacote unificado (`use-fireproof`)
```
IframeStrategy, RedirectStrategy, toCloud
```

### API Oficial (da documentação)
```js
import { fireproof, connect } from 'use-fireproof'
const ledger = fireproof('my-ledger')
const connection = new connect.raw({ upload, download })
connect(ledger, connection)
```

> [!WARNING]
> A docs menciona `connect` mas o pacote v0.24.12 exporta `toCloud` em vez disso.
> `toCloud` é provavelmente a nova API de conexão cloud nativa.

---

## Análise do `toCloud`

`toCloud` cria um `CloudGateway` e aceita:
```js
toCloud({ urls, events, context, strategy })
// urls: URLs do serviço cloud Fireproof
// events: { hash, changed } — sistema de eventos
// context: contexto de autenticação
// strategy: SimpleTokenStrategy (IframeStrategy ou RedirectStrategy)
```

> [!CAUTION]
> `toCloud` é o conector para o **serviço cloud gerenciado pela Fireproof** (dashboard.fireproof.storage).
> **Não é um conector genérico** para S3/Supabase customizado.
> Para backends customizados, o v0.24 usa `registerStoreProtocol` no core.

---

## 🛠️ Conclusão da Investigação (Fev/Mar 2026)

- O erro `fireproof is undefined` ocorria porque o import map apontava para `https://esm.sh/fireproof`, que é uma lib de Firebase antiga.
- Devemos usar `https://esm.sh/use-fireproof@0.24.12`.
- A API de sincronismo unificada é o `toCloud`.
- O pacote `@fireproof/s3` não é necessário/não existe nesta estrutura; tudo é gerido via `toCloud` com estratégias customizadas.

---

## Opções Viáveis

### Opção A: Cloud Gerenciado Fireproof (`toCloud`)
- Usar o serviço cloud nativo Fireproof (dashboard.fireproof.storage)
- Zero configuração de backend — Fireproof gerencia tudo
- **Prós**: API nativa, sem hacks, funciona de imediato
- **Contras**: Dados no cloud Fireproof (não no Supabase), possível custo futuro

### Opção B: Sync Manual via CAR + Supabase
- Usar `exportToCAR()` + `importFromCAR()` com `SupabaseService.saveSnapshot()` e `downloadSnapshot()`
- `setupCloudConnector` apenas salva/baixa o CAR via Supabase quando em isolamento
- **Prós**: Dados ficam no Supabase (controle total), já temos toda a infra
- **Contras**: Não é automático como um gateway — precisa de trigger manual no subscribe

### Proposed Changes (depende da opção escolhida)

#### [MODIFY] [FireproofService.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/db/services/FireproofService.js)
- Remover import de `@fireproof/connect` (pacote obsoleto)
- **Opção A**: Importar `toCloud` de `use-fireproof`, configurar cloud nativo
- **Opção B**: Remover `setupCloudConnector` inteiro, usar CAR manual no subscribe

#### [MODIFY] [index.html](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/index.html)
- Remover `fireproof/connect` do importmap

#### [MODIFY] [deps.js](file:///home/ruan-medgar/Sync/Bridge/Codex/Agenda-Residencia/js/deps.js)
- Remover import de `connect`

## Verification Plan

### Manual Verification
- Verificar se novos documentos geram uploads automáticos
- Limpar dados locais e validar restauração via nuvem
