# Plano de Testes: 🛡️ Sistema Imune P2P

Este documento descreve os cenários de teste necessários para validar a robustez da rede contra spam e dados malformados.

---

## 🧪 1. Teste de Exaustão (Rate Limiting)
**Cenário**: Um peer malicioso (ou script de console) tenta inserir 50 itens em menos de 10 segundos.
- **Procedimento**: Executar o script de teste de carga fornecido anteriormente.
- **Resultado Esperado**: 
    - O `NetworkService` do receptor deve emitir um `console.warn` de Quarentena.
    - Apenas os primeiros N itens (limite configurado) devem ser processados; o restante deve ser descartado silenciosamente.
    - A UI não deve travar nem exibir "flicker" infinito de carregamento.

## 🧪 2. Injeção de Schema Inválido
**Cenário**: Enviar via P2P um objeto "instituições" faltando o campo `sigla` ou com `type` alterado.
- **Procedimento**: Usar `FireproofService.put` diretamente com um objeto deliberadamente quebrado.
- **Resultado Esperado**:
    - O receptor deve detectar a falha no hook de importação CAR.
    - O log deve mostrar: `[FireproofService] ❌ Sync abortado: Schema inválido detected em <CID>.`
    - O banco local deve permanecer íntegro sem o objeto lixo.

## 🧪 3. Propagação de Alerta
**Cenário**: Nó A detecta erro no Nó B e alerta o Nó C.
- **Procedimento**: Monitorar o log de rede em três abas diferentes.
- **Resultado Esperado**:
    - O Nó C deve receber a mensagem `alert-anomaly` vinda de A.
    - Se C também detectar o erro, a reputação de B deve cair para "Untrusted" na UI de saúde da rede.

## 🧪 4. Cura por Consenso (Quórum)
**Cenário**: Um dado malicioso já foi aceito por alguns nós.
- **Procedimento**: Provocar uma votação de deleção manual ou automática via Supernode.
- **Resultado Esperado**:
    - Assim que 3 nós concordarem, o comando `hard-delete` deve ser executado.
    - Verificação via console: `await db.get(id)` deve retornar `null` (e não um tombstone).

---

## 🛠️ Ferramentas de Teste
- **Console do Navegador**: Para disparar scripts de injeção.
- **Network Health Modal**: Para monitorar o estado de quarentena dos peers.
- **Aba de Logs (Oedipa)**: Para visualizar o tráfego de deltas CAR.

