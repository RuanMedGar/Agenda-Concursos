/**
 * @file deviceUtils.js
 * @description Utilitários para detecção de capacidades do dispositivo e classificação na rede P2P.
 */

export const DeviceUtils = {
    /**
     * Determina se o dispositivo atual tem capacidade para atuar como Supernode.
     * Critérios:
     * - Desktop/PC geralmente são promovidos a Supernode.
     * - Dispositivos móveis são Light Nodes por padrão, a menos que estejam conectados à tomada com bateria alta.
     * @returns {Promise<boolean>}
     */
    async isSupernodeCapable() {
        // Detecta através do user agent se o dispositivo é mobile
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        // Se for Desktop, assume que é Supernode
        if (!isMobile) {
            return true;
        }

        // Se for Mobile, retorna estritamente false. 
        // Celulares sofrem suspensão agressiva de conexões pelo SO, não devem ancorar a rede.
        return false;
    }
};
