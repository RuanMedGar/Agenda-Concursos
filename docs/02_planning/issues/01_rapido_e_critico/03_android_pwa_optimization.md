# 03 - 📱 PWA: Otimização para Android Moderno e Manifest

**Labels:** `pwa`, `ux`, `enhancement`

## Qual a motivação desta funcionalidade?
Alguns dispositivos Android modernos podem exibir alertas de "versão antiga do Android" ou não exibir corretamente o splash screen e botões de navegação do PWA devido a configurações legadas no `manifest.json`.

## Requisitos Técnicos
1. **Otimização do manifest.json**: 
   - Verificar `display: standalone`.
   - Garantir que `start_url` esteja correto para roteamento PWA.
   - Adicionar `theme_color` e `background_color` consistentes.
2. **Ícones Mascaráveis**: Adicionar suporte a ícones amigáveis ao Android (maskable icons).
3. **Preferência de Orientação**: Definir orientações suportadas se necessário.

## Passos para Implementação
- [ ] Revisar arquivo `manifest.json`.
- [ ] Validar PWA no Chrome DevTools (Lighthouse).
- [ ] Testar em dispositivo Android físico.
