// The Fixer - "Change and resend", "Fix and send back", "Send to Rep" and "Ready to sign" (Change 728). The line producer only.
// Nothing here decides who may: every press is checked again on the server. Changing uses the same pages as making a contract (make.js).
var FxChange = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null, said = {}, busy = {};      // P = the open "Send to Rep" page: { id, name, v, ticks, email, role, busy, err, done }
  function lp(d) { return !(window.FxApp && FxApp.state.support) && /^lp$/i.test(d.role || ''); }
  function draw() { if (page) page.paint(); }
  function state(id) { return { busy: busy[id] || '', text: said[id] || '' }; }      // what a box says after a press (Change 730)
  function byId(id) { var c = FxApi.pre.get('contracts'); return c && c.v && c.v.list ? c.v.list.filter(function (x) { return x.id === id; })[0] || null : null; }
  function btn(c, cls, what, label, off) { return '<button type="button" class="' + cls + '" data-ch="' + what + '" data-id="' + esc(c.id) + '"' + (off ? ' disabled' : '') + '>' + label + '</button>'; }

  // ---- what stands on a card ----
  function note(c) {
    var h = '';
    if (c.ask) h += '<span class="ctask">' + (c.r ? 'Their representative wrote: ' : 'They wrote: ') + '“' + esc(c.ask) + '”</span>';
    if (c.cg) h += '<span class="ctmail">Changed, not sent yet. The old link no longer works.' + (c.cg === 'back' ? ' They have to sign again.' : '') + '</span>';
    if (said[c.id]) h += '<span class="ctmail" role="status">' + esc(said[c.id]) + '</span>';
    return h ? '<div class="ctsay">' + h + '</div>' : '';
  }
  // main = the card's main button, side = a button beside it, more = what goes under "More"
  function parts(c, d) {
    var o = { main: '', side: '', more: [] }; if (!d || !d.make || !c.id || !lp(d)) return o;
    var word = c.ch === 'back' ? 'Fix and send back' : 'Change and resend';
    if (c.ch && c.a) { var b = btn(c, c.s === 'ask' || c.s === 'nomail' ? 'bigbtn ctmain' : 'obtn', c.ch, word); if (c.s === 'ask') o.main = b; else o.side = b; }
    else if (c.ch) o.more.push('<p class="ctnote">Made in the show\'s sheet. To change it, change it there, or cancel it and make a new one.</p>');
    if (c.rr) o.main = btn(c, 'bigbtn ctmain', 'ready', busy[c.id] ? 'Sending…' : 'Send it to sign', !!busy[c.id]) + o.main;
    if (c.rs) o.more.push(btn(c, 'obtn', 'rep', 'Send to a representative'));
    if (c.s === 'filed') o.more.push('<p class="ctnote">A finished contract cannot be changed. Cancel it, then make a new one.</p>');
    return o;
  }
  function tie(h) { h.querySelectorAll('[data-ch]').forEach(function (e) { e.onclick = function () { act(e.getAttribute('data-ch'), e.getAttribute('data-id')); }; }); }
  function act(what, id) {
    var c = byId(id); if (!c) return;
    if (what === 'resend' || what === 'back') { if (window.FxMake && c.a) FxMake.change(c.a, what); return; }
    if (what === 'rep') return openRep(c);
    if (what !== 'ready' || busy[id]) return;
    busy[id] = 1; delete said[id]; draw();
    FxApi.contractRepReady(id).then(function (r) {
      delete busy[id];
      if (r && r.ok) { said[id] = 'The email with the signing link is on its way. Their representative gets a copy.'; c.s = 'sent'; c.w = 'person'; delete c.rr; }
      else said[id] = !r || r._net || !r.error ? 'It is not known whether this worked. Press Refresh and look.' : r.error;
      draw(); if (page) page.renew();
    });
  }

  // ---- the page "Send to a representative" ----
  function openRep(c) { P = { id: c.id, name: c.n || c.id, v: null, ticks: {}, email: '', role: 'Agent', err: '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look(); }
  function look() {
    var me = P; me.err = '';
    FxApi.contractRepView(me.id).then(function (r) { if (P !== me) return; if (r && r.ok) me.v = r; else { me.err = r && r.error || 'The page could not be loaded.'; me.done = !!(r && r.done); me.off = !!(r && r.off); } draw(); });
  }
  function picks() {
    var L = P.v.roles.filter(function (x) { return x.email && P.ticks[x.role]; }).map(function (x) { return { role: x.role, email: x.email }; });
    if (P.email.trim()) L.push({ role: P.role, email: P.email.trim() }); return L;
  }
  function send() {
    var me = P; if (!me || me.busy || me.done || !me.v) return;
    var L = picks();
    if (!L.length) { me.err = 'Tick a person, or type an email address.'; return draw(); }
    if (me.email.trim() && !/^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/.test(me.email.trim())) { me.err = 'That is not a complete email address.'; return draw(); }
    me.busy = true; me.err = ''; draw();
    FxApi.contractRepSend(me.id, L).then(function (r) {
      me.busy = false;
      if (!r || !r.ok) { var lost = !r || r._net || !r.error; me.err = lost ? 'It is not known whether this was sent. Go back to the list and look, before you try again.' : r.error; me.done = lost || !!(r && r.done); if (P === me) draw(); return; }
      var c = byId(me.id); if (c) { c.s = 'rep'; c.w = 'rep'; c.rr = 1; }
      said[me.id] = 'On its way to ' + (r.sent === 1 ? 'one representative' : r.sent + ' representatives') + '. Reminders are paused until you send it to be signed.';
      if (P === me) back('them', me.id); else if (page) page.renew();
    });
  }
  function back(tab, id) { P = null; if (tab && page) page.tab(tab, id); draw(); window.scrollTo(0, 0); if (page) page.renew(); }
  function html() {
    var top = '<div class="mktop"><strong>' + esc([P.name, P.id].join(' · ')) + '</strong><button type="button" class="obtn" id="chBack"' + (P.busy ? ' disabled' : '') + '>Back to the list</button></div>';
    var err = P.err ? '<div class="gerr" id="chErr" role="alert">' + esc(P.err) + '</div>' : '', wrap = function (x) { return '<div class="bd mk">' + top + '<div class="box">' + x + '</div></div>'; };
    var v = P.v; if (!v) return wrap(P.err ? err + (P.done || P.off ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="chLook">Try again</button></div>') : '<div class="loadbox" role="status"><div class="spin"></div><div>One moment…</div></div>');
    var have = v.already.length ? '<p class="ctnote">Already has it: ' + v.already.map(function (x) { return esc(x.email) + (x.done ? ' (no further changes)' : ''); }).join(', ') + '</p>' : '';
    var on = v.roles.filter(function (x) { return x.email; }).map(function (x) { return '<label class="chrow"><input type="checkbox" data-role="' + esc(x.role) + '"' + (P.ticks[x.role] ? ' checked' : '') + '><span><strong>' + esc(x.role) + '</strong> ' + esc(x.email) + '</span></label>'; }).join('');
    return wrap('<span class="h">Send to a representative</span><span class="sub">They can read the contract and ask for changes. They never sign. ' + esc(P.name) + ' gets a copy of the email, and reminders pause.</span>' + have +
      (on || '<p class="ctnote">No agent, manager or lawyer is on file. Type an address.</p>') +
      '<label class="vdlab" for="chEmail">Another email address</label><input id="chEmail" type="email" maxlength="120" autocomplete="off" value="' + esc(P.email) + '">' +
      '<label class="vdlab" for="chRole">Who is it?</label><select id="chRole">' + v.roles.map(function (x) { return '<option' + (P.role === x.role ? ' selected' : '') + '>' + esc(x.role) + '</option>'; }).join('') + '</select>' + err +
      '<div class="mkbtns">' + (P.done ? '' : '<button type="button" class="bigbtn" id="chSend"' + (P.busy ? ' disabled' : '') + '>' + (P.busy ? 'Sending…' : 'Send it') + '</button>') + '</div>');
  }
  function paint(h) {
    var a = document.activeElement, id = a && h.contains(a) ? a.id : '';
    h.innerHTML = html();
    var on = function (i, f) { var e = h.querySelector('#' + i); if (e) e.onclick = f; };
    on('chBack', function () { if (!P.busy) back(''); }); on('chLook', function () { look(); draw(); }); on('chSend', send);
    h.querySelectorAll('[data-role]').forEach(function (e) { e.onchange = function () { P.ticks[e.getAttribute('data-role')] = e.checked; }; });
    var m = h.querySelector('#chEmail'); if (m) m.oninput = function () { P.email = this.value; };
    var s = h.querySelector('#chRole'); if (s) s.onchange = function () { P.role = this.value; };
    var f = id && h.querySelector('#' + id); if (f) f.focus({ preventScroll: true });
  }
  return { said: state,
    note: note, parts: parts, tie: tie, on: function () { return !!P; }, paint: paint,
    host: function (p) { page = p; if (!p) { P = null; said = {}; busy = {}; } },
    dirty: function () { return !!P && (!!P.busy || !P.done && (!!P.email.trim() || Object.keys(P.ticks).some(function (k) { return P.ticks[k]; }))); }
  };
})();
