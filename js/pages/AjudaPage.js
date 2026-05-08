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
                            <button class="faq-question">
                                <strong>O app é gratuito?</strong>
                                <i class="ph ph-caret-down"></i>
                            </button>
                            <div class="faq-answer">
                                <p>Sim, e eu espero que continue sendo. Atualmente o app não exige qualquer pagamento de licença ou de assinatura, mas ele conta com suas doações para continuar operando. <a href="javascript:void(0)" id="link-open-donate" class="text-primary hover:underline font-bold">Faça sua doação</a> no ícone de coração no menu lateral.</p>
                            </div>
                        </div>
        
                        <div class="faq-item">
                            <button class="faq-question">
                                <strong>Como as informações são atualizadas?</strong>
                                <i class="ph ph-caret-down"></i>
                            </button>
                            <div class="faq-answer">
                                <p>Todos os dados são inseridos e atualizados pelos próprios usuários da comunidade médica. Você mesmo pode fazê-lo, assim como qualquer usuário. Portanto, sempre confira as informações no edital. O autor não se responsabiliza pelas informações inseridas no site.</p>
                            </div>
                        </div>
        
                        <div class="faq-item">
                            <button class="faq-question">
                                <strong>Posso usar sem internet?</strong>
                                <i class="ph ph-caret-down"></i>
                            </button>
                            <div class="faq-answer">
                                <p>Sim! Você consegue ver toda a sua agenda e checklists offline. Você pode até sugerir mudanças sem internet, mas elas só serão enviadas para votação quando você estiver online. A conexão também é necessária para receber atualizações de novos editais ou sincronizar com outros aparelhos.</p>
                            </div>
                        </div>
        
                        <div class="faq-item">
                            <button class="faq-question">
                                <strong>Meus dados estão seguros?</strong>
                                <i class="ph ph-caret-down"></i>
                            </button>
                            <div class="faq-answer">
                                <p>Sim. Nenhum dado privado sai do seu aparelho. Os certames que você segue, o seu perfil na prova, as etapas que você concluiu, tudo isso fica unica e exclusivamente no seu aparelho. Não há um servidor central que possa ser invadido para roubar suas informações.</p>
                            </div>
                        </div>
        
                        <div class="faq-item">
                            <button class="faq-question">
                                <strong>Como atualizo meu nome ou avatar?</strong>
                                <i class="ph ph-caret-down"></i>
                            </button>
                            <div class="faq-answer">
                                <p>Basta ir na página <a href="#/perfil" class="text-primary hover:underline font-medium">Minhas Informações</a>. Lá você pode trocar seu nome de exibição e seu ícone a qualquer momento. Sua foto, no entanto é meramente decorativa, não sendo enviada para ninguém. </p>
                            </div>
                        </div>
                    </section>

                    <!-- Regras de Funcionamento (Original do About) -->
                    <section class="info-card">
                        <h2 class="info-card-title">⚖️ Regras de Funcionamento</h2>
                        <p>
                            Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                        </p>
                        <div class="info-grid">
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Criação</span>
                                <span class="text-2xl font-bold text-primary">50%</span>
                                <span class="block text-muted mt-1 text-xs">Metade dos votos</span>
                            </div>
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Edição</span>
                                <span class="text-2xl font-bold text-primary">33%</span>
                                <span class="block text-muted mt-1 text-xs">1/3 dos votos</span>
                            </div>
                            <div class="info-grid-item text-center">
                                <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Exclusão</span>
                                <span class="text-2xl font-bold text-primary">66%</span>
                                <span class="block text-muted mt-1 text-xs">2/3 dos votos</span>
                            </div>
                        </div>
                        <ul class="info-list">
                            <li>
                                <span class="bullet text-primary">●</span>
                                <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                            </li>
                            <li>
                                <span class="bullet text-primary">●</span>
                                <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                            </li>
                            <li>
                                <span class="bullet text-primary">●</span>
                                <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                            </li>
                        </ul>
                    </section>

                    <!-- Principais Funcionalidades (Original do About) -->
                    <section class="info-card">
                        <h2 class="info-card-title">🚀 Principais Funcionalidades</h2>
                        <div class="info-grid">
                            <div class="info-grid-item">
                                <h4>📅 Minha Agenda</h4>
                                <p>Acompanhe <strong>apenas os certames que você marcou interesse</strong>. Tenha uma <strong>linha do tempo clara</strong> de provas e inscrições personalizada.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4>🏠 Certames</h4>
                                <p>Explore <strong>todos os editais disponíveis</strong> no ecossistema. Veja detalhes de instituições e programas.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4>🗳️ Votações</h4>
                                <p>O <strong>coração do app</strong>. Aqui você <strong>aprova ou rejeita propostas</strong> da comunidade.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4>🏢 Instituições</h4>
                                <p>Veja o catálogo completo de instituições médicas, seus detalhes e todos os editais cadastrados para cada uma.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4>🩺 Programas</h4>
                                <p>Consulte a lista de especialidades e seus requisitos.</p>
                            </div>
                            <div class="info-grid-item">
                                <h4>👤 Minhas Informações</h4>
                                <p>Gerencie sua <strong>identidade na rede</strong> e controle seus <strong>dados locais</strong>.</p>
                            </div>
                        </div>
                    </section>

                    <!-- Privacidade e Sincronização (Original do About) -->
                    <section class="info-card">
                        <h2 class="info-card-title">🔐 Privacidade e Sincronização</h2>
                        <p>
                            Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                        </p>
                        <p>
                            <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                        </p>
                        <p>
                            <strong>⚠️ Limitação de Cross-Device:</strong> Seus dados pessoais não aparecem automaticamente em novos aparelhos. Para sincronizá-los, acesse <a href="#/perfil" class="text-primary hover:underline font-bold">Minhas Informações</a> em ambos os dispositivos simultaneamente. Clique em <strong>Criar Pareamento</strong> em um deles e aponte a câmera ou digite o código no outro. Seus dados serão mesclados de forma segura, direta e privada.
                        </p>
                    </section>

                    <!-- Modos de Conexão (Original do About) -->
                    <section class="info-card">
                        <h2 class="info-card-title">🌐 Modos de Conexão</h2>
                        <p>
                            O sistema utiliza uma arquitetura híbrida para garantir que você nunca fique sem informação:
                        </p>
                        <div class="info-list space-y-4">
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-green-700 font-bold text-xs">P2P</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Conexão Direta</h4>
                                    <p class="!text-left text-sm opacity-80">
                                        É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora. É a forma mais rápida, segura e privada de colaborar.
                                    </p>
                                </div>
                            </div>

                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-yellow-700 font-bold text-xs">🔍</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Single-Channel Survivor</h4>
                                    <p class="!text-left text-sm opacity-80">
                                        Nosso motor de rede inteligente desliga conexões desnecessárias em celulares para <strong>economizar sua bateria</strong>, mantendo apenas o mínimo para não perder o contato com a malha.
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-purple-700 font-bold text-xs">💻</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Supernodes (Desktops)</h4>
                                    <p class="!text-left text-sm opacity-80">
                                        Computadores atuam como pilares da rede, mantendo sinalizações constantes para ajudar novos usuários a se encontrarem, permitindo que os celulares descansem.
                                    </p>
                                </div>
                            </div>
                            <div class="flex gap-3">
                                <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                    <span class="text-blue-700 font-bold text-xs text-center">☁️</span>
                                </div>
                                <div>
                                    <h4 class="font-bold text-primary">Modo Nuvem</h4>
                                    <p class="!text-left text-sm opacity-80">
                                        Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas por outros usuários anteriormente, garantindo que nada escape.
                                    </p>
                                </div>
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
            const { UserOnboarding } = await import('../components/ui/UserOnboarding.js');
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });

        // Abrir modal de doação pelo link no texto
        document.getElementById('link-open-donate')?.addEventListener('click', (e) => {
            e.preventDefault();
            const overlay = document.getElementById('donate-modal-overlay');
            if (overlay) overlay.classList.add('active');
        });

        // FAQ Collapsible Logic
        this.container.querySelectorAll('.faq-question').forEach(button => {
            button.addEventListener('click', () => {
                const item = button.closest('.faq-item');
                const isActive = item.classList.contains('active');
                
                // Fecha outros abertos (opcional, mas recomendado para limpeza)
                this.container.querySelectorAll('.faq-item.active').forEach(activeItem => {
                    if (activeItem !== item) activeItem.classList.remove('active');
                });

                item.classList.toggle('active');
            });
        });
    }
}
