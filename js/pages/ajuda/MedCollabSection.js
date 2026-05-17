/**
 * MedCollabSection.js
 * Subcomponente explicativo sobre a visão MedCollab e comunidade na página Sobre.
 * Estilizado para ser 100% consistente com as demais seções.
 */
export const MedCollabSection = {
    /**
     * Renderiza o HTML da seção MedCollab.
     * @param {boolean} collapsed - Estado de colapso da seção.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- MedCollab -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-medcollab">
                    <h2 class="info-card-title m-0"><i class="ph ph-globe"></i> MedCollab e Comunidade</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <p class="mt-4">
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
                </div>
            </section>
        `;
    }
};
