/**
 * @file AboutPage.js
 * @description Página informativa sobre o projeto, autor e visão do ecossistema.
 */
import { modal } from '../components/ui/Modal.js';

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
            <div class="info-page-container animate-fade-in">
                <header class="page-header">
                    <h1 class="page-title">ℹ️ Sobre o Projeto</h1>
                </header>

                <!-- 1. Sobre o Autor -->
                <section class="info-card">
                    <h2 class="info-card-title">👨‍⚕️&&👨‍💻 Oi, aqui é o Ruan!</h2>
                    <p>
                        Meu nome é <strong>Ruan Garcia de Medeiros</strong>, sou Médico 🩺, formado pela UFRN e, ao mesmo tempo, Desenvolvedor Web 💻.
                        Sempre gostei muito de cuidar dos meus pacientes. E sempre gostei de desenvolver aplicações nas horas vagas. 
                    </p>
                    <p>
                        Ter interesse por áreas tão distintas já foi motivo de conflito, afinal, o mundo faz pressão para que sejamos uma coisa só. Ultraespecialistas que chama. 
                        Mas hoje eu entendo que essas duas áreas não são intrinsecamente separadas.
                        Ambas podem andar juntas 🤝. Ambas bebem de fontes semelhantes de conhecimento:
                    </p>
                    <ul class="info-list ml-4">
                        <li>
                            <i class="ph ph-check-circle"></i>
                            <span>Protocolos clínicos são <strong>algoritmos</strong> de como investigar e tratar doenças.</span>
                        </li>
                        <li>
                            <i class="ph ph-check-circle"></i>
                            <span>Debugar é uma investigação minuciosa em busca de um <strong>diagnóstico e tratamento</strong> em um código adoecido.</span>
                        </li>
                    </ul>
                    <p>
                        E bem, se tem uma coisa que nossa área precisa é de <strong>bons sistemas de informação</strong>. Quantas vezes você já quis matar um sistema de prontuário? 😅 <br>
                        Foi nesse sentido que eu me <strong>reconciliei com minhas duas habilidades</strong>.
                    </p>
                    <p>
                        No último ano fiz várias provas de residência. Estudei como nunca antes.
                        No entanto, percebi que, além da dificuldade inerente da prova, da competição cada vez mais acirrada e, de muitas vezes lutar comigo mesmo para continuar acreditando, eu tinha outro problema: <strong>lidar com editais</strong>. <br>
                    </p>
                    <p>    
                        MEU DEUS, <strong>cronogramas são um inferno! 🔥</strong> Cheios de detalhes, nem todas etapas interessam a todo mundo, cada edital tem o seu... Isso quando não muda de uma hora pra outra.<br>
                        Se você faz ao menos 3 provas, já tem um mar de datas pra dar conta. E vai gastar muito tempo lendo do edital, transferindo informação pra agenda... Atualizando página de certame. 
                        E foi aí que percebi: <strong>Todo R0 faz isso.</strong> Over and over again. 😫<br>
                        <strong>Não precisamos fazer isso sozinhos</strong>. Essa é a motivação raiz deste projeto! Podemos compartilhar essa carga entre nós e focar no que realmente importa: Bunda na cadeira... Bem, ao menos é isso que eu espero com a <strong>Agenda Residência</strong>. ✅
                    </p>
                </section>

                <!-- 2. O que é o projeto -->
                <section class="info-card">
                    <h2 class="info-card-title">ℹ️ O que é a Agenda Residência?</h2>
                     <p>
                        A <strong>Agenda Residência</strong> é isso, uma <strong>agenda compartilhada</strong> dos certames de residência do Brasil. Você <strong>edita uma vez, todos se beneficiam</strong>. Outra pessoa edita por você, você recebe <strong>mastigadinho</strong> na sua agenda resumida. 🤝
                        Para evitar espertinhos, <strong>tudo é votado</strong> antes da aprovação. Basicamente, uma <strong>agenda por pares</strong>. ⚖️
                     </p>
                     <p>
                        A <strong>Agenda Residência</strong> é uma ferramenta <strong>descentralizada e colaborativa</strong> projetada para reunir informações sobre os processos seletivos de residência médica no Brasil em um único lugar e <strong>encerrar o edital-hell</strong>. 🛡️
                    </p>
                    <p>
                        Diferente de sistemas tradicionais, os <strong>dados residem nos navegadores dos usuários</strong> e a sincronização ocorre conforme você se conecta com outros usuários. Quanto mais gente online, mais os dados estarão seguros e disponíveis para todos. 🌐
                    </p>
                </section>

                <!-- 3. MedCollab e Versão -->
                <section class="info-card">
                    <h2 class="info-card-title">MedCollab</h2>
                    <p>
                       A <strong>Agenda residência</strong> faz parte de uma visão maior que eu chamo de <strong>MedCollab</strong>, uma tentativa de <strong>priorizar a colaboração</strong> e o <strong>conhecimento compartilhado</strong> entre médicos e estudantes de medicina, mesmo em um cenário tão competitivo. ✨
                    </p>
                    <p>
                       Para centralizar os contatos de todos os projetos que venho desenvolvendo (e os que pretendo criar no futuro), criei este e-mail: <a href="mailto:medcollab@proton.me" class="text-primary hover:underline font-semibold">medcollab@proton.me</a>. Será um prazer trocar uma ideia! 🚀
                    </p>
                    <p>
                       Além disso, temos uma comunidade ativa para troca de informações. <br>
                       <a href="https://t.me/medcollab" target="_blank" class="text-primary hover:underline font-semibold flex items-center gap-1 mt-2" style="display: inline-flex;">
                           <i class="ph ph-telegram-logo text-xl"></i> Entrar no Telegram do MedCollab
                       </a>
                    </p>

                </section>

                <!-- 4. Central de Ajuda (Dúvidas) - FINAL -->
                <div class="info-card border-primary/20 bg-primary/5">
                    <div class="flex items-center gap-4">
                        <div class="p-3 bg-primary/10 rounded-xl text-primary md:flex hidden">
                            <i class="ph ph-question text-2xl"></i>
                        </div>
                        <div class="flex-1">
                            <h2 class="text-xl font-bold mb-1 text-primary">Dúvidas ou Dificuldades?</h2>
                            <p class="text-muted !text-left !mb-0 text-sm">Acesse nossa Central de Ajuda para perguntas frequentes, regras de votação e detalhes sobre privacidade.</p>
                        </div>
                        <a href="#/ajuda" class="btn btn-primary btn-sm px-4 whitespace-nowrap">Ir para Ajuda</a>
                    </div>
                </div>

                <!-- PWA Install (Contextual) -->
                <div id="about-pwa-card" class="info-card border-primary/30 bg-primary/5 hidden text-center md:text-left">
                    <div class="flex flex-col md:flex-row items-center gap-4">
                        <div class="p-3 bg-primary rounded-xl text-white">
                            <i class="ph ph-download-simple text-2xl"></i>
                        </div>
                        <div class="flex-1">
                            <h2 class="text-xl font-bold mb-1">Instalar Aplicativo (PWA)</h2>
                            <p class="text-muted !text-left !mb-0 text-sm">Acesse a Agenda com um clique pela sua tela de início, com carregamento instantâneo e ícone dedicado.</p>
                        </div>
                        <button id="btn-install-pwa-about" class="btn btn-primary btn-sm px-6">Instalar Agora</button>
                    </div>
                </div>

                <!-- Rodapé Híbrido -->
                <div class="mt-12 pb-12 flex flex-col items-center gap-4 opacity-90">
                    <div class="flex items-center gap-2 text-primary">
                        <span class="font-bold text-lg tracking-wide">MedCollab</span>
                        <span class="text-muted font-normal text-sm ml-1">• ${new Date().getFullYear()}</span>
                    </div>

                    <button id="btn-show-changelog" class="btn btn-outline btn-sm font-mono flex items-center gap-2" title="Ver Histórico de Versões">
                        <i class="ph ph-git-commit"></i> Versão ${APP_VERSION}
                    </button>
                    
                    <div class="mt-4 flex flex-col items-center justify-center gap-1 text-xs text-muted opacity-80">
                        <p>Conteúdo textual licenciado sob <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">CC-BY-NC-SA 4.0</a></p>
                        <p>Software licenciado sob <a href="https://polyformproject.org/licenses/strict/1.0.0" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">PolyForm Strict 1.0.0</a></p>
                        <p>Banco de dados licenciado sob <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">ODbL 1.0</a></p>
                    </div>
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
        const { obfuscate } = await import('../utils/ui-obfuscator.js');

        modal.open('📜 Histórico de Versões', '<div class="text-center p-4">Carregando histórico...</div>');

        try {
            const response = await fetch('./docs/05_history/changelog.md');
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
