# Plano de Testes — Refinamentos Visuais e Interface (UX)

Este documento detalha os testes necessários para validar os ajustes de UI e as melhorias de usabilidade.

---

## 🧪 Bloco 1: Modal de Conexão (Estado da Rede)
1.  **Teste 1.1 (Limite de Peers)**: Simular a entrada de 5 usuários diferentes na rede. Verificar se a lista de "Últimos Usuários Vistos" no modal exibe **apenas os 3 mais recentes**.
2.  **Teste 1.2 (Persistência)**: Recarregar a página e confirmar se o limite de 3 usuários se mantém após a nova carga de dados.

## 🧪 Bloco 2: Sistema de Filtros e Busca
1.  **Teste 2.1 (Minimização)**: Clicar no botão de expansão/recolhimento dos filtros em `Certames`. Validar se o container esconde os campos suavemente.
2.  **Teste 2.2 (Replicação)**: Navegar para as páginas de `Instituições` e `Programas`. Confirmar se o design do filtro é **idêntico** ao da `CertamesPage`.
3.  **Teste 2.3 (Mensagens e Placeholders)**: 
    - Pesquisar uma instituição inexistente: Validar se aparece "Nenhuma instituição encontrada" (e não "especialidade").
    - Verificar se o termo "Instituição" é usado em todos os labels (substituindo "Banca").
4.  **Teste 2.4 (Filtro de Ano)**: Digitar um ano manualmente (ex: 2024) no campo e validar a filtragem. Confirmar que não é mais um dropdown fixo.
5.  **Teste 2.5 (Filtro de Status/Estrela)**: Clicar na estrela de filtro e garantir que a lista exibe apenas os certames "Seguidos" (Bookmarked).

## 🧪 Bloco 3: Responsividade e Hierarquia
1.  **Teste 3.1 (Desktop Batch Import)**: Abrir a página de importação em lote em uma tela de 1920px (Desktop). Certificar-se de que **não há scroll horizontal** na base da página e o conteúdo se ajusta à largura.
2.  **Teste 3.2 (Escala de Toggles)**: Abrir uma votação em lote com sub-itens (ex: Vários programas de uma instituição).
    - Validar visualmente se o toggle do programa (sub-item) é **menor** que o toggle da instituição (item principal).
    - Verificar se a indentação dos sub-itens ajuda na leitura da hierarquia.

---

## 🛠️ Ferramentas
- **Console do Navegador**: Verificação de renderização e erros de JS.
- **Chrome DevTools (Device Mode)**: Simulação de Desktop vs Mobile para testes de scroll.
- **Sessão Local**: Validação de persistência de filtros e estados de colapso.
