# Otimização para Motores de Busca (SEO)

## Contexto e Desafio Atual
A Agenda Residência é um Single Page Application (SPA) puro construído com Vanilla JS e que utiliza roteamento baseado em Hash (`#/certames?id=XYZ`). Embora seja excelente para o PWA e para funcionamento offline, essa arquitetura apresenta desafios severos para o SEO:
1. Motores de busca (como o Googlebot) historicamente ignoram fragmentos de Hash (`#`), o que significa que eles veem a aplicação como uma única página (`index.html`).
2. O conteúdo dinâmico das páginas (detalhes do certame, informações da instituição) é renderizado via JavaScript assíncrono após o carregamento da base, dificultando o rastreamento por bots mais simples ou com tempo de execução restrito.

## Objetivos da Implementação Futura
Garantir que páginas cruciais da aplicação, especialmente os **Detalhes de Certames** e **Detalhes de Instituições**, sejam indexadas e ranqueiem bem no Google, permitindo que usuários encontrem o sistema através de pesquisas como *"Edital ENARE 2026"* ou *"Vagas Residência Médica USP"*.

## Abordagem Técnica Definida (Simples e Eficaz)

### 1. Tags Meta Globais no `index.html`
- A estratégia principal será enriquecer o `<head>` estático do `index.html` com as principais meta tags (`<title>`, `<meta name="description">`, OpenGraph, Twitter Cards).
- Foco em um "SEO Institucional" bem feito: garantir que quando buscarem por "Agenda Residência" ou o propósito do app, a página raiz seja indexada perfeitamente com todas as palavras-chave relevantes (ex: "Cronograma de Residência Médica", "Processos Seletivos Unificados", "ENAMED").

### 2. Sitemap.xml e Robots.txt Simples
- Ter arquivos estáticos na raiz (`sitemap.xml` e `robots.txt`) apontando para a raiz do domínio, facilitando o trabalho do Googlebot para entender o propósito e a autoridade da página principal.

### 3. Semântica HTML
- Revisar as estruturas de views (ex: `CertameDetailView.js`, `InstituicaoDetailView.js`) para garantir o uso correto da hierarquia de cabeçalhos (`<h1>` para o título, `<h2>` para seções) e atributos `alt` em imagens. Isso ajuda na acessibilidade e leitura por qualquer leitor de tela ou bot básico.
