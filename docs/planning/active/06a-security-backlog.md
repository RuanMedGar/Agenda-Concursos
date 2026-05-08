# 06a - 🛡️ Segurança: Pendências de Mitigação P2P

**Labels:** `security`, `p2p`, `backlog`
**Status:** ⏳ PENDENTE
**Prioridade:** Alta

## 📝 Descrição
Embora o "Sistema Imune" básico (Rate Limiting e Auditoria de Schema) já esteja funcional nos serviços de rede, algumas camadas críticas de segurança planejadas ainda não foram implementadas para garantir a integridade total contra agentes maliciosos.

## 🎯 Objetivos (Pendências)
- [ ] **Assinaturas Criptográficas:** Implementar par de chaves (Public/Private) para que cada proposta de mudança na rede seja assinada pelo autor, impedindo a falsificação de identidade (Impersonation).
- [ ] **Botões de Bloqueio na UI:** Adicionar funcionalidade manual no "Radar" do `ConnectionModal` para que o usuário possa colocar um peer suspeito em quarentena local imediata.
- [ ] **Auditoria de Permissões (Roles):** Refinar o sistema de "Supernodes" para que certas mudanças críticas (ex: datas de provas oficiais) exijam quórum de nós confiáveis.

## ✅ Critérios de Aceite
- Propostas de votação possuem campo `signature` verificável.
- Interface de "Estado da Conexão" exibe botão de "Bloquear" ao lado de cada peer.
- A rede rejeita automaticamente assinaturas inválidas ou expiradas.
