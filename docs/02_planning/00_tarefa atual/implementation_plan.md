# Plano de Implementação: 🛡️ Sistema Imune P2P (Resiliência e Autocura)

Este documento centraliza a estratégia de defesa, filtragem e recuperação do Agenda Residência em sua rede P2P descentralizada.

---

## 🚦 Onda 1: Filtro de Frequência & Anti-Spam (Rate Limiting)
**Objetivo**: Impedir injeções de massa (spam) que sujam o banco local de todos os pares.

### Implementação:
- **`NetworkService.js`**:
    - Implementar `peerMessageStats` (Map) para rastrear mutações por segundo.
    - Se um peer enviar mais de **MAX_DELTA_PER_MINUTE** propostas, ele entra em **Quarentena Local**.
    - O nó receptor silencia o peer temporariamente e ignora seus pacotes de `sync` e `proposal` para poupar rádio e CPU.
    - **Pausa de Sync**: Ignorar mutações vindo de nós em quarentena.

---

## 🛡️ Onda 2: Validação de Sync (Filtro Zero)
**Objetivo**: Garantir que nenhum dado malformado ou incompleto seja persistido.

### Implementação:
- **`FireproofService.js`**:
    - Hook no `importFromCAR()`: Antes de realizar o `applyHead`, disparar uma validação amostral ou total do Merkle DAG.
- **`IntegridadeService.js`**:
    - Motor de validação de Schema (Vanilla JS) para todas as coleções core (Certames, Instituições, Programas).
    - Se um objeto não for normalizado (falta de IDs, tipos errados), a transação é abortada e uma **Exeção de Integridade** é lançada.

---

## 📢 Onda 3: Alertas e Reputação (Anticorpos)
**Objetivo**: Notificar a rede sobre comportamentos anômalos.

### Implementação:
- Adicionar no protocolo Trystero a ação `alert-anomaly`.
- Parâmetros: `{ peerId, type: 'spam' | 'bad_schema', proof: 'cid_do_erro' }`.
- Peers que receberem o alerta aumentam o "score de desconfiança" do alvo.
- **Supernode Guardião**: Dispositivos Tier 2/3 validam alertas e propagam a perda de confiança na malha.

---

## 🧬 Onda 4: Regeneração e Autocura por Consenso
**Objetivo**: Expurgar infecções já persistidas em nós bem-intencionados.

### Comportamento de Autocura:
1.  **Estado de Dúvida**: Se um nó percebe (via alerta ou auditoria local) que possui um objeto inválido/spam, ele não deleta imediatamente (para evitar ataques de deleção maliciosa).
2.  **Consulta à Rede**: O nó questiona a malha: *"Este objeto X (CID) é inválido/não-normalizado?"*.
3.  **Obtenção de Consenso**: Se 3 ou mais pares diferentes (incluindo pelo menos 1 Supernode confiável) confirmarem a anomalia, o nó executa a **Cura Automática**.
4.  **Extirpação**: O sistema realiza um `hard-delete` físico do objeto e de seus blocos no IndexedDB, limpando a infecção no ponto de origem.

---

## 🛠️ Arquivos Modificados
- `js/db/services/NetworkService.js`: Gerenciamento de alertas e stats de peers.
- `js/db/services/FireproofService.js`: Interceptação de importação e hooks de validação.
- `js/db/services/IntegridadeService.js`: Validador de Schema e orquestrador de consenso.
- `js/utils/constants.js`: Definição de limites de rádio (MPS) e TTL de quarentena.

---

## 📅 Histórico e Contexto
*Plano consolidado e refinado após incidente de "Dirty Database" ocorrido em 21/03/2026, restaurando os mecanismos de autocura e regeneração baseada em consenso.*


