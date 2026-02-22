export class Toast {
    static show(mensagem, tipo = 'info', duracao = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${tipo}`;
        
        const iconos = {
            success: '✅',
            error: '❌',
            info: 'ℹ️',
            warning: '⚠️'
        };
        
        toast.innerHTML = `
            <span>${iconos[tipo] || iconos.info}</span>
            <span>${mensagem}</span>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, duracao);
    }

    static success(mensagem) {
        this.show(mensagem, 'success');
    }

    static error(mensagem) {
        this.show(mensagem, 'error');
    }

    static info(mensagem) {
        this.show(mensagem, 'info');
    }

    static warning(mensagem) {
        this.show(mensagem, 'warning');
    }
}
