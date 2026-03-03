# 37 - 🎨 Design: Atualizar Ícones PWA após re-design da Logo

**Labels:** `enhancement`, `design`, `pwa`

## Qual a motivação desta funcionalidade?
No futuro, a logomarca da aplicação (atualmente o arquivo `logo.svg`) será refatorada ou completamente substituída para refletir melhor o escopo da plataforma. Quando isso ocorrer, os ícones gerados estaticamente para o PWA (`icon_192.png` e `icon_512.png`) ficarão desatualizados e precisarão ser recriados a partir do novo vetor.

{a gente já resolveu isso. esse tipo de conhecimento do passado pertence à branch de arquivamento}

## Como resolvermos isto no passado?
Devido a restrições de ferramentas no ambiente local (ausência de Node.js, Imagemagick ou engines de renderização binárias em terminal), contornamos o problema usando uma técnica de **Client-side Rendering via Canvas API**:
1. Criamos um arquivo HTML temporário chamado `gerar_icones.html`
2. Puxamos o arquivo SVG para dentro do canvas em metragens absolutas (`192x192` e `512x512`)
3. Disparamos o método `.toDataURL('image/png')` e exportamos via tag `<a>` de download nativa do browser
4. Substituímos os arquivos PNGs antigos manualmente pela saída do script.

## Requisitos Técnicos
1. **Substituir o `logo.svg`**: Inserir o novo asset vetorial.
2. **Atualizar Manifest**: Certificar-se de que não haja referências quebradas no `manifest.json`.
3. **Regenerar PNGs**: Rodar o fluxo nativo ou client-side para recriar as variantes em 192px e 512px.
4. **Invalidar Caches**: Limpar as chaves de Service Worker em produção (`sw.js`) incrementando o `CACHE_NAME`, pois os ícones antigos podem ter ficado cacheados no navegador dos clientes.
