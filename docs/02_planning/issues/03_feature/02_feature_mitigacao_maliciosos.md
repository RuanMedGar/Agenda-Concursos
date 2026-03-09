# 02 - 🛡️ Segurança: Mitigação de Comportamentos Maliciosos na Rede P2P

**Labels:** `security`, `p2p`, `enhancement`

## Qual a motivação desta funcionalidade?
Em redes P2P baseadas no modelo CRDT (Fireproof/Trystero), todos os nós têm o poder de ler e sincronizar o estado do banco. Precisamos identificar possíveis comportamentos maliciosos (e.g., injeção de dados falsos, spamming, modificação de instâncias críticas sem permissão) e criar diretrizes para mitigar esses impactos e proteger a integridade dos dados da Agenda Residência.

## Requisitos Técnicos
1. **Auditoria de Permissões (Roles)**: Investigar limites de modificação: como garantir que apenas usuários autorizados ou eleitos pela comunidade possam aceitar/modificar certames ou datas de provas importantes?
2. **Sistema de Reputação / Trust**: Criar um mecanismo simples para ignorar atualizações de `peerIds` que sejam reportados por spam/trollagem. (Ex: um "Ban Local").
3. **Assinaturas Criptográficas**: Como extensões da Issue 32, garantir que todo payload espalhado pela rede possua uma camada simples de verificação de autenticidade (Public/Private Keys).
4. **Proteção contra Sobrecarga**: Prevenir que um dispositivo mal intencionado inunde a sala WebRTC enviando milhares de atualizações de CRDT inúteis por segundo, derrubando a CPU dos outros membros.

## Passos para Implementação
- Levantar provas de conceito implementando limites de tamanho de Payload no `IdentityService`.
- Exibir botões de "Bloquear Usuário" na visualização do "Radar" de Peers Online.
