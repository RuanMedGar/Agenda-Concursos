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
    async mount(container) {
        this.container = container;
        await this.render(container);
        this.bindEvents();
    }

    unmount() { }

    /**
     * Renderiza o conteúdo da página "Sobre".
     * @param {HTMLElement} container 
     */
    async render(container) {
        const { APP_VERSION } = await import('../utils/version.js');
        container.innerHTML = `
            <div class="max-w-4xl mx-auto text-justify text-[1rem] leading-relaxed">
                <div class="page-header">
                    <h1 class="page-title">ℹ️ Sobre o Projeto</h1>
                </div>

                <!-- 1. Central de Ajuda (Dúvidas) -->
                <div class="card mb-6 border-2 border-primary/20 bg-primary/5">
                    <div class="flex items-center gap-4">
                        <div class="p-3 bg-primary/10 rounded-xl text-primary">
                            <i class="ph-bold ph-question text-2xl"></i>
                        </div>
                        <div class="flex-1">
                            <h2 class="card-title mb-1">Dúvidas ou Dificuldades?</h2>
                            <p class="text-muted">Acesse nossa Central de Ajuda para entender melhor os conceitos de P2P, Votações e como manter seus dados seguros.</p>
                        </div>
                        <a href="#/ajuda" class="btn btn-primary btn-sm px-4">Ir para Ajuda</a>
                    </div>
                </div>

                <!-- 2. O que é o projeto -->
                <div class="card mb-6">
                    <h2 class="card-title mb-4">ℹ️ O que é a Agenda Residência?</h2>
                     <p class="mb-4">
                        A <strong>Agenda Residência</strong> é isso, uma <strong>agenda compartilhada</strong> dos certames de residência do Brasil. Você <strong>edita uma vez, todos se beneficiam</strong>. Outra pessoa edita por você, você recebe <strong>mastigadinho</strong> na sua agenda resumida. 🤝
                        Para evitar espertinhos, <strong>tudo é votado</strong> antes da aprovação. Basicamente, uma <strong>agenda por pares</strong>. ⚖️
                    </p>
                     <p class="mb-4">
                        A <strong>Agenda Residência</strong> é uma ferramenta <strong>descentralizada e colaborativa</strong> projetada para reunir informações sobre os processos seletivos de residência médica no Brasil em um único lugar e <strong>encerrar o edital-hell</strong>. 🛡️
                    </p>
                    <p>
                        Diferente de sistemas tradicionais, os <strong>dados residem nos navegadores dos usuários</strong> e a sincronização ocorre conforme são editados, enquanto tem gente online ao mesmo tempo. 🌐
                    </p>
                </div>

                <!-- 3. Sobre o Autor -->
                <div class="card mb-6">
                    <h2 class="card-title mb-4">👨‍⚕️&&👨‍💻 Oi, aqui é o Ruan!</h2>
                    <p class="mb-4">
                        Meu nome é <strong>Ruan Garcia de Medeiros</strong>, sou Médico 🩺, formado pela UFRN e, ao mesmo tempo, Desenvolvedor Web 💻.
                        Sempre gostei muito de cuidar dos meus pacientes. E sempre gostei de desenvolver aplicações nas horas vagas. 
                    </p>
                    <p class="mb-4">
                        Ter interesse por áreas tão distintas já foi motivo de conflito, afinal, o mundo faz pressão para que sejamos uma coisa só. Ultraespecialistas que chama. 
                        Mas hoje eu entendo que essas duas áreas não são intrinsecamente separadas.
                        Ambas podem andar juntas 🤝. Ambas bebem de fontes semelhantes de conhecimento:
                    </p>
                    <ul class="space-y-2 mb-4 ml-4">
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span>Protocolos clínicos são <strong>algoritmos</strong> de como investigar e tratar doenças.</span>
                        </li>
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span>Debugar é uma investigação minuciosa em busca de um <strong>diagnóstico e tratamento</strong> em um código adoecido.</span>
                        </li>
                    </ul>
                    <p class="mb-4">
                        E bem, se tem uma coisa que nossa área precisa é de <strong>bons sistemas de informação</strong>. Quantas vezes você já quis matar um sistema de prontuário? 😅 <br>
                        Foi nesse sentido que eu me <strong>reconciliei com minhas duas habilidades</strong>.
                    </p>
                    <p class="mb-4">
                        Este ano fez várias provas de residência. Estudei como nunca antes.
                        No entanto, percebi que, além da dificuldade inerente da prova, da competição cada vez mais acirrada e, de muitas vezes lutar comigo mesmo para continuar acreditando, eu tinha outro problema: <strong>lidar com editais</strong>. <br>
                    </p>
                    <p class="mb-4">    
                        MEU DEUS, <strong>cronogramas são um inferno! 🔥</strong> Cheios de detalhes, nem todas etapas interessam pra todo mundo, cada edital tem o seu... Isso quando não muda de uma hora pra outra.<br>
                        Se você faz ao menos 3 provas, já tem um mar de datas pra dar conta. E vai gastar muito tempo lendo do edital, transferindo informação pra agenda... Atualizando página de certame. 
                        E foi aí que percebi: <strong>Todo R0 faz isso.</strong> Over and over again. 😫<br>
                        <strong>Não precisamos fazer isso sozinhos</strong>. Essa é a motivação raiz deste projeto! Podemos compartilhar essa carga entre nós e focar no que realmente importa: Bunda na cadeira... Bem, ao menos é isso que eu espero com a <strong>Agenda Residência</strong>. ✅
                    </p>
                </div>

                <div id="about-pwa-card" class="card mb-6 border-2 border-primary/30 bg-primary/5 hidden">
                    <div class="flex items-center gap-4">
                        <div class="p-3 bg-primary rounded-xl text-white">
                            <i class="ph-bold ph-download-simple text-2xl"></i>
                        </div>
                        <div class="flex-1">
                            <h2 class="card-title mb-1">Instalar Aplicativo (PWA)</h2>
                            <p class="text-muted">Acesse a Agenda com um clique pela sua tela de início, com carregamento instantâneo e ícone dedicado.</p>
                        </div>
                        <button id="btn-install-pwa-about" class="btn btn-primary btn-sm px-4">Instalar</button>
                    </div>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">✨ MedCollab</h2>
                    <p>
                       A <strong>Agenda residência</strong> faz parte de uma visão maior que eu chamo de <strong>MedCollab</strong>, uma tentativa de <strong>priorizar a colaboração</strong> e o <strong>conhecimento compartilhado</strong> entre médicos e estudantes de medicina, mesmo em um cenário tão competitivo. ✨
                    </p>
                    <p class="mt-4">
                       Para centralizar os contatos de todos os projetos que venho desenvolvendo (e os que pretendo criar no futuro), criei este e-mail: <a href="mailto:medcollab@proton.me" class="text-primary hover:underline font-semibold">medcollab@proton.me</a>. Será um prazer trocar uma ideia! 🚀
                    </p>
                </div>
                <div class="text-center mt-8">
                    <span id="btn-show-changelog" class="badge badge-info px-3 py-1 font-mono shadow-sm cursor-pointer hover:opacity-80 transition-opacity" style="background: var(--primary); color: white;" title="Ver Histórico de Versões">
                        Versão ${APP_VERSION}
                    </span>
                    <p class="text-muted mt-2">✨ MedCollab • ${new Date().getFullYear()}</p>
                </div>
            </div>
        `;
    }

    async bindEvents() {
        const btnChangelog = this.container.querySelector('#btn-show-changelog');
        if (btnChangelog) {
            btnChangelog.addEventListener('click', () => this.abrirChangelog());
        }

        const btnInstall = this.container.querySelector('#btn-install-pwa-about');
        const pwaCard = this.container.querySelector('#about-pwa-card');

        if (window.deferredPrompt && pwaCard) {
            pwaCard.classList.remove('hidden');
            btnInstall?.addEventListener('click', async () => {
                const promptEvent = window.deferredPrompt;
                if (!promptEvent) return;
                promptEvent.prompt();
                const { outcome } = await promptEvent.userChoice;
                if (outcome === 'accepted') {
                    window.deferredPrompt = null;
                    pwaCard.classList.add('hidden');
                }
            });
        }
    }

    async abrirChangelog() {
        const { modal } = await import('../components/Modal.js');
        const { obfuscate } = await import('../utils/ui-obfuscator.js');

        modal.open('📜 Histórico de Versões', '<div class="text-center p-4">Carregando histórico...</div>');

        try {
            const response = await fetch('./docs/history/changelog.md');
            if (!response.ok) throw new Error('Não foi possível carregar o arquivo do changelog.');

            const markdown = await response.text();

            let html = markdown
                .split('\n')
                .map(line => {
                    const trimmedLine = line.trim();
                    if (!trimmedLine) return '';
                    if (trimmedLine.startsWith('# ')) return `<h2 class="text-xl font-bold mb-4 text-primary border-b border-primary/20 pb-2">${obfuscate(trimmedLine.replace('# ', ''))}</h2>`;
                    if (trimmedLine.startsWith('## ')) return `<h3 class="text-lg font-bold mt-6 mb-2 text-primary flex items-center gap-2">🚀 ${obfuscate(trimmedLine.replace('## ', ''))}</h3>`;
                    if (trimmedLine.startsWith('### ')) return `<h4 class="font-bold mt-4 mb-2 text-slate-800 ml-1">${obfuscate(trimmedLine.replace('### ', ''))}</h4>`;
                    if (trimmedLine.startsWith('- ')) return `<div class="flex gap-2 mb-2 text-slate-700 ml-4"><span class="text-primary">•</span><span>${obfuscate(trimmedLine.replace('- ', ''))}</span></div>`;
                    if (trimmedLine === '---') return '<hr class="my-6 border-slate-200">';
                    return `<p class="text-slate-600 leading-relaxed mb-2 ml-1">${obfuscate(trimmedLine)}</p>`;
                })
                .join('');

            modal.setBody(`<div class="changelog-container scroll-beauty" style="max-height: 70vh; overflow-y: auto; padding-right: 1.5rem; text-align: left; color: var(--text-color);">${html}</div>`);
        } catch (error) {
            console.warn('Erro ao carregar changelog via fetch:', error);
            const { APP_VERSION } = await import('../utils/version.js');
            modal.setBody(`
                <p class="text-danger">❌ Erro ao carregar changelog interno.</p>
                <div class="mt-4">
                    <h3 class="text-primary font-bold">${APP_VERSION}</h3>
                    <p>O histórico detalhado não pôde ser carregado no momento.</p>
                </div>
            `);
        }
    }
}
