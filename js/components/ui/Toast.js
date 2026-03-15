/**
 * @file Toast.js
 * @description Componente de interface para exibicao de mensagens efemeras (Toasts).
 * Fornece feedback visual ao usuario sobre o sucesso ou falha de operacoes,
 * alem de alertas informativos do sistema.
 */

/**
 * @class Toast
 * @description Classe utilitaria estatica para gerenciar a exibicao de notificacoes Toast.
 */
export class Toast {
    /**
     * Cria e exibe uma notificacao na tela.
     * @static
     * @param {string} mensagem - O texto a ser exibido.
     * @param {string} [tipo='info'] - O nivel de alerta ('success', 'error', 'info', 'warning').
     * @param {number} [duracao=3000] - Tempo em milissegundos antes da mensagem desaparecer.
     */
    static show(mensagem, tipo = 'info', duracao = 3000) {
        // Registra no console para que o sistema de logs capture
        if (tipo === 'error') console.error(`[Toast] ${mensagem}`);
        else if (tipo === 'warning') console.warn(`[Toast] ${mensagem}`);
        else console.log(`[Toast] ${mensagem}`);

        // Busca o container fixo definido no index.html
        const container = document.getElementById('toast-container');
        if (!container) return;

        // Cria o elemento da notificacao
        const toast = document.createElement('div');
        toast.className = `toast ${tipo}`;

        // Mapeamento de icones visuais por tipo de mensagem
        const iconos = {
            success: '✅',
            error: '❌',
            info: 'ℹ️',
            warning: '⚠️'
        };

        // Define o conteudo interno com icone e texto
        toast.innerHTML = `
            <span>${iconos[tipo] || iconos.info}</span>
            <span>${mensagem}</span>
        `;

        // Adiciona ao DOM (container fixo)
        container.appendChild(toast);

        /**
         * Gerencia o ciclo de vida do elemento.
         * Agenda a animacao de saida e a remocao fisica do DOM.
         */
        setTimeout(() => {
            // Reaproveita a animacao de entrada em modo reverso se suportado pelo CSS
            toast.style.animation = 'slideIn 0.3s ease reverse';
            // Remove o elemento apos o termino da animacao de 300ms
            setTimeout(() => toast.remove(), 300);
        }, duracao);
    }

    /**
     * Atalho para notificacao de sucesso.
     * @param {string} mensagem 
     */
    static success(mensagem) {
        this.show(mensagem, 'success');
    }

    /**
     * Atalho para notificacao de erro.
     * @param {string} mensagem 
     */
    static error(mensagem) {
        this.show(mensagem, 'error');
    }

    /**
     * Atalho para notificacao informativa.
     * @param {string} mensagem 
     */
    static info(mensagem) {
        this.show(mensagem, 'info');
    }

    /**
     * Atalho para notificacao de alerta.
     * @param {string} mensagem 
     */
    static warning(mensagem) {
        this.show(mensagem, 'warning');
    }
}

