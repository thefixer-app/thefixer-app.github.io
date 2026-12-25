// Caches the app shell files only. Show data (the back end) is never cached.
// The version comes from index.html (it registers sw.js?v=N), so there is only one number to change.
var V = (/[?&]v=(\d+)/.exec(self.location.search) || [0, ''])[1];
var CACHE = 'fx-shell-' + (V || 'x'), Q = V ? '?v=' + V : '';
var SHELL = ['./', 'index.html', 'app.css' + Q, 'app.js' + Q, 'globals.js' + Q, 'support.js' + Q, 'install.js' + Q, 'unlock.js' + Q, 'budget-math.js' + Q, 'approve.js' + Q, 'print.js' + Q, 'budget.js' + Q, 'api.js' + Q, 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return; // back end and fonts: straight to network
  // Network first (so updates show), cached shell when offline.
  // The page itself is always checked with the server, never taken from the browser's own 10-minute copy: that is what brings new versions in.
  var ask = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(ask.then(function (r) {
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () {
    return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); });
  }));
});
