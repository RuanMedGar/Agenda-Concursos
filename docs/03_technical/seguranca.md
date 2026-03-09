# Segurança P2P — Mitigações e Roadmap

Estratégias para proteger a rede P2P do Agenda Residência contra usos indevidos e ataques comuns em ambientes descentralizados.

---

## 1. Proteção de Payload (Implementado)

Para evitar DoS via inundação de dados, foi implementado limite rígido no tamanho das propostas.

- **Mecanismo:** Antes de processar qualquer proposta (`Action: proposal`), o sistema verifica o tamanho em bytes do JSON serializado.
- **Limite:** 500.000 bytes (500KB).
- **Ação:** Propostas que excedem o limite são descartadas com aviso no console: `[P2P] 🛡️ Payload de proposta recusado`.
- **Onde:** `js/db/NetworkService.js`

---

## 2. Banimento Local (Descartado)

Funcionalidade de banimento manual (Blacklist Local) foi discutida e prototipada, mas **removida a pedido do usuário**.

- **Motivo:** O usuário optou por não ter bloqueio interpessoal neste estágio.
- **Histórico:** A infraestrutura original permitia clicar em "Bloquear" no Radar de Peers para ignorar mensagens de um UUID específico. Lógica totalmente revertida.

---

## 3. Roadmap de Segurança (Futuro)

| Item | Status |
|---|---|
| **Autorização de P2P Sync** — confirmação manual antes de aceitar `SyncReq` de peer desconhecido | Planejado |
| **Rate Limiting** — limitar frequência de propostas por `peerId` por sessão | Planejado |
| **Assinatura Digital (ED25519)** — verificar integridade e autoria de cada proposta via criptografia de chave pública | Planejado |

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
