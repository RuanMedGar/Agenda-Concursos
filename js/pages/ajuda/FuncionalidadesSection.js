/**
 * FuncionalidadesSection.js
 * Subcomponente de Principais Funcionalidades da Central de Ajuda.
 */
export const FuncionalidadesSection = {
    /**
     * Renderiza o HTML da seção de Principais Funcionalidades.
     * @param {boolean} collapsed - Se a seção está recolhida ou não.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- Principais Funcionalidades -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-funcionalidades">
                    <h2 class="info-card-title m-0">🚀 Principais Funcionalidades</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <div class="info-grid">
                        <div class="info-grid-item">
                            <h4>📅 Minha Agenda</h4>
                            <p>Acompanhe <strong>apenas os certames que você marcou interesse</strong>. Tenha uma <strong>linha do tempo clara</strong> de provas e inscrições personalizada.</p>
                        </div>
                        <div class="info-grid-item">
                            <h4>🏠 Certames</h4>
                            <p>Explore <strong>todos os editais disponíveis</strong> no ecossistema. Veja detalhes de instituições e programas.</p>
                        </div>
                        <div class="info-grid-item">
                            <h4>🗳️ Votações</h4>
                            <p>O <strong>coração do app</strong>. Aqui você <strong>aprova ou rejeita propostas</strong> da comunidade.</p>
                        </div>
                        <div class="info-grid-item">
                            <h4>🏢 Instituições</h4>
                            <p>Veja o catálogo completo de instituições médicas, seus detalhes e todos os editais cadastrados para cada uma.</p>
                        </div>
                        <div class="info-grid-item">
                            <h4>🩺 Programas</h4>
                            <p>Consulte a lista de especialidades e seus requisitos.</p>
                        </div>
                        <div class="info-grid-item">
                            <h4>👤 Minhas Informações</h4>
                            <p>Gerencie sua <strong>identidade na rede</strong> e controle seus <strong>dados locais</strong>.</p>
                        </div>
                    </div>
                </div>
            </section>
        `;
    }
};
