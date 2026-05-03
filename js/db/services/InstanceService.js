/**
 * @file InstanceService.js
 * @description Gerenciador de unicidade de instância usando Web Locks API.
 * Garante que apenas uma aba gerencie a rede P2P (Líder), economizando recursos e evitando duplicidade.
 */

export const InstanceService = {
    /** @type {boolean} Indica se esta aba é a atual líder da rede */
    isLeader: false,

    /**
     * Tenta assumir a liderança da instância do P2P.
     * @param {Function} onLeader Callback disparado quando a aba ganha o lock de liderança.
     */
    async runAsLeader(onLeader) {
        if (!navigator.locks) {
            console.warn('[InstanceService] Web Locks API não disponível. Operando em modo de redundância (Multi-Instance).');
            return onLeader();
        }

        console.log('[InstanceService] 🔥 Solicitando liderança P2P para esta aba...');

        // Solicita um lock exclusivo
        return navigator.locks.request('agenda-residencia-p2p-lock', async (lock) => {
            this.isLeader = true;
            console.log('[InstanceService] 👑 Liderança P2P assumida com sucesso.');
            
            // Notifica o sistema que esta aba agora é a líder e deve iniciar a rede
            await onLeader();

            // Mantém a Promise aberta "para sempre" para segurar o lock.
            // O navegador liberará o lock automaticamente se o usuário fechar a aba.
            return new Promise((resolve) => {
                // Fica em loop/espera infinita enquanto a aba estiver ativa.
                window.addEventListener('pagehide', () => resolve(), { once: true });
            });
        });
    },

    /**
     * Retorna o status de liderança desta aba.
     * @returns {boolean}
     */
    getIsLeader() {
        return this.isLeader;
    }
};
