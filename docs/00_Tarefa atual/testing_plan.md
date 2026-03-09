# Plano de Testes: P2P Delta Sync (Sessão 2)

Este documento descreve o estado atual da implementação do **Delta Sync** e os passos necessários para validar a funcionalidade na próxima sessão.

## 📌 Estado Atual
- **FireproofService**: Implementado cálculo de delta (BFS no Merkle DAG), exportação seletiva via `db.export` e importação de arquivos CAR.
- **NetworkService**: Implementado protocolo de anúncio de raízes (`fp-announce`), pedidos de delta (`fp-request-delta`) e transporte binário.
- **Auditor Tool**: Ferramenta de laboratório criada em `tests/delta-sync-audit.html` para medir economia de banda e convergência entre múltiplos peers.

## 🧪 Roteiro de Teste (Auditoria Avançada)

Para validar a solução, siga estes passos no `tests/delta-sync-audit.html`:

1.  **⚡ Init Peers**: Inicializa ALPHA, BETA e GAMMA (3 bancos isolados).
2.  **📦 Seed A**: Gera 20 documentos no ALPHA.
3.  **🔗 A → B**: Sincroniza o BETA (Deve ser um Full Sync, pois o BETA está vazio).
4.  **📦 Seed B**: Gera 10 novos documentos no BETA (Criando divergência).
5.  **🔀 Concomitant**: Realiza alterações simultâneas em A e B (Testando forks/convergência).
6.  **🌪️ Sync All → C**: Sincroniza todos os estados no GAMMA.
    - O GAMMA deve terminar com o total de documentos de todos os peers.
    - O badge **"Saving: X%"** deve indicar uma economia significativa (>70%) no segundo sync.

## 🛠️ Notas de Depuração
- Se as estatísticas de Docs/Root ficarem em 0 na UI, verifique erros no console (F12).
- Atualmente, o auditor acessa propriedades internas do Fireproof v0.24 via `db.ledger.crdt`. Mudanças na estrutura da biblioteca podem quebrar essa leitura visual.
- A lógica de rede real (Trystero) não é testada no auditor (ele usa um "cabo virtual" mockado), mas os handlers de delta são exatamente os mesmos usados em produção.

## 🏁 Próximos Passos
1. Concluir o teste de convergência visual no auditor.
2. Realizar teste de campo entre duas abas do navegador na aplicação real.
3. Merge para `main`.
