# 🐞 Bugs e Melhorias da Agenda Residência

- hover do kebab-menu só funciona adequadamente na página de certames
- "Seu perfil neste certame" poderia fazer parte do card de perfis, ficando logo abaixo dos perfis de candidatos
- Semelhante a "Seu perfil neste certame", o usuário poderia informar a qual vaga ele se candidatou. Essa informação é privada também. 
- Acho que está na hora de criar a página "minhas informações" - permite mudar o nome de exibição e o avatar. Além de importar e exportar as informações do indexedDB auxiliar. Nessa pagina a gente pode listar tudo o que sabemos sobre o usuário e que salvamos no indexedDB auxiliar de forma estruturada. A exportação e importação gera um JSON que pode ser baixado. 

## 🟢 Resolvidos
- **PWA (Progressive Web App) Nativo**: Convertemos todo o sistema para um instalável "offline-first" que faz o cache da application shell usando Manifest e Service Workers puros (sem dependência de frameworks).
- **Padronização Visual**: O visual do Kebab Menu foi padronizado em todas as tabelas (Instituições, Programas, Certames, Perfis e Etapas).
- **Glitch de Navegação**: Removida redundância no Router que causava colisões de carregamento de página.
- **Menu Kebab nos Perfis**: Lixeira substituída por menu de ações mais moderno e expansível, incluindo edição de perfil.
- **Sincronização de Perfis**: Implementado fallback via Torrent (após 90s sem pares) para garantir que propostas de perfil alcancem todos os usuários mesmo em condições de rede difíceis.
- **Perfil Obrigatório e Múltiplo**: Agora é obrigatório escolher a visibilidade (Todos ou específicos múltiplos) ao criar novas etapas no cronograma.
- **Entidade 'perfis' no Consenso**: Corrigido erro de "Entidade desconhecida" ao aprovar perfis.
- **Object Object nas Votações**: Corrigida a exibição de distribuição de vagas na página de governança.