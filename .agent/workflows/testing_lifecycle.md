---
description: Ciclo de vida de testes para novas funcionalidades
---

Este workflow define como os testes devem ser gerenciados durante o desenvolvimento de novas funcionalidades, garantindo isolamento durante a criação e limpeza após a consolidação.

### 1. Criação de Testes
Sempre que uma nova funcionalidade ou correção exigir validação automatizada ou manuais específicos:
- Crie uma pasta `tests/` na raiz do projeto (se não existir).
- Coloque TODOS os arquivos relacionados a esses testes (scripts, mocks, arquivos HTML de teste) dentro desta pasta.
- **NUNCA** misture arquivos de teste com arquivos de produção nas pastas `js/` ou `css/`.

### 2. Modelos de Teste Recomendados (Stack de Validação)
Para garantir a integridade entre dispositivos e redes, utilize os seguintes modelos:
- **Playwright (Python/JS)**: Principal ferramenta para testes de **Sincronia e P2P**. Utilize para simular múltiplos agentes (Supernodes e Light Nodes), latência de rede, e estados de bateria/visibilidade (Fase 1 a 6).
- **Vitest/Jest**: Para testes unitários de lógica pura de banco de dados (CRDTs) e utilitários.
- **Manual Debug**: Quando envolver QR Codes, Bluetooth ou hardware mobile específico não emulável.

### 3. Desenvolvimento e Validação
- Utilize os arquivos em `tests/` para garantir que a funcionalidade cumpre os requisitos.
- Mantenha esses arquivos versionados na branch de feature atual.

### 3. Finalização e Merge (Limpeza)
Assim que a funcionalidade for considerada finalizada e o merge para a branch `main` for aprovado:
// turbo
- Remova todos os arquivos da pasta `tests/`.
// turbo
- Remova a pasta `tests/` do sistema de arquivos (ou mantenha-a ocultada/excluída do bundle final).
- Somente após essa limpeza, realize o commit final de consolidação ou o merge na `main`.

---
*Nota: Este processo garante que o ambiente de produção permaneça limpo e focado apenas no core da aplicação.*
