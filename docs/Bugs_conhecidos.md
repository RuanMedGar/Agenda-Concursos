# 🐞 Bugs e Melhorias da Agenda Residência

## 🟢 Resolvidos
- **Votações**: Ordenação agora mostra primeiro o que você segue e os que expiram mais rápido.
- **Deleção em Cascata**: Ao excluir certame ou etapa pai, a árvore inteira de etapas filhas agora segue o destino.
- **Governança Preditiva (Limpeza Autônoma)**: Votações expiram/rejeitadas após 7 dias, enquanto as históricas aprovadas ficam por 3 meses.
- **Identificação do Usuário**: Nome agora é separado em Nome e Sobrenome e, se não houver foto, um avatar com um emoji de animal/vegetal é gerado.
- **Menu do Menu**: Adicionado ícone de compartilhamento de app na barra lateral perto do "Sobre".
- **PWA (Progressive Web App) Nativo**: Convertemos todo o sistema para um instalável "offline-first" que faz o cache da application shell usando Manifest e Service Workers puros (sem dependência de frameworks).
- **Padronização Visual**: O visual do Kebab Menu foi padronizado em todas as tabelas (Instituições, Programas, Certames, Perfis e Etapas).
- **Glitch de Navegação**: Removida redundância no Router que causava colisões de carregamento de página.
- **Menu Kebab nos Perfis**: Lixeira substituída por menu de ações mais moderno e expansível, incluindo edição de perfil.
- **Sincronização de Perfis**: Implementado fallback via Torrent (após 90s sem pares) para garantir que propostas de perfil alcancem todos os usuários mesmo em condições de rede difíceis.
- **Perfil Obrigatório e Múltiplo**: Agora é obrigatório escolher a visibilidade (Todos ou específicos múltiplos) ao criar novas etapas no cronograma.
- **Entidade 'perfis' no Consenso**: Corrigido erro de "Entidade desconhecida" ao aprovar perfis.
- **Object Object nas Votações**: Corrigida a exibição de distribuição de vagas na página de governança.