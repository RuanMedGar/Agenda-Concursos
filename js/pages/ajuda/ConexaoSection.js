/**
 * ConexaoSection.js
 * Subcomponente de Modos de Conexão da Central de Ajuda.
 */
export const ConexaoSection = {
    /**
     * Renderiza o HTML da seção de Modos de Conexão.
     * @param {boolean} collapsed - Se a seção está recolhida ou não.
     * @returns {string} HTML markup.
     */
    render(collapsed) {
        return `
            <!-- Modos de Conexão -->
            <section class="info-card section-collapsible ${collapsed ? 'collapsed' : ''}">
                <div class="section-header flex items-center justify-between pointer" id="btn-toggle-conexao">
                    <h2 class="info-card-title m-0">🌐 Modos de Conexão</h2>
                    <i class="ph ph-caret-${collapsed ? 'down' : 'up'} text-muted"></i>
                </div>
                <div class="section-content" style="display: ${collapsed ? 'none' : 'block'}">
                    <p>
                        O sistema utiliza uma arquitetura híbrida para garantir que você nunca fique sem informação:
                    </p>
                    <div class="info-list space-y-4">
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-green-700 font-bold text-xs">P2P</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Conexão Direta</h4>
                                <p class="!text-left text-sm opacity-80">
                                    É o estado ideal. Seus dados são trocados diretamente com outros usuários online agora. É a forma mais rápida, segura e privada de colaborar.
                                </p>
                            </div>
                        </div>

                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-yellow-700 font-bold text-xs">🔍</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Single-Channel Survivor</h4>
                                <p class="!text-left text-sm opacity-80">
                                    Nosso motor de rede inteligente desliga conexões desnecessárias em celulares para <strong>economizar sua bateria</strong>, mantendo apenas o mínimo para não perder o contato com a malha.
                                </p>
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-purple-700 font-bold text-xs">💻</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Supernodes (Desktops)</h4>
                                <p class="!text-left text-sm opacity-80">
                                    Computadores atuam como pilares da rede, mantendo sinalizações constantes para ajudar novos usuários a se encontrarem, permitindo que os celulares descansem.
                                </p>
                            </div>
                        </div>
                        <div class="flex gap-3">
                            <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                        <span class="text-blue-700 font-bold text-xs text-center">☁️</span>
                            </div>
                            <div>
                                <h4 class="font-bold text-primary">Modo Nuvem</h4>
                                <p class="!text-left text-sm opacity-80">
                                    Se você estiver sozinho na rede, o sistema busca na nuvem as atualizações enviadas por outros usuários anteriormente, garantindo que nada escape.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        `;
    }
};
