/**
 * @file pageUtils.js
 * @description Centraliza utilitários comuns a controladores de página (Page Controllers).
 */

import { Toast } from '../components/Toast.js';

export const PageUtils = {
    /**
     * Sanitiza texto para evitar XSS.
     * @param {string} text 
     * @returns {string}
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Configura o FAB (Floating Action Button) via CustomEvent.
     * @param {boolean} show 
     * @param {Function} action 
     * @param {string} icon 
     * @param {string} title 
     */
    setupFAB(show, action = null, icon = '', title = '') {
        window.dispatchEvent(new CustomEvent('update-fab', {
            detail: { show, action, icon, title }
        }));
    },

    /**
     * Helper para copiar o link de um certame para a área de transferência.
     * @param {string} certameId 
     * @param {HTMLElement} btn - Botão que disparou a ação (para feedback visual).
     */
    copyCertameLink(certameId, btn) {
        const url = `${window.location.origin}${window.location.pathname}#/certames?id=${certameId}`;

        navigator.clipboard.writeText(url).then(() => {
            Toast.success('Link copiado! 🔗');
            if (btn) {
                const icon = btn.querySelector('i');
                if (icon) {
                    const originalClass = icon.className;
                    icon.className = 'ph ph-check-circle';
                    icon.style.color = 'var(--success)';
                    setTimeout(() => {
                        icon.className = originalClass;
                        icon.style.color = '';
                    }, 2000);
                }
            }
        }).catch(err => {
            console.error('Erro ao copiar link:', err);
            Toast.error('Erro ao copiar link.');
        });
    },

    /**
     * Gerencia eventos de menus kebab (abrir/fechar e fechar ao clicar fora).
     * @param {HTMLElement|Document} container - Container onde buscar kebabs.
     */
    bindKebabEvents(container = document) {
        container.querySelectorAll('.kebab-trigger:not([data-kebab-bound])').forEach(trigger => {
            trigger.setAttribute('data-kebab-bound', 'true');
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const menu = trigger.parentElement;

                document.querySelectorAll('.kebab-menu.active').forEach(m => {
                    if (m !== menu) m.classList.remove('active');
                });

                menu.classList.toggle('active');
            });
        });

        // Evento global para fechar kebabs ao clicar fora (apenas uma vez)
        if (!window._kebabOutsideBound) {
            document.addEventListener('click', () => {
                document.querySelectorAll('.kebab-menu.active').forEach(m => m.classList.remove('active'));
            });
            window._kebabOutsideBound = true;
        }
    }
};

