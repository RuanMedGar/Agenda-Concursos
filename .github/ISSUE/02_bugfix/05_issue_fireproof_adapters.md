# 05 - 🔌 Pesquisa: Adapters Fireproof Nativos (WebRTC/REST) — INVESTIGADO

**Labels:** `research`, `database`, `network`, `concluded`

## Conclusão da Investigação (2026-02-25)
Os adapters nativos do Fireproof existem e funcionam, mas são incompatíveis com nossa arquitetura atual:

- **PartyKit**: requer deploy de servidor. Incompatível com modelo serverless.
- **IPFS/web3.storage**: requer conta de e-mail e cadastro. Incompatível com modelo anônimo.
- **Adapter customizado via blockstore**: tecnicamente correto e superior, mas requer
  migração de IIFE (CDN) para NPM/Vite para acessar db.blockstore internamente.

A ideia de usar o canal WebRTC do Trystero como transporte de blocos IPLD é
arquiteturalmente sólida e foi documentada e implementada no branch de PoC:
→ branch: poc/fireproof-trystero-adapter
→ arquivo: .github/ISSUE/05_refactor/16_refactor_fireproof_blockstore_sync.yml
