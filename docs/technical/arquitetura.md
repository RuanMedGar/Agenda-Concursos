# 🏗️ Arquitetura do Sistema — Agenda Residência

Esta seção descreve a engenharia por trás do Agenda Residência, focada em descentralização, resiliência e colaboração P2P.

---

## 1. Filosofia de Design
O projeto adota uma abordagem **Local-First** e **Serverless**.
- **Soberania do Usuário**: Os dados pertencem ao dispositivo do usuário e são compartilhados via rede P2P.
- **Resiliência Híbrida**: O Supabase atua como uma camada passiva de backup (S3) e relay de sinalização, mas não é a autoridade central.

## 2. Fluxo de Dados e Consenso
Diferente de apps tradicionais, transformamos escritas em **propostas** que exigem validação da rede.

```mermaid
graph TD
    UI[Interface] -- Proposta --> VS[VotacaoService]
    VS -- Broadcast --> NS[NetworkService - Trystero]
    NS -- Votos Peers --> VS
    VS -- Consenso --> DAO[DAO]
    DAO -- Escrita --> FP[(Fireproof DB)]
    FP -- Sync --> UI
```

## 3. Camadas de Sincronização
1.  **L1 - Local (IndexedDB)**: Persistência imediata com Fireproof.
2.  **L2 - P2P (WebRTC/Trystero)**: Sincronização entre usuários online.
3.  **L3 - Cloud (S3/Supabase)**: Backup de blocos Merkle (.car) para recuperação e persistência de longo prazo.

## 4. Organização do Código (`js/`)
- **`/db/services`**: Lógica de rede (Network), persistência (Fireproof) e consenso (Votacao).
- **`/db/daos`**: Abstração de acesso a dados por entidade (Certames, Instituições, etc).
- **`/components`**: UI Reutilizável (Router, Toasts, EtapaTree).

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](arquitetura.md) | [🔥 Fireproof](fireproof.md) | [🧲 Trystero](trystero.md) | [📑 Resumos Técnicos](resumos_tecnicos.md)

> [!TIP]
> Para detalhes sobre cada tecnologia (Trystero, Fireproof), consulte os [Resumos Técnicos](resumos_tecnicos.md).
