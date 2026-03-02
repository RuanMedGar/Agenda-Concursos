# 33 - 🎨 UX/UI: Implementar Skeleton Loaders globais (Substitutos para Loading Spinners)

**Labels:** `ux`, `frontend`, `enhancement`

## Qual a motivação desta funcionalidade?
No desenvolvimento do modal Multi-Dispositivo (P2P), introduzimos um **Skeleton Loader** para o contêiner da Câmera (QR Code Scanner).
Essa abordagem provou ser excelente para prevenir quebras brutais na interface (**Cumulative Layout Shift - CLS**) — ou seja, os elementos pulando na tela enquanto um componente assíncrono carrega.

Atualmente, na nossa listagem de Instituições, Certames, Programas e Votações, ainda não temos uma tratativa moderna de *Skeleton Screen* durante os poucos milissegundos que o banco de dados IndexedDB/Fireproof leva para processar e renderizar as Listas. O aplicativo pode se comportar de maneira abrupta ao trocar de tela.

## Requisitos e Proposta de Implementação
1. **Auditoria Visual**: Identificar todos os locais da aplicação principal (Tabelas, Cards em telas Mobile) e modais em que hoje a tela é montada com um "espaço vazio" ou dá "pulinhos" durante a transição de rota.
2. **Definir um Padrão CSS**: 
   - Criar uma classe utilitária global (ex: `.skeleton-pulse`) em `index.css` utilizando animações suaves de `opacity`.
3. **Refatorar as Rotas da App**:
   - Injetar no fluxo do `Router.js` ou nas *Pages* (`ProgramasPage`, `CertamesPage`) uma injeção de `HTML` estático (falso) que simule as linhas das tabelas em um tom cinza acinzentado, antes do Service principal (*FireproofDAO*) terminar o carregamento e retornar o `.render()`.
4. **Resolução em Dispositivos Móveis**:
   - Como nossa Issue `#29` vai refatorar as tabelas para Cards no Mobile, o Skeleton Loader deve primeiro simular o Card Mobile nesses cenários.

## Critérios de Aceite
- [ ] Listagem de Instituições carrega com Skeleton de Tabela no desktop e Skeleton Card no Mobile.
- [ ] Troca de páginas / Rotas não possui mais esticões repentinos na UI visual perceptível para os usuários (Zero CLS).
