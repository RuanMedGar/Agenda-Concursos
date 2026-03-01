# 02 - 📝 Limpeza: Remover Simulação de Scroll

**Labels:** `cleanup`, `ui`

## Descrição do Problema
A interface possui trechos de código ou comportamentos que tentam "simular" um scroll customizado ou forçar scroll em containers de forma não-nativa que está gerando instabilidade visual ou comportamento inesperado em alguns navegadores.

## Requisitos
1. Localizar referências a "simular scroll" ou bibliotecas de scroll customizado (caso existam).
2. Retornar ao comportamento de scroll nativo do navegador (`overflow-y: auto`) com estilização via CSS pura.

## Arquivos Afetados
- `style.css`
- `js/main.js`
