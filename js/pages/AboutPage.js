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
        await this.render(container);
        this.bindEvents();
    }

    unmount() { }

    /**
     * Renderiza o conteúdo da página "Sobre".
     * @param {HTMLElement} container 
     */
    async render(container) {
        container.innerHTML = `
            <div class="max-w-4xl mx-auto">
                <div class="page-header">
                    <h1 class="page-title">ℹ️ Sobre o Projeto</h1>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">(👨‍⚕️&&👨‍💻) Sobre o Autor (Oi, aqui é o Ruan!)</h2>
                    <p class="mb-4">
                        Meu nome é <strong>Ruan Garcia de Medeiros</strong>, sou Médico, formado pela UFRN e, ao mesmo tempo, Desenvolvedor Web.
                        Sempre gostei muito de cuidar dos meus pacientes. E sempre gostei de desenvolver aplicações nas horas vagas. 
                        Ter interesse por áreas tão distintas já foi motivo de conflito, afinal, o mundo faz pressão para que sejamos uma coisa só. Ultraespecialistas que chama. 
                        Mas hoje eu entendo que essas duas áreas não são intrinsecamente separadas.
                        Ambas podem andar juntas. Ambas bebem de fontes muito semelhantes de conhecimento:
                        O que são protocolos clínicos se não algoritmos de como investigar e tratar doenças, por exemplo?
                        O que é debugar se não uma investigação minuciosa em busca de um diagnóstico e tratamento em um código adoecido?
                        E bem, se tem uma coisa que nossa área precisa é de bons sistemas de informação. Quantas vezes você já quis matar um sistema de prontuário?
                        Foi nesse sentido que eu me reconciliei com minhas duas habilidades.
                    </p>
                    <p class="mb-4">
                        Este ano fiz várias provas de residência. Estudei como nunca antes.
                        No entanto, percebi que, além da dificuldade inerente da prova, da competição cada vez mais acirrada e, de muitas vezes lutar comigo mesmo para continuar acreditando, eu tinha outro problema: <strong>lidar com editais.</strong>
                        MEU DEUS, cronogramas são um inferno! Cheios de detalhes, nem todas etapas interessam pra todo mundo, cada edital tem o seu... Isso quando não muda de uma hora pra outra.
                        Se você faz ao menos 3 provas, já tem um mar de datas pra dar conta. E vai gastar muito tempo lendo do edital, transferindo informação pra agenda... Atualizando página de certame. 
                        E foi aí que percebi: Todo R0 faz isso. Over and over again. Essa é a motivação raiz deste projeto!
                        Não precisamos fazer isso sozinhos, podemos compartilhar essa carga entre nós e forcar no que realmente importa: Bunda na cadeira. Bem, ao menos é isso que eu espero com a Agenda Residência.
                    </p>
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">ℹ️ O que é a Agenda Residência?</h2>
                     <p class="mb-4">
                        A <strong>Agenda Residência</strong> é isso, uma agenda compartilhada dos certames de residência do Brasil. Você edita uma vez, todos se beneficiam. Outra pessoa edita por você, você recebe mastigadinho na sua agenda resumida. 
                        Para evitar espertinhos, tudo é votado antes aprovação. Uma agenda por pares. 
                    </p>
                     <p class="mb-4">
                        A <strong>Agenda Residência</strong> é uma ferramenta descentralizada e colaborativa projetada para reunir informações sobre os processos seletivos de residência médica no Brasil em um único lugar e encerrar o edital-hell.
                    </p>
                    <p>
                        Diferente de sistemas tradicionais, aqui não há servidor central. Os dados residem nos navegadores dos usuários via <strong>P2P</strong> e sincronização em tempo real.
                    </p>
        
                    <p>
                       A Agenda residência faz parte de uma visão maior que eu chamo de <strong>MedCollab</strong>, uma tentativa de priorizar a colaboração e o conhecimento compartilhado entre médicos e estudantes de medicina, mesmo em um cenário tão competitivo.
                        Para centralizar os contatos de todos os projetos que venho desenvolvendo (e os que pretendo criar no futuro), criei este e-mail: <a href="mailto:medcollab@proton.me" class="text-primary hover:underline font-semibold">medcollab@proton.me</a>. Será um prazer trocar uma ideia! 🚀
                    </p>
                   
                    
                </div>

                <div class="card mb-6">
                    <h2 class="card-title mb-4">🚀 Principais Funcionalidades</h2>
                    <div class="space-y-4">
                        <div>
                            <h3 class="font-bold text-primary text-sm mb-1">📅 Minha Agenda</h3>
                            <p class="text-sm text-muted">Acompanhe apenas os certames que você marcou interesse. Tenha uma linha do tempo clara de provas, inscrições e resultados personalizada para você.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary text-sm mb-1">🏠 Certames</h3>
                            <p class="text-sm text-muted">Explore todos os editais disponíveis no ecossistema. Veja detalhes de instituições, programas oferecidos e datas críticas.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary text-sm mb-1">🗳️ Votações</h3>
                            <p class="text-sm text-muted">O coração do app. Aqui você aprova ou rejeita propostas da comunidade. Participe ativamente da manutenção da qualidade dos dados.</p>
                        </div>
                        <div>
                            <h3 class="font-bold text-primary text-sm mb-1">👤 Minhas Informações</h3>
                            <p class="text-sm text-muted">Gerencie sua identidade na rede (apelido e avatar) e controle seus dados locais. No futuro, você poderá exportar e importar seu histórico completo aqui.</p>
                        </div>
                    </div>
                </div>

                <div class="card mb-6 border-l-4 border-primary">
                    <h2 class="card-title mb-4">🔐 Privacidade e Sincronização</h2>
                    <p class="mb-4">
                        Por ser uma aplicação focada em privacidade e sem um servidor central, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>.
                    </p>
                    <div class="p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800 mb-4">
                        <strong>🌐 Natureza Replicativa:</strong> Por ser um sistema sem servidor central, as informações (como novos editais ou votos) se espalham quando os usuários se conectam entre si. Se você está offline ou sozinho na rede, poderá ver apenas os dados que já foram sincronizados anteriormente no seu dispositivo.
                    </div>
                    <div class="p-3 bg-white/5 rounded-lg border border-white/10 mb-4">
                        <h4 class="text-sm font-bold mb-2">⚠️ Limitação de Cross-Device</h4>
                        <p class="text-xs text-muted leading-relaxed">
                            Se você acessar a Agenda em outro celular ou computador, suas informações pessoais não aparecerão automaticamente, pois não há uma conta centralizada nas nuvens monitorando você.
                        </p>
                    </div>
                    <p class="text-sm">
                        Para solucionar isso, utilize a função de <strong>Exportar e Importar</strong> na página "Minhas Informações". Você pode gerar um arquivo com seus dados e carregá-lo em qualquer outro dispositivo para manter sua agenda sempre atualizada.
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

                <div class="text-center mt-8">
                    <span id="btn-show-changelog" class="badge badge-info px-3 py-1 font-mono text-sm shadow-sm cursor-pointer hover:opacity-80 transition-opacity" style="background: var(--primary); color: white;">
                        Versão 1.5.0 (Consolidação ✨)
                    </span>
                    <p class="text-muted text-xs mt-2">✨ MedCollab • ${new Date().getFullYear()}</p>
                </div>
            </div>
        `;
    }

    bindEvents() {
        const btn = this.container.querySelector('#btn-show-changelog');
        if (btn) {
            btn.addEventListener('click', () => this.abrirChangelog());
        }
    }

    async abrirChangelog() {
        // Importacao dinamica para evitar dependencias circulares
        const { modal } = await import('../components/Modal.js');
        const { obfuscate } = await import('../utils/ui-obfuscator.js');

        modal.open('📜 Histórico de Versões', '<div class="text-center p-4">Carregando histórico...</div>');

        try {
            const response = await fetch('./docs/history/changelog.md');
            if (!response.ok) throw new Error('Não foi possível carregar o arquivo.');

            const markdown = await response.text();

            // Simples parser de Markdown para o Changlog (Tópicos e Headers)
            let html = markdown
                .split('\n')
                .map(line => {
                    line = obfuscate(line); // Aplica ofuscação (Stage 5)
                    if (line.startsWith('## ')) return `<h3 class="text-primary font-bold mt-4 mb-2">${line.replace('## ', '')}</h3>`;
                    if (line.startsWith('### ')) return `<h4 class="font-bold mt-3 mb-1 text-sm text-gray-300">${line.replace('### ', '')}</h4>`;
                    if (line.startsWith('- ')) return `<div class="flex gap-2 text-sm mb-1 text-gray-400"><span>•</span><span>${line.replace('- ', '')}</span></div>`;
                    if (line.trim() === '---') return '<hr class="my-4 border-white/5">';
                    return line ? `<p class="text-sm text-gray-400">${line}</p>` : '';
                })
                .join('');

            modal.setBody(`<div class="changelog-container" style="max-height: 60vh; overflow-y: auto; padding-right: 0.5rem;">${html}</div>`);
        } catch (error) {
            console.warn('Erro ao carregar changelog via fetch:', error);
            modal.setBody(`
                <p class="text-danger">Erro ao carregar changelog do servidor.</p>
                <div class="mt-4">
                    <h3 class="text-primary font-bold">v1.5.0</h3>
                    <p class="text-sm">Consolidação de interface, sidebar dinâmica e pareamento P2P refinado.</p>
                </div>
            `);
        }
    }
}
