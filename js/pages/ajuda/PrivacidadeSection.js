/**
 * PrivacidadeSection.js
 * Subcomponente de Privacidade e Sincronização da Central de Ajuda.
 */
export const PrivacidadeSection = {
    /**
     * Renderiza o HTML da seção de Privacidade e Sincronização.
     * @param {boolean} collapsed - Se a seção está recolhida ou não.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- Privacidade e Sincronização -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-privacidade">
                    <h2 class="info-card-title m-0">🔐 Privacidade e Sincronização</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <p>
                        Por ser uma aplicação <strong>focada em privacidade</strong>, seus dados pessoais (preferências da agenda, apelido e avatar) são armazenados <strong>exclusivamente no seu dispositivo atual</strong>. 📱
                    </p>
                    <p>
                        <strong>🌐 Natureza Replicativa:</strong> As informações (como novos editais ou votos) se <strong>espalham</strong> quando os usuários se conectam entre si. Se você está <strong>offline</strong> ou sozinho na rede, poderá ver apenas os dados que já foram <strong>sincronizados anteriormente</strong> no seu dispositivo.
                    </p>
                    <p>
                        <strong>⚠️ Limitação de Cross-Device:</strong> Seus dados pessoais não aparecem automaticamente em novos aparelhos. Para sincronizá-los, acesse <a href="#/perfil" class="text-primary hover:underline font-bold">Minhas Informações</a> em ambos os dispositivos simultaneamente. Clique em <strong>Criar Pareamento</strong> em um deles e aponte a câmera ou digite o código no outro. Seus dados serão mesclados de forma segura, direta e privada.
                    </p>
                </div>
            </section>
        `;
    }
};
