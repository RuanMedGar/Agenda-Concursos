# Discussão de Projeto

Este arquivo é destinado para que:
1. As **Inteligências Artificiais (IAs)** documentem suas incertezas ou impeditivos pontuais de negócio.
2. Os **Mantenedores / Engenheiros de Software Humanos** analisem os tópicos listados e apliquem esclarecimentos que possibilitem decisões a serem tomadas com segurança.

**Instrução à IA**: Sempre que você, como agente inteligente, esbarrar em uma dúvida de regra de negócio, ou mesmo no caso de documentações inconclusivas em que continuar seria perigoso para o fluxo, pare o que estiver fazendo e documente detalhadamente o questionamento aqui na seção "Em Aberto". Notifique os humanos através do chat. Finalize sua proposição a assinando com sua respectiva data de criação. Caso o humano edite esse arquivo, você deve discutir e descrever nessa página o que ele propor, mas nunca implementar diretamente.

---

## [2026-02-27 18:40] - Sessão: Organização de Workflow e Hotfix de Navegação

**Objetivos Alcançados:**
1. **Sincronização:** Atualizamos o repositório em máquina antiga usando a estratégia de `fetch` + `reset --hard`.
2. **"Operacionalização" da Mente:** Convertemos as diretrizes do `guia_da_ia.md` e outros documentos em 8+ Workflows operacionais na pasta `.agent/workflows/`.
3. **MDC (Dois Chapéus):** Implementação formal dos modos de Codificação (TDD) e Refatoração.
4. **Hotfix de Navegação:** Identificado e corrigido bug visual de espaços no `window.location.hash` que quebrava o roteamento da tabela de Certames.

**Pendências para Próxima Sessão:**
- Testar a navegação corrigida em ambiente real (Live Server).
- Iniciar a feature de "Ordenação de Votos" seguindo o novo `issue-lifecycle.md`.

---
    
---

--- 
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
