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

                    <!-- SESSÕES MOVIDAS DA PÁGINA SOBRE (TEXTO ORIGINAL) -->

                    <div class="card help-section">
                        <h2 class="card-title mb-4">⚖️ Regras de Funcionamento</h2>
                        <p class="mb-4">
                            Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                        </p>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                                <span class="block uppercase text-muted mb-1">Criação</span>
                                <span class="font-bold text-primary">50%</span>
                                <span class="block text-muted mt-1">Metade dos votos</span>
                            </div>
                            <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                                <span class="block uppercase text-muted mb-1">Edição</span>
                                <span class="font-bold text-primary">33%</span>
                                <span class="block text-muted mt-1">1/3 dos votos</span>
                            </div>
                            <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                                <span class="block uppercase text-muted mb-1">Exclusão</span>
                                <span class="font-bold text-primary">66%</span>
                                <span class="block text-muted mt-1">2/3 dos votos</span>
                            </div>
                        </div>
                        <ul class="space-y-3">
                            <li class="flex items-start gap-2">
                                <span class="text-primary">●</span>
                                <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <span class="text-primary">●</span>
                                <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                            </li>
                            <li class="flex items-start gap-2">
                                <span class="text-primary">●</span>
                                <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                            </li>
                        </ul>
                    </div>

                    <div class="card help-section">
                        <h2 class="card-title mb-4">🚀 Principais Funcionalidades</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <h3 class="font-bold text-primary mb-1">📅 Minha Agenda</h3>
                                <p class="text-muted text-sm">Acompanhe <strong>apenas os certames que você marcou interesse</strong>. Tenha uma <strong>linha do tempo clara</strong> de provas e inscrições personalizada.</p>
                            </div>
                            <div>
                                <h3 class="font-bold text-primary mb-1">🏠 Certames</h3>
                                <p class="text-muted text-sm">Explore <strong>todos os editais disponíveis</strong> no ecossistema. Veja detalhes de instituições e programas.</p>
                            </div>
                            <div>
                                <h3 class="font-bold text-primary mb-1">🗳️ Votações</h3>
                                <p class="text-muted text-sm">O <strong>coração do app</strong>. Aqui você <strong>aprova ou rejeita propostas</strong> da comunidade.</p>
                            </div>
                            <div>
                                <h3 class="font-bold text-primary mb-1">👤 Minhas Informações</h3>
                                <p class="text-muted text-sm">Gerencie sua <strong>identidade na rede</strong> e controle seus <strong>dados locais</strong>.</p>
                            </div>
                        </div>
                    </div>

                    <div class="card help-section border-l-4 border-primary">
                        <h2 class="card-title mb-4">🔐 Privacidade e Sincronização</h2>
                        <p class="mb-4">
                            Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                        </p>
                        <div class="p-3 bg-blue-50 border border-blue-100 rounded-lg text-blue-800 mb-4 text-sm">
                            <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                        </div>
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 mb-4">
                            <h4 class="font-bold mb-2">⚠️ Limitação de Cross-Device</h4>
                            <p class="text-muted leading-relaxed text-sm">
                                Se você acessar a Agenda em outro celular ou computador, suas informações pessoais <strong>não aparecerão automaticamente</strong>, pois não há uma conta centralizada nas nuvens monitorando você. Mas você pode <strong>sincronizar ou exportar</strong> seus dados, afinal, <strong>eles são só seus</strong>. 🗝️
                            </p>
                        </div>
                    </div>

                    <div class="card help-section">
                        <h2 class="card-title mb-4">🌐 Modos de Conexão</h2>
                        <p class="mb-4">
                            O sistema utiliza uma arquitetura híbrida para garantir que você nunca fique sem informação:
                        </p>
                        <div class="space-y-4">
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-green-700 font-bold text-xs">P2P</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Conexão Direta</h4>
                                    <p class="text-muted leading-relaxed text-sm">
                                        É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora. É a forma mais rápida, segura e privada de colaborar.
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-blue-700 font-bold">☁️</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Modo Nuvem</h4>
                                    <p class="text-muted leading-relaxed text-sm">
                                        Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas por outros usuários anteriormente, garantindo que nada escape.
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-yellow-700 font-bold">🔍</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Single-Channel Survivor</h4>
                                    <p class="text-muted leading-relaxed text-sm">
                                        Nosso motor de rede inteligente desliga conexões desnecessárias em celulares para <strong>economizar sua bateria</strong>, mantendo apenas o mínimo para não perder o contato com a malha.
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-purple-700 font-bold">💻</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Supernodes (Desktops)</h4>
                                    <p class="text-muted leading-relaxed text-sm">
                                        Computadores atuam como pilares da rede, mantendo sinalizações constantes para ajudar novos usuários a se encontrarem, permitindo que os celulares descansem.
                                    </p>
                                </div>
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
