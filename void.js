// The Fixer - voiding a contract, telling the person about it, "Remind now", stopping reminders, "Make a new one" (Change 727).
// Nothing here decides who may: every press is checked again on the server. No mail about a void leaves without the page that shows it.
var FxVoid = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null, more = '', said = {}, busy = {};      // P = the open page: { what 'void' | 'tell', id, name, v view, m mail, reason, err, busy, done }; said = what a card answers; busy = cards waiting
  function support() { return !!(window.FxApp && FxApp.state.support); }
  function studio(d) { return support() || /^studio$/i.test(d.role || ''); }      // Support is the Studio looking at the show
  function lp(d) { return !support() && /^lp$/i.test(d.role || ''); }
  function draw() { if (page) page.paint(); }
  function state(id) { return { busy: busy[id] || '', text: said[id] || '' }; }      // what a box says after a press (Change 730)
  function byId(id) { var c = FxApi.pre.get('contracts'); return c && c.v && c.v.list ? c.v.list.filter(function (x) { return x.id === id; })[0] || null : null; }
  function money(n) { return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }

  // ---- what stands on a card ----
  function note(c) {
    var t = said[c.id], h = '';
    if (c.st && c.s === 'sent') h += '<span class="ctmail">Reminders are stopped for this contract.</span>';
    if (t) h += '<span class="ctmail" role="status">' + esc(t) + '</span>';
    return (window.FxChange ? FxChange.note(c) : '') + (h ? '<div class="ctsay">' + h + '</div>' : '');      // Change 728
  }
  function buttons(c, d) {
    if (!d || !d.make || !c.id) return note(c);
    var main = '', rest = [], b = function (cls, what, label, off) { return '<button type="button" class="' + cls + '" data-vd="' + what + '" data-id="' + esc(c.id) + '"' + (off ? ' disabled' : '') + '>' + label + '</button>'; };
    var may = studio(d) || lp(d), x = window.FxChange ? FxChange.parts(c, d) : { main: '', side: '', more: [] };      // Change 728
    if (c.s === 'void') {
      if (c.tell && lp(d)) main = b('bigbtn ctmain', 'tellpage', 'Tell them, or not');
      if (c.mk && may && mayMake()) main += b(main ? 'obtn' : 'obtn ctmain', 'new', 'Make a new one');
    } else if (may) {
      if (c.rm && !c.st) main = b('obtn', 'remind', busy[c.id] === 'remind' ? 'Sending the reminder…' : 'Remind now', !!busy[c.id]);
      if (c.rm && c.st && studio(d)) main = b('obtn', 'start', busy[c.id] ? 'Starting…' : 'Start reminders again', !!busy[c.id]);
      if (studio(d) || !c.so) rest.push(b('obtn ctdanger', 'voidpage', 'Cancel this contract'));
      if (c.s === 'sent' && !c.st && studio(d)) rest.push(b('obtn', 'stop', busy[c.id] === 'stop' ? 'Stopping…' : 'Stop reminders', !!busy[c.id]));
    }
    main = x.main + x.side + (x.main ? main.replace('ctmain', '') : main); rest = x.more.concat(rest);
    var open = more === c.id;
    var h = main + (rest.length ? '<button type="button" class="linkbtn ctmore" data-vd="more" data-id="' + esc(c.id) + '" aria-expanded="' + open + '">More ' + (open ? '▴' : '▾') + '</button>' : '');
    return note(c) + (h ? '<div class="mkbtns">' + h + '</div>' : '') + (open && rest.length ? '<div class="mkbtns ctmorebox">' + rest.join('') + '</div>' : '');
  }
  function mayMake() { var s = window.FxApp && FxApp.state.support; return !s || s.fixUntil > Date.now(); }
  function tie(h) {
    h.querySelectorAll('[data-vd]').forEach(function (e) { e.onclick = function () { act(e.getAttribute('data-vd'), e.getAttribute('data-id')); }; });
  }
  function act(what, id) {
    var c = byId(id); if (!c) return;
    if (what === 'more') { more = more === id ? '' : id; draw(); var f = document.querySelector('[data-vd="more"][data-id="' + id + '"]'); if (f) f.focus({ preventScroll: true }); return; }
    if (what === 'voidpage') return openVoid(c);
    if (what === 'tellpage') return openTell(c);
    if (what === 'new') return again(c);
    if (busy[id]) return;
    busy[id] = what; delete said[id]; draw();
    var call = what === 'remind' ? FxApi.contractRemind(id) : FxApi.contractStops(id, what === 'stop');
    call.then(function (r) {
      delete busy[id];
      if (r && r.ok) { said[id] = what === 'remind' ? 'A reminder is on its way.' : what === 'stop' ? '' : 'Reminders are on again.'; if (what !== 'remind') mark(id, what === 'stop'); more = ''; }
      else said[id] = !r || r._net || !r.error ? 'It is not known whether this worked. Press Refresh and look.' : r.error;
      draw(); if (page) page.renew();
    });
  }
  function mark(id, off) { var c = byId(id); if (c) { if (off) c.st = 1; else delete c.st; } }      // the list on screen, until the new one comes
  function again(c) {
    if (!window.FxMake) return;
    if (c.a) return FxMake.copy(c.a);                                        // made here: the same answers, a new number
    FxMake.fresh(c.k === 'Cast' || c.k === 'Crew' ? c.k : '', c.n);          // made in the sheet: the person is chosen, pay and dates are typed again
  }

  // ---- the two pages ----
  function openVoid(c) {
    P = { what: 'void', id: c.id, name: c.n || c.id, job: c.j, v: null, reason: '', err: '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look();
  }
  function openTell(c) {
    P = { what: 'tell', id: c.id, name: c.n || c.id, job: c.j, m: null, err: '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look();
  }
  function look() {
    var me = P; me.err = '';
    (me.what === 'void' ? FxApi.contractVoidView(me.id) : FxApi.contractTellView(me.id)).then(function (r) {
      if (P !== me) return;
      if (r && r.ok) { if (me.what === 'void') me.v = r; else me.m = r; } else { me.err = r && r.error || 'The page could not be loaded.'; me.done = !!(r && r.done); me.off = !!(r && r.off); }
      draw();
    });
  }
  function voidIt() {
    var me = P; if (!me || me.busy || !me.v) return;
    if (String(me.reason).trim().length < 3) { me.err = 'Write why this contract is cancelled.'; draw(); var t = document.getElementById('vdWhy'); if (t) t.focus(); return; }
    me.busy = true; me.err = ''; draw();
    FxApi.contractVoid(me.id, me.reason).then(function (r) {
      me.busy = false;
      if (!r || !r.ok) { var lost = !r || r._net || !r.error; me.err = lost ? 'It is not known whether the contract was cancelled. Go back to the list and look, before you try again.' : r.error; me.done = lost || !!(r && (r.done || r.unsure)); if (P === me) draw(); return; }
      var c = byId(me.id), d = FxApi.pre.get('contracts'); if (c) { c.s = 'void'; c.w = ''; delete c.rm; delete c.st; if (r.ask) { c.tell = 1; c.w = 'lp'; } }
      if (r.ask && d && d.v && lp(d.v) && P === me) { openTell(c || { id: me.id, n: me.name, j: me.job }); if (page) page.renew(); return; }
      said[me.id] = r.ask ? 'This contract is cancelled. The line producer chooses whether to tell ' + me.name + '.' : 'This contract is cancelled.';
      if (P === me) back('closed', me.id); else if (page) page.renew();
    });
  }
  function tell(send) {
    var me = P; if (!me || me.busy || me.done) return;
    me.busy = send ? 'send' : 'no'; me.err = ''; draw();
    FxApi.contractTell(me.id, send).then(function (r) {
      me.busy = false;
      if (!r || !r.ok) { var lost = !r || r._net || !r.error; me.err = lost ? 'It is not known whether this worked. Go back to the list and look, before you try again.' : r.error; me.done = lost || !!(r && (r.done || r.unsure)); if (P === me) draw(); return; }
      var c = byId(me.id); if (c) { delete c.tell; c.w = ''; c.told = send ? 1 : 2; }
      said[me.id] = send ? 'The email is on its way.' : 'Nobody was told.';
      if (P === me) back('closed', me.id); else if (page) page.renew();
    });
  }
  function back(tab, id) { P = null; more = ''; if (tab && page) page.tab(tab, id); draw(); window.scrollTo(0, 0); if (page) page.renew(); }

  function payHtml(v) {
    if (v.s !== 'filed') return '';
    var p = v.pay, head = '<div class="gnote2" id="vdPay"><span>';
    if (!p) return head + 'This contract is done. The Fixer cannot read this movie\'s payments. Look in the weekly cash flow before you void it.</span></div>';
    if (!p.weeks.length) return head + 'This contract is done. The weekly cash flow has no payments under this name. The Fixer cannot see what the bank has paid.</span></div>';
    return head + 'This contract is done. The weekly cash flow has these amounts for ' + esc(v.name) + ': ' + p.weeks.map(function (w) { return 'week ' + w.w + ' ' + money(w.v); }).join(', ') + '. Together ' + money(p.total) + '. The Fixer cannot see what the bank has already paid.</span></div>';
  }
  function html() {
    var top = '<div class="mktop"><strong>' + esc([P.name, P.id].filter(Boolean).join(' · ')) + '</strong><button type="button" class="obtn" id="vdBack"' + (P.busy ? ' disabled' : '') + '>Back to the list</button></div>';
    var err = P.err ? '<div class="gerr" id="vdErr" role="alert">' + esc(P.err) + '</div>' : '', wrap = function (x) { return '<div class="bd mk">' + top + x + '</div>'; };
    var loading = function (t) { return wrap(P.err ? '<div class="box">' + err + (P.done || P.off ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="vdLook">Try again</button></div>') + (P.what === 'tell' && !P.done ? '<div class="mkbtns"><button type="button" class="obtn" id="vdNo">Don\'t tell them</button></div>' : '') + '</div>' : '<div class="loadbox" role="status"><div class="spin"></div><div>' + t + '</div></div>'); };
    if (P.what === 'void') {
      if (!P.v) return loading('One moment…');
      return wrap('<div class="box"><span class="h">Cancel this contract?</span><span class="sub">It is withdrawn. Its links stop working at once. Nothing is deleted. It cannot be made valid again.</span>' + payHtml(P.v) +
        '<label class="vdlab" for="vdWhy">Why is it cancelled?</label><textarea id="vdWhy" rows="3" maxlength="300">' + esc(P.reason) + '</textarea><p class="ctnote">' + esc(P.name) + ' does not see the reason.</p>' + err +
        '<div class="mkbtns">' + (P.done ? '' : '<button type="button" class="bigbtn ctred" id="vdGo"' + (P.busy ? ' disabled' : '') + '>' + (P.busy ? 'Cancelling…' : 'Cancel this contract') + '</button>') + '</div></div>');
    }
    var m = P.m; if (!m) return loading('Opening the email…');
    var row = function (k, v) { return '<div class="sdrow"><span>' + k + '</span><strong>' + esc(v) + '</strong></div>'; };
    return wrap('<div class="box"><span class="h">Tell ' + esc(P.name) + '?</span><span class="sub">The contract is cancelled. Nothing has been sent about it.</span>' +
      (m.test ? '<div class="gnote2">This is a test movie. The email goes to the Studio\'s test address only, not to the person below.</div>' : '') + row('To', m.to) + (m.cc ? row('Copy', m.cc) : '') + row('From', m.from + ', your own email') + row('Subject', m.subject) +
      '<div class="sdmail" id="vdMail" tabindex="0" aria-label="The email">' + esc(m.text) + '</div>' + err +
      '<div class="mkbtns">' + (P.done ? '' : '<button type="button" class="bigbtn" id="vdSend"' + (P.busy ? ' disabled' : '') + '>' + (P.busy === 'send' ? 'Sending…' : 'Send it') + '</button><button type="button" class="obtn" id="vdNo"' + (P.busy ? ' disabled' : '') + '>Don\'t tell them</button>') + '</div></div>');
  }
  function paint(h) {
    var a = document.activeElement, id = a && h.contains(a) ? a.id : '', sel = null; try { sel = id === 'vdWhy' ? [a.selectionStart, a.selectionEnd] : null; } catch (e) {}
    h.innerHTML = html();
    var on = function (i, f) { var e = h.querySelector('#' + i); if (e) e.onclick = f; };
    on('vdBack', function () { if (!P.busy) back(''); }); on('vdLook', function () { look(); draw(); }); on('vdGo', voidIt); on('vdSend', function () { tell(true); }); on('vdNo', function () { tell(false); });
    var t = h.querySelector('#vdWhy'); if (t) t.oninput = function () { P.reason = this.value; };
    var f = id && h.querySelector('#' + id); if (f) { f.focus({ preventScroll: true }); if (sel) try { f.setSelectionRange(sel[0], sel[1]); } catch (e) {} }
  }
  return { said: state,
    buttons: buttons, tie: tie, on: function () { return !!P; }, paint: paint,
    host: function (p) { page = p; if (!p) { P = null; more = ''; said = {}; busy = {}; } },
    dirty: function () { return !!P && (!!P.busy || !!String(P.reason || '').trim() && !P.done); }, _state: function () { return P; }
  };
})();
