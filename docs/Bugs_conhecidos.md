# 🐞 Bugs Conhecidos

Este documento registra falhas identificadas no sistema e o status de sua resolução.

---

### [Em Aberto]
> (Nenhum bug em aberto identificado no momento)

### [Resolvidos]
- **Otimização de Performance:** Resolvida lentidão/travamento ao filtrar certames através de pré-carregamento de dados (Bulk Fetch) em memória e lock de renderização. (Corrigido em 2026-02-23)
- **Busca de Instituições:** Melhorada a busca de instituições no cadastro de Certames, integrando Nome e Sigla no autocompletar e na lógica de vinculação. (Corrigido em 2026-02-23)
- **Link do Edital:** Campo renomeado e tornado obrigatório na criação de novos certames. (Corrigido em 2026-02-23)
- **Link do Certame:** Adicionado campo para link da banca/página oficial do processo seletivo. (Adicionado em 2026-02-23)
- Refinamento da visualização de propostas de votação (tabelas, ocultar campos técnicos, indicador (vazio)). (Resolvido em 2026-02-23)
- ~~Contador de peers no ícone flutuante.~~ (Adicionado em 2026-02-23)
- ~~Perda de foco nos filtros após digitar uma letra.~~ (Corrigido em 2026-02-23)
- ~~Lista de pares integrada no modal de status de rede.~~ (Refatorado em 2026-02-23)
- ~~Página "Sobre" e Regras de Governança.~~ (Criada em 2026-02-23)
- ~~Filtro de busca na página de Instituições.~~ (Adicionado em 2026-02-23)
- ~~UI Minimalista: Logs e Status movidos para botão flutuante.~~ (Refatorado em 2026-02-23)
- ~~Autocompletar na seleção de Instituição em Certames.~~ (Implementado em 2026-02-23)
- ~~As instituições são exibidas na página de instituições ainda usando cards.~~ (Convertido para tabela em 2026-02-23)
- ~~O máximo de caracteres na justificativa deve ser 140.~~ (Limitado em 2026-02-23)
- ~~Padronização de labels: indicação (opcional) vs asterisco.~~ (Padronizado apenas com * para obrigatórios em 2026-02-23)
- ~~Página de programas exibindo abas e cards ao invés de sessões e tabelas.~~ (Corrigido em 2026-02-23)
- ~~Perda de ID na edição de etapas e outros objetos.~~ (Corrigido em 2026-02-23)
- ~~Filtro de pesquisa disparando com menos de 3 letras.~~ (Corrigido em 2026-02-23)