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

        // Se for Mobile, vamos checar a bateria se a API estiver disponível
        if ('getBattery' in navigator) {
            try {
                const battery = await navigator.getBattery();
                // Se a bateria estiver carregando ou acima de 80%, pode ser um Supernode temporário
                if (battery.charging || battery.level >= 0.8) {
                    return true;
                }
            } catch (error) {
                console.warn('[DeviceUtils] Não foi possível ler o status da bateria:', error);
            }
        }

        // Caso contrário, é um Light Node (para economizar bateria)
        return false;
    }
};
