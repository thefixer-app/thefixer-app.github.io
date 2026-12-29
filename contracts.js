// The Fixer - Contracts: the list (Change 693). It only shows; making a Draft and reading it is in make.js (Change 698), sending is in send.js (Change 712). What it shows lives in memory only: never in the saved Home copy, never on the device.
var FxContracts = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TABS = [['you', 'Your turn', 'These need something from you. Do them first.'], ['them', 'Waiting on them', 'Somebody else has the next step.'], ['done', 'Done', 'Signed by both sides and filed.'], ['closed', 'Closed', 'Void or not needed.']];
  var TAG = { draft: 'Draft', sent: 'Sent', ask: 'Changes asked', pscask: 'Changes asked', rep: 'With their rep', repok: 'Rep is done', ready: 'Signed', approve: 'Signed', psc: 'In review', filed: 'Filed', void: 'Void', none: 'Not Needed', look: 'Look at it', nomail: 'Not sent' };
  var HUE = { draft: 'b', sent: 'b', ask: 'o', pscask: 'o', rep: 'v', repok: 'o', ready: 'g', approve: 'g', psc: 'v', filed: 'g', void: 'x', none: 'x', look: 'o', nomail: 'o' };
  var X = null, cold = 120000;                            // X = the open page: { d answer, tab, q search, err }

  function day(iso, was) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return ''; var d = new Date(+m[1], m[2] - 1, +m[3]), t = new Date(), n = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - d) / 864e5); return was + ' ' + d.toLocaleDateString('en-US', d.getFullYear() === t.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }) + (n === 0 ? ', today' : n === 1 ? ', yesterday' : n > 1 ? ', ' + n + ' days ago' : '') + '.'; }
  function tabOf(c, role) { return c.s === 'filed' ? 'done' : c.s === 'void' || c.s === 'none' ? 'closed' : c.w === (/^studio$/i.test(role) ? 'studio' : 'lp') ? 'you' : 'them'; }
  function name(c) { return c.n || c.id || 'No name'; }
  function asked(c) { return c.s === 'pscask' ? 'The service company asked for a change' : name(c) + (c.r ? '\'s rep' : '') + ' asked for a change'; }
  function next(c, role, what) { var st = /^studio$/i.test(role); return c.w === 'psc' ? 'The service company\'s ' + what : c.w === 'studio' ? (st ? 'Your ' : 'The Studio\'s ') + what : st ? 'The line producer\'s ' + what : 'Your ' + what; }
  function notReady(c) { return c.g && window.FxMake ? FxMake.why(c) : ''; }      // a Draft that was printed without the company name, the title or the dates (Change 699)
  function leaving(c) { return c.s === 'sent' && c.l && c.m === 'wait'; }      // the contract's own mail is in the outbox (Change 712)
  function say(c, role) {                                 // [what, since when]
    var n = name(c);
    return {
      draft: [notReady(c) || (/^studio$/i.test(role) && X && X.d && X.d.make ? 'Ready. The line producer sends it.' : 'Ready to send.'), day(c.d, 'Made')], sent: leaving(c) ? [X && X.d && X.d.mail && !X.d.mail.on ? 'It has not left. Contract mail is off.' : 'Leaving within 10 minutes.', ''] : ['Waiting for ' + n + ' to sign.', day(c.d, 'Sent')], nomail: ['The mail did not leave.', day(c.d, 'Tried')], ask: [asked(c) + '. What they wrote is in the show\'s sheet, under Notes.', day(c.d, 'Asked')],
      pscask: [asked(c) + '. What they wrote is in the show\'s sheet, under Notes.', day(c.d, 'Asked')], rep: ['With their rep, who reads it first.', day(c.d, 'Sent to the rep')], repok: ['Their rep has no changes. It can go to ' + n + ' to sign.', day(c.d, 'Answered')],
      ready: ['Signed. ' + next(c, role, 'countersign is next.'), day(c.d, 'Signed')], approve: ['Signed by ' + n + ' and by the service company. ' + next(c, role, 'approval is next.'), day(c.d, 'Signed')],
      psc: ['With the service company. They check it before it goes to ' + n + '.', day(c.d, 'Since')], filed: ['Done.', day(c.d, 'Filed')], void: ['Void.', day(c.d, 'Sent')], none: ['Not Needed.', day(c.d, 'Made')], look: ['The show\'s sheet has a status here that The Fixer does not know. Look at it there.', '']
    }[c.s] || ['', ''];
  }

  // For Home > Today: what waits for this person. Numbers and names only, kept in memory.
  function todo(r) {
    if (!r || !r.ok || !r.on || !r.list) return [];
    var mine = r.list.filter(function (c) { return tabOf(c, r.role) === 'you'; }), o = [], firm = function (L) { return L.some(function (c) { return c.s === 'draft' && /c/.test(c.g || ''); }); }, add = function (s, one, many, gap) { var n = mine.filter(function (c) { return c.s === s && (s !== 'draft' || !notReady(c) === !gap); }).length; if (n) o.push({ group: 'you', head: n + ' ' + (n === 1 ? one : many), text: gap && firm(mine) ? 'Your company name is missing. Add it in Globals.' : gap ? 'Something from the show\'s sheet is missing.' : '', btn: 'See the contracts', to: 'Contracts' }); };
    add('nomail', 'contract did not leave', 'contracts did not leave'); add('draft', 'contract is ready to send', 'contracts are ready to send');
    if (r.mail && !r.mail.on && r.make) o.forEach(function (x) { if (/ready to send$/.test(x.head)) x.text = 'Contract mail is off. Switch it on first.'; }); add('draft', 'contract is not ready', 'contracts are not ready', true); add('ready', 'contract waits for your countersign', 'contracts wait for your countersign'); add('approve', 'contract waits for your approval', 'contracts wait for your approval');
    var A = mine.filter(function (c) { return c.s === 'ask' || c.s === 'pscask'; }), max = A.length > 5 ? 4 : 5;
    A.slice(0, max).forEach(function (c) { o.push({ group: 'you', head: asked(c), text: ['Contract' + (c.s === 'pscask' ? ' of ' + name(c) : ''), c.j].filter(Boolean).join(' · '), btn: 'See the contracts', to: 'Contracts' }); });
    if (A.length > max) o.push({ group: 'you', head: (A.length - max) + ' more people asked for a change', text: '', btn: 'See the contracts', to: 'Contracts' });
    return o;
  }

  // ---- the page ----
  function find() { var q = X.q.toLowerCase().trim().split(/\s+/).filter(Boolean), g = { you: [], them: [], done: [], closed: [] }; X.d.list.forEach(function (c) { var t = (c.n + ' ' + c.j + ' ' + c.id).toLowerCase(); if (q.every(function (w) { return t.indexOf(w) >= 0; })) g[tabOf(c, X.d.role)].push(c); }); return g; }
  function card(c) {
    var s = say(c, X.d.role);
    return '<div class="ctcard ct-' + (HUE[c.s] || 'x') + '"><div class="ctwho"><strong>' + esc(name(c)) + '</strong><span>' + esc([c.j, c.k, c.n ? c.id : ''].filter(Boolean).join(' · ')) + '</span></div><span class="cttag">' + esc(leaving(c) ? 'Leaving' : TAG[c.s] || '') + '</span>' +
      '<div class="ctsay"><span>' + esc(s[0]) + '</span>' + (s[1] ? '<span class="ctday">' + esc(s[1]) + '</span>' : '') + (c.m && !c.l ? '<span class="ctmail">✉ The mail has not left yet.' + (c.m === 'fail' ? ' It was tried several times. Look at it in the show\'s sheet.' : '') + '</span>' : '') + '</div>' + (window.FxMake ? FxMake.buttons(c, X.d) : '') + (window.FxSend ? FxSend.buttons(c, X.d) : '') + '</div>';
  }
  function listHtml(g) {
    var L = g[X.tab], other = TABS.filter(function (t) { return t[0] !== X.tab && g[t[0]].length; });
    if (L.length) return L.map(card).join('');
    return '<div class="ctnone">' + (X.q.trim() ? 'Nobody found here.' + (other.length ? ' Look under ' + other.map(function (t) { return t[1]; }).join(' or ') + '.' : '') : { you: 'Nothing waits for you.', them: 'Nothing is waiting on somebody else.', done: 'Nothing is filed yet.', closed: 'Nothing here.' }[X.tab]) + '</div>';
  }
  function tabsHtml(g) { return TABS.map(function (t) { return '<button type="button" class="tab ctt-' + t[0] + (X.tab === t[0] ? ' on' : '') + '" data-ct="' + t[0] + '" aria-pressed="' + (X.tab === t[0]) + '">' + t[1] + ' (' + g[t[0]].length + ')</button>'; }).join(''); }
  function paint() {
    if (!X || !X.host) return; var h = X.host, d = X.d;
    if (X.err) { h.innerHTML = '<div class="loadbox"><div role="alert">' + esc(X.err) + '</div><div class="tryrow"><button type="button" class="bigbtn" id="ctAgain">Try again</button>' + (window.FxReport ? FxReport.link(X.err) : '') + '</div></div>'; h.querySelector('#ctAgain').onclick = function () { X.err = ''; get(); paint(); }; return; }
    if (!d) { h.innerHTML = '<div class="loadbox" role="status"><div class="spin"></div><div>Loading the contracts…</div></div>'; return; }
    if (!d.on) { h.innerHTML = '<span class="soon">COMING NEXT</span>'; return; }
    if (window.FxSend && FxSend.on()) { FxSend.paint(h, d); return; }
    if (window.FxMake && FxMake.on()) { FxMake.paint(h); if (window.FxSend) FxSend.tie(h, d); return; }
    var top = d.make && window.FxMake ? (window.FxSend ? FxSend.light(d) : '') + FxMake.strip(d) : '', soon = d.make ? top : '<p class="ctnote" id="ctSoon">Making and sending contracts comes next. Until then use the show\'s sheet.</p>';
    if (!d.list.length) { h.innerHTML = '<div class="ctpage"><div class="box"><span class="h">No contracts yet.</span><span class="sub">Each contract shows up here as soon as it is made.</span></div>' + soon + '</div>'; if (d.make) { FxMake.tie(h, d); if (window.FxSend) FxSend.tie(h, d); } return; }
    var g = find(), y = X.tab; if (!y) { y = X.tab = TABS.filter(function (t) { return g[t[0]].length; })[0][0]; }
    h.innerHTML = '<div class="ctpage"><div class="cttop"><div class="tabs" id="ctTabs">' + tabsHtml(g) + '</div><input id="ctQ" type="search" maxlength="80" placeholder="Search by name or job" aria-label="Search by name or job" autocomplete="off" value="' + esc(X.q) + '"></div>' + soon +
      (d.part ? '<p class="ctnote">⚠ Some columns are missing in the show\'s sheet, so some details can be missing here.</p>' : '') + '<p class="ctnote" id="ctNote">' + esc(noteOf()) + '</p><div class="ctlist" id="ctList">' + listHtml(g) + '</div></div>';
    h.querySelector('#ctQ').oninput = function () { X.q = this.value; part(); }; tie();
  }
  function noteOf() { return TABS.filter(function (t) { return t[0] === X.tab; })[0][2]; }
  function tie() { if (X.d.make && window.FxMake) FxMake.tie(X.host, X.d); if (window.FxSend) FxSend.tie(X.host, X.d); X.host.querySelectorAll('[data-ct]').forEach(function (b) { b.onclick = function () { X.tab = b.getAttribute('data-ct'); part(X.tab); }; }); }
  function part(focus) {                                  // everything but the search box, so typing goes on
    var g = find(), q = function (s) { return X.host.querySelector(s); }; q('#ctTabs').innerHTML = tabsHtml(g); q('#ctNote').textContent = noteOf(); q('#ctList').innerHTML = listHtml(g); tie();
    if (focus) q('[data-ct="' + focus + '"]').focus({ preventScroll: true });
  }
  function took(r) { if (r && r.ok && r.on && r.make && window.FxMake) FxMake.ahead(); X.err = ''; if (r && r.ok) X.d = r.on && Array.isArray(r.list) ? r : { on: false }; else X.err = r && r.error || 'The contracts could not be loaded.'; }
  function show() {                                       // new data under the hands of somebody who is typing: only the list changes
    if (window.FxSend && FxSend.on() && X.d && X.d.on && !X.err) return;
    if (window.FxMake && FxMake.on() && X.d && X.d.on && !X.err) { if (FxMake.reading()) { var D = document.getElementById('mkDoc'), y = D ? D.scrollTop : 0, w = window.scrollY; paint(); D = document.getElementById('mkDoc'); if (D) D.scrollTop = y; window.scrollTo(0, w); } return; }      // somebody is filling in or reading a contract: the list is drawn when they come back
    var a = document.activeElement; if (a && a.id === 'ctQ' && X.host.contains(a) && X.d && X.d.on && X.d.list.length && !X.err) part(); else paint();
  }
  function get() {
    var mine = X; (FxApi.pre.pending('contracts') || FxApi.pre.warm('contracts', function () { return FxApi.contractsGet(); })).then(function (r) { if (X !== mine) return; took(r); show(); if (r && r.ok && window.FxApp && FxApp.contracts) FxApp.contracts(r); });
  }
  function open(el) {
    X = { host: el, d: null, tab: want, q: '', err: '' }; want = ''; var P = { paint: function () { if (X && X.d) paint(); }, renew: function () { return renew().then(function (r) { if (r && r.apply) r.apply(); return r; }); }, tab: function (t) { if (X) { X.tab = t; X.q = ''; } } }; if (window.FxMake) FxMake.host(P); if (window.FxSend) FxSend.host(P);
    var c = FxApi.pre.get('contracts'); if (c) took(c.v);
    if (!c || Date.now() - c.at > cold) { if (c) FxApi.pre.forget('contracts'); get(); }
    paint();
  }
  var want = '';
  function renew() { var mine = X; if (!X) return Promise.resolve({ ok: true }); return FxApi.contractsGet().then(function (r) { if (!r || !r.ok) return r; return { ok: true, apply: function () { FxApi.pre.put('contracts', r); if (X === mine && X) { took(r); show(); } if (window.FxApp && FxApp.contracts) FxApp.contracts(r); } }; }); }
  return { open: open, rehost: function (el) { X.host = el; paint(); }, close: function () { X = null; if (window.FxMake) FxMake.host(null); if (window.FxSend) FxSend.host(null); }, isOpen: function () { return !!X; }, ready: function () { return !!X && !!(X.d || X.err); }, renew: renew, todo: todo, keep: function () { return X ? X.tab : ''; }, wantTab: function (t) { want = /^(you|them|done|closed)$/.test(t) ? t : ''; }, _state: function () { return X; } };
})();
