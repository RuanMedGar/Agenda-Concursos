# 📚 Documentação — Agenda Residência

Ponto de entrada único para toda a documentação do projeto.

---

## 🗂️ Estrutura

```
docs/
├── README.md               ← você está aqui
├── agent/                  ← Regras e referências para agentes de IA
├── technical/              ← Arquitetura e tecnologias do sistema
├── planning/               ← Roadmap, issues e planejamento
└── history/                ← Changelog e registro histórico
```

---

## 🤖 Para IAs (Leitura Obrigatória no Início de Sessão)

| Arquivo | Propósito |
|---|---|
| [`agent/GUIA.md`](agent/GUIA.md) | **PRINCIPAL.** Regras de comportamento, Clean Code, MDC, commits, pontos críticos. |
| [`agent/cheat_sheet.md`](agent/cheat_sheet.md) | Referência rápida: APIs dos serviços, classes CSS, estrutura de pastas. |
| [`agent/index_tecnico.md`](agent/index_tecnico.md) | Assinaturas de API das libs (Fireproof, Trystero) e gotchas técnicos. |
| [`agent/diretrizes_testes.md`](agent/diretrizes_testes.md) | Regras de ouro para testes: isolamento, mocking, Browser Subagent. |

---

## 🏗️ Técnico

| Arquivo | Propósito |
|---|---|
| [`technical/arquitetura.md`](technical/arquitetura.md) | Visão geral, filosofia P2P, estrutura de código e fluxo de dados. |
| [`technical/resumos_tecnicos.md`](technical/resumos_tecnicos.md) | Resumos aprofundados de Trystero, Fireproof e IndexedDB. |
| [`technical/fireproof_sync_api.md`](technical/fireproof_sync_api.md) | Pesquisa técnica sobre API de sync do Fireproof v0.13.1 com Supabase. |
| [`technical/p2p_security.md`](technical/p2p_security.md) | Mitigações de segurança implementadas e roadmap de segurança P2P. |

---

## 🗺️ Planejamento

| Arquivo | Propósito |
|---|---|
| [`planning/roadmap.md`](planning/roadmap.md) | Backlog Alpha: tarefas pendentes por prioridade, com referência às issues. |
| [`planning/SESSION_NEXT.md`](planning/SESSION_NEXT.md) | Handoff da última sessão: onde paramos e sugestão para próxima sessão. |
| [`planning/issues/`](planning/issues/) | Issues abertas por prioridade (`01_rapido`, `02_alta`, `03_media`, `04_baixa`). |

---

## 📋 Histórico

| Arquivo | Propósito |
|---|---|
| [`history/changelog.md`](history/changelog.md) | Registro de versões e mudanças (ordem cronológica decrescente). |

---

## ⚙️ Workflows (Agente)

Localizados em `.agent/workflows/`. Acionar com `/nome`:

| Workflow | Quando usar |
|---|---|
| `/session_init` | **Obrigatório** no início de cada sessão. |
| `/protocolo_interacao` | Regras de consentimento e autorização. |
| `/git_flow` | Regras rígidas de branching e merge. |
| `/testing_lifecycle` | Ciclo de vida de testes de novas features. |
| `/divergent_merge_resolution` | Quando branches divergiram drasticamente. |

---
*Última atualização: 2026-03-04*
