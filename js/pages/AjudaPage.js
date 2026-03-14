/**
 * AjudaPage.js
 * Página da Central de Ajuda do Agenda Residência.
 * Fornece educação sobre P2P, privacidade, sincronização e o sistema de votação.
 */
export class AjudaPage {
    constructor() {
        this.container = document.getElementById('app-content');
    }

    async mount() {
        this.render();
        this.setupListeners();

        // Scroll para tópico específico se houver parâmetro na URL
        const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
        const topic = urlParams.get('topic');
        if (topic) {
            setTimeout(() => {
                const element = document.getElementById(`help-${topic}`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    element.classList.add('highlight-section');
                    setTimeout(() => element.classList.remove('highlight-section'), 2000);
                }
            }, 300);
        }
    }

    render() {
        this.container.innerHTML = `
            <div class="page-container animate-fade-in">
                <header class="page-header">
                    <h1 class="page-title">
                        <i class="ph ph-question text-primary"></i> Central de Ajuda
                    </h1>
                    <p class="text-muted">Entenda como funciona o primeiro app médico local-first e descentralizado.</p>
                </header>

                <div class="help-grid">
                    <!-- Sidebar de Navegação Rápida -->
                    <aside class="help-sidebar card">
                        <nav>
                            <ul class="help-nav-list">
                                <li><a href="#help-p2p"><i class="ph ph-globe"></i> O que é P2P?</a></li>
                                <li><a href="#help-identidade"><i class="ph ph-fingerprint"></i> Sua Identidade</a></li>
                                <li><a href="#help-consenso"><i class="ph ph-users-three"></i> Votação e Consenso</a></li>
                                <li><a href="#help-fireproof"><i class="ph ph-database"></i> Onde ficam meus dados?</a></li>
                                <li><a href="#help-sincronia"><i class="ph ph-arrows-left-right"></i> Sincronização</a></li>
                                <li><a href="#help-faq"><i class="ph ph-chat-circle-dots"></i> Perguntas Frequentes</a></li>
                            </ul>
                        </nav>
                        <div class="help-footer mt-6 pt-4 border-t">
                            <button id="btn-restart-tour" class="btn btn-secondary btn-sm w-full">
                                <i class="ph ph-play"></i> Refazer Guia Inicial
                            </button>
                        </div>
                    </aside>

                    <!-- Conteúdo Principal -->
                    <div class="help-content-area">
                        
                        <section id="help-p2p" class="help-section card">
                            <h2><i class="ph-fill ph-globe-hemisphere-west"></i> O que é P2P?</h2>
                            <p>P2P (Peer-to-Peer ou "Ponto a Ponto") significa que este aplicativo não depende de um servidor central gigante no meio de tudo.</p>
                            <div class="help-feature-box">
                                <strong>Diferente de apps comuns:</strong> No modelo tradicional, tudo o que você faz vai para um servidor. No P2P, seu navegador conversa diretamente com o navegador de outros médicos conectados.
                            </div>
                            <p>Isso garante que o sistema seja **indestrutível**: enquanto houver dois médicos com o app aberto, a rede continua viva.</p>
                        </section>

                        <section id="help-identidade" class="help-section card">
                            <h2><i class="ph-fill ph-fingerprint"></i> Sua Identidade Digital</h2>
                            <p>Privacidade é nosso pilar. Por isso, **não pedimos seu e-mail, telefone ou senha**.</p>
                            <ul>
                                <li><strong>Anônimo por padrão:</strong> Seu nome de exibição é apenas para os outros médicos saberem quem votou ou propôs algo.</li>
                                <li><strong>Identificação Única:</strong> O sistema gera uma chave secreta no seu dispositivo. Ela é o seu "passaporte".</li>
                                <li><strong>Aviso Importante:</strong> Se você limpar todos os dados do navegador ou trocar de celular sem sincronizar, você perderá seus favoritos.</li>
                            </ul>
                        </section>

                        <section id="help-consenso" class="help-section card">
                            <h2><i class="ph-fill ph-users-three"></i> Como funciona a Votação?</h2>
                            <p>Como não há um "dono" do sistema, a verdade sobre os editais é decidida pela comunidade médica.</p>
                            <div class="help-steps">
                                <div class="help-step"><span class="step-num">1</span> <strong>Proposta:</strong> Você percebe uma data errada e sugere a correção.</div>
                                <div class="help-step"><span class="step-num">2</span> <strong>Propagação:</strong> Sua sugestão viaja pela rede P2P para todos os médicos online.</div>
                                <div class="help-step"><span class="step-num">3</span> <strong>Consenso:</strong> Outros usuários votam. Quando o quórum é atingido, a data muda automaticamente para todo mundo!</div>
                            </div>
                        </section>

                        <section id="help-fireproof" class="help-section card">
                            <h2><i class="ph-fill ph-database"></i> Onde os dados ficam guardados?</h2>
                            <p>Seus dados moram no seu celular/computador. Usamos tecnologias de banco de dados local que permitem que o app funcione 100% offline.</p>
                            <p>Quando você marca uma prova como favorita ou faz um checklist, essa informação é gravada instantaneamente no seu armazenamento local persistente (IndexedDB).</p>
                        </section>

                        <section id="help-sincronia" class="help-section card">
                            <h2><i class="ph-fill ph-arrows-left-right"></i> Sincronização e Multi-dispositivos</h2>
                            <p>Quer levar seus dados do computador para o celular? É fácil e sem cadastro.</p>
                            <ol>
                                <li>Vá em <strong>Perfil</strong> no dispositivo "antigo".</li>
                                <li>Clique em <strong>Sincronizar Dispositivo</strong>.</li>
                                <li>No dispositivo novo, escolha "Receber Sincronia" e aponte a câmera para o QR Code.</li>
                            </ol>
                            <p>Em segundos, toda a sua agenda e favoritos são clonados de um aparelho para o outro via rede direta.</p>
                        </section>

                        <section id="help-faq" class="help-section card">
                            <h2><i class="ph-fill ph-chat-circle-dots"></i> Perguntas Frequentes</h2>
                            <div class="faq-item">
                                <strong>O app é gratuito?</strong>
                                <p>Sim, e sempre será. O código é aberto e mantido pela comunidade médica e voluntários.</p>
                            </div>
                            <div class="faq-item">
                                <strong>Posso usar sem internet?</strong>
                                <p>Sim! Você consegue ver toda a sua agenda e checklists offline. A internet só é necessária para receber atualizações de novos editais ou sincronizar com outros aparelhos.</p>
                            </div>
                            <div class="faq-item">
                                <strong>Meus dados estão seguros?</strong>
                                <p>Sim. Como nenhum dado privado sai do seu aparelho, não há um servidor central que possa ser invadido para roubar suas informações.</p>
                            </div>
                        </section>

                    </div>
                </div>
            </div>

            <style>
                .help-grid {
                    display: grid;
                    grid-template-columns: 250px 1fr;
                    gap: 2rem;
                    align-items: start;
                }

                .help-nav-list {
                    list-style: none;
                    padding: 0;
                    margin: 0;
                }

                .help-nav-list li a {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 0.75rem;
                    color: var(--text-color);
                    text-decoration: none;
                    border-radius: 0.5rem;
                    transition: all 0.2s;
                    font-size: 0.9rem;
                    font-weight: 500;
                }

                .help-nav-list li a:hover {
                    background: var(--bg-light);
                    color: var(--primary);
                    padding-left: 1rem;
                }

                .help-section {
                    margin-bottom: 2rem;
                    scroll-margin-top: 2rem;
                }

                .help-section h2 {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    font-size: 1.25rem;
                    color: var(--primary);
                    margin-bottom: 1.25rem;
                    border-bottom: 1px solid var(--border);
                    padding-bottom: 0.75rem;
                }

                .help-section p {
                    line-height: 1.7;
                    margin-bottom: 1rem;
                }

                .help-feature-box {
                    background: var(--bg-light);
                    border-left: 4px solid var(--primary);
                    padding: 1rem;
                    border-radius: 0 0.5rem 0.5rem 0;
                    margin: 1.5rem 0;
                    font-size: 0.95rem;
                }

                .help-steps {
                    margin-top: 1.5rem;
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .help-step {
                    display: flex;
                    align-items: flex-start;
                    gap: 1rem;
                    padding: 0.75rem;
                    background: #f8fafc;
                    border-radius: 0.75rem;
                }

                .step-num {
                    background: var(--primary);
                    color: white;
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.8rem;
                    font-weight: 700;
                    flex-shrink: 0;
                }

                .faq-item {
                    margin-bottom: 1.5rem;
                    padding-bottom: 1rem;
                    border-bottom: 1px solid var(--border);
                }

                .faq-item:last-child {
                    border-bottom: none;
                }

                .faq-item strong {
                    display: block;
                    margin-bottom: 0.5rem;
                    color: var(--text-color);
                }

                .highlight-section {
                    border-color: var(--primary) !important;
                    box-shadow: 0 0 0 4px var(--primary-light) !important;
                    transition: all 0.5s ease;
                }

                @media (max-width: 992px) {
                    .help-grid {
                        grid-template-columns: 1fr;
                    }
                    .help-sidebar {
                        display: none; /* Em telas menores, foca no conteúdo */
                    }
                }
            </style>
        `;
    }

    setupListeners() {
        // Reiniciar Tour
        document.getElementById('btn-restart-tour')?.addEventListener('click', async () => {
            const { UserOnboarding } = await import('../components/UserOnboarding.js');
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });

        // Clique suave nos links da sidebar (âncoras internas)
        document.querySelectorAll('.help-nav-list a').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = anchor.getAttribute('href').substring(1);
                const element = document.getElementById(targetId);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }
}
