# 09 - 🆔 Unicidade de Instância: Um Usuário por Navegador/Dispositivo

**Labels:** `bug`, `ux`, `p2p`, `core`

## Descrição do Problema
Atualmente, se um usuário abre o Agenda Residência em múltiplas abas do mesmo navegador, cada aba se comporta como um "novo usuário" na rede P2P. Isso causa vários problemas:
1. **Duplicação na Interface**: O usuário vê a si mesmo (outras abas) na lista de peers conectados.
2. **Conflitos de Sincronia**: Múltiplas instâncias tentando escrever no mesmo banco de dados local (Fireproof via IndexedDB) ou enviando propostas idênticas via P2P.
3. **Consumo de Recursos**: Cada aba mantém conexões WebRTC separadas, gastando banda e bateria desnecessariamente.

Embora o `usuarioId` seja compartilhado via `localStorage`, o motor de rede não impede que múltiplas abas entrem na sala Trystero simultaneamente.

## Objetivos
- Garantir que apenas **uma aba ativa** seja a responsável pela comunicação P2P (líder).
- Implementar sincronia entre abas (Inter-tab communication) para que abas secundárias reflitam o estado da aba principal.
- Descobrir e desconectar instâncias redundantes do mesmo dispositivo na malha P2P.

## Possíveis Soluções
1. **`BroadcastChannel` API**: Usar um canal de comunicação entre abas para eleger um "Líder" (a primeira aba aberta ou a que estiver em foco).
2. **Locking de Inicialização**: Usar o `navigator.locks` ou flags no `localStorage` para impedir que instâncias secundárias inicializem o `NetworkService`.
3. **Identificação de Peer**: Adicionar um `instanceId` (baseado em `sessionStorage` ou gerado no boot da aba) que, junto ao `usuarioId`, permita detectar que dois peers são na verdade a mesma pessoa.

## Critérios de Aceite
- Ao abrir uma segunda aba, o sistema deve detectar que já existe uma instância ativa.
- A lista de peers não deve mostrar o próprio usuário repetido (vindo de outras abas localmente).
- Somente uma instância deve manter as conexões WebRTC ativas.
