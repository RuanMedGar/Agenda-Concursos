/**
 * Utility for rendering UI loading and empty states consistently.
 * Aligned with the 'Skeleton Loaders & Empty States' plan.
 */
export const UIStates = {
    /**
     * Generates a skeleton for a table list.
     * @param {number} rows 
     * @param {number} cols 
     * @returns {string} HTML string
     */
    tableSkeleton(rows = 5, cols = 4) {
        let html = '';
        for (let i = 0; i < rows; i++) {
            html += `<div class="skeleton-table-row">`;
            for (let j = 0; j < cols; j++) {
                const width = Math.floor(Math.random() * (90 - 40 + 1)) + 40; // Variation for realism
                html += `<div class="skeleton-table-cell" style="width: ${width}%"></div>`;
            }
            html += `</div>`;
        }
        return html;
    },

    /**
     * Generates a skeleton for a card/mesh grid.
     * @param {number} count 
     * @returns {string} HTML string
     */
    cardSkeleton(count = 3) {
        let html = '';
        for (let i = 0; i < count; i++) {
            html += `
                <div class="card p-4 h-[120px] relative overflow-hidden flex flex-col justify-between">
                    <div class="skeleton skeleton-text short"></div>
                    <div class="space-y-2">
                        <div class="skeleton skeleton-text"></div>
                        <div class="skeleton skeleton-text medium"></div>
                    </div>
                </div>
            `;
        }
        return html;
    },

    /**
     * Generates an Empty State component.
     * @param {Object} options 
     * @returns {string} HTML string
     */
    emptyState({ title = 'Nada por aqui', message = 'Não encontramos registros para exibir.', icon = 'ph-folder-open', cta = '' }) {
        return `
            <div class="empty-state animate-fadeIn">
                <i class="ph ${icon} empty-state-icon text-slate-200"></i>
                <h3 class="empty-state-title">${title}</h3>
                <p class="text-slate-500 mb-6">${message}</p>
                ${cta ? `<div class="mt-4">${cta}</div>` : ''}
            </div>
        `;
    }
};
