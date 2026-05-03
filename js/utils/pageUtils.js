/**
 * @file pageUtils.js
 * @description Centraliza utilitários comuns a controladores de página (Page Controllers).
 */

import { Toast } from '../components/ui/Toast.js';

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
    },

    /**
     * Renderiza um estado padronizado (loading, empty, error) em um container.
     * @param {HTMLElement} container 
     * @param {'loading' | 'empty' | 'error'} type 
     * @param {string} [message]
     */
    renderState(container, type, message = '') {
        if (!container) return;

        let html = '';
        switch (type) {
            case 'loading':
                html = `
                    <div class="empty-state">
                        <i class="ph ph-circle-notch spinner" style="font-size: 2rem; color: var(--primary);"></i>
                        <p>${message || 'Carregando dados...'}</p>
                    </div>
                `;
                break;
            case 'empty':
                html = `
                    <div class="empty-state">
                        <i class="ph ph-folder-open" style="font-size: 3rem; color: var(--gray-400);"></i>
                        <p>${message || 'Nenhum registro encontrado.'}</p>
                    </div>
                `;
                break;
            case 'error':
                html = `
                    <div class="empty-state">
                        <i class="ph ph-warning-circle" style="font-size: 3rem; color: var(--danger);"></i>
                        <p>${message || 'Ocorreu um erro ao carregar os dados.'}</p>
                    </div>
                `;
                break;
        }

        container.innerHTML = html;
    },

    /**
     * Monta uma estrutura de árvore a partir de uma lista flat de etapas.
     * @param {Array} etapas 
     * @returns {Array} Raízes da árvore organizada.
     */
    montarArvoreEtapas(etapas) {
        if (!etapas || !etapas.length) return [];
        const mapa = new Map();
        const raizes = [];

        etapas.forEach(etapa => {
            mapa.set(etapa.id || etapa._id, { ...etapa, filhos: [] });
        });

        etapas.forEach(etapa => {
            const id = etapa.id || etapa._id;
            const no = mapa.get(id);
            if (!etapa.etapaPaiId) {
                raizes.push(no);
            } else {
                const pai = mapa.get(etapa.etapaPaiId);
                if (pai) pai.filhos.push(no);
                else raizes.push(no);
            }
        });

        const getEffectiveDate = (no) => {
            const horaUnica = no.dataHoraUnica || no.data_hora_unica || no.datahoraunica || no.hora_unica;
            const dtInicio = no.dataInicio || no.data_inicio;
            const dtFim = no.dataFim || no.data_fim;

            if (horaUnica) return new Date(horaUnica);
            if (dtInicio) return new Date(dtInicio);
            if (dtFim) return new Date(dtFim);

            if (no.filhos && no.filhos.length > 0) {
                let minDate = null;
                no.filhos.forEach(filho => {
                    const d = getEffectiveDate(filho);
                    if (d && (!minDate || d < minDate)) {
                        minDate = d;
                    }
                });
                return minDate;
            }

            return null;
        };

        const ordenarCronologico = (a, b) => {
            const dA = getEffectiveDate(a);
            const dB = getEffectiveDate(b);

            if (dA && dB) return dA - dB;
            if (dA) return -1;
            if (dB) return 1;

            return (a.ordem || 0) - (b.ordem || 0);
        };

        const ordenar = (no) => {
            no.filhos.sort(ordenarCronologico);
            no.filhos.forEach(ordenar);
        };

        raizes.sort(ordenarCronologico);
        raizes.forEach(ordenar);

        return raizes;
    },

    /**
     * Calcula a última data passada e a próxima data futura de um conjunto de etapas.
     * @param {Array} etapas 
     * @returns {{ ultimo: Object|null, proximo: Object|null }}
     */
    calcularDatasCronograma(etapas) {
        if (!etapas || !etapas.length) return { ultimo: null, proximo: null };

        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);

        let ultimo = null;
        let proximo = null;

        etapas.forEach(e => {
            const horaUnica = e.dataHoraUnica || e.data_hora_unica || e.datahoraunica || e.hora_unica;
            const dtInicio = e.dataInicio || e.data_inicio;
            const dtFim = e.dataFim || e.data_fim;

            const datas = [dtInicio, dtFim, horaUnica]
                .filter(d => d)
                .map(d => new Date(d));

            datas.forEach(d => {
                const dt = new Date(d);
                dt.setHours(0, 0, 0, 0);

                if (dt <= hoje) {
                    if (!ultimo || dt > ultimo.data) {
                        ultimo = { data: dt, nome: e.nome };
                    }
                } else {
                    if (!proximo || dt < proximo.data) {
                        proximo = { data: dt, nome: e.nome };
                    }
                }
            });
        });

        return { ultimo, proximo };
    },

    /**
     * Renderiza o container de filtros padronizado com suporte a colapso.
     * @param {string} contentHTML O conteúdo da grid de filtros
     * @param {string} title Título opcional
     * @param {string} extraHTML Conteúdo opcional inserido abaixo da `filters-grid` (ex: area compartilhada de tags)
     * @returns {string} String HTML
     */
    renderFilterCard(contentHTML, title = 'Busca & Filtros', extraHTML = '') {
        return `
            <div class="card filters-card" id="filters-container">
                <div class="filters-header" id="filters-toggle">
                    <h3><i class="ph ph-funnel"></i> ${title}</h3>
                    <i class="ph ph-caret-down toggle-icon"></i>
                </div>
                <div class="filters-content">
                    <div class="filters-grid">
                        ${contentHTML}
                    </div>
                    ${extraHTML}
                </div>
            </div>
        `;
    },

    /**
     * Ativa a funcionalidade de recolher/expandir filtros.
     * @param {HTMLElement} container 
     */
    bindFilterEvents(container = document) {
        const toggle = container.querySelector('#filters-toggle');
        const card = container.querySelector('.filters-card');
        const content = container.querySelector('.filters-content');
        if (toggle && card && content) {
            // Estado inicial: se não estiver fechado, permitimos overflow p/ dropdowns
            if (!card.classList.contains('collapsed') && localStorage.getItem('filters_collapsed') !== 'true') {
                content.style.overflow = 'visible';
            }

            toggle.addEventListener('click', () => {
                const isCollapsed = card.classList.contains('collapsed');
                if (isCollapsed) {
                    // Abrindo: remove classe, deixa overflow hidden até terminar animação para não vazar, depois libera
                    card.classList.remove('collapsed');
                    content.style.overflow = 'hidden';
                    setTimeout(() => {
                        if (!card.classList.contains('collapsed')) {
                            content.style.overflow = 'visible';
                        }
                    }, 300);
                } else {
                    // Fechando: esconde overflow imediatamente e adiciona classe
                    content.style.overflow = 'hidden';
                    card.classList.add('collapsed');
                }
                localStorage.setItem('filters_collapsed', !isCollapsed);
            });

            // Recuperar estado
            if (localStorage.getItem('filters_collapsed') === 'true') {
                content.style.overflow = 'hidden';
                card.classList.add('collapsed');
            }
        }
    },

    /**
     * Ativa navegação por swipe horizontal em containers com abas (.tabs > .tab)
     * @param {HTMLElement} container 
     * @param {Function} onChangeTab - Callback chamado com o data-aba da nova aba ativada
     */
    bindSwipeTabs(container, onChangeTab) {
        if (!container) return;
        
        // Atualiza a referência do callback para evitar problemas no SPA
        container._swipeCallback = onChangeTab;

        if (container.dataset.swipeBound) return;
        container.dataset.swipeBound = 'true';

        let touchStartX = 0;
        let touchStartY = 0;

        container.addEventListener('touchstart', e => {
            if (e.target.closest('input[type="range"]') || e.target.closest('.tabs')) return;
            touchStartX = e.changedTouches[0].clientX;
            touchStartY = e.changedTouches[0].clientY;
        }, { passive: true });

        container.addEventListener('touchend', e => {
            if (!touchStartX) return;
            
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const diffX = touchStartX - touchEndX; // Positivo para esquerda, negativo para direita
            const diffY = Math.abs(touchStartY - touchEndY);

            // Confirma predominância horizontal e mínimo de arrasto
            if (Math.abs(diffX) > diffY && Math.abs(diffX) > 60) {
                const tabs = Array.from(container.querySelectorAll('.tabs .tab'));
                if (tabs.length === 0) return;
                
                const activeIndex = tabs.findIndex(t => t.classList.contains('active'));
                if (activeIndex === -1) return;

                let nextIndex = -1;
                if (diffX > 0) {
                    // Swipe para esquerda -> Avança para próxima aba
                    if (activeIndex < tabs.length - 1) {
                        nextIndex = activeIndex + 1;
                    }
                } else {
                    // Swipe para direita -> Volta para aba anterior
                    if (activeIndex > 0) {
                        nextIndex = activeIndex - 1;
                    }
                }

                if (nextIndex !== -1 && container._swipeCallback) {
                    const aba = tabs[nextIndex].dataset.aba;
                    if (aba) {
                        // Reseta para não triggar múltiplas vezes
                        touchStartX = 0;
                        container._swipeCallback(aba);
                    }
                }
            }
        }, { passive: true });
    },

    /**
     * Rola horizontalmente o container de abas para centralizar a aba ativa na tela.
     * @param {HTMLElement} container - O elemento principal que contém as abas
     */
    scrollActiveTabIntoView(container) {
        if (!container) return;
        
        // Timeout para garantir que o DOM já foi pintado e que os tamanhos reais estão disponíveis
        setTimeout(() => {
            const tabsContainer = container.querySelector('.tabs');
            const activeTab = container.querySelector('.tabs .tab.active');
            
            if (tabsContainer && activeTab) {
                // Calcula a posição do centro da aba em relação ao container de abas
                const containerCenter = tabsContainer.clientWidth / 2;
                const tabCenter = activeTab.offsetLeft + (activeTab.clientWidth / 2);
                
                // Define o scroll para que o centro da aba fique no centro do container
                tabsContainer.scrollTo({
                    left: tabCenter - containerCenter,
                    behavior: 'smooth'
                });
            }
        }, 50); // Timeout leve para garantir cálculo correto
    }
};

