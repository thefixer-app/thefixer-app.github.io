// One complete, checked set of the app's files per version (Change 687). Used by the page (it fetches a newer version while the old one is open) and by sw.js (it hands the set out).
// The page does the fetching: Chrome can switch the worker off at any moment, for example with the window it started in.
// files.json (made by test/stamp.py) lists every file of a version with its fingerprint. A set counts only when every file matches, so files of two versions are never mixed.
var FxFiles = (function () {
  var PRE = 'fx-shell-', MARK = 'complete';
  var ROOT = new URL('./', self.location.href.split(/[?#]/)[0]).href, busy = {};
  function at(name) { return new URL(name, ROOT).href; }
  function verOf(t) { return Number((/FXV = '(\d+)'/.exec(t) || [0, 0])[1]); }
  function late(p, ms) { return Promise.race([p, new Promise(function (ok, no) { setTimeout(function () { no(new Error('slow')); }, ms); })]); }
  function finger(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (h) { return Array.from(new Uint8Array(h)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }); }
  function saved(v, name) { return caches.has(PRE + v).then(function (yes) { return yes ? caches.open(PRE + v).then(function (c) { return c.match(at(MARK)).then(function (m) { return m ? c.match(at(name)) : undefined; }); }) : undefined; }); }
  // Load and check the whole set of version v. Nothing of it is used before all of it is right.
  function prepare(v) {
    if (busy[v]) return busy[v];
    busy[v] = saved(v, 'index.html').then(function (have) {
      if (have) return true;
      return fetch(at('files.json?t=' + Date.now()), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (L) {
        if (Number(L.v) !== v) throw new Error('not version ' + v);
        return caches.open(PRE + v).then(function (c) {
          return Promise.all(Object.keys(L.files).map(function (n) {
            return fetch(at(n + '?v=' + v), { cache: 'reload' }).then(function (r) {
              if (!r.ok) throw new Error(n); var type = r.headers.get('Content-Type') || '';
              return r.arrayBuffer().then(function (b) { return finger(b).then(function (h) {
                if (h !== L.files[n]) throw new Error(n + ' is of another version');
                return c.put(at(n), new Response(b, { headers: { 'Content-Type': type } }));
              }); });
            });
          })).then(function () { return c.put(at(MARK), new Response('ok')); });
        }).then(function () { return true; });      // a set without the mark is never used; the next try fills it
      });
    });
    var done = function () { delete busy[v]; }; busy[v].then(done, done);
    return busy[v];
  }
  // The newest complete set on this device, 0 if there is none.
  function newest() {
    return caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf(PRE) === 0 && Number(k.slice(PRE.length)) > 0; }).map(function (k) { var v = Number(k.slice(PRE.length)); return saved(v, 'index.html').then(function (m) { return m ? v : 0; }); }));
    }).then(function (L) { return Math.max.apply(null, [0].concat(L)); });
  }
  // Sets older than v are not needed any more.
  function tidy(v) { return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(PRE) === 0 && !(Number(k.slice(PRE.length)) >= v); }).map(function (k) { return caches.delete(k); })); }); }
  return { ROOT: ROOT, prepare: prepare, saved: saved, newest: newest, tidy: tidy, verOf: verOf, late: late };
})();
