/**
 * @file deviceUtils.js
 * @description Utilitários para detecção de capacidades do dispositivo e classificação na rede P2P.
 */

export const DeviceUtils = {
    /**
     * Versão robusta (2026-Ready) para detecção de dispositivos móveis.
     * Considera User Agent Data (Moderna), Touch Points e Regex (Legada).
     * Resolve o problema de iPads Pro que se identificam como Macintosh.
     * @returns {boolean}
     */
    isMobile() {
        // 1. Tenta a API User Agent Data (Moderna, Chromium)
        if (navigator.userAgentData) {
            return navigator.userAgentData.mobile;
        }

        // 2. Fallback por detecção de toque (Crucial para dispositivos Safari/iOS modernos)
        const hasTouch = (
            'ontouchstart' in window ||
            navigator.maxTouchPoints > 0 ||
            navigator.msMaxTouchPoints > 0
        );

        // 3. Fallback de RegExp clássica (Firefox e Browsers antigos)
        const uaMatch = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        // 4. Critério de Tamanho (Opicional, mas ajuda com tablets híbridos)
        const isNarrow = window.innerWidth <= 1024;

        // Combinatória: Se tem toque E é estreito, é mobile. Ou se a UA confirmou.
        return uaMatch || (hasTouch && isNarrow);
    },

    /**
     * Determina se o dispositivo atual tem capacidade para atuar como Supernode.
     * @returns {Promise<boolean>}
     */
    async isSupernodeCapable() {
        const isMobile = this.isMobile();

        // Se for Desktop, assume que é Supernode
        if (!isMobile) {
            return true;
        }

        // Se for Mobile, retorna false. 
        // Celulares sofrem suspensão agressiva de conexões pelo SO, não devem ancorar a rede.
        return false;
    }
};
