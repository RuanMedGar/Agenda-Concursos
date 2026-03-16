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
     * Categoriza o dispositivo em Tiers de capacidade (Onda 1 - P2P Sharding)
     * Tier 1: Light Node (Mobile) - Limite agressivo de conexões.
     * Tier 2: Regular Node (Desktop/Laptop comum) - Participação moderada.
     * Tier 3: Supernode (Workstations/Servidores) - Ancoragem da rede.
     * @returns {number} 1, 2 ou 3
     */
    getDeviceTier() {
        // Detecção de Mobile é o critério principal de exclusão para Supernodes
        if (this.isMobile()) return 1;

        const cores = navigator.hardwareConcurrency || 2;

        // navigator.deviceMemory não é suportado em todos os browsers (ex: Firefox/Safari)
        let memory = navigator.deviceMemory;

        // Se a memória for desconhecida, fazemos uma estimativa conservadora baseada em cores
        if (memory === undefined || memory === null) {
            // Em PCs modernos, 4+ cores geralmente indicam uma máquina Tier 2+
            memory = cores >= 4 ? 4 : 2;
        }

        // Supernode (Tier 3): Desktop potente (8+ cores e 8GB+ RAM)
        if (cores >= 8 && memory >= 8) return 3;

        // Regular Node (Tier 2): Outros desktops/laptops
        return 2;
    },

    /**
     * Retorna um objeto com métricas detalhadas de hardware para o handshake P2P.
     * @async
     * @returns {Promise<Object>}
     */
    async getHardwareScore() {
        let batteryLevel = null;
        let isCharging = true;

        try {
            // API de bateria não é suportada em todos os browsers/contextos (ex: iOS)
            if (navigator.getBattery) {
                const battery = await navigator.getBattery();
                batteryLevel = battery.level;
                isCharging = battery.charging;
            }
        } catch (e) {
            console.debug('[DeviceUtils] Falha ao obter dados de bateria:', e.message);
        }

        return {
            tier: this.getDeviceTier(),
            cores: navigator.hardwareConcurrency || 'unknown',
            memory: navigator.deviceMemory || 'unknown',
            battery: batteryLevel,
            isCharging: isCharging,
            platform: navigator.platform
        };
    },

    /**
     * Determina se o dispositivo atual é um nó de confiança (Tier 2 ou 3)
     * @returns {boolean}
     */
    isSupernodeCapable() {
        return this.getDeviceTier() >= 2;
    }
};
