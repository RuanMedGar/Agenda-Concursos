# 09 - 🆔 Unicidade de Instância: Um Usuário por Navegador/Dispositivo

**Labels:** `bug`, `ux`, `p2p`, `core`
**Status:** 🚧 EM CURSO
**Última Atualização:** 2026-03-21

## 📝 Descrição do Problema
Atualmente, se um usuário abre o Agenda Residência em múltiplas abas do mesmo navegador, cada aba se comporta como um "novo usuário" na rede P2P. Isso causa vários problemas:
1. **Duplicação na Interface**: O usuário vê a si mesmo (outras abas) na lista de peers conectados.
2. **Conflitos de Sincronia**: Múltiplas instâncias tentando escrever no mesmo banco de dados local (Fireproof via IndexedDB) ou enviando propostas idênticas via P2P.
3. **Consumo de Recursos**: Cada aba mantém conexões WebRTC separadas, gastando banda e bateria desnecessariamente.

## 🛠️ Nova Estratégia: Web Lock API
Em vez de depender de sistemas de polling/heartbeat via `localStorage`, usaremos a **Web Lock API** (`navigator.locks`) para eleger uma **Aba Líder** de forma determinística e resiliente.

### Arquitetura de Liderança (Master/Slave)
1. **Eleição**: No boot da aplicação, o `InstanceService` solicita um lock exclusivo chamado `agenda-residencia-p2p-lock`.
2. **Aba Líder (Master)**: É a única autorizada a inicializar o `NetworkService` e manter as conexões WebRTC/P2P ativas.
3. **Aba Seguidores (Slaves)**: Ficam em aguardo na fila do Web Lock. Elas operam em modo "Offline Local", refletindo as mudanças do Banco de Dados compartilhado (IndexedDB), mas sem motor de rede ativo.
4. **Failover Automático**: Se a aba líder for fechada ou recarregada, o navegador libera o lock instantaneamente, e a próxima aba na fila assume a liderança, reiniciando o serviço de rede sem intervenção do usuário.

## ✅ Critérios de Aceite
- [ ] Apenas uma instância do `NetworkService` ativa por navegador.
- [ ] O sistema de P2P deve sobreviver ao fechamento da aba líder (promoção da próxima).
- [ ] A lista de peers deve mostrar apenas um nó por dispositivo físico (exceto se abertos em navegadores/perfis diferentes).
- [ ] Redução drástica no consumo de recursos ao abrir múltiplas abas.

## 📌 Notas de Implementação
O isolamento será orquestrado no `main.js` como um wrapper de inicialização dos serviços de rede (`VotacaoService` e `NetworkService`), garantindo que a UI e o Banco de Dados Local iniciem para todos os usuários imediatamente.
