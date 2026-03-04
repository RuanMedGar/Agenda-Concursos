# 🔥 Fireproof (Ignifugus) — Master Documentation (SSOT)

O **Fireproof** é o motor de persistência local-first do Agenda Residência. Ele utiliza Merkle CRDTs para garantir integridade e sincronização sem conflitos.

---

## 1. Arquitetura e Filosofia
- **Local-First:** Todo dado é gravado instantaneamente no IndexedDB.
- **Imutabilidade:** Cada alteração gera um CID (Content Identifier) único via Merkle DAG.
- **Sincronismo Híbrido:** 
    - **P2P (WebRTC):** Troca de CIDs em tempo real entre dispositivos próximos.
    - **Cloud (S3/Supabase):** Backup persistente de blocos (.car) para recuperação de desastres.

## 2. API v0.24.12 (Padrão do Projeto)

### Inicialização
```javascript
import { fireproof } from 'https://esm.sh/@fireproof/core@0.24.12';
const db = fireproof('agenda-residencia-v024');
```

### Operações CRUD
- **Gravação:** `const ok = await db.put({ _id: 'id', ... })` (Nota: Use `_id` para compatibilidade).
- **Leitura:** `const doc = await db.get('id')`.
- **Deleção:** `await db.del('id')` (ou use Tombstones manuais para auditoria P2P).
- **Query:** `const result = await db.query('campo', { range: [a, b] })`.

## 3. Sincronização e Conectores

### Conector S3 (Supabase)
O sincronismo com a nuvem v0.24 utiliza o conector S3 nativo.
- **Configuração:** Requer `upload` (Edge Function de assinatura) e `download` (URL pública ou assinada do bucket).
- **Segurança:** Utiliza **Signed URLs** para evitar a exposição de chaves `service_role` no cliente.

### Conector P2P (Trystero)
A sincronização P2P é manual via troca de raízes (Roots/CIDs).
1. O par local detecta mudança via `db.subscribe()`.
2. Envia o `root` (CID atual) via Trystero.
3. O par remoto recebe e chama `db.connect(root)`.

## 4. Estratégia de Deploy (Server-Side)
A infraestrutura Supabase é essencial para o funcionamento do conector S3:
1. **Edge Function:** `fireproof-s3-sign` (Gera as Signed URLs).
2. **Storage:** Bucket `snapshots` (Armazena os arquivos .car).

---

## 5. Troubleshooting Comum
- **"connect is not defined":** Garanta que está importando de `@fireproof/core` ou do pacote específico de conectores se necessário.
- **Dados não aparecem:** Verifique se o `root` CID foi propagado corretamente e se o peer remoto tem acesso ao S3 para buscar os blocos faltantes.

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](arquitetura.md) | [🔥 Fireproof](fireproof.md) | [🧲 Trystero](trystero.md) | [📑 Resumos Técnicos](resumos_tecnicos.md)

> [!IMPORTANT]
> Este é o **Ponto Único de Verdade** para o Fireproof neste projeto. Qualquer alteração ou nova descoberta técnica deve ser registrada aqui.
