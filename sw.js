// Network first, so updates arrive right away. The saved copy is used when offline.
const C = 'keyway-secplus-2', N = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const FILES = ['./', 'privacy.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', ...['app', 'views', 'widgets', 'quizui', 'engine', 'data', 'store', 'gen', 'rng', 'parse', 'topics', 'ui', 'native', 'facts', 'gen2', 'tools', 'lab', 'glossary'].map(f => `js/${f}.js`), 'data/ref.txt', 'data/cards.txt', 'data/cases.txt', 'data/glossary.txt', ...N.map(n => `data/lessons/u${n}.txt`), ...[...N, 10, 11].map(n => `data/questions/q${n}.txt`), 'fonts/archivo-latin-wdth-normal.woff2', 'fonts/archivo-latin-wght-italic.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('keyway-secplus') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const x = r.clone(); caches.open(C).then(c => c.put(e.request, x)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
