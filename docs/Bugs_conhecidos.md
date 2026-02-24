# 🐞 Bugs e Melhorias da Agenda Residência

- quero que o texto sobre o autor venha antes mesmo de sobre o projeto. Quero que o texto fale sobre a dualidade de ser médico e desenvolvedor, e como isso trouxe dificuldade em um primeiro momento, mas que agora eu entendo como uma habilidade única minha. O texto deve ser conciso e bem-humorado
- Meu nome é Ruan Garcia de Medeiros e sou médico formado pela UFRN, ainda sem residencia. Este ano fiz várias provas de residencia e minha principal dificuldade foi me organizar para estudar e acompanhar os editais. Essa é a motivação do projeto
- quero que fale que o projeto faz parte de uma visão maior, que eu chamo de MedCollab, uma tentativa de priorizar a colaboração e o conhecimento compartilhado entre médicos e estudantes de medicina, mesmo em um cenário competitivo.
- medcollab@proton.me é um email que eu criei para centralizar os emails de todos os projetos que eu venho desenvolvendo, e que eu pretendo desenvolver no futuro. 
- Acho importante termos um ícone de compartilhamento da agenda residencia para outras pessoas também.

## 🟢 Resolvidos
- **PWA (Progressive Web App) Nativo**: Convertemos todo o sistema para um instalável "offline-first" que faz o cache da application shell usando Manifest e Service Workers puros (sem dependência de frameworks).
- **Padronização Visual**: O visual do Kebab Menu foi padronizado em todas as tabelas (Instituições, Programas, Certames, Perfis e Etapas).
- **Glitch de Navegação**: Removida redundância no Router que causava colisões de carregamento de página.
- **Menu Kebab nos Perfis**: Lixeira substituída por menu de ações mais moderno e expansível, incluindo edição de perfil.
- **Sincronização de Perfis**: Implementado fallback via Torrent (após 90s sem pares) para garantir que propostas de perfil alcancem todos os usuários mesmo em condições de rede difíceis.
- **Perfil Obrigatório e Múltiplo**: Agora é obrigatório escolher a visibilidade (Todos ou específicos múltiplos) ao criar novas etapas no cronograma.
- **Entidade 'perfis' no Consenso**: Corrigido erro de "Entidade desconhecida" ao aprovar perfis.
- **Object Object nas Votações**: Corrigida a exibição de distribuição de vagas na página de governança.