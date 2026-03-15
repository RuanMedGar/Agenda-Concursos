/**
 * @file Router.js
 * @description Roteador minimalista baseado em hash (#).
 * Controla a navegacao entre as diferentes vistas (pages) da SPA (Single Page Application).
 * Gerencia a renderizacao condicional no container principal e a troca de estado de link ativo no menu.
 */

import { InstituicoesPage } from '../../pages/InstituicoesPage.js';
import { CertamesPage } from '../../pages/CertamesPage.js';
import { AgendaPage } from '../../pages/AgendaPage.js';
import { ProgramasPage } from '../../pages/ProgramasPage.js';
import { VotacoesPage } from '../../pages/VotacoesPage.js';
import { PerfilPage } from '../../pages/PerfilPage.js';
import { AboutPage } from '../../pages/AboutPage.js';
import { BatchImportPage } from '../../pages/BatchImportPage.js';
import { AjudaPage } from '../../pages/AjudaPage.js';
import { InfoBubble } from '../ui/InfoBubble.js';
import { modal } from '../ui/Modal.js';
import { PageUtils } from '../../utils/pageUtils.js';


/**
 * @class Router
 * @description Classe responsavel pela escuta de mudancas na URL e instanciacao das paginas.
 */
export class Router {
    /**
     * Inicializa o roteador e define a rota inicial.
     */
    constructor() {
        /** @type {Object|null} Instancia da pagina que esta sendo exibida no momento */
        this.currentPage = null;

        /** @type {HTMLElement|null} Elemento DOM container onde a pagina sera montada */
        this.contentEl = document.getElementById('app-content');

        /** @type {NodeList} Lista de links de navegacao da sidebar */
        this.navLinks = document.querySelectorAll('.nav-link');

        this.currentRoute = null;
        this.currentParams = {};

        // Escuta o evento global de mudanca de fragmento na URL (Hash Change)
        window.addEventListener('hashchange', () => this.handleRoute());

        // Dispara a acao de roteamento manualmente na carga inicial da pagina
        this.handleRoute();
    }

    /**
     * Analisa a URL e renderiza a pagina correspondente.
     * Cuida do desmonte da pagina anterior e montagem da nova.
     * @param {boolean} force - Se verdadeiro, recarrega a pagina mesmo se for a mesma rota.
     */
    async handleRoute(force = false) {
        // Rota padrao eh agenda se o hash estiver vazio
        const fullHash = window.location.hash || '#/agenda';

        // Separa rota de possíveis query strings (ex: #/certames?id=123)
        const [hashPath, queryString] = fullHash.split('?');

        // Remove # e / iniciais, além de espaços em branco antes de comparar na switch
        const route = hashPath.replace(/^#\/?/, '').trim();

        // Parse da query string
        const params = {};
        if (queryString) {
            queryString.split('&').forEach(pair => {
                const [key, value] = pair.split('=');
                if (key) params[key] = decodeURIComponent(value || '').trim();
            });
        }

        // Se nao for forçado e a rota e params forem os mesmos, nao faz nada
        const paramsChanged = JSON.stringify(params) !== JSON.stringify(this.currentParams);
        if (!force && this.currentRoute === route && !paramsChanged) return;

        this.currentRoute = route;
        this.currentParams = params;

        // Atualiza a classe 'active' visual nos links do menu/sidebar
        this.navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === route);
        });

        // Limpeza Global: Fecha modais e reseta o FAB antes de trocar de página
        modal.close();
        PageUtils.setupFAB(false);

        // Limpeza: Chama o metodo unmount da pagina atual se ele existir
        if (this.currentPage && this.currentPage.unmount) {
            this.currentPage.unmount();
        }

        switch (route) {
            case 'agenda':
                this.currentPage = new AgendaPage();
                break;
            case 'instituicoes':
                this.currentPage = new InstituicoesPage();
                break;
            case 'certames':
                this.currentPage = new CertamesPage();
                break;
            case 'programas':
                this.currentPage = new ProgramasPage();
                break;
            case 'votacoes':
                this.currentPage = new VotacoesPage();
                break;
            case 'perfil':
                this.currentPage = new PerfilPage();
                break;
            case 'import-batch':
                this.currentPage = new BatchImportPage();
                break;
            case 'sobre':
                this.currentPage = new AboutPage();
                break;
            case 'ajuda':
                this.currentPage = new AjudaPage();
                break;
            default:
                // Fallback para rota desconhecida
                this.currentPage = new AgendaPage();
                window.location.hash = '#/agenda';
        }

        // Montagem: Injeta o conteudo da nova pagina no container principal
        if (this.currentPage && this.currentPage.mount) {
            await this.currentPage.mount(this.contentEl, params);
            // Escaneia tooltips contextuais após a montagem da página
            setTimeout(() => InfoBubble.scan(), 100);
        }
    }

    /**
     * Metodo programatico para disparar navegacao.
     * @param {string} route - Nome da rota sem o prefixo #/.
     */
    navigate(route) {
        window.location.hash = `#/${route}`;
    }
}

