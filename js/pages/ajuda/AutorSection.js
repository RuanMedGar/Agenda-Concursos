/**
 * AutorSection.js
 * Subcomponente com informações sobre o autor na página de Ajuda/Sobre.
 * Estilizado para ser 100% consistente com as demais seções.
 */
export const AutorSection = {
    /**
     * Renderiza o HTML da seção Sobre o Autor.
     * @param {boolean} collapsed - Estado de colapso da seção.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- Sobre o Autor -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-autor">
                    <h2 class="info-card-title m-0"><i class="ph ph-user"></i> Sobre o Autor</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <p class="mt-4">
                        <strong>👨‍⚕️&&👨‍💻 Oi, aqui é o Ruan!</strong> 
                    </p>
                    <p class="mt-4">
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
                </div>
            </section>
        `;
    }
};
