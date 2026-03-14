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
            <div class="info-page-container animate-fade-in">
                <header class="page-header">
                    <h1 class="page-title">
                        <i class="ph ph-question text-primary"></i> Central de Ajuda
                    </h1>
                    <p class="text-muted">Tire suas dúvidas e entenda como funciona o nosso ecossistema.</p>
                </header>

                <div class="help-content-area">
                    
                    <!-- Destaque: Tutorial Inicial -->
                    <div class="info-card border-primary/10 bg-primary/5 text-center">
                        <h2 class="text-xl font-bold text-primary mb-2">Precisa de um guia rápido?</h2>
                        <p class="!text-center">Se você pulou o tutorial de boas-vindas ou quer ver os passos novamente, clique abaixo.</p>
                        <button id="btn-restart-tour" class="btn btn-primary mx-auto mt-4">
                            <i class="ph ph-play"></i> Iniciar Tour Interativo
                        </button>
                    </div>

                    <!-- FAQ Principal -->
                    <section class="info-card">
                        <h2 class="info-card-title"><i class="ph ph-chat-circle-dots"></i> Perguntas Frequentes (FAQ)</h2>
                        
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
                    </section>

                    <!-- Regras de Funcionamento -->
                    <section class="info-card">
                        <h2 class="info-card-title"><i class="ph ph-scales"></i> Regras de Funcionamento</h2>
                        <p>
                            Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                        </p>
                        <div class="info-grid">
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Criação</span>
                                <span class="text-2xl font-bold text-primary">50%</span>
                                <span class="block text-xs text-muted mt-1">Metade dos votos</span>
                            </div>
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Edição</span>
                                <span class="text-2xl font-bold text-primary">33%</span>
                                <span class="block text-xs text-muted mt-1">1/3 dos votos</span>
                            </div>
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-[10px] font-bold tracking-wider text-muted mb-1">Exclusão</span>
                                <span class="text-2xl font-bold text-primary">66%</span>
                                <span class="block text-xs text-muted mt-1">2/3 dos votos</span>
                            </div>
                        </div>
                        <ul class="info-list">
                            <li>
                                <i class="ph ph-check-circle"></i>
                                <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                            </li>
                            <li>
                                <i class="ph ph-clock"></i>
                                <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                            </li>
                            <li>
                                <i class="ph ph-note"></i>
                                <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                            </li>
                        </ul>
                    </section>

                    <!-- Principais Funcionalidades -->
                    <section class="info-card">
                        <h2 class="info-card-title"><i class="ph ph-rocket-launch"></i> Principais Funcionalidades</h2>
                        <div class="info-grid">
                            <div class="info-grid-item">
                                <h4><i class="ph ph-calendar"></i> Minha Agenda</h4>
                                <p>Acompanhe apenas os certames que você marcou interesse. Tenha uma linha do tempo clara de provas e inscrições personalizada.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-house"></i> Certames</h4>
                                <p>Explore todos os editais disponíveis no ecossistema. Veja detalhes de instituições e programas.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-hand-pointing"></i> Votações</h4>
                                <p>O coração do app. Aqui você aprova ou rejeita propostas da comunidade.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-user"></i> Minhas Informações</h4>
                                <p>Gerencie sua identidade na rede e controle seus dados locais.</p>
                            </div>
                        </div>
                    </section>

                    <!-- Privacidade -->
                    <section class="info-card border-l-4 border-primary">
                        <h2 class="info-card-title"><i class="ph ph-shield-check"></i> Privacidade e Sincronização</h2>
                        <p>
                            Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                        </p>
                        <div class="p-4 bg-blue-50 border border-blue-100 rounded-xl text-blue-800 mb-6 text-sm">
                            <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                        </div>
                        <div class="info-grid-item !bg-white/5 !border-white/10">
                            <h4 class="font-bold mb-2">⚠️ Limitação de Cross-Device</h4>
                            <p class="text-sm">
                                Se você acessar a Agenda em outro celular ou computador, suas informações pessoais <strong>não aparecerão automaticamente</strong>, pois não há uma conta centralizada nas nuvens monitorando você. Mas você pode <strong>sincronizar ou exportar</strong> seus dados, afinal, <strong>eles são só seus</strong>. 🗝️
                            </p>
                        </div>
                    </section>

                    <!-- Conexão -->
                    <section class="info-card">
                        <h2 class="info-card-title"><i class="ph ph-globe"></i> Modos de Conexão</h2>
                        <div class="info-grid">
                            <div class="info-grid-item">
                                <h4><i class="ph ph-users"></i> Conexão Direta</h4>
                                <p>É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora (P2P).</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-cloud"></i> Modo Nuvem</h4>
                                <p>Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas anteriormente.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-battery-charging"></i> Economia de Bateria</h4>
                                <p>Nosso motor desliga conexões desnecessárias em celulares para economizar seu uso de energia.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4><i class="ph ph-monitor"></i> Supernodes</h4>
                                <p>Computadores atuam como pilares, mantendo sinalizações constantes para a rede.</p>
                            </div>
                        </div>
                    </section>

                </div>

                <footer class="text-center mt-12 mb-12">
                     <a href="#/sobre" class="text-muted hover:text-primary transition-colors text-sm">
                        <i class="ph ph-arrow-left"></i> Voltar para a página Sobre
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
