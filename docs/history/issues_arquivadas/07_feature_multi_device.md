# 07 - 💡 Feature: Suporte a Múltiplos Dispositivos

**Labels:** `enhancement`, `architecture`, `sync`

## Descrição da Funcionalidade
Permitir que um mesmo usuário utilize a aplicação em diferentes dispositivos (celular, tablet, desktop) mantendo a sincronia de dados. Para isso, cada dispositivo deve ter um identificador único ('deviceId') e os usuários também devem possuir um 'userId' global.

## Requisitos Técnicos
1. Gerar e persistir um `deviceId` único no IndexedDB/LocalStorage de cada instância.
2. Vincular ações (votos, propostas) tanto ao `userId` quanto ao `deviceId`.
3. Implementar lógica de reconciliação de estado entre dispositivos do mesmo usuário.
{a gente já permite a sincronização efêmera. poderíamos começar a pensar num mecanismo de sincronização permanente.}
## Sugestão Técnica (UCAN)
1. **Gerenciamento de Chaves**: Cada dispositivo gera seu próprio par de chaves ED25519.
2. **UCAN (User Controlled Authorization Networks)**: Implementar o padrão recomendado pelo Fireproof para autorização distribuída. O dispositivo principal 'autoriza' os secundários via tokens UCAN.
3. **Sync de Ledger**: Utilizar o `user_id` como namespace para que dispositivos do mesmo usuário compartilhem o mesmo ledger via `connect()`.{eu não entendi muito bem para que isso serviria. até porque também não entendi como funciona. acho inclusive que isso é uma issue separada. melhor esclarecer antes de mexer}

quando eu penso nessa feature, só imagino a interface de sala pública do pairdrop.net. o usuário poderia uma conexão trystero efêmera só para troca de informações. o objetivo nesse modelo de implantação não seria uma conexão continua e automática entre dois dispositivos, mas sim um canal dedicado para troca e merge de suas informações pessoais (indexedDB). poderia inclusive utilizar-se do código já criado para criar arquivos de backup.{a gente imaginou e fez, parabéns pra nós}

