/**
 * ProjetoSection.js
 * Subcomponente explicativo sobre o projeto na página de Ajuda/Sobre.
 * Estilizado para ser 100% consistente com as demais seções.
 */
export const ProjetoSection = {
    /**
     * Renderiza o HTML da seção Sobre o Projeto.
     * @param {boolean} collapsed - Estado de colapso da seção.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- O que é o projeto -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-projeto">
                    <h2 class="info-card-title m-0"><i class="ph ph-info"></i> O que é a Agenda Residência?</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                     <p class="mt-4">
                        A <strong>Agenda Residência</strong> é uma <strong>agenda compartilhada</strong> dos certames de residência do Brasil. Você <strong>edita uma vez, todos se beneficiam</strong>. Outra pessoa edita por você, você recebe <strong>mastigadinho</strong> na sua agenda resumida. 🤝
                        Para evitar espertinhos, <strong>tudo é votado</strong> antes da aprovação. Basicamente, uma <strong>agenda por pares</strong>. ⚖️
                     </p>
                     <p>
                        A <strong>Agenda Residência</strong> é uma ferramenta <strong>descentralizada e colaborativa</strong> projetada para reunir informações sobre os processos seletivos de residência médica no Brasil em um único lugar e <strong>encerrar o edital-hell</strong>. 🛡️
                    </p>
                    <p>
                        Diferente de sistemas tradicionais, os <strong>dados residem nos navegadores dos usuários</strong> e a sincronização ocorre conforme a gente se conecta. Quanto mais gente online, mais os dados estarão seguros e disponíveis para todos. 🌐
                    </p>
                </div>
            </section>
        `;
    }
};
