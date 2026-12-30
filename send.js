// The Fixer - sending a contract (Change 712): the light, the page before sending, "Send again". Only the line producer sends, and nothing leaves without that page.
// What the page shows (address, mail) comes from the server when it is opened, lives in memory only and is gone when the page is closed.
var FxSend = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null;                                // P = the open page: { id, again, name, m the mail, err, busy, end }
  function lp(d) { return !!d && /^lp$/i.test(d.role || '') && !(window.FxApp && FxApp.state.support); }
  function ago(n) { return n < 1 ? 'less than a minute ago' : n < 60 ? n + (n === 1 ? ' minute ago' : ' minutes ago') : n < 1440 ? Math.floor(n / 60) + (n < 120 ? ' hour ago' : ' hours ago') : Math.floor(n / 1440) + (n < 2880 ? ' day ago' : ' days ago'); }
  function data() { var c = FxApi.pre.get('contracts'); return c && c.v || null; }

  // ---- the light above the list ----
  function aged(m) { var c = FxApi.pre.get('contracts'), k = c && c.at ? Math.floor((Date.now() - c.at) / 60000) : 0; return !(m.min >= 0) || !k ? m : m.on && m.min + k >= 30 ? { on: false, why: 'unknown' } : Object.assign({}, m, { min: m.min + k }); }      // a page that has been open for a while
  function light(d) {
    var m = d.mail; if (!m) return ''; m = aged(m);
    if (m.on) return '<p class="ctlight on" id="ctLight"><i></i><span>Contract mail: on, last seen ' + esc(ago(m.min)) + '.</span></p>';
    if (m.why === 'unknown') return '<p class="ctlight" id="ctLight"><i></i><span>It is not known whether contract mail is on. Press Refresh to try again.</span></p>';
    var mine = lp(d), how = m.why === 'lp' ? 'This movie has a new line producer. ' : m.min >= 0 ? 'It was last seen ' + ago(m.min) + '. ' : '';
    return '<div class="ctlight" id="ctLight"><i></i><div><strong>Contract mail is off.</strong> <span>' + esc(how + (mine ? 'Contracts leave from your own email. Switch it on once: open the show\'s sheet on a computer and choose Docs > Contracts > Switch on contract mail. Then come back and press Refresh.' : 'The line producer switches it on in the show\'s sheet: Docs > Contracts > Switch on contract mail.')) + '</span></div>' + (m.link ? '<a class="obtn" id="ctSheet" target="_blank" rel="noopener noreferrer" href="' + esc(m.link) + '">Open the show\'s sheet</a>' : '') + '</div>';
  }
  function tick() { var e = document.getElementById('ctLight'), d = data(); if (e && d && d.mail) { var t = light(d), b = e.querySelector('a'); if (!(b && b === document.activeElement) && t) e.outerHTML = t; } }
  setInterval(tick, 30000);
  // ---- on a card, and under the finished contract ----
  function button(c, cls) {
    var d = data(); if (!c || !d || !d.make || !lp(d) || !(c.sd || c.ag)) return '';
    var off = !d.mail || !d.mail.on, w = c.sd ? 'Send' : c.s === 'nomail' ? 'Try again' : 'Send again';
    return '<button type="button" class="' + cls + '" data-send="' + esc(c.id) + '"' + (c.ag ? ' data-again="1"' : '') + (off ? ' disabled title="Contract mail is off"' : '') + '>' + w + '</button>' + (off && cls === 'bigbtn' ? '<span class="ctnote">Contract mail is off. Go back to the list to see what to do.</span>' : '');
  }
  function buttons(c) { var b = button(c, 'obtn'); return b ? '<div class="mkbtns">' + b + '</div>' : ''; }
  function tie(h, d) { h.querySelectorAll('[data-send]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-send'), c = d.list.filter(function (x) { return x.id === id; })[0]; if (c) open(c); }; }); }

  // ---- the page before sending ----
  function draw() { if (page) page.paint(); }
  function open(c) { P = { id: c.id, again: !!c.ag, name: c.n || c.id, job: c.j }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look(); }
  function look() { var me = P; me.err = ''; me.m = null; me.off = false; FxApi.contractLetter(me.id, me.again).then(function (r) { if (P !== me) return; if (r && r.ok) me.m = r; else { me.err = r && r.error || 'The mail could not be shown.'; me.done = !!(r && r.done); me.off = !!(r && r.off); } draw(); }); }
  function send() {
    var me = P; if (!me || me.busy || !me.m || me.end) return; me.busy = true; me.err = ''; draw();
    FxApi.contractSend(me.id, me.again).then(function (r) {
      me.busy = false; if (r && r.ok) me.end = true; else { var lost = !r || r._net || !r.error; me.err = lost ? 'It is not known whether the contract was sent. Go back to the list and look, before you try again.' : r.error; me.done = lost || !!(r.done || r.unsure); me.off = !!(r && r.off); }
      if (P !== me) { if (me.end && page) page.renew(); return; }
      if (me.end) { back('them', me.id); return; } draw();
    });
  }
  function back(tab, id) { P = null; if (tab && page) page.tab(tab, id); draw(); window.scrollTo(0, 0); if (page) { var h = document.querySelector('#ctList'); if (h && tab) h.insertAdjacentHTML('beforebegin', '<p class="ctnote" id="ctSentNow" role="status">It is on its way. One moment, the list is being renewed…</p>'); page.renew().then(function () { var e = document.getElementById('ctSentNow'); if (e) e.remove(); }); } }
  function html() {
    var top = '<div class="mktop"><strong>' + esc([P.name, P.id].filter(Boolean).join(' · ')) + '</strong><button type="button" class="obtn" id="sdBack"' + (P.busy ? ' disabled' : '') + '>Back to the list</button></div>', m = P.m;
    var err = P.err ? '<div class="gerr" id="sdErr" role="alert">' + esc(P.err) + '</div>' : '';
    if (!m) return '<div class="ctpage mk">' + top + (P.err ? '<div class="box">' + err + (P.done || P.off ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="sdLook">Try again</button></div>') + '</div>' : '<div class="loadbox" role="status"><div class="spin"></div><div>Opening the email…</div></div>') + '</div>';
    var row = function (k, v) { return '<div class="sdrow"><span>' + k + '</span><strong>' + esc(v) + '</strong></div>'; };
    return '<div class="ctpage mk">' + top + '<div class="box"><span class="h">' + (P.again ? 'Send it again?' : 'Send this contract?') + '</span><span class="sub">This is the email ' + esc(P.name) + ' gets. Nothing has left yet.</span>' +
      (m.test ? '<div class="gnote2" id="sdTest">This is a test movie. The email goes to the Studio\'s test address only, not to the person below.</div>' : '') + row('To', m.to) + (m.cc ? row('Copy', m.cc) : '') + row('From', m.from + ', your own email') + row('Subject', m.subject) + (m.files ? row('Attached', m.files === 1 ? '1 file' : m.files + ' files') : '') +
      '<div class="sdmail" id="sdMail" tabindex="0" aria-label="The email">' + esc(m.text) + '</div>' + err +
      '<div class="mkbtns">' + (P.done || P.off ? '' : '<button type="button" class="bigbtn" id="sdGo"' + (P.busy ? ' disabled' : '') + '>' + (P.busy ? 'Sending…' : P.again ? 'Send again' : 'Send') + '</button>') + '</div></div></div>';
  }
  function paint(h) { h.innerHTML = html(); var on = function (id, f) { var e = h.querySelector('#' + id); if (e) e.onclick = f; }; on('sdBack', function () { if (!P.busy) back(P.done || P.off ? 'you' : ''); }); on('sdLook', function () { look(); draw(); }); on('sdGo', send); }
  return { light: light, button: button, buttons: buttons, tie: tie, on: function () { return !!P; }, paint: paint, host: function (p) { page = p; if (!p) P = null; }, _state: function () { return P; }, _tick: tick };
})();
