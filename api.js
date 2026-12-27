// The ONLY file that talks to the back end. POST text/plain = no CORS preflight.
var FxApi = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwoLmxKjMK6-ifKpAFiQcSsVk5b9L0Mm57lc7w4dID-h3IOpaANfHmjwNlDPqq0Y3Ff/exec';
  var KEY = 'fx_token';
  var APP = String(window.FXV || '0');   // the version in index.html (the only place it is written)
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else { localStorage.removeItem(KEY); localStorage.removeItem('fx_late'); home.clear(); } } catch (e) {} }

  // ---- A small copy of Home kept on this device so Home draws at once (Change 632). ONLY: show title, show dates, first name, step ticks.
  // No contact details, no money, no company, bank or tax details, nothing from Globals. Tied to this sign-in (a hash of the session token), so another
  // person or another sign-in never sees it. Wiped at sign-out, when a session is refused (setToken('')), when the person or the show changes, and in support view.
  var HKEY = 'fx_home';
  function hash(x) { var h = 5381, i; x = String(x); for (i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return String(h >>> 0); }
  function txt(x) { return typeof x === 'string' ? x.slice(0, 120) : ''; }
  var home = {
    get: function () {
      try {
        var t = token(); if (!t) return null;
        var o = JSON.parse(localStorage.getItem(HKEY) || 'null');
        if (!o || o.v !== 1 || o.th !== hash(t) || !o.show) { if (o) home.clear(); return null; }
        return { first: txt(o.first), show: o.show, progress: Array.isArray(o.progress) ? o.progress.map(txt) : [], steps: Array.isArray(o.steps) ? o.steps.map(txt) : [] };
      } catch (e) { return null; }
    },
    put: function (r) {
      try {
        var t = token(); if (!t || support || !r || !r.show || !r.user) return;
        var sh = r.show, first = txt(String(r.user.name || '').trim().split(/\s+/)[0]);
        var o = { v: 1, th: hash(t), first: first, show: { title: txt(sh.title), prepStart: txt(sh.prepStart), prepEnd: txt(sh.prepEnd), shootStart: txt(sh.shootStart), shootEnd: txt(sh.shootEnd), postStart: txt(sh.postStart) },
          progress: (r.progress || []).map(txt), steps: (r.steps || []).map(txt) };
        var old = JSON.parse(localStorage.getItem(HKEY) || 'null');
        if (old && (old.th !== o.th || old.first !== o.first || (old.show && old.show.title !== o.show.title))) home.clear();   // the person or the show changed: wipe, then keep the new one
        localStorage.setItem(HKEY, JSON.stringify(o));
      } catch (e) {}
    },
    clear: function () { try { localStorage.removeItem(HKEY); } catch (e) {} }
  };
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
  // ---- a newer version? Every answer carries the back end's version. If it is newer than this page, make sure the new page is really there, then tell the app. ----
  var newFn = null, newSeen = '', newAt = 0;
  function checkNew(force) {
    if (newSeen || (!force && Date.now() - newAt < 60000)) return Promise.resolve(newSeen);
    newAt = Date.now();
    return fetch('index.html?check=' + newAt, { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = /FXV = '(\d+)'/.exec(t);
      if (m && Number(m[1]) > Number(APP)) { newSeen = m[1]; if (newFn) newFn(newSeen); }
      return newSeen;
    }, function () { return ''; }).catch(function () { return ''; });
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
        if (!quiet && r && r.ok && token()) sendLate();
        if (r && r.v && Number(r.v) > Number(APP)) checkNew();
        var ms = Date.now() - t0;
        if (!quiet && token()) {
          if (ms > 8000 && action !== 'saveBudget' && action !== 'budgetSync' && action !== 'addLine' && action !== 'removeLine' && !/^(budgetReview|budgetHistory|sendBudget|approveBudget)$/.test(action) && r && r.ok !== false) /* those two run behind the scenes: nobody waits */ report({ kind: 'slow', message: 'A screen took more than 8 seconds to load', detail: 'action=' + action + ' seconds=' + Math.round(ms / 1000) });
          else if (r && r._net && online()) report({ kind: 'network', message: DOWN, detail: 'action=' + action });
        }
        return r;
      });
  }
  var LATE = 'fx_late';                                 // names of what failed, never anything typed (Change 675)
  function keepLate(p) { try { var L = JSON.parse(localStorage.getItem(LATE) || '[]'); L.push({ kind: p.kind, message: p.message, detail: txt(p.detail) + ' (told later, ' + new Date().toISOString() + ')' }); localStorage.setItem(LATE, JSON.stringify(L.slice(-5))); } catch (e) {} }
  function sendLate() { try { var L = JSON.parse(localStorage.getItem(LATE) || '[]'); if (!L.length) return; localStorage.removeItem(LATE); L.forEach(function (p) { tell(p); }); } catch (e) {} }
  function tell(p, ctx) { return call('reportProblem', ctx ? Object.assign({}, p, { ctx: ctx }) : p).then(function (r) { if (r && r._net && p.kind === 'send') keepLate(p); return r; }); }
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
    forget: function (k) { delete mem[memKey(k)]; },
    drop: function () { mem = {}; }
  };
  return {
    hasToken: function () { return !!token(); },
    version: APP,
    onNewVersion: function (fn) { newFn = fn; if (newSeen) fn(newSeen); },
    checkNew: checkNew,
    mark: mark,
    setContext: function (fn) { ctxFn = fn; },
    setSupport: function (s) { support = s ? { show: s.show, as: s.as } : null; mem = {}; },
    getSupport: function () { return support; },
    pre: pre,
    home: home,
    requestCode: function (email) { return call('requestCode', { email: email }); },
    verifyCode: function (email, code) {
      return call('verifyCode', { email: email, code: code }).then(function (r) { if (r.ok) { home.clear(); setToken(r.token); } return r; });
    },
    me: function () { return call('me'); },
    showRefresh: function () { return call('showRefresh'); },
    markStep: function (step) { return call('markStep', { step: step }); },
    globalsGet: function () { return call('globalsGet'); },
    saveGlobals: function (changes, base, newLlc) { return call('saveGlobals', { changes: changes, base: base, newLlc: !!newLlc }); },
    budgetGet: function () { return call('budgetGet'); },
    saveBudget: function (changes) { return call('saveBudget', { changes: changes }); },
    budgetSync: function () { return call('budgetSync'); },
    addLine: function (t, cat, under, desc) { return call('addLine', { t: t, cat: cat, under: under, desc: desc }); },
    removeLine: function (t, code) { return call('removeLine', { t: t, code: code }); },
    budgetReview: function () { return call('budgetReview'); },
    budgetHistory: function () { return call('budgetHistory'); },
    sendBudget: function (sig, note) { return call('sendBudget', { sig: sig, note: note }); },
    takeBackBudget: function () { return call('takeBackBudget'); },
    returnBudget: function (at, note) { return call('returnBudget', { at: at, note: note }); },
    approveBudget: function (sig, at) { return call('approveBudget', { sig: sig, at: at }); },
    unlock: function (area, reason) { return call('unlock', { area: area, reason: reason }); },
    llcSearch: function (q) { return call('llcSearch', { q: q }); },
    llcPick: function (name) { return call('llcPick', { name: name }); },
    locationPreview: function (to) { return call('locationPreview', { to: to }); },
    saveLocation: function (to, from, confirm) { return call('saveLocation', { to: to, from: from, confirm: !!confirm }); },
    locationCheck: function () { return call('locationCheck'); },
    // from = {screen, step} when the person asks from Help about the screen they came from
    reportProblem: function (p, from) { if (from && from.screen) p = Object.assign({}, p, { ctx: Object.assign(context(), { screen: from.screen, step: from.step || '' }) }); return p.kind === 'send' ? tell(p) : call('reportProblem', p); },
    supportShows: function () { return call('supportShows'); },
    supportFix: function (on) { return call('supportFix', { on: !!on }); },
    problems: function () { return call('problems'); },
    problemStatus: function (id, status) { return call('problemStatus', { id: id, status: status }); },
    problemPic: function (id) { return call('problemPic', { id: id }); },
    signOut: function () { pre.drop(); home.clear(); return call('signOut').then(function (r) { setToken(''); support = null; return r; }); }
  };
})();
