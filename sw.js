import { APP_VERSION } from './js/utils/version.js';

const CACHE_NAME = `agenda-residencia-${APP_VERSION}`;

// Recursos estáticos estruturais importantes para carregamento offline (Shell)
const ASSETS_TO_CACHE = [
    './',
    './js/utils/version.js',
    './index.html',
    './css/main.css',
    './css/base.css',
    './css/layout.css',
    './css/components.css',
    './css/pages.css',
    './css/p2p-status.css',
    './css/animations.css',
    './css/responsive.css',
    './manifest.json',
    './assets/icons/logo.svg',
    './assets/icons/logo192.png',
    './assets/icons/logo512.png',
    './js/main.js',
    './js/components/Modal.js',
    './js/components/Router.js',
    './js/components/Toast.js',
    './js/components/EtapaTree.js',
    './js/components/SearchableSelect.js',
    './js/db/services/StorageService.js',
    './js/db/services/NetworkService.js',
    './js/db/services/FireproofService.js',
    './js/db/services/VotacaoService.js',
    './js/db/services/IdentityService.js',
    './js/db/services/IntegridadeService.js',
    './js/db/daos/CertamesDAO.js',
    './js/db/daos/CertameProgramasDAO.js',
    './js/db/daos/EtapasDAO.js',
    './js/db/daos/InstituicoesDAO.js',
    './js/db/daos/PerfisDAO.js',
    './js/db/daos/ProgramasDAO.js',
    './js/db/daos/VotacoesDAO.js',
    './js/pages/AgendaPage.js',
    './js/pages/CertamesPage.js',
    './js/pages/InstituicoesPage.js',
    './js/pages/ProgramasPage.js',
    './js/pages/VotacoesPage.js',
    './js/pages/PerfilPage.js',
    './js/pages/AboutPage.js',
    './js/pages/BatchImportPage.js',
    './js/pages/certames/VagasComponent.js',
    './js/db/services/AIProcessorService.js',
    './js/db/services/FileService.js',
    './js/db/services/SchemaValidatorService.js',
    './js/components/VagasCategorizadas.js',
    './js/utils/stringUtils.js',
    './css/components/batch-super-card.css',
    './js/utils/formatters.js',
    './js/utils/ui-obfuscator.js',
    './js/utils/validators.js',
    './js/components/ConnectionModal.js',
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
            // Utilizamos catch aqui para continuarmos a instalação caso algum recurso falhe
            return cache.addAll(ASSETS_TO_CACHE).catch(err => console.warn('Erro em alguns recursos do cache:', err));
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

            // Disparamos o fetch em paralelo
            const fetchPromise = fetch(event.request.clone()).then(async (networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    // Verificação de segurança: só clonamos se o corpo ainda não foi consumido
                    if (!networkResponse.bodyUsed) {
                        const responseToCache = networkResponse.clone();
                        // Put no cache é assíncrono, não precisamos dar await aqui para não bloquear o retorno
                        cache.put(event.request, responseToCache).catch(err => {
                            console.warn('[SW] Falha ao atualizar cache:', err);
                        });
                    }
                }
                return networkResponse;
            }).catch(err => {
                console.warn('[SW] Rede indisponível para atualização em background:', event.request.url);
            });

            // Se temos no cache, retornamos imediatamente. Caso contrário, esperamos a rede.
            return cachedResponse || fetchPromise;
        } catch (error) {
            console.error('[SW] Erro na estratégia Fetch:', error);
            // Fallback final: tenta a rede se tudo falhar
            return fetch(event.request);
        }
    })());
});
