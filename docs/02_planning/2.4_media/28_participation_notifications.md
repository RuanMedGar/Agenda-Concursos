# 28 - ⚙️ Feature: Nível de Participação e Preferências de Notificação

**Labels:** `feature`, `settings`, `ux`

## Qual a motivação desta funcionalidade?
Nem todo usuário quer ser notificado de tudo. Precisamos permitir que o usuário configure seu "Nível de Participação" na rede P2P.

## Requisitos
1. **Preferências por Categoria**: Escolher receber notificações apenas de:
   - Certames Seguidos.
   - Novas Votações.
   - Mensagens do Sistema.
2. **Intensidade**:
   - `Silencioso`: Apenas badges visuais nos menus.
   - `Ativo`: Toasts e sons de notificação.
   - `Push`: Notificações do navegador/OS (quando `Issue 13` estiver pronta).
3. **UI de Configuração**: Adicionar seção de "Preferências" na Página de Perfil.
