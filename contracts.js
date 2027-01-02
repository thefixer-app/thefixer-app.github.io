// The Fixer - Contracts: the list (Change 693). It only shows; making a Draft and reading it is in make.js (Change 698), sending is in send.js (Change 712). What it shows lives in memory only: never in the saved Home copy, never on the device.
var FxContracts = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var X = null, cold = 120000, back = '';                            // X = the open page: { d answer, err, y where the list stood, read the contract that is open }

  function tabOf(c, role) { return c.tell && /^lp$/i.test(role) ? 'you' : c.s === 'filed' ? 'done' : c.s === 'void' || c.s === 'none' ? 'closed' : c.w === (/^studio$/i.test(role) ? 'studio' : 'lp') ? 'you' : 'them'; }
  function name(c) { return c.n || c.id || 'No name'; }
  function asked(c) { return c.s === 'pscask' ? 'The service company asked for a change' : name(c) + (c.r ? '\'s rep' : '') + ' asked for a change'; }
  function notReady(c) { return c.g && !c.fx && window.FxMake ? FxMake.why({ g: c.miss || c.g }) : ''; }      // a Draft that was printed without the company name, the title or the dates (Change 699)
  function sending(c) { return c.s === 'sent' && c.l && c.m === 'wait'; }      // the contract's own mail is in the outbox (Change 712)

  // For Home > Today: what waits for this person. Numbers and names only, kept in memory.
  function todo(r) {
    if (!r || !r.ok || !r.on || !r.list) return [];
    var mine = r.list.filter(function (c) { return tabOf(c, r.role) === 'you'; }), o = [], firm = function (L) { return L.some(function (c) { return c.s === 'draft' && /c/.test(c.miss || ''); }); }, add = function (s, one, many, gap) { var n = mine.filter(function (c) { return c.s === s && (s !== 'draft' || !notReady(c) === !gap); }).length; if (n) o.push({ group: 'you', head: n + ' ' + (n === 1 ? one : many), text: gap && firm(mine) ? 'Your company name is missing. Add it in Globals.' : gap ? 'Something from the show\'s sheet is missing.' : '', btn: 'See the contracts', to: 'Contracts' }); };
    add('nomail', 'contract did not leave', 'contracts did not leave'); add('draft', 'contract is ready to send', 'contracts are ready to send');
    if (r.mail && !r.mail.on && r.make) o.forEach(function (x) { if (/ready to send$/.test(x.head)) x.text = 'Contract mail is off. Switch it on first.'; }); add('draft', 'contract cannot be sent yet', 'contracts cannot be sent yet', true); add('ready', 'contract waits for you to sign', 'contracts wait for you to sign'); add('approve', 'contract waits for your approval', 'contracts wait for your approval'); add('void', 'cancelled contract: tell the person or not', 'cancelled contracts: tell the people or not');
    var A = mine.filter(function (c) { return c.s === 'ask' || c.s === 'pscask'; }), max = A.length > 5 ? 4 : 5;
    A.slice(0, max).forEach(function (c) { o.push({ group: 'you', head: asked(c), text: ['Contract' + (c.s === 'pscask' ? ' of ' + name(c) : ''), c.j].filter(Boolean).join(' · '), btn: 'See the contracts', to: 'Contracts' }); });
    if (A.length > max) o.push({ group: 'you', head: (A.length - max) + ' more people asked for a change', text: '', btn: 'See the contracts', to: 'Contracts' });
    return o;
  }

  // ---- the page (Change 730: David's design; board.js draws the boxes) ----
  function said(id) { var a = window.FxVoid && FxVoid.said(id) || {}, b = window.FxChange && FxChange.said(id) || {}; return { busy: a.busy || b.busy, text: a.text || b.text || '' }; }
  function listHtml() { return FxBoard.list(X.d, said); }
  function magnifier() { return '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5L17 17"/></svg>'; }
  // The bar at the top of the page is the design's own while this page is on a movie with contracts: menu, movie, "Contracts", the magnifying glass.
  function frame(on) {
    var root = document.querySelector('#app .root'); if (!root) return; root.classList.toggle('bdpg', !!on);
    var bar = root.querySelector('.phbar'), who = bar && bar.querySelector('.w span'), old = bar && bar.querySelector('#bdFindPh');
    if (!on) { if (old) old.remove(); return; }
    if (who) who.textContent = (window.FxApp && FxApp.state.data && FxApp.state.data.show.title || '').toUpperCase();
    if (bar && !old) { var b = document.createElement('button'); b.type = 'button'; b.id = 'bdFindPh'; b.setAttribute('aria-label', 'Search contracts'); b.innerHTML = magnifier(); b.onclick = find; bar.appendChild(b); }
  }
  function over(on) { var root = document.querySelector('#app .root'); if (root) root.classList.toggle('bdsub', !!on); }      // a page over the list: its own bar says the name and the job
  function find() {
    var on = !FxBoard.searching(); FxBoard.searching(on); if (!X) return;
    if (X.read || sub()) return; paint(); var i = X.host.querySelector('#ctQ'); if (on && i) i.focus();
  }
  function part() { var l = X.host.querySelector('#ctList'); if (l) { l.innerHTML = listHtml(); tie(); } }      // everything but the search box, so typing goes on
  function sub() { return window.FxSign && FxSign.on() || window.FxSend && FxSend.on() || window.FxVoid && FxVoid.on() || window.FxChange && FxChange.on() || window.FxMake && FxMake.on(); }
  // Where the list stood: kept when another page takes over, put back when the list comes again (Back). A redraw keeps the first box in view where it is (Refresh).
  function anchor() { var L = X.host.querySelectorAll('#ctList [data-box]'), i, t; for (i = 0; i < L.length; i++) { t = L[i].getBoundingClientRect(); if (t.bottom > 60) return { k: L[i].getAttribute('data-box'), top: t.top }; } return null; }
  function paint() {
    if (!X || !X.host) return; var h = X.host, d = X.d, was = !!h.querySelector('#ctList');
    frame(d && d.on && !X.err); over(d && d.on && !X.err && (X.read || window.FxSign && FxSign.on() || window.FxSend && FxSend.on()));
    if (X.err) { h.innerHTML = '<div class="loadbox"><div role="alert">' + esc(X.err) + '</div><div class="tryrow"><button type="button" class="bigbtn" id="ctAgain">Try again</button>' + (window.FxReport ? FxReport.link(X.err) : '') + '</div></div>'; h.querySelector('#ctAgain').onclick = function () { X.err = ''; get(); paint(); }; return; }
    if (window.FxSign && FxSign.on()) { leave(was); FxSign.paint(h); return; }      // Change 722; before the list is there when it is opened from the mail (Change 729)
    if (!d) { h.innerHTML = '<div class="loadbox" role="status"><div class="spin"></div><div>Loading the contracts…</div></div>'; return; }
    if (!d.on) { h.innerHTML = '<span class="soon">COMING NEXT</span>'; return; }
    if (window.FxSend && FxSend.on()) { leave(was); FxSend.paint(h, d); return; }
    if (window.FxVoid && FxVoid.on()) { leave(was); FxVoid.paint(h); return; }      // Change 727
    if (window.FxChange && FxChange.on()) { leave(was); FxChange.paint(h); return; }      // Change 728
    if (window.FxMake && FxMake.on()) { leave(was); FxMake.paint(h); if (window.FxSend) FxSend.tie(h, d); return; }
    if (X.read) { leave(was); paintRead(h); return; }
    var want = X.want, at = was && anchor(), y = X.y, title = window.FxApp && FxApp.state.data && FxApp.state.data.show.title || '';
    var soon = d.make ? '' : '<p class="bdnote" id="ctSoon">Making and sending contracts comes next. Until then use the show\'s sheet.</p>';
    var mail = d.mail && !d.mail.on && window.FxSend ? FxSend.light(d) : '';      // contract mail shows only when it is off or needs approval again
    h.innerHTML = '<div class="bd"><div class="bdtop"><div><span>' + esc(title) + '</span><h1>Contracts</h1></div><button type="button" id="bdFind" aria-label="Search contracts">' + magnifier() + '</button></div>' +
      (FxBoard.searching() ? '<input id="ctQ" type="search" maxlength="80" placeholder="Search by name or job" aria-label="Search by name or job" autocomplete="off" value="' + esc(FxBoard.q()) + '">' : '') +
      (window.FxSend ? FxSend.banner() : '') + (d.make && window.FxMake ? FxMake.strip(d) : soon) + mail + (d.part ? '<p class="bdnote">Some columns are missing in the show\'s sheet, so some details can be missing here.</p>' : '') + '<div class="bdlist" id="ctList">' + listHtml() + '</div></div>';
    var q = h.querySelector('#ctQ'); if (q) q.oninput = function () { FxBoard.q(q.value); part(); };
    h.querySelector('#bdFind').onclick = find; tie();
    if (want && d.list) { X.want = ''; X.y = null; var w = box(want); if (w) setTimeout(function () { w.scrollIntoView({ block: 'center' }); }, 0); }      // Change 731: back from Globals to this contract
    else if (X.y != null) { X.y = null; setTimeout(function () { window.scrollTo(0, y); }, 0); }
    else if (at) { var n = h.querySelector('#ctList [data-box="' + String(at.k).replace(/["\\]/g, '\\$&') + '"]'); if (n) window.scrollBy(0, n.getBoundingClientRect().top - at.top); }
  }
  function box(k) { return X.host.querySelector('#ctList [data-box="' + String(k).replace(/["\\]/g, '\\$&') + '"]'); }
  function one(id) { return X.d.list.filter(function (x) { return x.id === id; })[0]; }
  // Change 731: the buttons that solve an orange step
  function tieSteps(h) {
    h.querySelectorAll('[data-sheet]').forEach(function (b) { b.onclick = function () { window.open(X.d.sheet, '_blank', 'noopener'); }; });
    h.querySelectorAll('[data-again-look]').forEach(function (b) { b.onclick = function () { b.disabled = true; FxApp.refresh(); }; });
    h.querySelectorAll('[data-remake]').forEach(function (b) { b.onclick = function () { var c = one(b.getAttribute('data-remake')); if (c) FxMake.remake(c); }; });
    h.querySelectorAll('[data-company]').forEach(function (b) { b.onclick = function () {
      var id = b.getAttribute('data-company');
      FxGlobals.wantBack('llcName', 'Your company', function () { back = id; FxApi.pre.forget('contracts'); FxApp.leave('Contracts'); });
      FxApp.leave('Globals');
    }; });
  }
  function leave(was) { if (was) X.y = window.scrollY; }
  function tie() { tieSteps(X.host); if (window.FxVoid) FxVoid.tie(X.host); if (window.FxChange) FxChange.tie(X.host); if (window.FxSign) FxSign.tie(X.host, X.d); if (X.d.make && window.FxMake) FxMake.tie(X.host, X.d); if (window.FxSend) FxSend.tie(X.host, X.d); FxBoard.tie(X.host);
    X.host.querySelectorAll('[data-read]').forEach(function (b) { b.onclick = function () { read(b.getAttribute('data-read')); }; }); }
  // ---- "Read it" ----
  function read(id) {
    var me = X, r = X.read = { id: id, d: null, err: '' }; paint(); window.scrollTo(0, 0);
    FxApi.contractRead(id).then(function (a) { if (X !== me || X.read !== r) return; if (a && a.ok) r.d = a; else r.err = a && a.error || 'The contract could not be opened.'; paint(); });
  }
  function paintRead(h) {
    var r = X.read;
    h.innerHTML = '<div class="bd"><div class="bdhd"><button type="button" class="bdback" id="rdBack" aria-label="Back"><svg width="12" height="18" viewBox="0 0 12 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L3 9l7 7"/></svg></button><div><h1>' + esc(r.d && r.d.name || r.id) + '</h1><span>' + esc(r.d && r.d.job || '') + '</span></div></div>' +
      (r.d ? FxSign.pages(r.d.doc) : r.err ? '<div class="gerr" role="alert">' + esc(r.err) + '</div>' : '<div class="loadbox" role="status"><div class="spin"></div><div>Opening the contract…</div></div>') + '</div>';
    h.querySelector('#rdBack').onclick = function () { X.read = null; paint(); };
  }
  function took(r) { if (r && r.ok && r.on && r.make && window.FxMake) FxMake.ahead(); X.err = ''; if (r && r.ok) X.d = r.on && Array.isArray(r.list) ? r : { on: false }; else X.err = r && r.error || 'The contracts could not be loaded.'; }
  function show() {                                       // new data under the hands of somebody who is typing: only the list changes
    if (window.FxSign && FxSign.on() && X.d && X.d.on && !X.err && X.host.querySelector('#sgBack')) return;      // not when it was opened from the mail and is not drawn yet (Change 729)
    if (window.FxSend && FxSend.on() && X.d && X.d.on && !X.err) return;
    if (window.FxVoid && FxVoid.on() && X.d && X.d.on && !X.err) return;
    if (window.FxChange && FxChange.on() && X.d && X.d.on && !X.err) return;
    if (window.FxMake && FxMake.on() && X.d && X.d.on && !X.err) { if (FxMake.reading()) { var D = document.getElementById('mkDoc'), y = D ? D.scrollTop : 0, w = window.scrollY; paint(); D = document.getElementById('mkDoc'); if (D) D.scrollTop = y; window.scrollTo(0, w); } return; }      // somebody is filling in or reading a contract: the list is drawn when they come back
    if (X.read && X.d && X.d.on && !X.err) return;
    var a = document.activeElement; if (a && a.id === 'ctQ' && X.host.contains(a) && X.d && X.d.on && !X.err) return part();
    paint();
  }
  function get() {
    var mine = X; (FxApi.pre.pending('contracts') || FxApi.pre.warm('contracts', function () { return FxApi.contractsGet(); })).then(function (r) { if (X !== mine) return; took(r); show(); if (r && r.ok && window.FxApp && FxApp.contracts) FxApp.contracts(r); });
  }
  function open(el) {
    X = { host: el, d: null, err: '', y: null, read: null, want: back }; back = ''; var P = { paint: function () { if (X) paint(); },      // also before the list is there (Change 729)
       renew: function () { return renew().then(function (r) { if (r && r.apply) r.apply(); return r; }); }, tab: function () {} };      // Change 730: one list, so there is no tab to move to; the page stands where it stood
    if (window.FxMake) FxMake.host(P); if (window.FxSign) FxSign.host(P); if (window.FxSend) FxSend.host(P); if (window.FxVoid) FxVoid.host(P); if (window.FxChange) FxChange.host(P);
    var c = FxApi.pre.get('contracts'); if (c) took(c.v);
    if (!c || Date.now() - c.at > cold) { if (c) FxApi.pre.forget('contracts'); get(); }
    paint();
  }
  function renew() { var mine = X; if (!X) return Promise.resolve({ ok: true }); return FxApi.contractsGet().then(function (r) { if (!r || !r.ok) return r; return { ok: true, apply: function () { FxApi.pre.put('contracts', r); if (X === mine && X) { took(r); show(); } if (window.FxApp && FxApp.contracts) FxApp.contracts(r); } }; }); }
  // while a mail is being sent the list asks again by itself, so Sending turns into Sent (or Not sent yet) without Refresh (Change 715). It only reads.
  function look() {
    var c = X && X.d && X.d.on && !X.err && FxApi.pre.get('contracts'); if (!c || document.hidden || Date.now() - c.at < cold || !X.d.list.some(sending)) return;
    renew().then(function (r) { if (r && r.apply) r.apply(); });
  }
  setInterval(look, 30000);
  return { _tick: look, open: open, rehost: function (el) { X.host = el; paint(); }, close: function () { frame(false); over(false); X = null; if (window.FxMake) FxMake.host(null); if (window.FxSend) FxSend.host(null); if (window.FxSign) FxSign.host(null); if (window.FxVoid) FxVoid.host(null); if (window.FxChange) FxChange.host(null); }, isOpen: function () { return !!X; }, ready: function () { return !!X && !!(X.d || X.err); }, renew: renew, todo: todo, keep: function () { return ''; }, wantTab: function () {}, _state: function () { return X; } };
})();
