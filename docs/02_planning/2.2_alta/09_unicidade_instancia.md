# 09 - 🆔 Unicidade de Instância: Um Usuário por Navegador/Dispositivo

**Labels:** `bug`, `ux`, `p2p`, `core`
**Status:** ✅ CONCLUÍDO (2026-03-21)
**Última Atualização:** 2026-03-21

## 📝 Descrição do Problema
Atualmente, se um usuário abre o Agenda Residência em múltiplas abas do mesmo navegador, cada aba se comporta como um "novo usuário" na rede P2P. Isso causa duplicação na interface (o usuário se vê na lista de peers), conflitos de sincronia e consumo de recursos.

## 🛠️ Solução Implementada: Web Lock API
Em vez de depender de sistemas de polling/heartbeat via `localStorage`, utilizamos a **Web Lock API** (`navigator.locks`) para eleger uma **Aba Líder** de forma determinística e resiliente.

### Arquitetura de Liderança (Master/Slave)
1. **Eleição**: No boot da aplicação, o `InstanceService` solicita um lock exclusivo chamado `agenda-residencia-p2p-lock`.
2. **Aba Líder (Master)**: É a única autorizada a inicializar o `NetworkService` e manter as conexões WebRTC/P2P ativas.
3. **Aba Seguidores (Slaves)**: Ficam em aguardo na fila do Web Lock. Elas operam em modo "Offline Local", refletindo as mudanças do Banco de Dados compartilhado (IndexedDB), mas sem motor de rede ativo.
4. **Failover Automático**: Se a aba líder for fechada ou recarregada, o navegador libera o lock instantaneamente, e a próxima aba na fila assume a liderança, reiniciando o serviço de rede sem intervenção do usuário.

## ✅ Resultados Alcançados
- [x] Apenas uma instância do `NetworkService` ativa por navegador.
- [x] Failover resiliente ao fechamento da aba líder.
- [x] Lista de peers limpa, mostrando apenas um nó por dispositivo físico.
- [x] Redução drástica no consumo de recursos (banda, bateria e CPU) ao abrir múltiplas abas.

## 📌 Notas Arquiteturais
O isolamento foi orquestrado no `main.js` como um wrapper de inicialização, garantindo que a UI e o Banco de Dados Local iniciem para todos os usuários imediatamente, preservando a usabilidade em abas secundárias.
