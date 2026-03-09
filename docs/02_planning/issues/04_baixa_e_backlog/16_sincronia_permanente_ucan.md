# 16 - 🔄 Persistência: Sincronização Permanente Multi-Dispositivo (UCAN & Ledger)

**Labels:** `enhancement`, `architecture`, `sync`, `security`

## Status Atual
Já implementamos a **Sincronização Efêmera** (estilo PairDrop via Trystero), que permite a troca manual de informações e backups entre dispositivos em uma mesma "sala".

## O que precisamos investigar e implementar (Backlog)
O objetivo agora é evoluir para uma conexão contínua e segura, onde o usuário não precise iniciar manualmente a troca de dados.

### 1. Sistema de Autorização Distribuída (UCAN)
Investigar e implementar o padrão **UCAN (User Controlled Authorization Networks)** recomendado pelo Fireproof.
- O dispositivo "mestre" (onde a conta foi criada/importada primeiro) deve conceder permissões aos dispositivos secundários.
- Uso de tokens de autorização que viagem pela rede sem expor a chave privada mestre.

### 2. Gerenciamento de Identidade por Dispositivo
- Cada dispositivo deve gerar seu próprio par de chaves **ED25519**.
- Vincular o `deviceId` ao `userId` global de forma que a rede reconheça que o dispositivo X pertence au usuário Y.

### 3. Sincronização de Ledger via Namespace
- **Ponto de Discussão:** Precisamos esclarecer como utilizar o `user_id` como namespace no Fireproof (`connect()`) para que múltiplos dispositivos compartilhem o mesmo ledger de forma automática.
- *Dúvida Pendente:* Como garantir que a sincronia automática não cause conflitos de escrita quando dois dispositivos do mesmo usuário editam o mesmo registro simultaneamente offline?

### 4. Mecanismo de Reconciliação Contínua
- Sair do modelo de "Sala de Espera" para um modelo de "Sincronia em Background" sempre que um peer conhecido (do mesmo usuário) for detectado na rede WebRTC.

## Referências
- Documentação do Fireproof sobre UCAN.
- Protocolo de Identidade Assíncrona (Issue 02).
