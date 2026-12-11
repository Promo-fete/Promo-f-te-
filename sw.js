/* Promo Fête : service worker minimal.
   Réseau d'abord : on prend toujours la dernière version du site quand il y a internet.
   Hors connexion, on réaffiche la dernière version déjà vue. Les données (Supabase) ne passent jamais ici. */
var V = 'pf-shell-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) { var c = res.clone(); caches.open(V).then(function (ca) { ca.put(r, c); }).catch(function () {}); }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || caches.match('./') || caches.match('index.html'); });
    })
  );
});
