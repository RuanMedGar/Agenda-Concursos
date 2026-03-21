import { APP_VERSION } from './js/utils/version.js';

const CACHE_NAME = `agenda-residencia-${APP_VERSION}`;

// Recursos estáticos estruturais importantes para carregamento offline (Shell)
const ASSETS_TO_CACHE = [
    './',
    './js/utils/version.js',
    './index.html',
    './offline.html',
    './manifest.json',
    './assets/icons/logo.svg',
    './assets/icons/logo192.png',
    './assets/icons/logo512.png',

    /* CSS Architecture (5 Layers) */
    './css/main.css',
    './css/base/animations.css',
    './css/base/reset.css',
    './css/base/responsive.css',
    './css/base/tokens.css',
    './css/layout/header.css',
    './css/layout/main-layout.css',
    './css/layout/sidebar.css',
    './css/components/badges.css',
    './css/components/batch-super-card.css',
    './css/components/buttons.css',
    './css/components/cards.css',
    './css/components/forms.css',
    './css/components/info-bubble.css',
    './css/components/kebab.css',
    './css/components/modals.css',
    './css/components/onboarding.css',
    './css/components/states.css',
    './css/components/tables.css',
    './css/components/tabs.css',
    './css/components/toasts.css',
    './css/components/votacao-card.css',
    './css/features/p2p-status.css',
    './css/features/p2p-timeline.css',
    './css/pages/global-pages.css',
    './css/pages/info.css',

    /* JS - Core & Components */
    './js/main.js',
    './js/components/features/ConnectionModal.js',
    './js/components/features/EtapaTree.js',
    './js/components/features/Router.js',
    './js/components/features/VagasCategorizadas.js',
    './js/components/features/forms/CertameForm.js',
    './js/components/features/forms/EtapaForm.js',
    './js/components/features/forms/PerfilForm.js',
    './js/components/features/forms/VagasForm.js',
    './js/components/features/import/ImportDraftTab.js',
    './js/components/features/import/ImportInputTab.js',
    './js/components/features/import/ImportValidationTab.js',
    './js/components/features/views/CertameDetailView.js',
    './js/components/features/views/CertameListView.js',
    './js/components/ui/InfoBubble.js',
    './js/components/ui/Modal.js',
    './js/components/ui/SearchableSelect.js',
    './js/components/ui/Toast.js',
    './js/components/ui/UserOnboarding.js',

    /* DB & Services */
    './js/db/services/StorageService.js',
    './js/db/services/NetworkService.js',
    './js/db/services/FireproofService.js',
    './js/db/services/VotacaoService.js',
    './js/db/services/IdentityService.js',
    './js/db/services/IntegridadeService.js',
    './js/db/services/AIProcessorService.js',
    './js/db/services/FileService.js',
    './js/db/services/SchemaValidatorService.js',
    './js/db/daos/CertamesDAO.js',
    './js/db/daos/CertameProgramasDAO.js',
    './js/db/daos/EtapasDAO.js',
    './js/db/daos/InstituicoesDAO.js',
    './js/db/daos/PerfisDAO.js',
    './js/db/daos/ProgramasDAO.js',
    './js/db/daos/VotacoesDAO.js',

    /* Pages */
    './js/pages/AgendaPage.js',
    './js/pages/CertamesPage.js',
    './js/pages/InstituicoesPage.js',
    './js/pages/ProgramasPage.js',
    './js/pages/VotacoesPage.js',
    './js/pages/PerfilPage.js',
    './js/pages/AboutPage.js',
    './js/pages/BatchImportPage.js',
    './js/pages/certames/VagasComponent.js',

    /* Utils */
    './js/utils/stringUtils.js',
    './js/utils/formatters.js',
    './js/utils/ui-obfuscator.js',
    './js/utils/validators.js',
    './js/utils/pageUtils.js',
    './js/utils/logger.js',
    './js/utils/uiHelpers.js',
    './js/utils/identityUtils.js',
    './js/utils/deviceUtils.js',

    /* CDN / Vendor */
    'https://esm.sh/@fireproof/core@0.24.12',
    'https://esm.sh/trystero@0.22.0',
    'https://esm.sh/trystero@0.22.0/torrent',
    'https://esm.sh/trystero@0.22.0/supabase',
    'https://esm.sh/qrcode@1.5.4',
    'https://esm.sh/@supabase/supabase-js@2',
    'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4',
    'https://unpkg.com/@phosphor-icons/web@2.1.2'
];

// Instalação do Service Worker: Fazemos o pre-cache dos arquivos básicos
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('[Service Worker] Fazendo o cache offline dos arquivos da app-shell...');
            
            // Mapeamos para garantir que recursos externos sejam requisitados via CORS (evita Opaque Padding de 7MB)
            const requestsToCache = ASSETS_TO_CACHE.map(url => {
                if (url.startsWith('http')) {
                    // Removido 'credentials: omit' para máxima compatibilidade com CDNs variadas
                    return new Request(url, { mode: 'cors' });
                }
                return url;
            });

            return cache.addAll(requestsToCache).catch(err => {
                console.warn('Erro ao carregar recursos para o cache offline:', err);
                // Mesmo com erro em algum, prosseguimos para não travar o SW.
            });
        })
    );
    self.skipWaiting();
});

// Ativação: Limpeza de caches antigos quando o CACHE_NAME é modificado ou atualizado
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        console.log('[Service Worker] Removendo cache antigo:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Interceptação de Requisições: Estratégia Stale-While-Revalidate
self.addEventListener('fetch', event => {
    // Apenas lidamos com requisições GET (ignorar sockets e ws)
    if (event.request.method !== 'GET') return;

    // Ignorar requisições de esquemas não suportados (ex: chrome-extension, bin)
    if (!event.request.url.startsWith('http')) return;

    event.respondWith((async () => {
        try {
            const cache = await caches.open(CACHE_NAME);
            const cachedResponse = await cache.match(event.request);

            // Disparamos o fetch
            const fetchPromise = fetch(event.request.clone()).then(async (networkResponse) => {
                // Bloqueamos o cache de respostas opacas para evitar padding de 7MB se o CORS falhar
                // e garantimos que apenas 200 (OK) seja persistido.
                // Restauramos a compatibilidade com respostas opacas para evitar quebras de rede P2P (Signaling/Relays).
                // O preenchimento de 7MB é preferível a um sistema com rede quebrada.
                if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
                    if (!networkResponse.bodyUsed) {
                        const responseToCache = networkResponse.clone();
                        cache.put(event.request, responseToCache).catch(err => {
                            console.warn('[SW] Falha ao atualizar cache:', err);
                        });
                    }
                }
                return networkResponse;
            });

            // Se temos no cache, retornamos imediatamente. Caso contrário, esperamos a rede.
            if (cachedResponse) {
                // Em background, ignoramos erros de rede para não quebrar o retorno do cache
                fetchPromise.catch(() => {});
                return cachedResponse;
            }

            return fetchPromise;
        } catch (error) {
            console.error('[SW] Erro na estratégia Fetch:', error);
            
            // Se falhar e for uma navegação de página HTML, retornamos a página offline amigável
            if (event.request.mode === 'navigate' || (event.request.method === 'GET' && event.request.headers.get('accept').includes('text/html'))) {
                const cache = await caches.open(CACHE_NAME);
                const offlineResponse = await cache.match('./offline.html');
                if (offlineResponse) return offlineResponse;
            }

            // Fallback final: tenta a rede se tudo falhar. 
            return fetch(event.request);
        }
    })());
});
