/**
 * AjudaPage.js
 * Página da Central de Ajuda do Agenda Residência.
 * Focada em Perguntas Frequentes (FAQ), suporte ao usuário e detalhes técnicos do ecossistema.
 * Refatorada para ser uma página composta de subcomponentes modulares.
 */
import { FaqSection } from './ajuda/FaqSection.js';
import { RegrasSection } from './ajuda/RegrasSection.js';
import { FuncionalidadesSection } from './ajuda/FuncionalidadesSection.js';
import { PrivacidadeSection } from './ajuda/PrivacidadeSection.js';
import { ConexaoSection } from './ajuda/ConexaoSection.js';
import { AutorSection } from './ajuda/AutorSection.js';
import { ProjetoSection } from './ajuda/ProjetoSection.js';
import { MedCollabSection } from './ajuda/MedCollabSection.js';
import { modal } from '../components/ui/Modal.js';

export class AjudaPage {
    constructor() {
        this.container = document.getElementById('app-content');
        this.uiDetails = {
            projetoCollapsed: true,
            autorCollapsed: true,
            medcollabCollapsed: true,
            faqCollapsed: true,
            regrasCollapsed: true,
            funcionalidadesCollapsed: true,
            privacidadeCollapsed: true,
            conexaoCollapsed: true
        };
    }

    async mount(container) {
        this.container = container || this.container;
        this.render();
        this.setupListeners();
    }

    render() {
        this.container.innerHTML = `
            <div class="info-page-container animate-fade-in">
                <header class="page-header">
                    <h1 class="page-title">
                        <i class="ph ph-question text-primary"></i> Central de Ajuda 
                    </h1>
                </header>

                <div class="help-content-area">
                    
                    <!-- 1. Card do Tour Interativo -->
                    <div class="info-card border-primary/10 bg-primary/5 text-center">
                        <h2 class="text-xl font-bold text-primary mb-2">Quer rever o tutorial?</h2>
                        <p class="!text-center">Para rever o passo a passo do guia de boas-vindas a qualquer momento, clique no botão abaixo.</p>
                        <button id="btn-restart-tour" class="btn btn-primary mx-auto mt-4">
                            <i class="ph ph-play"></i> Iniciar Tour Interativo
                        </button>
                    </div>

                    <!-- 2. Card de Instalação do Aplicativo (PWA) - Se elegível -->
                    <div id="about-pwa-card" class="info-card border-primary/30 bg-primary/5 hidden text-center md:text-left">
                        <div class="flex flex-col md:flex-row items-center gap-4">
                            <div class="p-3 bg-primary rounded-xl text-white">
                                <i class="ph ph-download-simple text-2xl"></i>
                            </div>
                            <div class="flex-1">
                                <h2 class="text-xl font-bold mb-1">Instalar Aplicativo (PWA)</h2>
                                <p class="text-muted !text-left !mb-0 text-sm">Acesse a Agenda com um clique pela sua tela de início, com carregamento instantâneo e ícone dedicado.</p>
                            </div>
                            <button id="btn-install-pwa-about" class="btn btn-primary btn-sm px-6">Instalar Agora</button>
                        </div>
                    </div>

                    <!-- 3. Sobre o Autor (AutorSection) -->
                    ${AutorSection.render(this.uiDetails.autorCollapsed)}

                    <!-- 4. O que é a Agenda Residência? (ProjetoSection) -->
                    ${ProjetoSection.render(this.uiDetails.projetoCollapsed)}

                    <!-- 5. Regras de Funcionamento (RegrasSection) -->
                    ${RegrasSection.render(this.uiDetails.regrasCollapsed)}

                    <!-- 6. Principais Funcionalidades (FuncionalidadesSection) -->
                    ${FuncionalidadesSection.render(this.uiDetails.funcionalidadesCollapsed)}

                    <!-- 7. Privacidade e Pareamento (PrivacidadeSection) -->
                    ${PrivacidadeSection.render(this.uiDetails.privacidadeCollapsed)}

                    <!-- 8. Modos de Conexão (ConexaoSection) -->
                    ${ConexaoSection.render(this.uiDetails.conexaoCollapsed)}

                    <!-- 9. Perguntas Frequentes (FAQ) (FaqSection) -->
                    ${FaqSection.render(this.uiDetails.faqCollapsed)}

                    <!-- 10. MedCollab e Comunidade (MedCollabSection) -->
                    ${MedCollabSection.render(this.uiDetails.medcollabCollapsed)}

                </div>

                <!-- 11. Rodapé Híbrido -->
                <div class="mt-12 pb-12 flex flex-col items-center gap-4 opacity-90">
                    <div class="flex items-center gap-2 text-primary">
                        <a href="https://t.me/medcollab" target="_blank" class="font-bold text-lg tracking-wide hover:underline transition-all">MedCollab</a>
                        <span class="text-muted font-normal text-sm ml-1">• ${new Date().getFullYear()}</span>
                    </div>

                    <button id="btn-show-changelog" class="btn btn-outline btn-sm font-mono flex items-center gap-2" title="Ver Histórico de Versões">
                        <i class="ph ph-git-commit"></i> Versão...
                    </button>
                    
                    <div class="mt-4 flex flex-col items-center justify-center gap-1 text-xs text-muted opacity-80">
                        <p>Conteúdo textual licenciado sob <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">CC-BY-NC-SA 4.0</a></p>
                        <p>Software licenciado sob <a href="https://polyformproject.org/licenses/strict/1.0.0" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">PolyForm Strict 1.0.0</a></p>
                        <p>Banco de dados licenciado sob <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" class="hover:text-primary transition-colors underline decoration-dashed underline-offset-2">ODbL 1.0</a></p>
                    </div>
                </div>
            </div>
        `;

        // Carrega versão assincronamente sem bloquear renderização
        import('../utils/version.js').then(({ APP_VERSION }) => {
            const btn = this.container.querySelector('#btn-show-changelog');
            if (btn) btn.innerHTML = `<i class="ph ph-git-commit"></i> Versão ${APP_VERSION}`;
        }).catch(err => console.warn('Erro ao obter versão do app:', err));
    }

    setupListeners() {
        document.getElementById('btn-restart-tour')?.addEventListener('click', async () => {
            const { UserOnboarding } = await import('../components/ui/UserOnboarding.js');
            localStorage.removeItem('agenda_onboarding_done');
            UserOnboarding.start();
        });

        // Abrir modal de doação pelo link no texto
        document.getElementById('link-open-donate')?.addEventListener('click', (e) => {
            e.preventDefault();
            const overlay = document.getElementById('donate-modal-overlay');
            if (overlay) overlay.classList.add('active');
        });

        // FAQ Collapsible Logic (Individual questions)
        this.container.querySelectorAll('.faq-question').forEach(button => {
            button.addEventListener('click', () => {
                const item = button.closest('.faq-item');
                const isActive = item.classList.contains('active');

                this.container.querySelectorAll('.faq-item.active').forEach(activeItem => {
                    if (activeItem !== item) activeItem.classList.remove('active');
                });

                item.classList.toggle('active');
            });
        });

        // Section Collapsible Logic (Tanto Apresentação quanto Ajuda)
        const sections = [
            { id: 'btn-toggle-projeto', key: 'projetoCollapsed' },
            { id: 'btn-toggle-autor', key: 'autorCollapsed' },
            { id: 'btn-toggle-medcollab', key: 'medcollabCollapsed' },
            { id: 'btn-toggle-faq', key: 'faqCollapsed' },
            { id: 'btn-toggle-regras', key: 'regrasCollapsed' },
            { id: 'btn-toggle-funcionalidades', key: 'funcionalidadesCollapsed' },
            { id: 'btn-toggle-privacidade', key: 'privacidadeCollapsed' },
            { id: 'btn-toggle-conexao', key: 'conexaoCollapsed' }
        ];

        sections.forEach(s => {
            const el = document.getElementById(s.id);
            if (el) {
                el.addEventListener('click', () => {
                    this.uiDetails[s.key] = !this.uiDetails[s.key];
                    this.render();
                    this.setupListeners();
                });
            }
        });

        // PWA Install Contextual Button
        const btnInstall = this.container.querySelector('#btn-install-pwa-about');
        const pwaCard = this.container.querySelector('#about-pwa-card');

        if (window.deferredPrompt && pwaCard) {
            pwaCard.classList.remove('hidden');
            btnInstall?.addEventListener('click', async () => {
                const promptEvent = window.deferredPrompt;
                if (!promptEvent) return;
                promptEvent.prompt();
                const { outcome } = await promptEvent.userChoice;
                if (outcome === 'accepted') {
                    window.deferredPrompt = null;
                    pwaCard.classList.add('hidden');
                }
            });
        }

        // Changelog Modal Button
        const btnChangelog = this.container.querySelector('#btn-show-changelog');
        if (btnChangelog) {
            btnChangelog.addEventListener('click', () => this.abrirChangelog());
        }
    }

    async abrirChangelog() {
        const { obfuscate } = await import('../utils/ui-obfuscator.js');

        modal.open('📜 Histórico de Versões', '<div class="text-center p-4">Carregando histórico...</div>');

        try {
            const response = await fetch('./docs/05_history/changelog.md');
            if (!response.ok) throw new Error('Não foi possível carregar o arquivo do changelog.');

            const markdown = await response.text();

            let html = markdown
                .split('\n')
                .map(line => {
                    const trimmedLine = line.trim();
                    if (!trimmedLine) return '';
                    if (trimmedLine.startsWith('# ')) return `<h2 class="text-xl font-bold mb-4 text-primary border-b border-primary/20 pb-2">${obfuscate(trimmedLine.replace('# ', ''))}</h2>`;
                    if (trimmedLine.startsWith('## ')) return `<h3 class="text-lg font-bold mt-6 mb-2 text-primary flex items-center gap-2">🚀 ${obfuscate(trimmedLine.replace('## ', ''))}</h3>`;
                    if (trimmedLine.startsWith('### ')) return `<h4 class="font-bold mt-4 mb-2 text-slate-800 ml-1">${obfuscate(trimmedLine.replace('### ', ''))}</h4>`;
                    if (trimmedLine.startsWith('- ')) return `<div class="flex gap-2 mb-2 text-slate-700 ml-4"><span class="text-primary">•</span><span>${obfuscate(trimmedLine.replace('- ', ''))}</span></div>`;
                    if (trimmedLine === '---') return '<hr class="my-6 border-slate-200">';
                    return `<p class="text-slate-600 leading-relaxed mb-2 ml-1">${obfuscate(trimmedLine)}</p>`;
                })
                .join('');

            modal.setBody(`<div class="changelog-container scroll-beauty" style="max-height: 70vh; overflow-y: auto; padding-right: 1.5rem; text-align: left; color: var(--text-color);">${html}</div>`);
        } catch (error) {
            console.warn('Erro ao carregar changelog via fetch:', error);
            const { APP_VERSION } = await import('../utils/version.js');
            modal.setBody(`
                <p class="text-danger">❌ Erro ao carregar changelog interno.</p>
                <div class="mt-4">
                    <h3 class="text-primary font-bold">${APP_VERSION}</h3>
                    <p>O histórico detalhado não pôde ser carregado no momento.</p>
                </div>
            `);
        }
    }
}
