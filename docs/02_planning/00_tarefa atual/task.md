# Tarefa Atual: 🛡️ Sistema Imune P2P (Validação e Resiliência)

**ID da Tarefa**: `task-p2p-immune-system`  
* **Status**: 🚧 EM CURSO (Desenvolvimento)  
**Prioridade**: 🔴 ALTA (Segurança e Integridade)

## 📝 Descrição
Implementar uma camada de proteção distribuída para o Agenda Residência, capaz de filtrar injeções de massa (spam), validar a integridade estrutural (Schema) de dados vindos da rede P2P e permitir a cura de bancos de dados infectados através de consenso entre pares confiáveis.

## 🛠️ Requisitos
1.  **Rate Limiting (Filtro de Frequência)**:
    *   Implementar monitoramento de mensagens por segundo (MPS) no `NetworkService`.
    *   Bloquear temporariamente (quarentena) pares que excederem o limite de mutações/propostas.
2.  **Validação de Sync (Filtro Zero)**:
    *   Interceptar a importação de blocos CAR no `FireproofService`.
    *   Validar coleções críticas (`certames`, `instituicoes`, `programas`) antes de persistir no IndexedDB local.
3.  **Sistema de Anticorpos (Alertas)**:
    *   Identificar inconsistências e emitir alerta `alert_schema_error` para a rede.
    *   Processar alertas vindo de outros pares e atualizar reputação local.
4.  **Cura por Consenso**:
    *   Permitir o expurgo automático de objetos marcados como maliciosos/spam por 3 ou mais pares (incluindo 1 Supernode Tier 2+).

## 📂 Arquivos Envolvidos
- `js/db/services/NetworkService.js`: Lógica de Rate Limiting e Reputação.
- `js/db/services/FireproofService.js`: Gancho de validação pré-importação.
- `js/db/services/IntegridadeService.js`: Definições de Schema e lógica de consenso.
- `js/utils/schemaValidation.js`: Motor de validação de objetos.

## ✅ Checkpoint de Progresso
- [x] Criação da branch `feat/immune-system-p2p`.
- [x] Refinamento do plano de planejamento (`05_sistema_imune_p2p.md`).
- [x] Recuperação e atualização da documentação de tarefa.
- [ ] Implementação de Rate Limiting (Onda 1).
- [ ] Validação Básica de Schema em propostas P2P.
- [ ] Implementação de Quarentena para peers ruidosos.
- [ ] Validação Completa de Blocos CAR (Onda 2).

## 📌 Critério de Aceite
- Surtos de inserção (>10 itens/30s) de um único peer são bloqueados.
- Dados malformados (faltando campos obrigatórios) não são gravados no banco local.
- O sistema exibe um alerta gráfico (Toast) quando detecta e bloqueia uma tentativa de "sujeira" no banco.
- Bancos infectados podem ser limpos remotamente via consenso de Supernodes.

