export class Modal {
    constructor() {
        this.overlay = document.getElementById('modal-overlay');
        this.modal = document.getElementById('modal');
        this.titleEl = document.getElementById('modal-title');
        this.bodyEl = document.getElementById('modal-body');
        this.footerEl = document.getElementById('modal-footer');
        this.closeBtn = document.getElementById('modal-close');
        
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }
        
        if (this.overlay) {
            this.overlay.addEventListener('click', (e) => {
                if (e.target === this.overlay) this.close();
            });
        }
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) this.close();
        });
    }

    open(title, content, footer = '') {
        if (!this.overlay || !this.modal) return;
        
        this.titleEl.textContent = title;
        this.bodyEl.innerHTML = content;
        this.footerEl.innerHTML = footer;
        
        this.overlay.classList.add('active');
    }

    close() {
        if (!this.overlay) return;
        this.overlay.classList.remove('active');
    }

    isOpen() {
        return this.overlay?.classList.contains('active');
    }

    setTitle(title) {
        if (this.titleEl) this.titleEl.textContent = title;
    }

    setBody(content) {
        if (this.bodyEl) this.bodyEl.innerHTML = content;
    }

    setFooter(content) {
        if (this.footerEl) this.footerEl.innerHTML = content;
    }
}

export const modal = new Modal();
