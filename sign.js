// The Fixer - countersigning a signed contract (Change 722): the line producer from Contracts, the Studio's composer contracts from Approvals. The signed contract and what is typed live in memory only.
var FxSign = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null, AP = null;      // P = the contract being signed; page = the Contracts page; AP = the box on Approvals
  var UNSURE = 'It is not known whether the contract was signed. Go back to the list and look, before you try again.';
  function support() { return !!(window.FxApp && FxApp.state.support); }
  function studioNow() { var d = window.FxApp && FxApp.state.data; return !!d && /^studio$/i.test(d.realRole || d.user.role || ''); }      // in Support the view is the line producer's; the person is the Studio

  // ---- on a card in Contracts ----
  function buttons(c, d) {
    var b = c.cs === 'lp' && d && /^lp$/i.test(d.role) && !support() ? '<button type="button" class="bigbtn" data-cs="' + esc(c.id) + '">Sign</button>'
      : c.cs === 'studio' && studioNow() ? '<button type="button" class="obtn" data-csgo="1">Sign in Approvals</button>' : '';
    return b ? '<div class="mkbtns">' + b + '</div>' : '';
  }
  function tie(h, d) {
    h.querySelectorAll('[data-cs]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-cs'), c = d.list.filter(function (x) { return x.id === id; })[0]; if (c) open(c, false); }; });
    h.querySelectorAll('[data-csgo]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-csgo'), c = d.list.filter(function (x) { return x.id === id; })[0]; FxApp.leave('Approvals'); if (c) open(c, true); }; });
  }

  // ---- the page of one contract ----
  function draw() { if (!P) { if (AP) paintList(); else if (page) page.paint(); return; } if (P.studio) { if (AP) paint(AP.host); } else if (page) page.paint(); }
  function myName() { var m = window.FxApp && FxApp.state.me; return String(m && m.name || '').trim(); }
  function open(c, studio) { P = { id: c.id, studio: studio, name: c.n || c.id, job: c.j, typed: myName(), done1: {}, d: null, err: '', say: '', agree: false, mode: 'draw', imode: 'draw', when: c.dr || '', who: c.n || '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look(); }
  function look() {
    var me = P; me.err = ''; me.d = null; me.done = false;
    FxApi.countersignView(me.id, me.studio).then(function (r) { if (P !== me) return; if (r && r.ok) { me.d = r; if (me.name === me.id && r.name) { me.name = r.name; me.job = r.job; } } else { me.err = r && r.error || 'The contract could not be opened.'; me.done = !!(r && (r.done || r.notAllowed)); } draw(); });
  }
  // Change 725: the signature is drawn, or the person's own saved one. The pad is made once per contract and put back after every repaint.
  function useSaved() { return !!(P && P.mode === 'draw' && P.d && P.d.saved && !P.fresh); }
  // Change 731: drawn or typed, for the signature and for the initials
  function typedMode() { return !!P && P.mode === 'type'; }
  function signed() { return typedMode() ? P.typed.trim().length > 1 : useSaved() || !!(P.pad && P.pad.good()); }
  function places() { return P && P.d && P.d.places || []; }      // Change 730 (B4): the places this person initials; none on a countersignature
  function left() { return places().filter(function (x) { return !P.done1[x.id]; }).length; }
  function iniPicture() { return P.imode === 'type' ? '' : P.d.ini && !P.freshIni ? P.d.ini : P.iniPad && P.iniPad.good() ? P.iniPad.png() : ''; }
  function iniTyped() { return P.imode === 'type' ? String(P.inits || '').trim() : ''; }
  function ready() { return !!(P && P.d && P.typed.trim().length > 1 && !left() && P.agree && signed()); }
  function label() { var n = P.d ? left() : 0; return P.busy ? 'Signing… this can take a minute' : n ? 'Go to the next initials (' + n + ' left)' : 'Sign'; }
  function buttonState() { var go = document.getElementById('sgGo'); if (!go || !P) return; go.textContent = label(); go.classList.toggle('next', left() > 0); go.disabled = !!P.busy || !left() && !ready(); }
  function place(h) {
    var at = h.querySelector('#sgPad'); if (!at) return;
    var own = !P.d.support;
    if (typedMode()) return;
    if (useSaved()) {
      var im = document.createElement('img'), b = document.createElement('button'); im.className = 'fxsaved'; im.id = 'sgSaved'; im.src = P.d.saved; im.alt = 'Your saved signature';
      b.type = 'button'; b.className = 'bdredo'; b.id = 'sgFresh'; b.textContent = places().length ? 'Draw new ones' : 'Draw a new one'; b.disabled = !!P.busy; b.onclick = function () { if (!P.busy) { P.fresh = true; if (places().length) { P.freshIni = true; P.done1 = {}; } draw(); } };
      at.appendChild(im); at.appendChild(b); return;
    }
    if (!P.pad) P.pad = FxPad.pad('sig', 'Your signature', buttonState);
    P.pad.locked = !!P.busy; at.appendChild(P.pad.box);
    if (own) {
      var l = document.createElement('label'); l.className = 'sgagree'; l.innerHTML = '<input type="checkbox" id="sgSave"><span></span>';
      l.lastChild.textContent = P.d.saved ? 'Replace my saved signature with this one' : 'Save it as my signature, for next time';
      var c = l.firstChild; c.checked = !!P.keep; c.disabled = !!P.busy; c.onchange = function () { P.keep = c.checked; }; at.appendChild(l);
    }
  }
  function send() {
    var me = P; if (!me || me.busy || me.end || me.done) return; if (me.d && left()) return next(); if (!ready()) return; var sign = typedMode() ? { use: 'typed' } : useSaved() ? { use: 'saved' } : { picture: me.pad.png(), save: !!me.keep };
    me.busy = true; me.err = ''; me.say = ''; draw();
    if (places().length) { if (me.imode === 'type') sign.typedInitials = iniTyped(); else sign.initials = iniPicture(); sign.initialled = places().map(function (x) { return x.id; }).join(','); }
    FxApi.countersignDo(me.id, me.studio, me.typed.trim(), me.d.seen, sign).then(function (r) {
      me.busy = false;
      if (r && r.ok) me.end = r;
      else {
        var lost = !r || r._net || !r.error || r.unsure;
        if (r && r.reread) { if (P === me) { me.say = r.error; me.done1 = {}; me.agree = false; look(); draw(); } return; }
        me.err = lost ? UNSURE : r.error; me.done = lost || !!(r.done || r.notAllowed);
      }
      renewList(); if (P === me) { draw(); window.scrollTo(0, 0); }
    });
  }
  function renewList() { if (window.FxContracts && FxContracts.isOpen()) FxContracts.renew().then(function (r) { if (r && r.apply) r.apply(); }); else if (AP) load(true); }
  function back() { P = null; draw(); window.scrollTo(0, 0); }

  function check(t) {
    if (t.s === 'clean') return '<div class="sgok" id="sgCheck">✓ No changes were found.</div>';
    var head = t.s === 'changed' ? '⚠ The person changed something after it was sent to them' + (t.total ? ' (' + t.total + (t.total === 1 ? ' change' : ' changes') + ')' : '') + '. Read the changes before you sign.' : '⚠ The app could not check it for changes. Read all of it before you sign.';
    return '<div class="gnote2" id="sgCheck" role="alert">' + esc(head) + (t.lists || []).map(function (l) { return '<div class="sglist"><strong>' + esc(l.title) + '</strong><ul>' + (l.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
  }
  // ---- the contract as pages (Change 730): cut at a heading once a page is full, so a phone reads it without zooming ----
  function size(o) { return o.t === 'tb' ? JSON.stringify(o.c).length / 3 : (o.r || []).reduce(function (n, x) { return n + x[0].length; }, 40); }
  function cut(doc) {
    var out = [], cur = [], n = 0;
    (doc || []).forEach(function (o) { if (cur.length && (n > 1800 || o.t === 'h' && n > 700)) { out.push(cur); cur = []; n = 0; } cur.push(o); n += size(o); });
    if (cur.length) out.push(cur); return out;
  }
  function spot(x) {
    var on = P.done1[x.id], pic = on && P.imode !== 'type' ? iniPicture() : '';
    return '<div class="bdspot"><span>' + esc(x.title) + '</span><button type="button" class="' + (on ? 'bdinit' : 'bdpill') + '" data-ini="' + esc(x.id) + '" aria-pressed="' + !!on + '" aria-label="' + esc((on ? 'Take out your initials: ' : 'Initial here: ') + x.title) + '">' + (on ? pic ? '<img alt="Your initials" src="' + esc(pic) + '">' : '<em aria-label="Your initials">' + esc(iniTyped()) + '</em>' : 'Initial here') + '</button></div>';
  }
  function pages(doc, spots) {
    var L = cut(doc);
    return '<div class="bdpages" id="mkDoc">' + L.map(function (pg, i) {
      var h = '', run = [], flush = function () { if (run.length) h += FxMake.blocks(run); run = []; };
      pg.forEach(function (o) { run.push(o); var x = spots && o.place && spots.filter(function (s) { return s.id === o.place; })[0]; if (x) { flush(); h += spot(x); } }); flush();
      return '<article class="mkdoc bdpage" tabindex="0" aria-label="Page ' + (i + 1) + ' of ' + L.length + '">' + h + '<span class="bdpn">Page ' + (i + 1) + ' of ' + L.length + '</span></article>';
    }).join('') + '</div>';
  }
  function next() {
    var open = places().filter(function (x) { return !P.done1[x.id]; })[0], b = open && document.querySelector('[data-ini="' + open.id + '"]');
    if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
  }
  function tapPlace(id, el) {
    if (P.busy) return;
    if (!P.done1[id] && !(iniPicture() || iniTyped())) { var i = document.getElementById('sgIni'), m = document.getElementById('sgIniSay'); if (m) m.textContent = P.imode === 'type' ? 'Type your initials first.' : 'Draw your initials first.'; if (i) i.scrollIntoView({ block: 'center' }); return; }
    P.done1[id] = !P.done1[id];
    var wrap = document.createElement('div'); wrap.innerHTML = spot(places().filter(function (x) { return x.id === id; })[0]);      // only this place is drawn again, so nothing moves
    var row = el.closest('.bdspot'), n = wrap.firstChild; row.replaceWith(n); n.querySelector('[data-ini]').onclick = function () { tapPlace(id, this); }; buttonState();
  }
  function head() { return '<div class="bdhd"><button type="button" class="bdback" id="sgBack" aria-label="Back"' + (P.busy ? ' disabled' : '') + '><svg width="12" height="18" viewBox="0 0 12 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L3 9l7 7"/></svg></button><div><h1>' + esc(P.name) + '</h1><span>' + esc(P.job || '') + '</span></div></div>'; }
  // Change 731: who is signing, at the top. The name of the other person comes from the list, or from the contract when it was opened from the mail.
  function who() {
    var n = String(P.d && P.d.name || P.who || '').trim().split(/\s+/)[0], iso = P.d && P.d.signed || P.when, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''), when = '';
    if (m) { var day = new Date(+m[1], m[2] - 1, +m[3]); when = day.toDateString() === new Date().toDateString() ? ' today' : ' on ' + day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
    return '<div class="bdwho"><strong>You sign for the production</strong>' + (n ? '<span>' + esc(n) + ' signed' + esc(when) + '.</span>' : '') + '</div>';
  }
  function seg(k, on) { if (!TYPE) return ''; return '<div class="bdseg" role="group" aria-label="' + (k === 'i' ? 'How you initial' : 'How you sign') + '">' + [['draw', 'Draw'], ['type', 'Type']].map(function (x) { return '<button type="button" data-seg="' + k + ':' + x[0] + '" aria-pressed="' + (on === x[0]) + '"' + (P.busy ? ' disabled' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; }
  var TYPE = false;      // Change 731: "Type" is offered when the server side of it is live (it writes the typed name and records it)
  // the wording that was here before Change 730; only "typed or drawn" in place of "drawn"
  function agree(d) { return '<label class="sgagree bdagree"><input type="checkbox" id="sgAgree"' + (P.agree ? ' checked' : '') + (P.busy ? ' disabled' : '') + '><span>I have read this contract' + (d.tamper && d.tamper.s === 'changed' ? ' and the changes' : '') + ', and I approve it. My typed or drawn signature is my electronic signature.</span></label>'; }
  function nameBox(label) { return '<label class="sgname" for="sgName">' + label + '</label><input type="text" id="sgName" maxlength="120" autocomplete="name" value="' + esc(P.typed) + '"' + (P.busy ? ' readonly' : '') + '>'; }
  function html() {
    var d = P.d, wrap = function (x) { return '<div class="bd sg">' + head() + x + '</div>'; };
    var err = P.err ? '<div class="gerr" id="sgErr" role="alert">' + esc(P.err) + '</div>' : '';
    if (P.end) return wrap('<div class="box mkdone" role="status" id="sgDone"><span class="h">Signed. It is done.</span>' + (P.end.filed ? '' : '<span class="sub">The list in the show\'s sheet may not be up to date yet. Tell the Admin.</span>') +
      '<span class="sub">' + (P.end.copies === 'wait' ? 'The copies wait, because contract mail is off. They leave when it is on again.' : 'The copies are sent by email in a few minutes.') + '</span>' + (P.end.held && (!P.end.told || studioNow()) ? '<span class="sub">A copy could not be put in the mail. ' + (P.end.told ? 'The Admin has been told.</span>' : 'Tell the Admin.</span><button type="button" class="obtn" id="sgTell">Tell the Admin</button>') : '') + '</div>');
    if (P.err && (!d || P.done)) return wrap('<div class="box">' + err + (P.done ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="sgLook">Try again</button></div>') + '</div>');
    if (!d) return wrap('<div class="loadbox" role="status"><div class="spin"></div><div>Opening the contract…</div></div>');
    var need = places().length && (P.imode === 'type' || !(d.ini && !P.freshIni));
    return wrap(who() + (P.say ? '<div class="gnote2" role="alert">' + esc(P.say) + '</div>' : '') + (d.test ? '<div class="gnote2">This is a test movie. The copies go to the Studio\'s test address only.</div>' : '') + (d.tamper && d.tamper.s !== 'clean' ? check(d.tamper) : '') +
      pages(d.doc, places()) +
      (d.mail ? (places().length ? '<h2>Your initials</h2>' + seg('i', P.imode) + (P.imode === 'type' ? '<input type="text" id="sgInits" class="bdtype" maxlength="6" autocomplete="off" aria-label="Your initials" placeholder="Your initials" value="' + esc(P.inits || '') + '">' : '') + '<div id="sgIni"' + (need && P.imode === 'draw' ? '' : ' class="bdnone"') + '><span id="sgIniSay" role="status"></span></div>' : '') +
        '<h2>Your signature</h2>' + seg('s', P.mode) + (typedMode() ? '<input type="text" id="sgName" class="bdtype" maxlength="120" autocomplete="name" aria-label="Your full legal name" placeholder="Your full legal name" value="' + esc(P.typed) + '"' + (P.busy ? ' readonly' : '') + '>'
          : (/\S\s+\S/.test(myName()) ? '' : nameBox('Your full legal name')) + '<div id="sgPad"></div>') + agree(d) + err + '<div class="bdfoot"><button type="button" class="bdgo' + (left() ? ' next' : '') + '" id="sgGo"' + (P.busy || !left() && !ready() ? ' disabled' : '') + '>' + label() + '</button></div>'
        : '<div class="box"><div class="gnote2" id="sgNoMail">Contract mail is not set up for this movie, so it cannot be signed here. Use the link in your email.</div></div>'));
  }
  function paint(h) {
    if (!P) return; h.innerHTML = html(); var q = function (id) { return h.querySelector('#' + id); }, on = function (id, f) { var e = q(id); if (e) e.onclick = f; };
    on('sgBack', function () { if (!P.busy) back(); }); on('sgLook', function () { look(); draw(); }); on('sgGo', send); place(h);
    h.querySelectorAll('[data-ini]').forEach(function (b) { b.onclick = function () { tapPlace(b.getAttribute('data-ini'), b); }; });
    h.querySelectorAll('[data-seg]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-seg').split(':'), k = v[0] === 'i' ? 'imode' : 'mode'; if (P.busy || P[k] === v[1]) return; P[k] = v[1]; if (k === 'imode') P.done1 = {}; draw(); var n = document.querySelector('[data-seg="' + v.join(':') + '"]'); if (n) n.focus({ preventScroll: true }); }; });
    var box = q('sgAgree'); if (box) box.onchange = function () { P.agree = box.checked; buttonState(); };
    var inits = q('sgInits'); if (inits) inits.oninput = function () { P.inits = inits.value; P.done1 = {}; h.querySelectorAll('[data-ini][aria-pressed="true"]').forEach(function (b) { b.className = 'bdpill'; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Initial here'; }); buttonState(); };
    var ini = q('sgIni'); if (ini && P.imode === 'draw' && !ini.classList.contains('bdnone')) { if (!P.iniPad) P.iniPad = FxPad.pad('ini', 'Your initials', function (cleared) { if (cleared) { P.done1 = {}; draw(); } else buttonState(); }); P.iniPad.locked = !!P.busy; ini.appendChild(P.iniPad.box); }
    var tell = q('sgTell'); if (tell) tell.onclick = function () { FxApp.leave('Help'); };
    var name = q('sgName'); if (name) name.oninput = function () { P.typed = name.value; buttonState(); };
  }

  // ---- Approvals: the composer contracts that wait for the Studio ----
  function approvals(el) {
    if (AP) { AP.host = el; if (P) paint(el); else paintList(); return; }
    AP = { host: el, d: null, err: '' }; if (P && !P.studio) P = null;
    var c = FxApi.pre.get('contracts'); if (c && c.v && c.v.ok) AP.d = c.v;
    if (P) paint(el); else paintList();      // Change 729: opened straight from the mail
    load();
  }
  function load(fresh) {
    var mine = AP; if (!mine) return Promise.resolve();
    return FxApi.contractsGet().then(function (r) { if (AP !== mine) return; if (r && r.ok) { AP.d = r; AP.err = ''; FxApi.pre.put('contracts', r); if (window.FxApp && FxApp.contracts) FxApp.contracts(r); } else if (!AP.d) AP.err = r && r.error || 'The contracts could not be loaded.'; if (!P) paintList(); });
  }
  function waitingList() { return AP && AP.d && AP.d.on && AP.d.list ? AP.d.list.filter(function (c) { return c.cs === 'studio'; }) : []; }
  function paintList() {
    if (!AP) return; var h = AP.host, d = AP.d;
    if (AP.err) { h.innerHTML = '<div class="box"><div class="gerr" role="alert">' + esc(AP.err) + '</div><div class="mkbtns"><button type="button" class="obtn" id="sgAgain">Try again</button></div></div>'; h.querySelector('#sgAgain').onclick = function () { AP.err = ''; paintList(); load(); }; return; }
    if (!d) { h.innerHTML = '<div class="loadbox" role="status"><div class="spin"></div><div>Looking for contracts…</div></div>'; return; }
    if (!d.on) { h.innerHTML = ''; return; }
    var L = waitingList();
    h.innerHTML = '<div class="box" id="sgWait"><span class="h">Contracts for you to sign (' + L.length + ')</span>' + (L.length ? '<span class="sub">Contracts the other person has signed. They wait for the Studio.</span>' + L.map(function (c) { return '<div class="sgrow"><div><strong>' + esc(c.n || c.id) + '</strong><span>' + esc([c.j, c.id].filter(Boolean).join(' · ')) + '</span></div><button type="button" class="bigbtn" data-sg="' + esc(c.id) + '">Sign</button></div>'; }).join('') : '<span class="sub">None right now.</span>') + '</div>';
    h.querySelectorAll('[data-sg]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-sg'), c = L.filter(function (x) { return x.id === id; })[0]; if (c) open(c, true); }; });
  }

  return {
    pages: pages, buttons: buttons, tie: tie, paint: paint, approvals: approvals, open: open,
    on: function () { return !!P && !P.studio; },      // the Contracts page shows this contract instead of the list
    host: function (p) { page = p; if (!p && P && !P.studio) P = null; },
    leaveApprovals: function () { AP = null; if (P && P.studio) P = null; },
    approvalsOpen: function () { return !!AP; },
    renew: function () { return AP && !P ? load(true).then(function () { return { ok: true }; }) : Promise.resolve({ ok: true }); },
    running: function () { return !!(P && P.busy); },
    dirty: function () { return !!(P && !P.end && !P.done && (P.pad && P.pad.drawn() || P.iniPad && P.iniPad.drawn() || Object.keys(P.done1).length || P.typed.trim() !== myName() || P.agree || P.inits || P.busy)); },
    drop: function () { P = null; AP = null; },
    _state: function () { return P; }
  };
})();
