// The Fixer - countersigning a signed contract (Change 722): the line producer from Contracts, the Studio's composer contracts from Approvals. The signed contract and what is typed live in memory only.
var FxSign = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null, AP = null;      // P = the contract being signed; page = the Contracts page; AP = the box on Approvals
  var UNSURE = 'It is not known whether the contract was countersigned. Go back to the list and look, before you try again.';
  function support() { return !!(window.FxApp && FxApp.state.support); }
  function studioNow() { var d = window.FxApp && FxApp.state.data; return !!d && /^studio$/i.test(d.realRole || d.user.role || ''); }      // in Support the view is the line producer's; the person is the Studio

  // ---- on a card in Contracts ----
  function buttons(c, d) {
    var b = c.cs === 'lp' && d && /^lp$/i.test(d.role) && !support() ? '<button type="button" class="bigbtn" data-cs="' + esc(c.id) + '">Read and countersign</button>'
      : c.cs === 'studio' && studioNow() ? '<button type="button" class="obtn" data-csgo="1">Countersign in Approvals</button>' : '';
    return b ? '<div class="mkbtns">' + b + '</div>' : '';
  }
  function tie(h, d) {
    h.querySelectorAll('[data-cs]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-cs'), c = d.list.filter(function (x) { return x.id === id; })[0]; if (c) open(c, false); }; });
    h.querySelectorAll('[data-csgo]').forEach(function (b) { b.onclick = function () { FxApp.leave('Approvals'); }; });
  }

  // ---- the page of one contract ----
  function draw() { if (!P) { if (AP) paintList(); else if (page) page.paint(); return; } if (P.studio) { if (AP) paint(AP.host); } else if (page) page.paint(); }
  function open(c, studio) { P = { id: c.id, studio: studio, name: c.n || c.id, job: c.j, typed: '', agree: false, d: null, err: '', say: '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look(); }
  function look() {
    var me = P; me.err = ''; me.d = null; me.done = false;
    FxApi.countersignView(me.id, me.studio).then(function (r) { if (P !== me) return; if (r && r.ok) { me.d = r; if (me.name === me.id && r.name) { me.name = r.name; me.job = r.job; } } else { me.err = r && r.error || 'The contract could not be opened.'; me.done = !!(r && (r.done || r.notAllowed)); } draw(); });
  }
  // Change 725: the signature is drawn, or the person's own saved one. The pad is made once per contract and put back after every repaint.
  function useSaved() { return !!(P && P.d && P.d.saved && !P.fresh); }
  function ready() { return !!(P && P.d && P.agree && P.typed.trim().length > 1 && (useSaved() || P.pad && P.pad.good())); }
  function buttonState() { var go = document.getElementById('sgGo'); if (go && P) go.disabled = !!P.busy || !ready(); }
  function place(h) {
    var at = h.querySelector('#sgPad'); if (!at) return;
    var own = !P.d.support;
    if (useSaved()) {
      var im = document.createElement('img'), b = document.createElement('button'); im.className = 'fxsaved'; im.id = 'sgSaved'; im.src = P.d.saved; im.alt = 'Your saved signature';
      b.type = 'button'; b.className = 'obtn'; b.id = 'sgFresh'; b.textContent = 'Draw it now instead'; b.disabled = !!P.busy; b.onclick = function () { if (!P.busy) { P.fresh = true; draw(); } };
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
    var me = P; if (!me || me.busy || me.end || me.done || !ready()) return; var sign = useSaved() ? { use: 'saved' } : { picture: me.pad.png(), save: !!me.keep };
    me.busy = true; me.err = ''; me.say = ''; draw();
    FxApi.countersignDo(me.id, me.studio, me.typed.trim(), me.d.seen, sign).then(function (r) {
      me.busy = false;
      if (r && r.ok) me.end = r;
      else {
        var lost = !r || r._net || !r.error || r.unsure;
        if (r && r.reread) { if (P === me) { me.say = r.error; me.agree = false; look(); draw(); } return; }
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
  function html() {
    var top = '<div class="mktop"><strong>' + esc([P.name, P.id].filter(Boolean).join(' · ')) + '</strong><button type="button" class="obtn" id="sgBack"' + (P.busy ? ' disabled' : '') + '>Back to the list</button></div>', d = P.d, wrap = function (x) { return '<div class="ctpage mk sg">' + top + x + '</div>'; };
    var err = P.err ? '<div class="gerr" id="sgErr" role="alert">' + esc(P.err) + '</div>' : '';
    if (P.end) return wrap('<div class="box mkdone" role="status" id="sgDone"><span class="h">' + (P.end.filed ? 'Countersigned and filed.' : 'Countersigned.') + '</span>' + (P.end.filed ? '' : '<span class="sub">The list in the show\'s sheet may not say Filed yet. Tell the Admin.</span>') +
      '<span class="sub">' + (P.end.copies === 'wait' ? 'The copies wait, because contract mail is off. They leave when it is on again.' : 'The copies are sent by email in a few minutes.') + '</span>' + (P.end.held ? '<span class="sub">A copy could not be put in the mail. ' + (P.end.told ? 'The Admin has been told.' : 'Tell the Admin.') + '</span>' : '') + '</div>');
    if (P.err && (!d || P.done)) return wrap('<div class="box">' + err + (P.done ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="sgLook">Try again</button></div>') + '</div>');
    if (!d) return wrap('<div class="loadbox" role="status"><div class="spin"></div><div>Opening the signed contract…</div></div>');
    return wrap((P.say ? '<div class="gnote2" role="alert">' + esc(P.say) + '</div>' : '') + (d.test ? '<div class="gnote2">This is a test movie. The copies go to the Studio\'s test address only.</div>' : '') + check(d.tamper) +
      '<div class="box"><span class="h">Read the whole contract</span><span class="sub">"On file" stands for numbers and details that only the contract itself shows. Your signature goes into it.</span></div>' +
      '<article class="mkdoc" id="mkDoc" tabindex="0" aria-label="The signed contract">' + FxMake.blocks(d.doc) + '</article>' +
      (d.mail ? '<div class="box sgsign"><span class="h">Countersign</span><label class="sgagree"><input type="checkbox" id="sgAgree"' + (P.agree ? ' checked' : '') + (P.busy ? ' disabled' : '') + '><span>I have read this contract' + (d.tamper.s === 'changed' ? ' and the changes' : '') + ', and I approve it. My drawn signature is my electronic signature.</span></label>' +
        '<label class="sgname" for="sgName">Your full legal name (printed under your signature)</label><input type="text" id="sgName" maxlength="120" autocomplete="name" value="' + esc(P.typed) + '"' + (P.busy ? ' readonly' : '') + '><div id="sgPad"></div>' + err +
        '<div class="mkbtns"><button type="button" class="bigbtn" id="sgGo"' + (P.busy || !ready() ? ' disabled' : '') + '>' + (P.busy ? 'Filing… this can take a minute' : 'Countersign and file') + '</button></div></div>'
        : '<div class="box"><div class="gnote2" id="sgNoMail">Contract mail is not set up for this movie, so it cannot be countersigned here. Use the link in your email.</div></div>'));
  }
  function paint(h) {
    if (!P) return; h.innerHTML = html(); var q = function (id) { return h.querySelector('#' + id); }, on = function (id, f) { var e = q(id); if (e) e.onclick = f; };
    on('sgBack', function () { if (!P.busy) back(); }); on('sgLook', function () { look(); draw(); }); on('sgGo', send); place(h);
    var name = q('sgName'), box = q('sgAgree'), go = q('sgGo');
    if (name) name.oninput = function () { P.typed = name.value; go.disabled = P.busy || !ready(); };
    if (box) box.onchange = function () { P.agree = box.checked; go.disabled = P.busy || !ready(); };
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
    h.innerHTML = '<div class="box" id="sgWait"><span class="h">Contracts to countersign (' + L.length + ')</span>' + (L.length ? '<span class="sub">Signed composer contracts that wait for the Studio.</span>' + L.map(function (c) { return '<div class="sgrow"><div><strong>' + esc(c.n || c.id) + '</strong><span>' + esc([c.j, c.id].filter(Boolean).join(' · ')) + '</span></div><button type="button" class="bigbtn" data-sg="' + esc(c.id) + '">Read and countersign</button></div>'; }).join('') : '<span class="sub">None right now.</span>') + '</div>';
    h.querySelectorAll('[data-sg]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-sg'), c = L.filter(function (x) { return x.id === id; })[0]; if (c) open(c, true); }; });
  }

  return {
    buttons: buttons, tie: tie, paint: paint, approvals: approvals, open: open,
    on: function () { return !!P && !P.studio; },      // the Contracts page shows this contract instead of the list
    host: function (p) { page = p; if (!p && P && !P.studio) P = null; },
    leaveApprovals: function () { AP = null; if (P && P.studio) P = null; },
    approvalsOpen: function () { return !!AP; },
    renew: function () { return AP && !P ? load(true).then(function () { return { ok: true }; }) : Promise.resolve({ ok: true }); },
    running: function () { return !!(P && P.busy); },
    dirty: function () { return !!(P && !P.end && !P.done && (P.typed.trim() || P.pad && P.pad.drawn() || P.busy)); },
    drop: function () { P = null; AP = null; },
    _state: function () { return P; }
  };
})();
