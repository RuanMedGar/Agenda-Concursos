/**
 * AjudaPage.js
 * Página da Central de Ajuda do Agenda Residência.
 * Focada em Perguntas Frequentes (FAQ), suporte ao usuário e detalhes técnicos do ecossistema.
 */
export class AjudaPage {
    constructor() {
        this.container = document.getElementById('app-content');
    }

    async mount() {
        this.render();
        this.setupListeners();
    }

    render() {
        this.container.innerHTML = `
            <div class="page-container animate-fade-in max-w-4xl mx-auto">
                <header class="page-header text-center mb-10">
                    <h1 class="page-title text-3xl mb-2">
                        <i class="ph ph-question text-primary"></i> Central de Ajuda
                    </h1>
                    <p class="text-muted">Tire suas dúvidas e entenda como funciona o nosso ecossistema.</p>
                </header>

                <div class="help-content-area flex flex-col gap-8">
                    
                    <!-- Destaque: Tutorial Inicial -->
                    <div class="card bg-primary/5 border-2 border-primary/10 text-center">
                        <h2 class="text-lg font-bold text-primary mb-2">Precisa de um guia rápido?</h2>
                        <p class="mb-4 text-muted">Se você pulou o tutorial de boas-vindas ou quer ver os passos novamente, clique abaixo.</p>
                        <button id="btn-restart-tour" class="btn btn-primary mx-auto">
                            <i class="ph ph-play"></i> Iniciar Tour Interativo
                        </button>
                    </div>

                    <!-- FAQ Principal -->
                    <div class="card help-section">
                        <h2 class="mb-6"><i class="ph-fill ph-chat-circle-dots"></i> Perguntas Frequentes (FAQ)</h2>
                        
                        <div class="faq-item">
                            <strong>O app é gratuito?</strong>
                            <p>Sim, e sempre será. O código é aberto e mantido pela comunidade médica e voluntários sem fins lucrativos.</p>
                        </div>

                        <div class="faq-item">
                            <strong>Onde meus dados ficam salvos?</strong>
                            <p>Diferente de apps comuns, seus favoritos e informações ficam salvos **apenas no seu próprio dispositivo**. Isso garante privacidade total.</p>
                        </div>

                        <div class="faq-item">
                            <strong>Posso usar sem internet?</strong>
                            <p>Sim! Você consegue ver toda a sua agenda e checklists offline. A internet só é necessária para receber atualizações de novos editais ou sincronizar votos com outros médicos.</p>
                        </div>

                        <div class="faq-item">
                            <strong>Como atualizo meu nome ou avatar?</strong>
                            <p>Basta ir na página <a href="#/perfil" class="text-primary hover:underline font-medium">Minhas Informações</a>. Lá você pode trocar seu nome de exibição e seu ícone a qualquer momento.</p>
                        </div>
                    </div>

                    <!-- NOVAS SESSÕES VINDAS DA PÁGINA SOBRE -->

                     <!-- Regras de Funcionamento -->
                    <div class="card help-section">
                        <h2 class="card-title mb-6"><i class="ph-fill ph-scales"></i> Regras de Funcionamento e Votação</h2>
                        <p class="mb-6 text-muted">
                            Toda mudança no ecossistema da Agenda é **decidida pela comunidade**. O sistema utiliza regras específicas para garantir a integridade dos dados:
                        </p>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div class="p-4 bg-primary/5 rounded-xl border border-primary/10 text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Criação</span>
                                <span class="text-2xl font-bold text-primary">50%</span>
                                <span class="block text-xs text-muted mt-1">Metade dos votos</span>
                            </div>
                            <div class="p-4 bg-primary/5 rounded-xl border border-primary/10 text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Edição</span>
                                <span class="text-2xl font-bold text-primary">33%</span>
                                <span class="block text-xs text-muted mt-1">1/3 dos votos</span>
                            </div>
                            <div class="p-4 bg-primary/5 rounded-xl border border-primary/10 text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Exclusão</span>
                                <span class="text-2xl font-bold text-primary">66%</span>
                                <span class="block text-xs text-muted mt-1">2/3 dos votos</span>
                            </div>
                        </div>
                        <ul class="space-y-4">
                            <li class="flex items-start gap-3">
                                <i class="ph ph-check-circle text-primary mt-1"></i>
                                <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong> de diferentes usuários.</span>
                            </li>
                            <li class="flex items-start gap-3">
                                <i class="ph ph-timer text-primary mt-1"></i>
                                <span><strong>Encerramento Automático:</strong> As votações duram até 24h, mas são liquidadas assim que o quórum e o percentual são atingidos.</span>
                            </li>
                        </ul>
                    </div>

                    <!-- Privacidade e Sincronização -->
                    <div class="card help-section border-l-4 border-primary">
                        <h2 class="card-title mb-4"><i class="ph-fill ph-lock"></i> Privacidade e Dispositivos</h2>
                        <p class="mb-4">
                            Seus dados pessoais (agenda, apelido e avatar) são armazenados **exclusivamente no seu dispositivo atual**.
                        </p>
                        <div class="p-4 bg-blue-50 border border-blue-100 rounded-xl text-blue-800 mb-6 text-sm italic">
                            <strong>⚠️ Importante:</strong> Se você acessar a Agenda em outro celular ou computador, suas informações pessoais não aparecerão automaticamente, pois não há uma conta centralizada nas nuvens monitorando você.
                        </div>
                        <p class="mb-4 text-muted">Para levar seus dados para outro lugar:</p>
                        <div class="flex flex-col gap-3">
                            <div class="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-lg">
                                <i class="ph ph-qr-code text-xl text-primary"></i>
                                <span>Use a <strong>Sincronia Automática</strong> via QR Code no Perfil.</span>
                            </div>
                            <div class="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-lg">
                                <i class="ph ph-link text-xl text-primary"></i>
                                <span>Gere um <strong>Link de Backup</strong> para restaurar manualmente.</span>
                            </div>
                        </div>
                    </div>

                    <!-- Modos de Conexão -->
                    <div class="card help-section">
                        <h2 class="card-title mb-6"><i class="ph-fill ph-globe"></i> Como o App se Conecta?</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-2">
                                <h4 class="font-bold text-primary flex items-center gap-2">
                                    <i class="ph ph-users"></i> P2P (Direta)
                                </h4>
                                <p class="text-sm text-muted">Toca dados diretamente com outros médicos online. É a forma mais privada e rápida.</p>
                            </div>
                            <div class="space-y-2">
                                <h4 class="font-bold text-primary flex items-center gap-2">
                                    <i class="ph ph-cloud"></i> Modo Nuvem
                                </h4>
                                <p class="text-sm text-muted">Se você estiver sozinho, o app busca atualizações enviadas por outros usuários anteriormente.</p>
                            </div>
                            <div class="space-y-2">
                                <h4 class="font-bold text-primary flex items-center gap-2">
                                    <i class="ph ph-battery-charging"></i> Inteligência de Rede
                                </h4>
                                <p class="text-sm text-muted">O app desliga conexões desnecessárias em celulares para economizar sua bateria.</p>
                            </div>
                            <div class="space-y-2">
                                <h4 class="font-bold text-primary flex items-center gap-2">
                                    <i class="ph ph-desktop"></i> Supernodes
                                </h4>
                                <p class="text-sm text-muted">Computadores atuam como pilares, ajudando novos usuários a se encontrarem na rede.</p>
                            </div>
                        </div>
                    </div>

                </div>

                <footer class="text-center mt-12 mb-8">
                     <a href="#/sobre" class="text-muted hover:text-primary transition-colors text-sm">
                        <i class="ph ph-info"></i> Voltar para a página Sobre
                    </a>
                </footer>
            </div>
        `;
    }

    setupListeners() {
        document.getElementById('btn-restart-tour')?.addEventListener('click', async () => {
            const { UserOnboarding } = await import('../components/UserOnboarding.js');
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });
    }
}
