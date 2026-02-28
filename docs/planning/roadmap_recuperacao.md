# 📋 Roadmap de Recuperação e Evolução P2P

Este documento detalha o plano passo a passo para reintegrar as funcionalidades avançadas da branch `fix/ui-polish-collection` (evoluída logicamente) na nossa base visual estável (`main`).

---

## ✅ ETAPA 1: Sincronização de Documentação (Concluída)
- [x] Recuperar as 7 issues ausentes (IDs 01-15, 30-37).
- [x] Unificar o set de 42 issues documentadas em `docs/planning/issues/`.
- [x] Organizar Workflows em `docs/Aditional workflows/`.
- [x] Restaurar `docs/tarefa atual.md`.

---

## 🛠️ ETAPA 2: Arquitetura Modular de Serviços (Próxima)
*Objetivo: Separar regras de negócio do acesso a dados para facilitar manutenção.*

- [ ] **Criar Estrutura**: Criar diretório `js/db/services/`.
- [ ] **Migração de Serviços** (Commit base: `d8e0e1c`): Mover os seguintes arquivos para a nova pasta:
    - `FireproofService.js` (Core de Persistência)
    - `IdentityService.js` (Gerenciador de Identidade/Criptografia)
    - `NetworkService.js` (Trystero/P2P)
    - `StorageService.js` (LocalStorage/Cache)
    - `VotacaoService.js` (Regras de Votação/Prioridade)
- [ ] **Refatoração de Imports**: Atualizar globalmente as referências nos componentes e páginas.
- [ ] **Linkagem de DAOs**: Garantir que os arquivos em `js/db/daos/` consumam os serviços da nova localização.

---

## 📲 ETAPA 3: Recuperação da Sincronização via QR Code
*Objetivo: Reinstaurar o fluxo de troca de dados manual entre dispositivos.*

- [ ] **HTML do Modal** (Commit: `ff0db2b`): Trazer de volta a estrutura do Modal de Sincronia no `index.html`.
- [ ] **Lógica de Main.js** (Commit: `d8e0e1c`): Reintegrar o método `setupSyncUI()` e as dependências de geração/leitura de QR.
- [ ] **Alternância Dinâmica** (Commits: `6f52c6d`, `9e3a004`): Implementar o `switch` visual entre "Meu QR" e "Leitor de Câmera".

---

## 🔒 ETAPA 4: Utilitários e Segurança
*Objetivo: Nivelar segurança da rede e do código.*

- [ ] **UI Obfuscator** (Commit: `d8e0e1c`): Recuperar `js/utils/ui-obfuscator.js` para proteção de dados sensíveis na UI.
- [ ] **Integridade Service**: Atualizar lógica de validação de dados colididos no P2P.

---

## 🏗️ ETAPA 5: Harmonização de Páginas (Merge Cirúrgico)
*Objetivo: Trazer correções de filtragem e performance sem quebrar o CSS premium.*

- [ ] **CertamesPage.js**: Trazer lógicas de busca otimizada (Bulk Fetch - Commit: `1714b18`).
- [ ] **AboutPage.js**: Restaurar exibição de versão dinâmica e link para o Changelog (Commit: `e0c7815`).
- [ ] **ProgramasPage.js**: Melhorar validação de pré-requisitos circulares.

---

## 👤 ETAPA 6: Recuperação da Identidade e Perfil Estendido
*Objetivo: Reativar as funções de avatar, estatísticas locais e identidade criptográfica.*

- [ ] **Identidade Criptográfica** (Commit: `d8e0e1c`): Recuperar o `IdentityService.js` que gera chaves reais para o P2P.
- [ ] **Avatar e Stats** (Commits: `ff0db2b`, `6f52c6d`): Reativar no `PerfilPage.js` a exibição de fotos e contadores de itens seguidos/concluídos.
- [ ] **Migração de Dados**: Garantir que o `usuarioId` antigo seja corretamente migrado para o novo par de chaves/displayName.

---

## 🚀 ETAPA 7: Consolidação e PWA Final
- [ ] **Auditoria de Cache**: Validar `sw.js` (v6) após a mudança de diretórios dos serviços.
- [ ] **Push Final**: Consolidar tudo na `main` e marcar como Versão 1.5 estável.

---
**Branch de Trabalho:** `feat/recover-missing-features` (Sub-branch: `recover-docs-workflows` - Concluída)
