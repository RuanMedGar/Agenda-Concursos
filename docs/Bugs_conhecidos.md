# 🐞 Bugs e Melhorias da Agenda Residência

## 🔴 Pendentes
- Avaliar se existem inconsistências residuais que precisam ser ajustadas antes de fazermos merge das mudanças mobile (branch `bugfix/inconsistencia-mobile`).

## 🟢 Resolvidos
- **Responsividade Inconsistente no Mobile**:
  - **Menu da Barra Lateral**: Agora tem um botão hamburger e overlay com z-index corrigido, ficando adequadamente oculto ou expandido.
  - **Botões Flutuantes (Float Buttons)**: Foram reposicionados pro canto na visualização mobile para evitar colisões com outros botões.
  - **Sobreposição do texto na Agenda ("Faltam X dias")**: Resolvido convertendo o container de flex horizontal para coluna no `.agenda-card-body` em telas móveis, proporcionando mais espaço para o texto de status.
  - **Tabelas não se adaptando bem (Votações, Certames, Instituições)**: O CSS agora força uma exibição estilo "Card View" (`display: block` e formatando as `tr/td`) nos elementos `<table class="table">` nestas páginas durante telas menores, inserindo descrições via atributos `data-label`. Não há mais a rolagem horizontal chata ("Mover a página").
  - **Menu Lateral "Transparente" ou com Bleed-through**: Corrigido em "Votações" e outras páginas longas. Agora o menu possui background sólido forçado no mobile, um overlay escuro de fundo (dimmer) e trava o scroll da página principal enquanto está aberto, evitando que o conteúdo de fundo "vaze" ou se mova.
- **Guia de IA**: Atualizado para incluir a recomendação de seguir as diretrizes do git.
- **Certames (Layout)**: Colunas ajustadas. O cronograma de etapas e as informações da banca agora ocupam a mesma largura horizontal (1/2 da tela) que a tela de perfis/vagas.
- **Vaga Candidatada**: O Storage Service e a UI de Certames foram atualizados para permitir que o usuário salve tanto a vaga desejada quanto o perfil da concorrência, não apenas a vaga.
