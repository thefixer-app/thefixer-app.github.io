// The Fixer - Contracts: the list (Change 693). It only shows; making a Draft and reading it is in make.js (Change 698), sending is in send.js (Change 712). What it shows lives in memory only: never in the saved Home copy, never on the device.
var FxContracts = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TABS = [['all', 'All', 'Every contract of this movie. Press one to open it.'], ['you', 'Your turn', 'These need something from you. Do them first.'], ['them', 'Waiting on them', 'Somebody else has the next step.'], ['done', 'Done', 'Signed by both sides and filed.'], ['closed', 'Closed', 'Void or not needed.']];
  var TAG = { draft: 'Draft', sent: 'Sent', ask: 'Changes asked', pscask: 'Changes asked', rep: 'With their rep', repok: 'Rep is done', ready: 'Signed', approve: 'Signed', psc: 'In review', filed: 'Filed', void: 'Void', none: 'Not Needed', look: 'Look at it', nomail: 'Not sent' };
  var HUE = { draft: 'b', sent: 'b', ask: 'o', pscask: 'o', rep: 'v', repok: 'o', ready: 'g', approve: 'g', psc: 'v', filed: 'g', void: 'x', none: 'x', look: 'o', nomail: 'o' };
  var X = null, cold = 120000;                            // X = the open page: { d answer, tab, q search, err, sort, up, open }
  var SORTS = [['date', 'Date'], ['name', 'Name'], ['status', 'Status']];      // the All list (Change 715)

  function day(iso, was) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return ''; var d = new Date(+m[1], m[2] - 1, +m[3]), t = new Date(), n = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - d) / 864e5); return was + ' ' + d.toLocaleDateString('en-US', d.getFullYear() === t.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }) + (n === 0 ? ', today' : n === 1 ? ', yesterday' : n > 1 ? ', ' + n + ' days ago' : '') + '.'; }
  function tabOf(c, role) { return c.tell && /^lp$/i.test(role) ? 'you' : c.s === 'filed' ? 'done' : c.s === 'void' || c.s === 'none' ? 'closed' : c.w === (/^studio$/i.test(role) ? 'studio' : 'lp') ? 'you' : 'them'; }
  function name(c) { return c.n || c.id || 'No name'; }
  function asked(c) { return c.s === 'pscask' ? 'The service company asked for a change' : name(c) + (c.r ? '\'s rep' : '') + ' asked for a change'; }
  function next(c, role, what) { var st = /^studio$/i.test(role); return c.w === 'psc' ? 'The service company\'s ' + what : c.w === 'studio' ? (st ? 'Your ' : 'The Studio\'s ') + what : st ? 'The line producer\'s ' + what : 'Your ' + what; }
  function notReady(c) { return c.g && window.FxMake ? FxMake.why(c) : ''; }      // a Draft that was printed without the company name, the title or the dates (Change 699)
  function sending(c) { return c.s === 'sent' && c.l && c.m === 'wait'; }      // the contract's own mail is in the outbox (Change 712)
  function word(c) { return sending(c) ? c.late ? 'Not sent yet' : 'Sending' : TAG[c.s] || ''; }
  function hue(c) { return sending(c) && c.late ? 'o' : HUE[c.s] || 'x'; }
  function waiting(c, role) {                             // what stands under Sending; late = the mail has waited 20 minutes (Change 715)
    var off = X && X.d && X.d.mail && !X.d.mail.on, mine = /^lp$/i.test(role) && !(window.FxApp && FxApp.state.support), on = 'Docs > Contracts > Switch on contract mail';
    if (X && X.d && X.d.mail && X.d.mail.gm && off) return (c.late ? 'Not sent yet. ' : 'It has not left. ') + (mine ? 'Contract mail is off. Switch it on or approve it again above.' : 'Contract mail is off. The line producer switches it on in Contracts.');      // Change 720
    if (!c.late) return off ? 'It has not left. Contract mail is off.' : 'Sending.';
    if (off) return 'Not sent yet. Contract mail is off. ' + (mine ? 'Open the show\'s sheet on a computer and choose ' + on + '.' : 'The line producer switches it on in the show\'s sheet: ' + on + '.');
    return 'Not sent yet. Press Refresh to look again. If it still says this, tell the Admin. Do not send it from the show\'s sheet as well, or it can arrive twice.';
  }
  function say(c, role) {                                 // [what, since when]
    var n = name(c);
    return {
      draft: [notReady(c) || (/^studio$/i.test(role) && X && X.d && X.d.make ? 'Ready. The line producer sends it.' : 'Ready to send.'), day(c.d, 'Made')], sent: sending(c) ? [waiting(c, role), ''] : ['Waiting for ' + n + ' to sign.', day(c.d, 'Sent')], nomail: ['The mail did not leave.', day(c.d, 'Tried')], ask: [asked(c) + '. What they wrote is in the show\'s sheet, under Notes.', day(c.d, 'Asked')],
      pscask: [asked(c) + '. What they wrote is in the show\'s sheet, under Notes.', day(c.d, 'Asked')], rep: ['With their rep, who reads it first.', day(c.d, 'Sent to the rep')], repok: ['Their rep has no changes. It can go to ' + n + ' to sign.', day(c.d, 'Answered')],
      ready: ['Signed. ' + next(c, role, 'countersign is next.'), day(c.d, 'Signed')], approve: ['Signed by ' + n + ' and by the service company. ' + next(c, role, 'approval is next.'), day(c.d, 'Signed')],
      psc: ['With the service company. They check it before it goes to ' + n + '.', day(c.d, 'Since')], filed: ['Done.', day(c.d, 'Filed')], void: [voided(c, role), day(c.d, c.vb ? 'Void since' : 'Sent')], none: ['Not Needed.', day(c.d, 'Made')], look: ['The show\'s sheet has a status here that The Fixer does not know. Look at it there.', '']
    }[c.s] || ['', ''];
  }

  function voided(c, role) {                              // Change 727
    var why = c.vr ? ' Reason: ' + c.vr + (/[.!?]$/.test(c.vr) ? '' : '.') : '', by = c.vb ? ' Voided by ' + c.vb.replace(/ \(Studio\)$/, '') + '.' : '';
    return (c.tell ? /^lp$/i.test(role) && !(window.FxApp && FxApp.state.support) ? 'Withdrawn. Does ' + name(c) + ' get told?' : 'Withdrawn. The line producer chooses whether to tell ' + name(c) + '.' : c.told === 1 ? 'Withdrawn. They were told by email.' : c.told === 2 ? 'Withdrawn. They were not told.' : 'Void.') + why + by;
  }

  // For Home > Today: what waits for this person. Numbers and names only, kept in memory.
  function todo(r) {
    if (!r || !r.ok || !r.on || !r.list) return [];
    var mine = r.list.filter(function (c) { return tabOf(c, r.role) === 'you'; }), o = [], firm = function (L) { return L.some(function (c) { return c.s === 'draft' && /c/.test(c.g || ''); }); }, add = function (s, one, many, gap) { var n = mine.filter(function (c) { return c.s === s && (s !== 'draft' || !notReady(c) === !gap); }).length; if (n) o.push({ group: 'you', head: n + ' ' + (n === 1 ? one : many), text: gap && firm(mine) ? 'Your company name is missing. Add it in Globals.' : gap ? 'Something from the show\'s sheet is missing.' : '', btn: 'See the contracts', to: 'Contracts' }); };
    add('nomail', 'contract did not leave', 'contracts did not leave'); add('draft', 'contract is ready to send', 'contracts are ready to send');
    if (r.mail && !r.mail.on && r.make) o.forEach(function (x) { if (/ready to send$/.test(x.head)) x.text = 'Contract mail is off. Switch it on first.'; }); add('draft', 'contract is not ready', 'contracts are not ready', true); add('ready', 'contract waits for your countersign', 'contracts wait for your countersign'); add('approve', 'contract waits for your approval', 'contracts wait for your approval'); add('void', 'withdrawn contract: tell the person or not', 'withdrawn contracts: tell the people or not');
    var A = mine.filter(function (c) { return c.s === 'ask' || c.s === 'pscask'; }), max = A.length > 5 ? 4 : 5;
    A.slice(0, max).forEach(function (c) { o.push({ group: 'you', head: asked(c), text: ['Contract' + (c.s === 'pscask' ? ' of ' + name(c) : ''), c.j].filter(Boolean).join(' · '), btn: 'See the contracts', to: 'Contracts' }); });
    if (A.length > max) o.push({ group: 'you', head: (A.length - max) + ' more people asked for a change', text: '', btn: 'See the contracts', to: 'Contracts' });
    return o;
  }

  // ---- the page ----
  function find() { var q = X.q.toLowerCase().trim().split(/\s+/).filter(Boolean), g = { all: [], you: [], them: [], done: [], closed: [] }; X.d.list.forEach(function (c) { var t = (c.n + ' ' + c.j + ' ' + c.id).toLowerCase(); if (q.every(function (w) { return t.indexOf(w) >= 0; })) { g.all.push(c); g[tabOf(c, X.d.role)].push(c); } }); return g; }
  function card(c, inside) {      // Change 726: inside = the lower half of an opened line: name, job, number and status are not said again
    var s = say(c, X.d.role);
    return '<div class="ctcard ct-' + hue(c) + '"' + (inside ? ' id="ctOpenBody" role="region" aria-label="' + esc(name(c)) + '"' : '') + '>' + (inside ? '' : '<div class="ctwho"><strong>' + esc(name(c)) + '</strong><span>' + esc([c.j, c.k, c.n ? c.id : ''].filter(Boolean).join(' · ')) + '</span></div><span class="cttag">' + esc(word(c)) + '</span>') +
      '<div class="ctsay"><span>' + esc(s[0]) + '</span>' + (s[1] ? '<span class="ctday">' + esc(s[1]) + '</span>' : '') + (c.m && !c.l ? '<span class="ctmail">✉ ' + (c.m === 'fail' ? 'One e-mail could not be sent. The Admin has been told.' : 'The mail has not left yet.') + '</span>' : '') + (c.u ? '<span class="ctmail">It is not known whether this email left. Look in the Sent folder before you send it again.</span>' : '') + '</div>' + (window.FxMake ? FxMake.buttons(c, X.d) : '') + (window.FxSend ? FxSend.buttons(c, X.d) : '') + (window.FxSign ? FxSign.buttons(c, X.d) : '') + (window.FxVoid ? FxVoid.buttons(c, X.d) : '') + '</div>';
  }
  // ---- All: one line for each contract; pressing it opens its card underneath (Change 715) ----
  function key(c) { return c.id || '#' + X.d.list.indexOf(c); }
  function short(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return ''; var d = new Date(+m[1], m[2] - 1, +m[3]); return d.toLocaleDateString('en-US', d.getFullYear() === new Date().getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }); }
  function sorted(L) {                                    // the server's order is newest first; it settles every tie. No name or no day stays at the end.
    var by = X.sort, turn = X.up ? -1 : 1, val = function (c) { return by === 'name' ? c.n || c.id : by === 'status' ? word(c) : c.d; };
    return L.map(function (c, i) { return [c, i, val(c) || '']; }).sort(function (a, b) {
      if (!a[2] !== !b[2]) return a[2] ? -1 : 1;
      var r = by === 'date' ? (a[2] < b[2] ? 1 : a[2] > b[2] ? -1 : 0) : a[2].localeCompare(b[2], 'en', { sensitivity: 'base' });
      return r ? r * turn : by === 'date' ? (a[1] - b[1]) * turn : a[1] - b[1];
    }).map(function (x) { return x[0]; });
  }
  function sortHtml() { return '<div class="gpills ctsort" role="group" aria-label="Sort by"><span>Sort by</span>' + SORTS.map(function (s) { var on = X.sort === s[0], down = s[0] === 'date' ? !X.up : X.up; return '<button type="button" class="gpill' + (on ? ' on' : '') + '" data-sort="' + s[0] + '" aria-pressed="' + on + '">' + s[1] + (on ? '<i aria-hidden="true">' + (down ? ' ↓' : ' ↑') + '</i>' : '') + '</button>'; }).join('') + '</div>'; }
  function row(c) {
    var k = key(c), open = X.open === k;
    var head = '<button type="button" class="ctrow ct-' + hue(c) + (open ? ' open' : '') + '" data-row="' + esc(k) + '" aria-expanded="' + open + '"' + (open ? ' aria-controls="ctOpenBody"' : '') + '><strong class="ctr-n">' + esc(name(c)) + '</strong><span class="ctr-j">' + esc(c.j) + '</span><span class="ctr-i">' + esc(c.id) + '</span><span class="ctr-s"><span class="cttag">' + esc(word(c)) + '</span></span><span class="ctr-d">' + esc(short(c.d)) + '</span><span class="ctr-a" aria-hidden="true"></span></button>';
    return open ? '<div class="ctitem ct-' + hue(c) + '">' + head + card(c, true) + '</div>' : head;
  }
  function listHtml(g) {
    var L = g[X.tab], other = TABS.filter(function (t) { return t[0] !== X.tab && t[0] !== 'all' && g[t[0]].length; });
    if (L.length) return X.tab === 'all' ? sortHtml() + '<div class="ctrows' + (L.some(function (c) { return key(c) === X.open; }) ? ' someopen' : '') + '">' + sorted(L).map(row).join('') + '</div>' : L.map(function (c) { return card(c); }).join('');
    return '<div class="ctnone">' + (X.q.trim() ? 'Nobody found here.' + (X.tab !== 'all' && other.length ? ' Look under ' + other.map(function (t) { return t[1]; }).join(' or ') + '.' : '') : { all: 'No contracts yet.', you: 'Nothing waits for you.', them: 'Nothing is waiting on somebody else.', done: 'Nothing is filed yet.', closed: 'Nothing here.' }[X.tab]) + '</div>';
  }
  function tabsHtml(g) { return TABS.map(function (t) { return '<button type="button" class="tab ctt-' + t[0] + (X.tab === t[0] ? ' on' : '') + '" data-ct="' + t[0] + '" aria-pressed="' + (X.tab === t[0]) + '">' + t[1] + ' (' + g[t[0]].length + ')</button>'; }).join(''); }
  function paint() {
    if (!X || !X.host) return; var h = X.host, d = X.d;
    if (X.err) { h.innerHTML = '<div class="loadbox"><div role="alert">' + esc(X.err) + '</div><div class="tryrow"><button type="button" class="bigbtn" id="ctAgain">Try again</button>' + (window.FxReport ? FxReport.link(X.err) : '') + '</div></div>'; h.querySelector('#ctAgain').onclick = function () { X.err = ''; get(); paint(); }; return; }
    if (!d) { h.innerHTML = '<div class="loadbox" role="status"><div class="spin"></div><div>Loading the contracts…</div></div>'; return; }
    if (!d.on) { h.innerHTML = '<span class="soon">COMING NEXT</span>'; return; }
    if (window.FxSign && FxSign.on()) { FxSign.paint(h); return; }      // Change 722
    if (window.FxSend && FxSend.on()) { FxSend.paint(h, d); return; }
    if (window.FxVoid && FxVoid.on()) { FxVoid.paint(h); return; }      // Change 727
    if (window.FxChange && FxChange.on()) { FxChange.paint(h); return; }      // Change 728
    if (window.FxMake && FxMake.on()) { FxMake.paint(h); if (window.FxSend) FxSend.tie(h, d); return; }
    var top = d.make && window.FxMake ? (window.FxSend ? FxSend.light(d) : '') + FxMake.strip(d) : '', soon = d.make ? top : '<p class="ctnote" id="ctSoon">Making and sending contracts comes next. Until then use the show\'s sheet.</p>';
    if (!d.list.length) { h.innerHTML = '<div class="ctpage"><div class="box"><span class="h">No contracts yet.</span><span class="sub">Each contract shows up here as soon as it is made.</span></div>' + soon + '</div>'; if (d.make) { FxMake.tie(h, d); if (window.FxSend) FxSend.tie(h, d); } return; }
    var g = find(); if (!X.tab) X.tab = 'all';
    h.innerHTML = '<div class="ctpage"><div class="cttop"><div class="tabs" id="ctTabs">' + tabsHtml(g) + '</div><input id="ctQ" type="search" maxlength="80" placeholder="Search by name or job" aria-label="Search by name or job" autocomplete="off" value="' + esc(X.q) + '"></div>' + soon +
      (d.part ? '<p class="ctnote">⚠ Some columns are missing in the show\'s sheet, so some details can be missing here.</p>' : '') + '<p class="ctnote" id="ctNote">' + esc(noteOf()) + '</p><div class="ctlist" id="ctList">' + listHtml(g) + '</div></div>';
    h.querySelector('#ctQ').oninput = function () { X.q = this.value; part(); }; tie();
  }
  function noteOf() { return TABS.filter(function (t) { return t[0] === X.tab; })[0][2]; }
  function tie() { if (window.FxVoid) FxVoid.tie(X.host); if (window.FxChange) FxChange.tie(X.host); if (window.FxSign) FxSign.tie(X.host, X.d); if (X.d.make && window.FxMake) FxMake.tie(X.host, X.d); if (window.FxSend) FxSend.tie(X.host, X.d); X.host.querySelectorAll('[data-ct]').forEach(function (b) { b.onclick = function () { X.tab = b.getAttribute('data-ct'); part('[data-ct="' + X.tab + '"]'); }; });
    X.host.querySelectorAll('[data-sort]').forEach(function (b) { b.onclick = function () { var s = b.getAttribute('data-sort'); X.up = X.sort === s ? !X.up : false; X.sort = s; part('[data-sort="' + s + '"]'); }; });
    X.host.querySelectorAll('[data-row]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-row'); X.open = X.open === k ? '' : k; part(rowSel(k)); }; });
  }
  function rowSel(k) { return '[data-row="' + String(k).replace(/["\\]/g, '\\$&') + '"]'; }
  function part(focus) {                                  // everything but the search box, so typing goes on
    var g = find(), q = function (s) { return X.host.querySelector(s); }; q('#ctTabs').innerHTML = tabsHtml(g); q('#ctNote').textContent = noteOf(); q('#ctList').innerHTML = listHtml(g); tie();
    var f = focus && q(focus); if (f) f.focus({ preventScroll: true });
  }
  function took(r) { if (r && r.ok && r.on && r.make && window.FxMake) FxMake.ahead(); X.err = ''; if (r && r.ok) X.d = r.on && Array.isArray(r.list) ? r : { on: false }; else X.err = r && r.error || 'The contracts could not be loaded.'; }
  function show() {                                       // new data under the hands of somebody who is typing: only the list changes
    if (window.FxSign && FxSign.on() && X.d && X.d.on && !X.err && X.host.querySelector('#sgBack')) return;      // not when it was opened from the mail and is not drawn yet (Change 729)
    if (window.FxSend && FxSend.on() && X.d && X.d.on && !X.err) return;
    if (window.FxVoid && FxVoid.on() && X.d && X.d.on && !X.err) return;
    if (window.FxChange && FxChange.on() && X.d && X.d.on && !X.err) return;
    if (window.FxMake && FxMake.on() && X.d && X.d.on && !X.err) { if (FxMake.reading()) { var D = document.getElementById('mkDoc'), y = D ? D.scrollTop : 0, w = window.scrollY; paint(); D = document.getElementById('mkDoc'); if (D) D.scrollTop = y; window.scrollTo(0, w); } return; }      // somebody is filling in or reading a contract: the list is drawn when they come back
    var a = document.activeElement; if (a && a.id === 'ctQ' && X.host.contains(a) && X.d && X.d.on && X.d.list.length && !X.err) return part();
    var k = a && a.getAttribute && X.host.contains(a) && a.getAttribute('data-row'); paint(); var f = k && X.host.querySelector(rowSel(k)); if (f) f.focus({ preventScroll: true });
  }
  function get() {
    var mine = X; (FxApi.pre.pending('contracts') || FxApi.pre.warm('contracts', function () { return FxApi.contractsGet(); })).then(function (r) { if (X !== mine) return; took(r); show(); if (r && r.ok && window.FxApp && FxApp.contracts) FxApp.contracts(r); });
  }
  function open(el) {
    X = { host: el, d: null, tab: want, q: '', err: '', sort: 'date', up: false, open: '' }; want = ''; var P = { paint: function () { if (X && X.d) paint(); }, renew: function () { return renew().then(function (r) { if (r && r.apply) r.apply(); return r; }); }, tab: function (t, id) { if (!X) return; X.q = ''; if (!X.tab || X.tab === 'all') { X.tab = 'all'; if (id) X.open = id; } else X.tab = t; } }; if (window.FxMake) FxMake.host(P); if (window.FxSign) FxSign.host(P); if (window.FxSend) FxSend.host(P); if (window.FxVoid) FxVoid.host(P); if (window.FxChange) FxChange.host(P);      // tab(): whoever sent from All stays there, with that card open
    var c = FxApi.pre.get('contracts'); if (c) took(c.v);
    if (!c || Date.now() - c.at > cold) { if (c) FxApi.pre.forget('contracts'); get(); }
    paint();
  }
  var want = '';
  function renew() { var mine = X; if (!X) return Promise.resolve({ ok: true }); return FxApi.contractsGet().then(function (r) { if (!r || !r.ok) return r; return { ok: true, apply: function () { FxApi.pre.put('contracts', r); if (X === mine && X) { took(r); show(); } if (window.FxApp && FxApp.contracts) FxApp.contracts(r); } }; }); }
  // while a mail is being sent the list asks again by itself, so Sending turns into Sent (or Not sent yet) without Refresh (Change 715). It only reads.
  function look() {
    var c = X && X.d && X.d.on && !X.err && FxApi.pre.get('contracts'); if (!c || document.hidden || Date.now() - c.at < cold || !X.d.list.some(sending)) return;
    renew().then(function (r) { if (r && r.apply) r.apply(); });
  }
  setInterval(look, 30000);
  return { _tick: look, open: open, rehost: function (el) { X.host = el; paint(); }, close: function () { X = null; if (window.FxMake) FxMake.host(null); if (window.FxSend) FxSend.host(null); if (window.FxSign) FxSign.host(null); if (window.FxVoid) FxVoid.host(null); if (window.FxChange) FxChange.host(null); }, isOpen: function () { return !!X; }, ready: function () { return !!X && !!(X.d || X.err); }, renew: renew, todo: todo, keep: function () { return X ? X.tab : ''; }, wantTab: function (t) { want = /^(all|you|them|done|closed)$/.test(t) ? t : ''; }, _state: function () { return X; } };
})();
