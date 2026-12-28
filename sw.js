// Hands out the app's own files, so the app opens without internet and never with files of two versions (files.js). Show data (the back end) is never kept.
// This worker belongs to NO version: it gives the newest complete set on the device, and a new version changes only the set. Do not register it with ?v= and change it only when there is no other way:
// while Chrome swaps one worker for another, a page that loads in that moment can wait forever (seen in Change 687).
importScripts('files.js');
var ROOT = FxFiles.ROOT, saved = FxFiles.saved, late = FxFiles.late;
// Only a worker from before 687 is replaced at once. A later change of this file waits until every window is closed.
self.addEventListener('install', function () { var a = self.registration.active; if (!a || /[?&]v=/.test(a.scriptURL)) self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
// Opening the page: ask the server first. A newer version is given only when all its files are here; if not, the newest saved version, complete, and the page updates itself a moment later.
function page(e) {
  var net = fetch(ROOT, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('page'); var c = r.clone(); return r.text().then(function (t) { return { r: c, v: FxFiles.verOf(t) }; }); });
  net.catch(function () {});
  return FxFiles.newest().catch(function () { return 0; }).then(function (top) {
    var old = function () { return (top ? saved(top, 'index.html') : Promise.resolve()).then(function (m) { return m || net.then(function (n) { return n.r; }); }); };
    return late(net, 4000).then(function (n) {
      if (n.v <= top) return old();
      var p = FxFiles.prepare(n.v); e.waitUntil(p.catch(function () {}));
      return late(p, 6000).then(function () { return saved(n.v, 'index.html'); }).then(function (m) { return m || old(); });
    }).catch(old);
  });
}
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url), name = u.origin + u.pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || name.indexOf(ROOT) !== 0) return;      // back end and fonts: straight to the network
  name = name.slice(ROOT.length);
  if (/[?&](check|t)=/.test(u.search) || name === 'files.json' || name === 'sw.js') return;                      // "is there a newer version?" is always answered by the server, never by this file
  if (e.request.mode === 'navigate') { if (name === '' || name === 'index.html') e.respondWith(page(e)); return; }
  var v = Number((/[?&]v=(\d+)/.exec(u.search) || [0, 0])[1]);
  e.respondWith((v ? Promise.resolve(v) : FxFiles.newest()).then(function (n) { return saved(n, name); }).then(function (m) { return m || fetch(e.request); }));
});
