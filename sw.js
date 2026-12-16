/* Gestione Turni – service worker: permette l'installazione e l'uso senza rete.
   La pagina viene sempre presa dalla rete quando c'è (così gli aggiornamenti arrivano subito),
   e dalla copia salvata solo quando si è offline. I dati su GitHub non passano mai dalla cache. */
const CACHE = 'turni-v3';
const BASE = ['./', './index.html', './manifest.webmanifest', './icona-192.png', './icona-512.png', './icona-maskable-512.png', './apple-touch-icon.png', './favicon.ico', './icona-48.png', './icona-96.png', './icona-144.png', './icona-256.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(chiavi => Promise.all(chiavi.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'api.github.com' || url.hostname.endsWith('supabase.co')) return; // sempre dalla rete

  if (url.origin === self.location.origin){
    // Prima la rete, poi la copia salvata
    e.respondWith(fetch(req).then(r => {
      if (r.ok){ const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return r;
    }).catch(() => caches.match(req, {ignoreSearch:true})
      .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  if (url.hostname === 'cdnjs.cloudflare.com'){
    // Librerie con versione fissa (jsPDF): prima la copia salvata
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok){ const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    })));
  }
});
