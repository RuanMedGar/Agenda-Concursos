# 17 - 🔧 Feature: Versão real e Changelog linkado na página Sobre

**Labels:** `enhancement`, `ux`, `docs`

## Problema Atual
Em `js/pages/AboutPage.js` (linha 137), a versão está hardcoded como:
```
Versão 1.1.0 (PWA Release)
```

Dois problemas:
1. O número de versão **não reflete o esquema real** adotado no projeto.
   O `docs/history/changelog.md` usa marcações por data (`[2026-02-25 14:10]`),
   não semver. A versão hardcoded é fictícia e vai ficar desatualizada.
2. A versão **não tem link** para o changelog — o usuário não consegue
   ver o histórico do que mudou.

## Solução Proposta
### Esquema de versão
Adotar um esquema baseado em **data de release + número sequencial de minor**
mais adequado ao ritmo do projeto:

```
v{ANO}.{MES}.{PATCH}
Exemplo: v2026.02.5 (5ª atualização de fevereiro de 2026)
```

Ou, mais simples e já consistente com o changelog atual:
```
v{YYYYMMDD}
Exemplo: v20260226
```

A decisão do esquema deve ser registrada no `docs/process/milestones.md`.

### Implementação
- Em `AboutPage.js`, substituir o texto hardcoded por um link clicável:
  ```html
  <a href="https://github.com/RuanMedGar/Agenda-Residencia/blob/main/docs/history/changelog.md"
     target="_blank" rel="noopener">
    v20260226
  </a>
  ```
- Criar uma constante de versão centralizada em `js/version.js` (ou similar),
  para que a versão seja atualizada em um único lugar a cada push na `main`.
- **Processo:** A cada merge na `main`, adicionar uma entrada no
  `docs/history/changelog.md` com resumo das mudanças e atualizar a versão.

### Automação futura (opcional)
Usar um GitHub Action que gere a entrada do changelog automaticamente a partir
dos commits do PR mergeado.

## Notas
- O changelog atual em `docs/history/changelog.md` cobre o histórico desde 2026-02-22.
- A versão exibida deve estar linkada para o arquivo no GitHub (link absoluto),
  já que o app é uma PWA e o doc fica no repositório.
- Avaliar se o link deve apontar para a versão `main` (sempre atual) ou
  para um release tag específico.
