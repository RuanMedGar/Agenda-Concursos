/**
 * @file identityUtils.js
 * @description Centraliza a lógica de gerenciamento de identidade local (localStorage) e boas-vindas.
 */

import { modal } from '../components/ui/Modal.js';
import { UIHelpers } from './uiHelpers.js';

export const IdentityUtils = {
    /**
     * Gerencia a identificacao do usuario no sistema distribuido.
     * Verifica o localStorage por um apelido existente ou solicita um novo.
     * @returns {Promise<void>}
     */
    setup() {
        return new Promise((resolve) => {
            this._welcomeResolve = resolve;
            let usuarioId = localStorage.getItem('usuarioId');

            // Gera um UUID persistente se ainda não existir (primeira abertura)
            if (!usuarioId) {
                document.body.classList.add('welcome-mode');
                this.mostrarModalBoasVindas();
            } else {
                // UUID já existe. Verifica se também tem nome de exibição.
                const displayName = localStorage.getItem('userDisplayName');
                if (!displayName) {
                    // Migração: usuários antigos tênm nome no usuarioId → migrar
                    localStorage.setItem('userDisplayName', usuarioId);
                    const novoId = crypto.randomUUID();
                    localStorage.setItem('usuarioId', novoId);
                }
                document.body.classList.remove('welcome-mode');
                UIHelpers.updateSidebarProfile(localStorage.getItem('userDisplayName'), localStorage.getItem('userAvatar'));
                resolve();
            }
        });
    },

    /**
     * Renderiza e exibe um modal de configuracao inicial.
     */
    mostrarModalBoasVindas() {
        const title = 'Bem-vindo ao Agenda Residência!';
        const body = `
            <p class="mb-4">Este é um sistema colaborativo descentralizado. Para começar, identifique-se:</p>
            <div class="form-row" style="display: flex; gap: 1rem;">
                <input type="text" id="input-nome" class="form-input" placeholder="Nome" autofocus>
                <input type="text" id="input-sobrenome" class="form-input" placeholder="Sobrenome">
            </div>
            <p class="mt-4 text-sm text-gray-500">Seu nome será usado para identificar suas propostas e votos na rede.</p>
        `;
        const footer = `<button class="btn btn-primary" id="btn-iniciar" style="width: 100%;">Começar Agora</button>`;

        const save = () => {
            const n = document.getElementById('input-nome')?.value.trim();
            const s = document.getElementById('input-sobrenome')?.value.trim();
            if (n && s) {
                this.salvarUsuario(`${n} ${s}`);
            } else {
                import('../components/ui/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome.'));
            }
        };

        modal.open(title, body, footer, {
            '#btn-iniciar': save,
            '#input-nome': {
                keypress: (e) => { if (e.key === 'Enter') document.getElementById('input-sobrenome')?.focus(); }
            },
            '#input-sobrenome': {
                keypress: (e) => { if (e.key === 'Enter') save(); }
            }
        });
    },

    /**
     * Persiste o nome de usuario e atualiza a sessao.
     * @param {string} valor - O nome digitado pelo usuario.
     */
    salvarUsuario(valor) {
        const displayName = valor?.trim();
        const partes = displayName ? displayName.split(' ').filter(p => p.length > 0) : [];

        if (partes.length < 2) {
            import('../components/ui/Toast.js').then(m => m.Toast.error('Por favor, informe Nome e Sobrenome para continuar.'));
            return;
        }

        // ID único persistente — NUNCA é o nome. Utilizado como chave em votações e na rede P2P.
        let usuarioId = localStorage.getItem('usuarioId');
        if (!usuarioId) {
            usuarioId = crypto.randomUUID();
            localStorage.setItem('usuarioId', usuarioId);
        }

        // Nome de exibição — apenas para UI. Não é usado como chave em nenhuma operação.
        localStorage.setItem('userDisplayName', displayName);

        let userEmoji = localStorage.getItem('userEmoji');
        if (!userEmoji) {
            import('./emojis.js').then(({ ANIMAL_EMOJIS }) => {
                userEmoji = ANIMAL_EMOJIS[Math.floor(Math.random() * ANIMAL_EMOJIS.length)];
                localStorage.setItem('userEmoji', userEmoji);
                UIHelpers.updateSidebarProfile(displayName, localStorage.getItem('userAvatar'));
            });
        } else {
            UIHelpers.updateSidebarProfile(displayName, localStorage.getItem('userAvatar'));
        }

        document.body.classList.remove('welcome-mode');
        modal.close();

        import('../components/ui/Toast.js').then(m => m.Toast.success(`Bem-vindo, ${displayName}!`));

        // Resolve a promessa de inicialização de identidade
        if (this._welcomeResolve) {
            this._welcomeResolve();
            this._welcomeResolve = null;
        }

        // Inicializa o Onboarding Interativo apenas após o usuário se identificar
        import('../components/ui/UserOnboarding.js').then(({ UserOnboarding }) => {
            UserOnboarding.init();
        });
    }
};
