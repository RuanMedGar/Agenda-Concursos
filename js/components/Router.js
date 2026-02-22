import { InstituicoesPage } from '../pages/InstituicoesPage.js';
import { CertamesPage } from '../pages/CertamesPage.js';
import { ProgramasPage } from '../pages/ProgramasPage.js';
import { VotacoesPage } from '../pages/VotacoesPage.js';

export class Router {
    constructor() {
        this.currentPage = null;
        this.contentEl = document.getElementById('app-content');
        this.navLinks = document.querySelectorAll('.nav-link');
        
        window.addEventListener('hashchange', () => this.handleRoute());
        this.handleRoute();
    }

    handleRoute() {
        const hash = window.location.hash || '#/instituicoes';
        const route = hash.replace('#/', '');
        
        this.navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === route);
        });

        if (this.currentPage && this.currentPage.unmount) {
            this.currentPage.unmount();
        }

        switch (route) {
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
            default:
                this.currentPage = new InstituicoesPage();
                window.location.hash = '#/instituicoes';
        }

        if (this.currentPage && this.currentPage.mount) {
            this.currentPage.mount(this.contentEl);
        }
    }

    navigate(route) {
        window.location.hash = `#/${route}`;
    }
}
