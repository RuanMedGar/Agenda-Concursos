# 🌿 Mapa Detalhado de Branches (Auditado)
*Sincronizado: 2026-03-21 15:00:00Z*

Este documento fornece um inventário exaustivo de todas as branches presentes no repositório, classificadas por finalidade e estado de atividade.

---

## 🏆 1. Branches de Produção e Ciclo de Vida
Branches que representam os estados de lançamento e estabilidade global.
- **`main`**: SSOT (Single Source of Truth) do código. Versão atual com Trystero v0.22, Fireproof v0.24, Unicidade de Instância e Filtros Universais.
- **`main-v2-legacy`**: Snapshot estável prévio às grandes fusões de Março/2026. Backup de segurança para rollback.
- **`previous-fire-trys`**: Estado da aplicação antes da adoção do adaptador unificado de transporte.

---

## 🏗️ 2. Core: P2P, Sharding e Infraestrutura
Foco na evolução do motor de rede e persistência.
- **`feat/p2p-sharding-v3-clean`**: Implementação atual e limpa do Sharding V3 (Bypass Signaling).
- **`feat/p2p-sharding-onda1`**: Primeira fase experimental de fragmentação de rede.
- **`feat/p2p-sharding-v2`**: Segunda iteração do sharding, focada em métricas de densidade.
- **`feat/fireproof-supabase-resilience`**: Lógica de backup em nuvem para nós isolados da malha P2P.
- **`feature/fireproof-sync-v0.24`**: Migração técnica para a versão nativa do motor Fireproof.
- **`feature/fireproof-trystero-transport`**: Desenvolvimento do conector de dados entre persistência e rede.
- **`fix/cloud-fallback`**: Ajustes finos na transição automática entre modo P2P e modo Cloud.
- **`fix/p2p-multi-channel-sync`**: Correção de sincronização concorrente em múltiplos canais Trystero.

---

## 🦾 3. Features e Inteligência de Dados
Funcionalidades de front-end, IA e novos fluxos de usuário.
- **`feature/batch-ia-parser`**: Implementação inicial do importador de editais via IA.
- **`feature/IA-batch-v2`**: Evolução do parser para suportar cronogramas complexos e perfis de vaga.
- **`feat/redesign-minha-agenda`**: Reestruturação visual e funcional da página de agenda pessoal.
- **`feat/user-education-system`**: Protótipo de guias interativos e onboarding (Pausado).
- **`feat/node-types-and-emojis`**: Personalização de avatares e identificação visual de nós na rede.
- **`feat/visual-refinements`**: (Mergeada) Pacote de melhorias UX/UI e filtros integrados.
- **`feat/unicidade-instancia`**: (Mergeada) Implementação do bloqueio de múltiplas abas via Web Locks.

---

## 🛡️ 4. Segurança, Validação e Regras de Negócio
Branches focadas na integridade da malha e prevenção de abusos.
- **`feature/malicious-mitigation`**: Implementação de limites de payload e regras contra flood P2P.
- **`fix/bloqueio-conclusao-antecipada`**: Proteção contra encerramento de votações sem quórum real.
- **`fix/certame-collision-on-edit`**: Regras de validação para evitar duplicidade de certames durante edições simultâneas.
- **`fix/certame-institution-validation`**: Verificação de integridade entre Instituição e Certame.
- **`fix/trystero-action-limit`**: Controle de taxa (Rate Limit) para ações enviadas à rede.

---

## 🧹 5. Refatoração e Manutenção (Housekeeping)
Melhorias puramente arquiteturais.
- **`refactor/utils-and-main-cleanup`**: Extração de lógica do `main.js` para utilitários modulares.
- **`refactor/architecture-cleanup`**: Organização do diretório de componentes e hooks.
- **`ui-fixes`**: Correções rápidas de layout, padding e responsividade mobile.

---

## 🧪 6. POCs e Experimentos (Sandboxes)
Ambientes de teste para novas tecnologias.
- **`poc/fireproof-trystero-adapter`**: Validação técnica do padrão Adapter para Trystero.
- **`merge-resolution-trial`**: Sandbox para testar estratégias de merge em branches muito divergentes.

---

## 📦 7. Arquivo Histórico (Snapshots do Passado)
Branches preservadas por valor histórico ou consulta de código legado.
- **`archive/before-modular-trystero`**: Última versão baseada no Trystero v0.20 tradicional.
- **`archive/before-native-fireproof`**: Código antes da simplificação para fireproof-core v0.24.
- **`archive/manual-backup-json`**: Backup legado do sistema de perfis em JSON.
- **`archive/testing-p2p`**: Resultados de testes de autorização e pareamento.
- **`archive/procedimento-logo`**: Rotina de geração de ativos visuais.
- **`archive/implemented-issues`**: Registro histórico de issues de 2024-2025.

---

## ⛈️ 8. Recuperação de Desastres (Debug)
Branches deixadas abertas para auditoria de erros críticos do passado.
- **`corrompida`**: Snapshot de um estado de banco de dados inconsistente para análise de bug.
- **`main-broken`**: Estado pós-fusão mal sucedida de Março/2026.

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](../technical/arquitetura.md) | [🔥 Fireproof](../technical/fireproof.md) | [🧲 Trystero](../technical/trystero.md) | [🤖 Guia da IA](../process/GUIA_IA.md)
