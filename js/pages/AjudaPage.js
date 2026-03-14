/**
 * AjudaPage.js
 * Página da Central de Ajuda do Agenda Residência.
 * Focada em Perguntas Frequentes (FAQ) e suporte ao usuário.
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
                    <p class="text-muted">Tire suas dúvidas e aprenda a usar o app.</p>
                </header>

                <div class="help-content-area">
                    
                    <!-- Destaque: Tutorial Inicial -->
                    <div class="card mb-8 bg-primary/5 border-2 border-primary/10 text-center">
                        <h2 class="text-lg font-bold text-primary mb-2">Precisa de um guia rápido?</h2>
                        <p class="mb-4 text-muted">Se você pulou o tutorial de boas-vindas ou quer ver os passos novamente, clique abaixo.</p>
                        <button id="btn-restart-tour" class="btn btn-primary mx-auto">
                            <i class="ph ph-play"></i> Iniciar Tour Interativo
                        </button>
                    </div>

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

                        <div class="faq-item">
                            <strong>Meus dados estão seguros?</strong>
                            <p>Sim. Como nenhum dado privado sai do seu aparelho para nuvens centrais, não há um "servidor central" que possa ser invadido para roubar suas informações.</p>
                        </div>

                        <div class="faq-item">
                            <strong>E se eu limpar o cache do navegador?</strong>
                            <p>Se você fizer uma limpeza total de dados do navegador, poderá perder seus favoritos locais. Recomendamos usar a função de **Sincronia** ou de **Links de Backup** se pretender trocar de aparelho.</p>
                        </div>

                        <div class="faq-item border-none">
                            <strong>Como o app sobrevive sem anúncios?</strong>
                            <p>O Agenda Residência é um projeto movido por colaboração. Caso queira apoiar os custos de manter a rede viva, você pode fazer uma doação clicando no ícone de coração ❤️ na barra lateral.</p>
                        </div>
                    </div>

                    <!-- Link para explicação técnica -->
                    <div class="text-center mt-8">
                        <p class="text-muted mb-4">Deseja saber mais sobre as regras de votação ou como funciona a rede P2P?</p>
                        <a href="#/sobre" class="btn btn-secondary btn-sm">
                            <i class="ph ph-info"></i> Ler Manifesto e Regras Técnicas
                        </a>
                    </div>

                </div>
            </div>
        `;
    }

    setupListeners() {
        // Reiniciar Tour
        document.getElementById('btn-restart-tour')?.addEventListener('click', async () => {
            const { UserOnboarding } = await import('../components/UserOnboarding.js');
            // Remove a flag para que o init funcione se o usuário recarregar, 
            // ou inicia direto se estiver na página.
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });
    }
}
