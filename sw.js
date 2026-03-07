import { APP_VERSION } from './js/utils/version.js';

const CACHE_NAME = `agenda-residencia-${APP_VERSION}`;

// Recursos estáticos estruturais importantes para carregamento offline (Shell)
const ASSETS_TO_CACHE = [
    './',
    './js/utils/version.js',
    './index.html',
    './style.css',
    './css/base.css',
    './css/layout.css',
    './css/components.css',
    './css/pages.css',
    './css/p2p-status.css',
    './css/animations.css',
    './css/responsive.css',
    './manifest.json',
    './logo.svg',
    './logo192.png',
    './logo512.png',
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

// Interceptação de Requisições: Estratégia Stale-While-Revalidate (Cache primeiro, se tiver carrega logo e atualiza as escondidas)
self.addEventListener('fetch', event => {
    // Apenas lidamos com requisições GET (ignorar sockets e ws)
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            // Se encontrou no cache, retorna. Em paralelo, disparar request pra baixar a versão mais nova no fundo
            const fetchPromise = fetch(event.request).then(networkResponse => {
                // Checa se resposta é válida para cache (incluindo CORS para pacotes npm via esm.sh)
                if (networkResponse && networkResponse.status === 200 && (networkResponse.type === 'basic' || networkResponse.type === 'cors' || networkResponse.type === 'opaque')) {
                    // Clone SÍNCRONO é obrigatório antes da Promise do cache.open resolver!
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return networkResponse;
            }).catch(() => {
                // Se a rede falhar, nada acontece, o offline apenas continua rodando com os arquivos existentes em cache
            });

            // Retorna a versão de cache quase imediata (ou aguarda a rede se não tinha cache)
            return cachedResponse || fetchPromise;
        })
    );
});
