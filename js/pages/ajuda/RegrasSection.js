/**
 * RegrasSection.js
 * Subcomponente de Regras de Funcionamento da Central de Ajuda.
 */
export const RegrasSection = {
    /**
     * Renderiza o HTML da seção de Regras de Funcionamento.
     * @param {boolean} collapsed - Se a seção está recolhida ou não.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- Regras de Funcionamento -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-regras">
                    <h2 class="info-card-title m-0">⚖️ Regras de Funcionamento</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <p>
                        Toda mudança no ecossistema da Agenda é <strong>decidida pela comunidade</strong>. O sistema utiliza <strong>Consenso Distribuído</strong> com regras específicas para garantir a <strong>integridade dos dados</strong>:
                    </p>
                    <div class="info-grid">
                        <div class="info-grid-item text-center">
                            <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Criação</span>
                            <span class="text-2xl font-bold text-primary">50%</span>
                            <span class="block text-muted mt-1 text-xs">Metade dos votos</span>
                        </div>
                        <div class="info-grid-item text-center">
                            <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Edição</span>
                            <span class="text-2xl font-bold text-primary">33%</span>
                            <span class="block text-muted mt-1 text-xs">1/3 dos votos</span>
                        </div>
                        <div class="info-grid-item text-center">
                            <span class="block uppercase text-muted mb-1 text-[10px] font-bold tracking-wider">Exclusão</span>
                            <span class="text-2xl font-bold text-primary">66%</span>
                            <span class="block text-muted mt-1 text-xs">2/3 dos votos</span>
                        </div>
                    </div>
                    <ul class="info-list">
                        <li>
                            <span class="bullet text-primary">●</span>
                            <span><strong>Quórum Mínimo:</strong> Uma votação só é válida após atingir pelo menos <strong>5 votos</strong>. 🗳️</span>
                        </li>
                        <li>
                            <span class="bullet text-primary">●</span>
                            <span><strong>Duração e Consenso:</strong> As votações duram até 24h, mas são encerradas <strong>imediatamente</strong> assim que o quórum e o percentual necessário são atingidos. ⏱️</span>
                        </li>
                        <li>
                            <span class="bullet text-primary">●</span>
                            <span><strong>Justificativa Técnica:</strong> É <strong>obrigatório</strong> descrever o motivo da alteração (máx. 140 caracteres) para orientar os pares. 📝</span>
                        </li>
                    </ul>
                </div>
            </section>
        `;
    }
};
