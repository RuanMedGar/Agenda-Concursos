---
description: Ciclo de vida de testes para novas funcionalidades
---

Este workflow define como os testes devem ser gerenciados durante o desenvolvimento de novas funcionalidades, garantindo isolamento durante a criação e limpeza após a consolidação.

### 1. Criação de Testes
Sempre que uma nova funcionalidade ou correção exigir validação automatizada ou manuais específicos:
- Crie uma pasta `tests/` na raiz do projeto (se não existir).
- Coloque TODOS os arquivos relacionados a esses testes (scripts, mocks, arquivos HTML de teste) dentro desta pasta.
- **NUNCA** misture arquivos de teste com arquivos de produção nas pastas `js/` ou `css/`.

### 2. Desenvolvimento e Validação
- Utilize os arquivos em `tests/` para garantir que a funcionalidade cumpre os requisitos.
- Mantenha esses arquivos versionados na branch de feature atual.

### 3. Finalização e Merge (Limpeza)
Assim que a funcionalidade for considerada finalizada e o merge para a branch `main` for aprovado:
// turbo
- Remova todos os arquivos da pasta `tests/`.
// turbo
- Remova a pasta `tests/` do sistema de arquivos.
- Somente após essa limpeza, realize o commit final de consolidação ou o merge na `main`.

---
*Nota: Este processo garante que o ambiente de produção permaneça limpo e focado apenas no core da aplicação.*
