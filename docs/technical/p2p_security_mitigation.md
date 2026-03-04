# Mitigação de Atividades Maliciosas P2P

Este documento descreve as estratégias implementadas para proteger a rede P2P do Agenda Residência contra usos indevidos e ataques comuns em ambientes descentralizados.

## 1. Proteção de Payload (Implementado)

Para evitar ataques de negação de serviço (DoS) via inundação de dados, foi implementado um limite rígido no tamanho das propostas trafegadas.

- **Mecanismo:** Antes de processar qualquer proposta (`Action: proposal`), o sistema verifica o tamanho em bytes do JSON serializado.
- **Limite:** 500.000 bytes (500KB).
- **Ação:** Propostas que excedem este limite são descartadas imediatamente com um aviso no console (`[P2P] 🛡️ Payload de proposta recusado`).

## 2. Banimento Local (Descartado/Adiado)

Uma funcionalidade de banimento manual de usuários (Blacklist Local) foi discutida e prototipada, mas **expressamente removida** a pedido do usuário.

- **Motivo:** O usuário optou por não ter funcionalidade de bloqueio interpessoal na interface neste estágio do projeto.
- **Histórico:** A infraestrutura original permitia clicar em "Bloquear" no Radar de Peers para ignorar mensagens de um UUID específico. Esta lógica foi totalmente revertida para manter a simplicidade da rede.

## 3. Próximos Passos (Roadmap de Segurança)

Atividades futuras planejadas para mitigar maliciosos:

1.  **Autorização de P2P Sync:** Adicionar uma etapa de confirmação manual ou baseada em confiança antes de aceitar uma sincronização (`SyncReq`) de um peer desconhecido.
2.  **Rate Limiting:** Limitar a frequência de propostas enviadas por um único `peerId` em uma única sessão.
3.  **Assinatura Digital (ED25519):** Verificar a integridade e autoria de cada proposta através de criptografia de chave pública, garantindo que o autor declarado é realmente quem enviou os dados.

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](arquitetura.md) | [🔥 Fireproof](fireproof.md) | [🧲 Trystero](trystero.md) | [📑 Resumos Técnicos](resumos_tecnicos.md)
