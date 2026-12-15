/* Promo Fête : service worker minimal.
   Réseau d'abord : on prend toujours la dernière version du site quand il y a internet.
   Hors connexion, on réaffiche la dernière version déjà vue. Les données (Supabase) ne passent jamais ici. */
var V = 'pf-shell-v2';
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

/* Notifications : le serveur envoie {title, body, url}. */
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Promo Fête', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Promo Fête', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: 'pf-' + (d.url || 'x'),
    renotify: true,
    data: { url: d.url || '#accueil' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var hash = (e.notification.data && e.notification.data.url) || '#accueil';
  var base = self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].url.indexOf(base) === 0) {
        return cs[i].focus().then(function (c) { try { c.postMessage({ goto: hash }); } catch (x) {} return c; });
      }
    }
    return self.clients.openWindow(base + hash);
  }));
});
