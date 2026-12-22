// The ONLY file that talks to the back end. POST text/plain = no CORS preflight.
var FxApi = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwoLmxKjMK6-ifKpAFiQcSsVk5b9L0Mm57lc7w4dID-h3IOpaANfHmjwNlDPqq0Y3Ff/exec';
  var KEY = 'fx_token';
  var APP = 'fx-shell-v4';
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} }
  var OFFLINE = 'No connection. Check your internet and try again.';
  var DOWN = "The Fixer isn't answering. Try again in a minute. If it keeps happening, tell the Studio.";
  var support = null;          // {show, as} while a Studio person is seeing a show as someone (memory only)
  var ctxFn = null;            // the app tells us which screen / step is open
  var trail = [];              // last 10 actions: names of buttons and screens only, never text
  function mark(x) { trail.push(String(x).replace(/[^A-Za-z0-9 _:#=.\-]/g, '').slice(0, 40)); if (trail.length > 10) trail.shift(); }
  try {
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-k],[data-go],[data-gs],[data-tab],[data-un],[data-or],button[id],[data-sup]') : null;
      if (!el) return;
      var a = ['data-k', 'data-go', 'data-gs', 'data-tab', 'data-un', 'data-or', 'data-sup'].filter(function (n) { return el.hasAttribute(n); })[0];
      mark('click ' + (a ? a.replace('data-', '') + '=' + el.getAttribute(a) : '#' + el.id));
    }, true);
  } catch (e) {}
  function online() { try { return !(typeof navigator !== 'undefined' && navigator.onLine === false); } catch (e) { return true; } }
  // One helper for every call: offline -> OFFLINE; any other failure (network error, HTML page, bad JSON) -> DOWN.
  function fail() { return { ok: false, error: online() ? DOWN : OFFLINE, _net: true }; }
  function context() {
    var c = {}; try { c = ctxFn ? ctxFn() || {} : {}; } catch (e) {}
    return { screen: c.screen || '', step: c.step || '', v: APP, device: (typeof navigator !== 'undefined' ? navigator.userAgent : '').slice(0, 160), online: online(), actions: trail.slice() };
  }
  function call(action, data) {
    var body = Object.assign({ action: action, token: token(), ctx: context() }, data || {});
    if (support) body.support = { show: support.show, as: support.as };
    var t0 = Date.now(), quiet = action === 'reportProblem';
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (r) { return (r && typeof r === 'object') ? r : fail(); }, fail)
      .then(function (r) {
        if (r && r.signedOut) setToken('');
        var ms = Date.now() - t0;
        if (!quiet && token()) {
          if (ms > 8000 && r && r.ok !== false) report({ kind: 'slow', message: 'A screen took more than 8 seconds to load', detail: 'action=' + action + ' seconds=' + Math.round(ms / 1000) });
          else if (r && r._net && online()) report({ kind: 'network', message: DOWN, detail: 'action=' + action });
        }
        return r;
      });
  }
  function report(p) { try { return call('reportProblem', p); } catch (e) { return Promise.resolve({ ok: false }); } }

  // ---- memory-only copy of a screen's data (never localStorage, never the service worker). Dropped at sign-out and when the show changes. ----
  var mem = {};
  function memKey(k) { return k + '|' + (support ? support.show + '|' + support.as : ''); }
  var pre = {
    // Start loading quietly; whoever opens the screen later gets the answer at once.
    warm: function (k, fn) { var mk = memKey(k), m = mem[mk]; if (m && m.p) return m.p; m = mem[mk] = { p: null, v: null, at: 0 }; m.p = fn().then(function (r) { if (r && r.ok) { m.v = r; m.at = Date.now(); } else delete mem[mk]; return r; }, function () { delete mem[mk]; return { ok: false }; }); return m.p; },
    get: function (k) { var m = mem[memKey(k)]; return m && m.v ? m : null; },
    pending: function (k) { var m = mem[memKey(k)]; return m && !m.v ? m.p : null; },
    put: function (k, v) { mem[memKey(k)] = { p: Promise.resolve(v), v: v, at: Date.now() }; },
    drop: function () { mem = {}; }
  };
  return {
    hasToken: function () { return !!token(); },
    version: APP,
    mark: mark,
    setContext: function (fn) { ctxFn = fn; },
    setSupport: function (s) { support = s ? { show: s.show, as: s.as } : null; mem = {}; },
    getSupport: function () { return support; },
    pre: pre,
    requestCode: function (email) { return call('requestCode', { email: email }); },
    verifyCode: function (email, code) {
      return call('verifyCode', { email: email, code: code }).then(function (r) { if (r.ok) setToken(r.token); return r; });
    },
    me: function () { return call('me'); },
    markStep: function (step) { return call('markStep', { step: step }); },
    globalsGet: function () { return call('globalsGet'); },
    saveGlobals: function (changes, base, newLlc) { return call('saveGlobals', { changes: changes, base: base, newLlc: !!newLlc }); },
    llcSearch: function (q) { return call('llcSearch', { q: q }); },
    llcPick: function (name) { return call('llcPick', { name: name }); },
    locationPreview: function (to) { return call('locationPreview', { to: to }); },
    saveLocation: function (to, from, confirm) { return call('saveLocation', { to: to, from: from, confirm: !!confirm }); },
    locationCheck: function () { return call('locationCheck'); },
    reportProblem: function (p) { return call('reportProblem', p); },
    supportShows: function () { return call('supportShows'); },
    supportFix: function (on) { return call('supportFix', { on: !!on }); },
    problems: function () { return call('problems'); },
    problemStatus: function (id, status) { return call('problemStatus', { id: id, status: status }); },
    problemPic: function (id) { return call('problemPic', { id: id }); },
    signOut: function () { pre.drop(); return call('signOut').then(function (r) { setToken(''); support = null; return r; }); }
  };
})();
