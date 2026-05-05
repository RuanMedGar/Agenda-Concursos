# 📋 Changelog - Agenda Residência

## [2026-05-04 23:00] - Versão Consolidada (P2P Immune & Unified Exams)

### 🛡️ P2P & Estabilidade (Sistema Imune)
- **Sistema Imune P2P**: Implementação de mecanismos de quarentena e arbitragem para dados conflitantes na rede.
- **Sincronismo Otimizado**: Refatoração do `FireproofService` para troca eficiente de deltas binários (CAR) via Trystero.
- **Modularização de Rede**: Divisão do `NetworkService` em submódulos específicos para melhor manutenção e isolamento de falhas.

### 🏛️ Arquitetura de Dados (Exames Unificados 1:N)
- **Vínculos Multilaterais**: Agora um processo seletivo (certame) pode pertencer a várias instituições simultaneamente.
- **Gestão Delegada**: Interface de detalhes da instituição agora permite vincular processos existentes em vez de apenas criar novos.
- **Consistência de PPI**: IDs estáveis para perfis de candidatos, garantindo integridade em sincronizações complexas.

### 📱 Experiência do Usuário (UX/UI)
- **Navegação por Gestos**: Implementado suporte a *swipe* horizontal para troca de abas na Agenda e Votações.
- **Scroll Inteligente**: Abas ativas são centralizadas automaticamente no topo da tela em dispositivos móveis.
- **Dark Mode Support**: Componentes de busca (SearchableSelect) agora utilizam cores dinâmicas e camadas de profundidade (z-index) corrigidas.

### 📅 Cronograma & Cronologia
- **Subetapas Flexíveis**: Possibilidade de redefinir a hierarquia (trocar o "pai") de uma etapa durante a edição.
- **Validação Bidirecional**: Proteção contra inconsistências de datas; o período do pai deve obrigatoriamente conter todos os seus filhos.
- **Unificação de Perfis**: Tratamento resiliente do perfil "Comum a todos" (GERAL), eliminando duplicidades acidentais.

### ⚖️ Governança & Votações
- **Ajuste de Quórum**: Aumento do quórum mínimo para 5 votos, visando maior legitimidade nas decisões da rede.
- **Indicadores de Progresso**: Nova barra de progresso com indicador de nível de quórum nas propostas de mudança.
