/**
 * @file AboutPage.js
 * @description Página informativa sobre o projeto, autor e regras de governança.
 */

export class AboutPage {
    constructor() { }

    /**
     * Ciclo de vida: Montagem da pagina.
     * @param {HTMLElement} container 
     */
    mount(container) {
        this.render(container);
    }

    unmount() { }

    /**
     * Renderiza o conteúdo da página "Sobre".
     * @param {HTMLElement} container 
     */
    render(container) {
        container.innerHTML = `
            <div class="max-w-4xl mx-auto">
                <div class="page-header">
                    <h1 class="page-title">ℹ️ Sobre o Projeto</h1>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">O que é a Agenda Residência?</h2>
                    <p class="mb-4">
                        A <strong>Agenda Residência</strong> é uma ferramenta descentralizada e colaborativa projetada para centralizar informações sobre os processos seletivos de residência médica no Brasil.
                    </p>
                    <p class="mb-4">
                        Diferente de sistemas centralizados, esta aplicação opera em uma rede <strong>P2P (Peer-to-Peer)</strong>. Isso significa que não há um servidor central controlando os dados; as informações residem nos navegadores dos próprios usuários e são sincronizadas em tempo real através da rede.
                    </p>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">⚖️ Regras de Funcionamento</h2>
                    <p class="mb-4">
                        Toda mudança no ecossistema da Agenda é decidida pela comunidade. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a integridade dos dados:
                    </p>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block text-xs uppercase text-muted mb-1">Criação</span>
                            <span class="text-xl font-bold text-primary">50%</span>
                            <span class="block text-[10px] text-muted mt-1">Metade dos votos</span>
                        </div>
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block text-xs uppercase text-muted mb-1">Edição</span>
                            <span class="text-xl font-bold text-primary">33%</span>
                            <span class="block text-[10px] text-muted mt-1">1/3 dos votos</span>
                        </div>
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block text-xs uppercase text-muted mb-1">Exclusão</span>
                            <span class="text-xl font-bold text-primary">66%</span>
                            <span class="block text-[10px] text-muted mt-1">2/3 dos votos</span>
                        </div>
                    </div>
                    <ul class="space-y-3 text-sm">
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>.</span>
                        </li>
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos.</span>
                        </li>
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Justificativa Técnica:</strong> É obrigatório descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares.</span>
                        </li>
                    </ul>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">👨‍💻 Sobre o Autor</h2>
                    <p>
                        Este projeto foi idealizado para ajudar médicos e estudantes a navegarem na complexidade dos editais de residência. 
                        Desenvolvido com foco em privacidade, transparência e colaboração comunitária.
                    </p>
                </div>

                <div class="text-center mt-8">
                    <span class="badge badge-info px-3 py-1 font-mono text-sm shadow-sm" style="background: var(--primary); color: white;">
                        Versão 1.1.0 (PWA Release)
                    </span>
                    <p class="text-muted text-xs mt-2">✨ MedCollab • 2026</p>
                </div>
            </div>
        `;
    }
}
