# 07 - 🚀 Performance & UX: Otimização do PWA (Service Worker e Manifest)

**Labels:** `pwa`, `performance`, `ux`, `critical`

## Qual a motivação desta funcionalidade?
Atualmente, o PWA da Agenda Residência possui algumas ineficiências técnicas que impactam a experiência do usuário:
1. **Opaque Response Padding:** Bibliotecas de CDNs externos (esm.sh, unpkg) são cacheadas como respostas opacas, ocupando cerca de 7MB cada na cota de disco do Chrome (mesmo que tenham poucos KB), o que pode levar ao esgotamento precoce do armazenamento local utilizado pelo Fireproof.
2. **Latência de Fontes:** As fontes são carregadas via CSS import, gerando atraso na renderização do texto estrutural (FOUC).
3. **Falta de Atalhos:** O usuário não possui atalhos rápidos (Shortcuts) para acessar seções críticas (Minha Agenda, Votações) diretamente do ícone do app no sistema operacional.
4. **Experiência iOS:** O Safari não reconhece automaticamente a cor da marca e ícones de inicialização sem meta tags específicas.

## Requisitos Técnicos
1. **CORS em Assets Externos:** Garantir que todas as requisições para CDNs usem `crossorigin="anonymous"` e modo `cors` no Service Worker.
2. **Pre-connect & Pre-load:** Adicionar dicas de navegação no `index.html` para acelerar o DNS lookup e download do CSS/Fontes críticos.
3. **App Shortcuts:** Implementar a seção `shortcuts` no `manifest.json` para as rotas principais.
4. **iOS Meta Tags:** Adicionar `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` e links de ícones específicos para iPhone/iPad.

## Passos para Implementação
- [x] Criar branch isolada `fix/pwa-opaque-responses`.
- [x] Implementar `crossorigin` no `index.html` para CDNs.
- [x] Ajustar `sw.js` para forçar CORS e rejeitar respostas opacas no cache.
- [x] Adicionar atalhos (Agenda, Votações, Certames) no `manifest.json`.
- [x] Adicionar meta tags iOS e Pre-connect para Google Fonts em `index.html`.
- [x] Testar instalação e comportamento offline via DevTools Lighthouse.
