# Tarefa Atual: Refinamentos Visuais e Interface (UX)

**ID da Tarefa**: `task-visual-refinements`  
* **Status**: 🚧 EM CURSO (Planejamento)  
**Prioridade**: 🔵 MÉDIA (User Experience)

## 📝 Descrição
Aperfeiçoar a interface do usuário (UI) e a experiência de navegação (UX) através da padronização de componentes de busca, limpeza de modais técnicos e correção de layouts no desktop.

## 🛠️ Requisitos
1.  **Modal de Conexão**: Limitar a lista de "Últimos Usuários Vistos" a apenas os 3 registros mais recentes para evitar poluição visual.
2.  **Sistema de Filtros Universal**:
    *   Replicar o div de filtros da `CertamesPage` para as páginas de `Instituições` e `Programas`.
    *   Tornar o container de filtros **minimizável/recolhível**.
    *   Substituir o termo "Banca" por "Instituição" globalmente nos filtros.
    *   Mudar filtro de Ano: Texto vazio/Calendário em vez de dropdown; Semestre segue como dropdown.
    *   Filtro de Status: Usar o ícone de **estrela** (seguidos) para filtrar o status do certame, inspirado na página de etapas.
    *   Corrigir placeholders: "Instituição não encontrada" ao buscar instituições.
3.  **Página de Importação em Lote**: Adaptar layout para Desktop para eliminar o scroll horizontal indesejado.
4.  **Votação Granular (Batch)**: Ajustar escala dos toggles (os sub-itens devem ser menores que o item principal da votação).

## 📂 Arquivos Envolvidos
- `js/components/features/ConnectionModal.js`: Limite de usuários recentes.
- `js/pages/CertamesPage.js`, `js/pages/InstituicoesPage.js`, `js/pages/ProgramasPage.js`: Unificação de filtros.
- `js/pages/BatchImportPage.js`: Ajuste de scroll horizontal no desktop.
- `js/components/features/BatchVotingUI.js` (ou similar): Tamanho dos toggles.

## ✅ Checkpoint de Progresso
- [x] Criação da branch `feat/visual-refinements`.
- [ ] Atualização da documentação e validação com o usuário.
- [ ] Refinamento do ConnectionModal (Limit=3).
- [ ] Implementação de Filtros Minimizáveis e Terminologia (Instituição).
- [ ] Atualização dos filtros de Ano (Calendar) e Status (Estrela).
- [ ] Fix de responsividade no desktop (BatchImport).
- [ ] Ajuste de escala dos toggles granulares.

## 📌 Critério de Aceite
- O modal de conexão exibe no máximo 3 usuários recentes.
- Filtros em todas as páginas seguem o mesmo design e podem ser escondidos.
- Terminologia "Instituição" é usada consistentemente.
- Não há scroll horizontal na página de importação em telas grandes.
- Toggles de votação granular têm tamanhos hierárquicos consistentes.
