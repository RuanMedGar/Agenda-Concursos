# 🐞 Bugs e Melhorias da Agenda Residência

## 🟢 Resolvidos
- **Votações**: Ordenação agora mostra primeiro o que você segue e os que expiram mais rápido.
- **Votações**: Mais visibilidade na Justificativa/Motivo de votações. Informações redundantes de Entidade omitidas do card, sendo apresentadas de forma mais clara no título.
- **Votações**: Identificação do perfil inserida na lista de entidades.
- **Guia da IA**: Diretriz adicionada para priorizar reaproveitamento de código em futuras implementações.
- **Deleção em Cascata**: Ao excluir certame ou etapa pai, a árvore inteira de etapas filhas agora segue o destino.
- **Governança Preditiva (Limpeza Autônoma)**: Votações expiram/rejeitadas após 7 dias, enquanto as históricas aprovadas ficam por 3 meses.
- **Identificação do Usuário**: Nome agora é separado em Nome e Sobrenome e, se não houver foto, um avatar com um emoji de animal/vegetal é gerado.
- **PWA (Progressive Web App) Nativo**: Convertemos todo o sistema para um instalável "offline-first" que faz o cache da application shell usando Manifest e Service Workers puros (sem dependência de frameworks).
- **Padronização Visual**: O visual do Kebab Menu foi padronizado em todas as tabelas (Instituições, Programas, Certames, Perfis e Etapas).
- **Sincronização de Perfis**: Implementado fallback via Torrent (após 90s sem pares) para garantir que propostas de perfil alcancem todos os usuários mesmo em condições de rede difíceis.