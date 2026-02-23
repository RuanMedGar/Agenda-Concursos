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
                    <h2 class="card-title mb-4">👨‍💻 Sobre o Autor</h2>
                    <p class="mb-4">
                        Sou <strong>Ruan Garcia de Medeiros</strong>, médico formado pela UFRN e desenvolvedor. No início, essa dualidade trazia certa dificuldade, mas hoje vejo como uma habilidade única que me permite transitar entre esses dois mundos com clareza.
                    </p>
                    <p class="mb-4">
                        A motivação deste projeto surgiu da minha própria experiência este ano, sentindo na pele a dificuldade de me organizar para estudar e, ao mesmo tempo, acompanhar os editais enquanto ainda busco pela minha vaga de residência.
                    </p>
                    <p>
                        A Agenda Residência faz parte da <strong>MedCollab</strong>: uma iniciativa que busca priorizar a colaboração e o conhecimento compartilhado entre médicos e estudantes, mesmo em um cenário naturalmente competitivo. 
                    </p>
                    <p>Caos, soluções e ansiedades? Entre em contato, vai ser um prazer trocar uma ideia. <a href="mailto:medcollab@proton.me" class="text-primary hover:underline">medcollab@proton.me</a>
                    </p>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">ℹ️ O que é a Agenda Residência?</h2>
                    <p class="mb-4">
                        Uma ferramenta descentralizada e colaborativa projetada para centralizar informações sobre os processos seletivos de residência médica no Brasil.
                    </p>
                    <p>
                        Diferente de sistemas tradicionais, aqui não há servidor central. Os dados residem nos navegadores dos usuários via <strong>P2P</strong> e sincronização em tempo real.
                    </p>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">⚖️ Regras de Governança e Votação</h2>
                    <p class="mb-4">
                        Como o sistema é colaborativo, todas as alterações passam por um processo de <strong>Consenso Distribuído</strong>:
                    </p>
                    <ul style="list-style: disc; margin-left: 1.5rem; display: flex; flex-direction: column; gap: 0.75rem;">
                        <li><strong>Propostas:</strong> Qualquer usuário pode propor uma alteração. Para isso, é <strong>obrigatório</strong> fornecer uma justificativa clara (máximo 140 caracteres).</li>
                        <li><strong>Votação:</strong> Uma vez enviada, a proposta fica aberta para votação pelos outros membros da rede na página de "Votações".</li>
                        <li><strong>Aprovação:</strong> Para que uma alteração seja aplicada definitivamente ao banco de dados global, ela precisa de uma maioria simples de votos positivos.</li>
                        <li><strong>Execução:</strong> Assim que o consenso é atingido, o sistema aplica automaticamente a mudança em todos os nós da rede.</li>
                    </ul>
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
