# Plano de Testes — Refatoração Utils e Main

## 🛠️ Cenários de Teste

### 1. Inicialização e Bootstrap
- **Teste**: Abrir o aplicativo em uma aba anônima.
- **Resultado Esperado**: O app deve carregar sem erros no console. O `main.js` deve carregar os novos módulos de utils e inicializar o Logger e PWA Manager silenciosamente.

### 2. Captura de Logs (via Utils)
- **Teste**: Forçar um `console.warn("Teste de Refatoração")` e abrir o modal de logs.
- **Resultado Esperado**: O aviso deve aparecer no modal visual, provando que a ponte entre o console global e o novo arquivo especialista (`logger.js`) está ativa.

### 3. Instalação PWA
- **Teste**: Simular evento `beforeinstallprompt` (via DevTools se necessário) ou aguardar o card de instalação na página Sobre.
- **Resultado Esperado**: O `PWAManager.js` deve gerenciar o estado do prompt e permitir a instalação quando o botão for clicado.

### 4. Sincronia P2P com Constantes
- **Teste**: Iniciar uma votação ou editar um perfil em um dispositivo e verificar o recebimento em outro.
- **Resultado Esperado**: A comunicação deve fluir normalmente. Isso valida que as constantes movidas para `constants.js` (como IDs de sala e limites de tamanho) estão sendo lidas corretamente.

### 5. Navegação e Sidebar
- **Teste**: Alternar entre páginas e testar o colapso/expansão da sidebar no mobile e desktop.
- **Resultado Esperado**: O comportamento visual deve estar íntegro. Valida a migração dos helpers de UI.

## 📊 Métricas de Sucesso
- **Redução de Linhas no main.js**: Esperado sair de >800 linhas para <400 linhas.
- **Carga de Rede**: Nenhum aumento no tamanho total do bundle (apenas redistribuição).
- **Zero Regressão**: Nenhuma funcionalidade existente deve parar de funcionar.
