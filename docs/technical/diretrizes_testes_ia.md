# 🤖 Diretrizes de Testes para IA (AI Testing Guidelines)

Este documento estabelece as **regras de ouro** para agentes de Inteligência Artificial que forem executar testes, simulações ou validações no projeto Agenda Residência.

---

## 1. Regra de Ouro: Não Polua o Ambiente Real
O Agenda Residência utiliza o navegador do usuário (IndexedDB e `localStorage`) como seu principal banco de dados local. Ao realizar testes, a IA **NUNCA** deve injetar milhares de registros de teste diretamente no banco de dados (`FireproofService` ou DAOs) apenas para validar comportamentos de interface (UI).

### O que fazer em vez disso (Testes Visuais):
- **Mocking em Memória:** Para testar scroll, paginação ou renderização de tabelas grandes, gere dados diretamente no array de estado do componente (ex: injetando no array `this.instituicoes` no momento do render), descartando os dados ao recarregar a página.
- **Botões de Simulação na UI:** Crie botões visíveis apenas em ambiente de desenvolvimento (ou mockados temporariamente) que populem a view sem tocar nos métodos de criação do banco (`.criar()`, `.put()`).

## 2. Isolamento Total em Testes Funcionais P2P
Testes que envolvem clonagem de estados persistentes (como a Sincronização Multi-dispositivo) podem gerar falsos positivos se rodarem no ambiente que já possui os dados.

### Padrão de Isolamento (Storage Shimming):
- **Evite o DB Real:** Se testar importação/exportação, não grave no `localStorage` ou IndexedDB originais durante o teste automatizado.
- **Use Shims/Mocks:** Crie instâncias virtuais (ex: um `Map` JavaScript que simula o `localStorage`) e direcione a função de importação para aplicar os dados nesse ambiente volátil. Se o ambiente volátil for perfeitamente reconstruído, o teste passou.

## 3. Limitações de Ambiente (Node vs Browser)
O Agenda Residência é um projeto **Browser-First**. Dependências cruciais como `Fireproof`, `Trystero`, `IndexedDB` e `localStorage` assumem a existência do objeto `window`.

- **NÃO crie scripts CLI (`.js` para rodar via `node`)** para testar lógicas de banco de dados nativas do app. Eles inevitavelmente falharão pela falta do ecossistema do navegador.
- **Crie Testes HTML (`.html`)**: Em vez de scripts de terminal, crie pequenos arquivos `.html` dedicados ao teste (ex: `test_sync_browser.html`), os quais podem ser abertos via Browser Subagent.

## 4. O Uso do Browser Subagent
Sempre que precisar atestar o funcionamento de fluxos de UI, interações de DOM, ou o comportamento do P2P, utilize o Browser Subagent para visitar a porta do Live Server (ex: `http://127.0.0.1:5500`).
Ao desenhar a task para o subagent:
- Dê instruções claras de qual elemento clicar.
- Peça que tire _screenshots_ explícitas da situação de sucesso ou falha.
- Extraia os logs explícitos da tela, se os houver.

---

> _"Em testes de interface, às vezes você só precisa simular a interface." - O Usuário original._

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](arquitetura.md) | [🧪 Diretrizes de Teste](diretrizes_testes_ia.md)
