# 12 - 🎨 UX/UI: Implementar Skeleton Loaders e Estados Vazios (Padrão Local-First)

**Labels:** `ux`, `frontend`, `local-first`, `p2p`

## Qual a motivação desta funcionalidade?
Em uma arquitetura **Local-First** com IndexedDB (Fireproof) e P2P (Trystero), o carregamento de dados costuma ser quase instantâneo. No entanto, em dois cenários críticos, a interface ainda apresenta fricção:
1.  **Sincronização Inicial (Novo Usuário)**: Quando o banco está sendo populado via rede P2P pela primeira vez, a tela pode parecer travada ou vazia.
2.  **Sincronização Ativa (Novos Objetos)**: A interface "pisca" quando novos objetos chegam via rede (Trystero), indicando re-renders bruscos. Skeletons podem servir como placeholders para itens em processamento.
3.  **Transição de Página (CLS)**: Mesmo com dados rápidos, o tempo de montagem do DOM pode causar "saltos" visuais indesejáveis.

O objetivo é substituir o "espaço vazio" por uma estrutura fantasma leve (*Skeleton*) que se transforma em um Estado Vazio rico (*Empty State*) se não houver registros.

## Plano de Implementação

### 1. Sistema de Animação Soft
- Criar a classe utilitária `.skeleton-pulse` em `css/base/animations.css`.
- Utilizar os tokens de cor `--slate-100` e `--slate-200` para garantir harmonia com o restante do sistema médico.
- A animação deve ser sutil (`opacity: 0.5` a `1`).

### 2. Skeletons como "Layout Shell"
Identificar e refatorar as visualizações principais para renderizar uma "shell" leve antes do carregamento final:
- **Tabelas (Desktop)**: Renderizar 5 linhas de placeholders cinzas.
- **Grids/Cards (Mobile)**: Simular a silhueta dos cards já refatorados.
- **Detalhes/Modais**: Placeholder para títulos e parágrafos.

### 3. Estados Vazios (Empty States)
Se o carregamento completar e o resultado for zero registros, exibir um componente UI informativo:
- **Ilustração Simples** (usando ícones Phospor grandes com opacidade reduzida).
- **Chamada de Ação (CTA)**: "Nenhum certame encontrado. Clique no '+' para adicionar o primeiro." (Aumenta o engajamento de novos usuários).

### 4. Lógica de "Grace Period" (Opcional)
Para evitar o "flicker" de skeletons que aparecem e somem em menos de 100ms:
- Só exibir o skeleton se a operação assíncrona do banco levar mais de **150ms** (utilizando `Promise.race`).

## Critérios de Aceite
- [ ] Listagem de Instituições e Certames possui transição suave via Skeleton.
- [ ] Usuários novos sem nenhum dado veem um Estado Vazio informativo com CTA Claro.
- [ ] Zero "pulos" visuais (CLS) durante o carregamento inicial da página.

## Riscos
- Introduzir complexidade desnecessária se o custo de renderizar o skeleton for maior que a renderização direta. A implementação deve ser extremamente leve e em puro HTML/CSS.
