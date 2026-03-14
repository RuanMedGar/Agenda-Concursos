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

                <div class="card mb-6">
                    <h2 class="card-title mb-4">⚖️ Regras de Funcionamento</h2>
                    <p class="mb-4">
                        Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                    </p>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block uppercase text-muted mb-1">Criação</span>
                            <span class="font-bold text-primary">50%</span>
                            <span class="block text-muted mt-1">Metade dos votos</span>
                        </div>
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block uppercase text-muted mb-1">Edição</span>
                            <span class="font-bold text-primary">33%</span>
                            <span class="block text-muted mt-1">1/3 dos votos</span>
                        </div>
                        <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                            <span class="block uppercase text-muted mb-1">Exclusão</span>
                            <span class="font-bold text-primary">66%</span>
                            <span class="block text-muted mt-1">2/3 dos votos</span>
                        </div>
                    </div>
                    <ul class="space-y-3">
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                        </li>
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                        </li>
                        <li class="flex items-start gap-2">
                            <span class="text-primary">●</span>
                            <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                        </li>
                    </ul>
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
                    <h2 class="card-title mb-4">🚀 Principais Funcionalidades</h2>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <h3 class="font-bold text-primary mb-1">📅 Minha Agenda</h3>
                            <p class="text-muted">Acompanhe <strong>apenas os certames que você marcou interesse</strong>. Tenha uma <strong>linha do tempo clara</strong> de provas e inscrições personalizada.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary mb-1">🏠 Certames</h3>
                            <p class="text-muted">Explore <strong>todos os editais disponíveis</strong> no ecossistema. Veja detalhes de instituições e programas.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary mb-1">🗳️ Votações</h3>
                            <p class="text-muted">O <strong>coração do app</strong>. Aqui você <strong>aprova ou rejeita propostas</strong> da comunidade.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary mb-1">👤 Minhas Informações</h3>
                            <p class="text-muted">Gerencie sua <strong>identidade na rede</strong> e controle seus <strong>dados locais</strong>.</p>
                        </div>
                    </div>
                </div>

                <div class="card mb-6 border-l-4 border-primary">
                    <h2 class="card-title mb-4">🔐 Privacidade e Sincronização</h2>
                    <p class="mb-4">
                        Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                    </p>
                    <div class="p-3 bg-blue-50 border border-blue-100 rounded-lg text-blue-800 mb-4">
                        <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                    </div>
                    <div class="p-3 bg-white/5 rounded-lg border border-white/10 mb-4">
                        <h4 class="font-bold mb-2">⚠️ Limitação de Cross-Device</h4>
                        <p class="text-muted leading-relaxed">
                            Se você acessar a Agenda em outro celular ou computador, suas informações pessoais <strong>não aparecerão automaticamente</strong>, pois não há uma conta centralizada nas nuvens monitorando você. Mas você pode <strong>sincronizar ou exportar</strong> seus dados, afinal, <strong>eles são só seus</strong>. 🗝️
                        </p>
                    </div>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">🌐 Modos de Conexão</h2>
                    <p class="mb-4">
                        O sistema utiliza uma arquitetura híbrida para garantir que você nunca fique sem informação:
                    </p>
                    <div class="space-y-4">
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                <span class="text-green-700 font-bold">P2P</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Conexão Direta</h4>
                                <p class="text-muted leading-relaxed">
                                    É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora. É a forma mais rápida, segura e privada de colaborar.
                                </p>
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                <span class="text-blue-700 font-bold">☁️</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Modo Nuvem</h4>
                                <p class="text-muted leading-relaxed">
                                    Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas por outros usuários anteriormente, garantindo que nada escape.
                                </p>
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                <span class="text-yellow-700 font-bold">🔍</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Single-Channel Survivor</h4>
                                <p class="text-muted leading-relaxed">
                                    Nosso motor de rede inteligente desliga conexões desnecessárias em celulares para <strong>economizar sua bateria</strong>, mantendo apenas o mínimo para não perder o contato com a malha.
                                </p>
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                <span class="text-purple-700 font-bold">💻</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Supernodes (Desktops)</h4>
                                <p class="text-muted leading-relaxed">
                                    Computadores atuam como pilares da rede, mantendo sinalizações constantes para ajudar novos usuários a se encontrarem, permitindo que os celulares descansem.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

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
