/**
 * Componente de Onboarding Interativo
 * Responsável por guiar o novo usuário pelos conceitos básicos do Agenda Residência.
 */
export const UserOnboarding = {
    steps: [
        {
            title: '👋 Bem-vindo(a) à sua Nova Agenda!',
            content: 'O Agenda Residência é um aplicativo colaborativo onde médicos se ajudam a manter os cronogramas atualizados. Aqui, você é o dono dos seus dados.',
            buttonText: 'Entendi, vamos lá!'
        },
        {
            title: '👤 Sua Identidade Digital',
            content: 'Não usamos e-mail ou senha. Seus dados ficam guardados diretamente no seu dispositivo, garantindo sua total privacidade. Você pode sincronizá-los diretamente com outro aparelho se necessário.',
            element: '[data-page="perfil"]',
            buttonText: 'Próximo'
        },
        {
            title: '🌐 Rede Médica P2P',
            content: 'Este ícone mostra quantos médicos estão "online" trocando dados com você agora. Toda a atualização acontece de forma direta entre os aparelhos.',
            element: '#btn-show-status',
            buttonText: 'Legal!'
        },
        {
            title: '🗳️ Você Decide',
            content: 'Viu uma data errada? Você pode propor uma correção. Se a comunidade concordar, a alteração se torna oficial para todos!',
            element: '[data-page="votacoes"]',
            buttonText: 'Próximo'
        },
        {
            title: '📢 Comunidade MedCollab',
            content: 'Fique por dentro das novidades e discuta os cronogramas com outros médicos. <a href="https://t.me/medcollab" target="_blank" style="color: var(--primary); font-weight: bold; text-decoration: underline;">Clique aqui para entrar no Telegram do MedCollab</a>.',
            buttonText: 'Começar a usar'
        }

    ],

    currentStep: 0,
    storageKey: 'agenda_onboarding_done',

    /**
     * Inicializa o onboarding se necessário
     */
    async init() {
        const done = localStorage.getItem(this.storageKey);
        if (!done) {
            // Pequeno delay para garantir que o DOM e os ícones carregaram
            setTimeout(() => this.start(), 1500);
        }
    },

    /**
     * Inicia o fluxo do tour
     */
    start() {
        this.currentStep = 0;
        this.showStep();
        document.body.classList.add('onboarding-active');
    },

    /**
     * Renderiza o passo atual
     */
    showStep() {
        const step = this.steps[this.currentStep];
        this.removeHighlights();

        // Remove modal anterior se existir
        const oldModal = document.getElementById('onboarding-modal');
        if (oldModal) oldModal.remove();

        const modalHtml = `
            <div id="onboarding-modal" class="onboarding-card">
                <div class="onboarding-progress">
                    ${this.steps.map((_, i) => `<div class="progress-dot ${i === this.currentStep ? 'active' : ''}"></div>`).join('')}
                </div>
                <h3>${step.title}</h3>
                <p>${step.content}</p>
                <div class="onboarding-actions">
                    <button class="btn btn-primary" id="btn-onboarding-next">
                        ${step.buttonText}
                    </button>
                    <button class="btn-skip" id="btn-onboarding-skip">Pular guia</button>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Highlight do elemento se definido
        if (step.element) {
            const target = document.querySelector(step.element);
            if (target) {
                target.classList.add('onboarding-highlight');
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }

        // Listeners
        document.getElementById('btn-onboarding-next').onclick = () => this.next();
        document.getElementById('btn-onboarding-skip').onclick = () => this.finish();
    },

    /**
     * Avança para o próximo passo
     */
    next() {
        this.currentStep++;
        if (this.currentStep < this.steps.length) {
            this.showStep();
        } else {
            this.finish();
        }
    },

    /**
     * Remove destaques de elementos da interface
     */
    removeHighlights() {
        document.querySelectorAll('.onboarding-highlight').forEach(el => {
            el.classList.remove('onboarding-highlight');
        });
    },

    /**
     * Finaliza o onboarding
     */
    finish() {
        localStorage.setItem(this.storageKey, 'true');
        document.body.classList.remove('onboarding-active');
        this.removeHighlights();
        const modal = document.getElementById('onboarding-modal');
        if (modal) {
            modal.style.opacity = '0';
            modal.style.transform = 'translate(-50%, -40%) scale(0.9)';
            setTimeout(() => modal.remove(), 300);
        }
    }
};
