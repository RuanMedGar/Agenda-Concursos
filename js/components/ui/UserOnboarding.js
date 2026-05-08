/**
 * Componente de Onboarding Interativo
 * Responsável por guiar o novo usuário pelos conceitos básicos do Agenda Residência.
 */
export const UserOnboarding = {
    steps: [
        {
            title: '👋 Dê as boas-vindas à sua nova Agenda para Provas de Residência Médica!',
            content: 'O Agenda Residência é um calendário colaborativo, no qual todos se ajudam a manter os cronogramas em dia',
            buttonText: 'Ok, me mostre como funciona!'
        },
        {
            title: '🏠 Lista de Certames',
            content: 'Aqui você encontra todas as provas de residência médica, podendo filtrar por nome e especialidade',
            buttonText: 'Entendi!'
        },
        {
            title: '⭐ Siga um Edital',
            content: 'Se você tem interesse em um edital específico, clique no botão de estrela. Assim, as datas dele aparecerão na sua agenda pessoal.',
            buttonText: 'Entendi!'
        },
        {
            title: '🗳️ Colabore com o cronograma',
            content: 'Está faltando alguma data? Algo mudou? Encontrou um erro? Você pode sugerir alterações ou votar nelas. Após aprovada pela comunidade, a alteração se torna oficial para todos!',
            buttonText: 'Entendi!'
        },
        {
            title: '🌐 Sincronização Automática',
            content: 'As mudanças aprovadas são sincronizadas com todos os usuários automaticamente, contanto que estejam online.',
            buttonText: 'Excelente!'
        },
        {
            title: '📢 Comunidade MedCollab',
            content: 'Fique por dentro das novidades e mantenha contato com outros candidatos através do <a href="https://t.me/medcollab" target="_blank" style="color: var(--primary); font-weight: bold; text-decoration: underline;">nosso grupo no Telegram</a>.',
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
