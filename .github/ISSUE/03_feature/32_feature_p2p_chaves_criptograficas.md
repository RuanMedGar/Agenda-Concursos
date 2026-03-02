# 32 - 🔐 Feature/Security: Migrar `usuarioId` para Par de Chaves Criptográficas (Criptografia Assimétrica)

**Labels:** `security`, `p2p`, `backend`

## Qual a motivação desta funcionalidade?
Atualmente ("Alpha"), a identidade do usuário na rede P2P Trystero/Fireproof é baseada exclusivamente em honestidade e armazenamento de um UUID simples (gerado localmente ou herdado via Pareamento). Um usuário mal-intencionado e com conhecimentos técnicos medianos poderia manualmente sobrescrever seu `localStorage` e sequestrar a identidade de outra pessoa, passando a inserir votos (CRDTs) em nome de terceiros.

Para garantir que a Agenda Residência possa ser escalada de forma descentralizada ("Zero-Trust"), precisamos modernizar o conceito de identidade através de **Criptografia Assimétrica**.

## Requisitos Técnicos e Arquitetura Proposta

1. **Geração de Wallet Local (Keypair)**:
   - Em vez de gerar um UUID em string simples, o navegador deve usar a Web Crypto API para gerar um Par de Chaves (Pública e Privada) na primeira vez que o usuário abrir o app.
   - A **Chave Pública** (ou um hash derivado dela) passa a atuar como o novo `usuarioId`.
   - A **Chave Privada** permanece no `localStorage` e **nunca** ganha a rede de forma crua, exceto unicamente via a interface de Sincronia Multi-dispositivo (P2P Seguro entre os próprios aparelhos do indivíduo).

2. **Assinatura Digital de Votos (Trystero/Fireproof)**:
   - Toda proposta ou voto (Documentos inseridos no Fireproof via CRUD) devem passar a ter um campo obrigatório de assinatura (`signature`).
   - O payload de voto do usuário deverá ser **assinado utilizando a Chave Privada** local dele antes do `db.put()`.

3. **Validação na Rede (Peers)**:
   - O `VotacaoService` precisa ser atualizado para inspecionar os blocos recebidos. 
   - Ao receber uma sincronia CRDT de outro Peer, o app deverá **verificar matematicamente** se o Hash de assinatura corresponde Chave Pública (`usuarioId`) que enviou aquele voto. Votos assinados incorretamente ou não assinados devem ser fatalmente rejeitados e não incorporados à Merkle Tree local.

## Impactos na UI e Base Atual
- Nenhuma alteração disruptiva para a página de perfil é estritamente necessária pro frontend, mas os usuários Alpha atuais provavelmente perderão/precisarão resetar suas identidades ao trocar do UUID pro Keypair (Soft Wipe).
- O Modal de de *Sincronia Multi-Dispositivo* já está arquitetado para transferir dados privados via WebRTC criptografado. Será fácil injetar a exportar/importar da chave privada.
