# 11 - 🏥 Certames: Categorização de Vagas por Especialidade

**Labels:** `feature`, `ux`, `certames`

## Qual a motivação desta funcionalidade?
Atualmente a lista de vagas em um certame pode ser longa e confusa. Precisamos agrupar as vagas por categorias (Ex: Clínica Médica, Cirurgia, Pediatria) apenas se o dado original contiver essa informação.

## Requisitos Técnicos
1. **Agrupamento Dinâmico**: Lógica no frontend para agrupar array de vagas por `categoria`.
2. **UI de Acordeão**: Exibir categorias em seções expansíveis para economizar espaço vertical.
3. **Filtro de Especialidade**: Permitir filtrar a visão de detalhes pela categoria de interesse.

## Passos para Implementação
- [ ] Atualizar componente de visualização de detalhes do certame.
- [ ] Implementar `reduce` para agrupamento por categoria.
- [ ] Adicionar suporte a categorias no `CertamesDAO.js`.
