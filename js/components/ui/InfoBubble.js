/**
 * InfoBubble.js
 * Componente de ajuda contextual (tooltips).
 * Fornece explicações rápidas sobre termos técnicos integradas ao HelpMap.
 */

import { HelpMap } from '../../utils/help-map.js';

export class InfoBubble {
    /**
     * Adiciona um InfoBubble a um elemento.
     * @param {string} termKey - Chave do termo no HelpMap.
     * @param {HTMLElement|string} target - Elemento ou ID onde o bubble será inserido.
     * @param {Object} options - Opções extras (posição, ícone, etc).
     */
    static inject(termKey, target, options = {}) {
        const helpData = HelpMap[termKey];
        if (!helpData) {
            console.warn(`[InfoBubble] Termo "${termKey}" não encontrado no HelpMap.`);
            return;
        }

        const targetEl = typeof target === 'string' ? document.getElementById(target) : target;
        if (!targetEl) return;

        const container = document.createElement('span');
        container.className = `info-bubble-container ${options.placement || ''}`;

        const trigger = document.createElement('span');
        trigger.className = 'info-bubble-trigger';
        trigger.innerHTML = options.icon || '<i class="ph ph-question"></i>';

        const tooltip = document.createElement('div');
        tooltip.className = `info-bubble-tooltip ${options.placement || ''}`;
        tooltip.innerHTML = `
            <h4><i class="ph ph-info"></i> ${helpData.title}</h4>
            <p>${helpData.summary}</p>
            <a href="${helpData.link}" class="info-bubble-link">
                Saiba mais na Central de Ajuda <i class="ph ph-arrow-right"></i>
            </a>
        `;

        container.appendChild(trigger);
        container.appendChild(tooltip);

        // Suporte para Mobile (click para manter aberto)
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const wasActive = container.classList.contains('active');

            // Fecha todos os outros bubbles
            document.querySelectorAll('.info-bubble-container.active').forEach(b => b.classList.remove('active'));

            if (!wasActive) {
                container.classList.add('active');
            }
        });

        // Fecha ao clicar fora
        document.addEventListener('click', () => {
            container.classList.remove('active');
        });

        targetEl.appendChild(container);

        return container;
    }

    /**
     * Escaneia o DOM em busca de marcadores de ajuda e injeta os bubbles.
     * Use data-help="chave-do-termo" em qualquer elemento.
     */
    static scan() {
        const targets = document.querySelectorAll('[data-help]');
        targets.forEach(el => {
            const key = el.getAttribute('data-help');
            const placement = el.getAttribute('data-placement');
            if (key && !el.querySelector('.info-bubble-container')) {
                this.inject(key, el, { placement });
            }
        });
    }

}
