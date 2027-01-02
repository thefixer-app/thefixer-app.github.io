// The ONLY file that talks to the back end. POST text/plain = no CORS preflight.
var FxApi = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwoLmxKjMK6-ifKpAFiQcSsVk5b9L0Mm57lc7w4dID-h3IOpaANfHmjwNlDPqq0Y3Ff/exec';
  var KEY = 'fx_token';
  var APP = String(window.FXV || '0');   // the version in index.html (the only place it is written)
  // ---- the key of this sign-in (Change 690). It is thrown away only by a real sign-out or when the back end said no twice. An update never touches it.
  // held = the key as this window knows it. OUT = the mark of a key that ended on purpose, so the other windows can tell "signed out" from "Chrome lost it". WHO = whose key it is (a short hash, no address).
  var OUT = 'fx_out', WHO = 'fx_who', held = raw(KEY), heldWho = raw(WHO), keyFn = null, asking = null;
  function raw(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function put(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function token() {
    var t = raw(KEY); if (t || !held) return t;
    if (raw(OUT).split(':')[1] === hash(held)) return '';            // ended in another window
    put(KEY, held); put(WHO, heldWho); var tk = held; setTimeout(function () { alive(tk, 0).then(function (a) { if (a === 'no') ended(tk); }); }, 0);      // Chrome's storage was emptied while this window was open: put back, and ask at once whether it is still good
    return held;
  }
  function setToken(t, why) {                            // '' = this sign-in has ended. why: 'out' = the person signed out, 'end' = the back end said no
    if (t) { held = t; put(OUT, ''); put(KEY, t); return; }
    if (held) put(OUT, (why || 'end') + ':' + hash(held)); held = ''; heldWho = ''; put(KEY, ''); put(WHO, '');
    try { localStorage.removeItem('fx_late'); home.clear(); keepMovie(''); } catch (e) {}
  }
  function ended(tk) { var t = raw(KEY); if (t ? t !== tk : held !== tk) return; setToken(''); if (keyFn) keyFn('end'); }
  // Another window signed in, signed out, or somebody else signed in there: this window follows.
  function follow() {
    var t = raw(KEY), was = held; if (t === was) return;
    if (!t) { var o = raw(OUT).split(':'); if (o[1] !== hash(was)) { token(); return; } held = ''; heldWho = ''; fresh(); if (keyFn) keyFn(o[0] === 'out' ? 'out' : 'end'); return; }
    var w = raw(WHO), same = !!was && !!w && w === heldWho; held = t; heldWho = w;
    if (!same) fresh(); if (keyFn) keyFn(same ? 'same' : 'in');
  }
  function fresh() { turn++; mem = {}; support = null; movie = ''; try { sessionStorage.removeItem(MKEY); } catch (e) {} }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('storage', function (e) { if (e.key === null || e.key === KEY || e.key === OUT) setTimeout(follow, 50); });      // a moment later: the other window writes two or three things
    ['focus', 'pageshow'].forEach(function (n) { window.addEventListener(n, follow); }); if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { if (!document.hidden) follow(); });
  }
  // Is this key still good? 'yes', 'no' or 'unknown' (no answer, or the back end is busy). Asked once for all calls that wait for it.
  function alive(tk, ms) {
    if (asking && asking.tk === tk) return asking.p;
    var ask = function () { return post({ action: 'sessionCheck', token: tk }).then(function (r) { return r.signedOut ? 'no' : r._net || r.ok !== true && /went wrong/i.test(r.error || '') ? 'unknown' : 'yes'; }); };      // a back end from before 690 does not know the question, but it looks at the key first
    var p = pause(ms).then(ask).then(function (a) { return a === 'unknown' ? pause(3000).then(ask) : a; }), me = asking = { tk: tk, p: p }, off = function () { if (asking === me) asking = null; }; p.then(off, off); return p;
  }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function post(body) {
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); }).then(function (r) { return (r && typeof r === 'object') ? r : fail(); }, fail);
  }
  // "Signed out" is believed only the second time. A refused call did nothing, so it is safe to send it again.
  function sure(body, tk, r, mine) {
    var unsure = function () { return { ok: false, error: DOWN, _net: true }; };
    var again = function () { body.token = token(); return post(body).then(function (x) { return x.signedOut ? unsure() : x; }); };
    if (token() !== tk) return token() && mine && raw(WHO) === mine ? again() : r;      // the same person signed in again meanwhile: with the new key
    return alive(tk, r.why === 'expired' || r.why === 'person not active' ? 0 : 1200).then(function (a) {
      if (a === 'no') { if (token() === tk) setToken(''); return r; }
      return a === 'yes' ? again() : unsure();
    });
  }

  // ---- which movie (Change 680). A key from the back end that opens nothing by itself. This tab's own movie first, then the last one used on this device. Wiped with the sign-in.
  // Every call carries the movie it was made for, and `turn` counts each change of movie or person: an answer that belongs to an earlier turn is thrown away here, in one place,
  // so nothing from one movie can show, or be kept, in another. Saves that were already sent still land in the movie they were made for.
  var MKEY = 'fx_movie', turn = 0;
  function keepMovie(k) { try { if (k) { localStorage.setItem(MKEY, k); sessionStorage.setItem(MKEY, k); } else { localStorage.removeItem(MKEY); sessionStorage.removeItem(MKEY); } } catch (e) {} movie = k; }
  var movie = ''; try { movie = raw(KEY) ? sessionStorage.getItem(MKEY) || localStorage.getItem(MKEY) || '' : ''; } catch (e) {}
  function setMovie(k) {                                 // '' = not chosen
    k = txt(k); if (k === movie) return; var first = !movie; keepMovie(k); if (first) return;      // learning the name of the movie that is already open changes nothing else
    turn++; mem = {}; home.clear();
  }

  // ---- A small copy of Home kept on this device so Home draws at once (Change 632). ONLY: show title, show dates, first name, step ticks.
  // No contact details, no money, no company, bank or tax details, nothing from Globals. Belongs to one movie. Tied to this sign-in (a hash of the session token), so another
  // person or another sign-in never sees it. Wiped at sign-out, when a session is refused (setToken('')), when the person or the show changes, and in support view.
  var HKEY = 'fx_home';        // v 2 (Change 686): a copy from before holds ticks that only meant "opened", so it is thrown away once
  function hash(x) { var h = 5381, i; x = String(x); for (i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return String(h >>> 0); }
  function txt(x) { return typeof x === 'string' ? x.slice(0, 120) : ''; }
  var home = {
    get: function () {
      try {
        var t = token(); if (!t) return null;
        var o = JSON.parse(localStorage.getItem(HKEY) || 'null');
        if (!o || o.v !== 2 || o.th !== hash(t) || (o.m || '') !== movie || !o.show) { if (o) home.clear(); return null; }
        return { first: txt(o.first), show: o.show, progress: Array.isArray(o.progress) ? o.progress.map(txt) : [], steps: Array.isArray(o.steps) ? o.steps.map(txt) : [], soon: Array.isArray(o.soon) ? o.soon.map(txt) : [], bar: o.bar ? 1 : 0, welcome: o.welcome ? 1 : 0, ctl: Array.isArray(o.ctl) ? o.ctl.slice(0, 20).map(txt) : [], oth: Number(o.oth) || 0 };
      } catch (e) { return null; }
    },
    put: function (r) {
      try {
        var t = token(); if (!t || support || !r || !r.show || !r.user) return;
        var sh = r.show, first = txt(String(r.user.name || '').trim().split(/\s+/)[0]);
        var o = { v: 2, th: hash(t), m: movie, first: first, show: { title: txt(sh.title), prepStart: txt(sh.prepStart), prepEnd: txt(sh.prepEnd), shootStart: txt(sh.shootStart), shootEnd: txt(sh.shootEnd), postStart: txt(sh.postStart) },
          progress: (r.progress || []).map(txt), steps: (r.steps || []).map(txt), soon: (r.soon || []).map(txt), bar: r.bar ? 1 : 0, welcome: r.welcome ? 1 : 0, ctl: (r.ctl || []).slice(0, 20).map(txt), oth: Number(r.oth) || 0 };
        var old = JSON.parse(localStorage.getItem(HKEY) || 'null');
        if (old && (old.th !== o.th || (old.m || '') !== o.m || old.first !== o.first || (old.show && old.show.title !== o.show.title))) home.clear();   // the person or the show changed: wipe, then keep the new one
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
  // ---- a newer version? (Change 687) The server is asked, never a saved copy (sw.js lets ?check= pass). A question that comes too soon is asked a little later, never dropped; a question without an answer is asked again. ----
  var newFn = null, newSeen = '', lookAt = 0, lookOk = 0, fails = 0, flying = null, later = null;
  function hidden() { return typeof document !== 'undefined' && document.hidden === true; }
  function look() {
    if (flying) return flying;
    clearTimeout(later); later = null; lookAt = Date.now();
    var stop = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(function () { if (stop) stop.abort(); }, 15000), o = { cache: 'no-store' }; if (stop) o.signal = stop.signal;
    flying = Promise.resolve().then(function () { return fetch('index.html?check=' + lookAt, o); }).then(function (r) { return r.ok === false ? '' : r.text(); }).then(function (x) {
      var m = /FXV = '(\d+)'/.exec(x); if (!m) throw new Error('no version');
      fails = 0; lookOk = Date.now();
      if (Number(m[1]) > Number(newSeen || APP)) { newSeen = m[1]; if (newFn) newFn(newSeen); }
    }).catch(function () { fails++; if (online()) again(Math.min(5000 * Math.pow(2, fails - 1), 120000)); }).then(function () { clearTimeout(t); flying = null; return newSeen; });
    return flying;
  }
  function again(ms) { clearTimeout(later); later = setTimeout(function () { later = null; if (!hidden()) look(); }, ms); }
  // gap: not more often than this. force: now.
  function checkNew(force, gap) {
    if (flying) return flying;
    var wait = force ? 0 : lookAt + (gap || 10000) - Date.now();
    if (wait <= 0) return look();
    if (!later) again(wait);
    return Promise.resolve(newSeen);
  }
  // Calls that change something and are still running. A new version waits for them.
  var READS = /^(me|globalsGet|budgetGet|budgetHistory|budgetReview|contractsGet|contract(?:Form|People|Person|Company|State|Answers|View|Run|Letter|VoidView|TellView|RepView)|countersignView|studioSignView|contractRead|sigGet|llcSearch|locationCheck|locationPreview|problemPic|problems|showRefresh|supportShows)$/, works = 0;
  var FREE = /^(reportProblem|signOut|requestCode|verifyCode)$/;      // their answers belong to no movie
  var goneFn = null, tickFn = null;      // tickFn: an answer that read or saved a page says whether its step is done (Change 686)
  function who() { return { movie: movie, support: support }; }      // for which movie, and as whom
  function call(action, data, w) {
    var tk = token(), my = turn; w = w || who();
    var body = Object.assign({ action: action, token: tk, ctx: context() }, data || {});
    if (w.movie) body.movie = w.movie;
    if (w.support) body.support = { show: w.support.show, as: w.support.as };
    var t0 = Date.now(), quiet = action === 'reportProblem', work = !READS.test(action); if (work) works++;
    var mine = heldWho;
    return post(body)
      .then(function (r) { if (!r.signedOut || !tk || action === 'signOut') return r; return sure(body, tk, r, mine); })
      .then(function (r) { if (work) works--; return r; })
      .then(function (r) {
        if (action === 'me' && r.ok && r.me && r.me.email && token() === tk && tk) { heldWho = hash(String(r.me.email).trim().toLowerCase()); if (raw(WHO) !== heldWho) put(WHO, heldWho); }
        if (!quiet && r && r.ok && token()) sendLate();
        if (r && r.v && Number(r.v) > Number(newSeen || APP)) checkNew(action === 'verifyCode', 5000);
        var ms = Date.now() - t0;
        if (!quiet && token() && token() === tk) {
          if (ms > 8000 && action !== 'saveBudget' && action !== 'budgetSync' && action !== 'addLine' && action !== 'removeLine' && !/^(budgetReview|budgetHistory|sendBudget|approveBudget|supportWelcome|contract(?:Form|People|Person|Company|View|New|Run|Letter|Send)|countersignView|countersignDo|studioSignView|studioSign)$/.test(action) && r && r.ok !== false) /* those two run behind the scenes: nobody waits */ report({ kind: 'slow', message: 'A screen took more than 8 seconds to load', detail: 'action=' + action + ' seconds=' + Math.round(ms / 1000) }, w);
          else if (r && r._net && online()) report({ kind: 'network', message: DOWN, detail: 'action=' + action }, w);
        }
        if (my !== turn && !FREE.test(action)) {                       // the person is in another movie now
          if (action === 'saveGlobals' && r && r.ok) call('budgetSync', {}, w);      // the budget of the old movie still has to follow its Globals
          return new Promise(function () {});
        }
        if (r && r.noMovie && goneFn && !w.support) { goneFn(r.error); return new Promise(function () {}); }
        var g = r && r.ok && action !== 'me' ? r.globals || r : null; if (g && g.tick && tickFn) tickFn(g.tick);
        return r;
      });
  }
  var LATE = 'fx_late';                                 // names of what failed, never anything typed (Change 675)
  function keepLate(p, w) { try { var L = JSON.parse(localStorage.getItem(LATE) || '[]'); L.push({ kind: p.kind, m: w.movie, message: p.message, detail: txt(p.detail) + ' (told later, ' + new Date().toISOString() + ')' }); localStorage.setItem(LATE, JSON.stringify(L.slice(-5))); } catch (e) {} }
  function sendLate() { try { var L = JSON.parse(localStorage.getItem(LATE) || '[]'); if (!L.length) return; localStorage.removeItem(LATE); L.forEach(function (p) { tell({ kind: p.kind, message: p.message, detail: p.detail }, null, { movie: p.m || '', support: null }); }); } catch (e) {} }
  function tell(p, ctx, w) { w = w || who(); return call('reportProblem', ctx ? Object.assign({}, p, { ctx: ctx }) : p, w).then(function (r) { if (r && r._net && /^(send|update)$/.test(p.kind)) keepLate(p, w); return r; }); }
  function report(p, w) { try { return call('reportProblem', p, w); } catch (e) { return Promise.resolve({ ok: false }); } }

  // ---- memory-only copy of a screen's data (never localStorage, never the service worker). Dropped at sign-out and when the show changes. ----
  var mem = {};
  function memKey(k) { return k + '|' + movie + '|' + (support ? support.show + '|' + support.as : ''); }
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
    onKey: function (fn) { keyFn = fn; },                 // 'in' = signed in in another window, 'same' = the same person again, 'out' = signed out there, 'end' = the back end ended it
    version: APP,
    onNewVersion: function (fn) { newFn = fn; if (newSeen) fn(newSeen); },
    checkNew: checkNew,
    checkedAt: function () { return lookOk; },
    working: function () { return works > 0; },
    tellUpdate: function (p) { p.kind = 'update'; if (token()) tell(p); else keepLate(p, who()); },
    mark: mark,
    setContext: function (fn) { ctxFn = fn; },
    setSupport: function (s) { if (!s && !support) return; support = s ? { show: s.show, as: s.as } : null; mem = {}; turn++; },
    getSupport: function () { return support; },
    movie: function () { return movie; },
    setMovie: setMovie,
    onGone: function (fn) { goneFn = fn; },                // this person may not open the movie any more
    pre: pre,
    home: home,
    requestCode: function (email) { return call('requestCode', { email: email }); },
    verifyCode: function (email, code) {
      return call('verifyCode', { email: email, code: code }).then(function (r) { if (r.ok) { home.clear(); heldWho = hash(String(r.user && r.user.email || email).trim().toLowerCase()); put(WHO, heldWho); setToken(r.token); } return r; });
    },
    me: function (link) { return link ? call('me', { link: String(link).slice(0, 60) }, { movie: '', support: null }) : call('me'); },
    showRefresh: function () { return call('showRefresh'); },
    welcomeSeen: function () {      // Change 733: the saved copy of Home forgets the box at once
      try { var o = JSON.parse(localStorage.getItem(HKEY) || 'null'); if (o) { o.welcome = 0; localStorage.setItem(HKEY, JSON.stringify(o)); } } catch (e) {}
      return call('welcomeSeen');
    },
    onTick: function (fn) { tickFn = fn; },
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
    contractsGet: function () { return call('contractsGet'); },
    // making a contract (Change 698). contractMake writes down what is asked for and answers at once; contractRun does the work and may take a minute; contractState looks.
    contractForm: function (type) { return call('contractForm', { type: type }); },
    contractPeople: function (type, both) { return call('contractPeople', both ? { type: type, both: true } : { type: type }); },
    contractPerson: function (type, id) { return call('contractPerson', { type: type, id: id }); },
    contractCompany: function (type, id) { return call('contractCompany', { type: type, id: id }); },
    contractNew: function (type, person) { return call('contractNew', { type: type, person: person }); },
    contractMake: function (key, type, answers, name, from, change) { return call('contractMake', { key: key, type: type, answers: answers, name: name, from: from, change: change || '' }); },
    contractRepView: function (id) { return call('contractRepView', { id: id }); }, contractRepSend: function (id, picks) { return call('contractRepSend', { id: id, picks: picks }); }, contractRepReady: function (id) { return call('contractRepReady', { id: id }); },      // Change 728
    contractRun: function (key) { return call('contractRun', { key: key }); },
    contractState: function (key) { return call('contractState', { key: key }); },
    contractAnswers: function (key) { return call('contractAnswers', { key: key }); },
    contractView: function (key) { return call('contractView', { key: key }); },
    contractDrop: function (key) { return call('contractDrop', { key: key }); },
    mailBegin: function () { return call('mailBegin'); },      // Change 720: the address of Google's window
    mailStop: function () { return call('mailStop'); },
    contractLetter: function (id, again) { return call('contractLetter', { id: id, again: !!again }); },      // what would leave; nothing is sent (Change 712)
    contractSend: function (id, again) { return call('contractSend', { id: id, again: !!again }); },
    // voiding and reminding (Change 727)
    contractVoidView: function (id) { return call('contractVoidView', { id: id }); },
    contractVoid: function (id, reason) { return call('contractVoid', { id: id, reason: reason }); },
    contractTellView: function (id) { return call('contractTellView', { id: id }); },
    contractTell: function (id, send) { return call('contractTell', { id: id, send: !!send }); },
    contractRemind: function (id) { return call('contractRemind', { id: id }); },
    contractStops: function (id, off) { return call('contractStops', { id: id, off: !!off }); },
    // countersigning (Change 722): the line producer's, or with studio = true the Studio's own (composer contracts)
    countersignView: function (id, studio) { return call(studio ? 'studioSignView' : 'countersignView', { id: id }); },
    contractRead: function (id) { return call('contractRead', { id: id }); },
    countersignDo: function (id, studio, name, seen, sign) { return call(studio ? 'studioSign' : 'countersignDo', Object.assign({ id: id, name: name, agree: true, seen: seen }, sign)); },      // sign = { picture, save }, { use: 'saved' } (Change 725) or { use: 'typed' } (Change 731); sent only after the box is ticked
    sigGet: function () { return call('sigGet'); },
    sigSave: function (sig, ini) { return call('sigSave', { sig: sig, ini: ini }); },
    sigDelete: function () { return call('sigDelete'); },
    unlock: function (area, reason) { return call('unlock', { area: area, reason: reason }); },
    llcSearch: function (q) { return call('llcSearch', { q: q }); },
    llcPick: function (name) { return call('llcPick', { name: name }); },
    locationPreview: function (to) { return call('locationPreview', { to: to }); },
    saveLocation: function (to, from, confirm) { return call('saveLocation', { to: to, from: from, confirm: !!confirm }); },
    locationCheck: function () { return call('locationCheck'); },
    // from = {screen, step} when the person asks from Help about the screen they came from
    reportProblem: function (p, from) { if (from && from.screen) p = Object.assign({}, p, { ctx: Object.assign(context(), { screen: from.screen, step: from.step || '' }) }); return p.kind === 'send' ? tell(p) : call('reportProblem', p); },
    supportShows: function () { return call('supportShows'); },
    supportWelcome: function (show, as) { return call('supportWelcome', { show: show, as: as }); },
    supportFix: function (on) { return call('supportFix', { on: !!on }); },
    problems: function () { return call('problems'); },
    problemStatus: function (id, status) { return call('problemStatus', { id: id, status: status }); },
    problemPic: function (id) { return call('problemPic', { id: id }); },
    signOut: function () { var p = call('signOut'); turn++; support = null; pre.drop(); setToken('', 'out'); return p; }      // out at once on this device; the call already carries the token
  };
})();
