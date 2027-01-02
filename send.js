// The Fixer - sending a contract (Change 712): the light, the page before sending, "Send again". Only the line producer sends, and nothing leaves without that page.
// What the page shows (address, mail) comes from the server when it is opened, lives in memory only and is gone when the page is closed.
var FxSend = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null, page = null, sent = '';                     // sent = who the last mail went to, said above the list (Change 737)
                                                            // P = the open page: { id, again, name, m the mail, err, busy, end }
  function lp(d) { return !!d && /^lp$/i.test(d.role || '') && !(window.FxApp && FxApp.state.support); }
  function ago(n) { return n < 1 ? 'less than a minute ago' : n < 60 ? n + (n === 1 ? ' minute ago' : ' minutes ago') : n < 1440 ? Math.floor(n / 60) + (n < 120 ? ' hour ago' : ' hours ago') : Math.floor(n / 1440) + (n < 2880 ? ' day ago' : ' days ago'); }
  function data() { var c = FxApi.pre.get('contracts'); return c && c.v || null; }

  // ---- the light above the list ----
  function aged(m) { var c = FxApi.pre.get('contracts'), k = c && c.at ? Math.floor((Date.now() - c.at) / 60000) : 0; return !(m.min >= 0) || !k ? m : m.on && m.min + k >= 30 ? { on: false, why: 'unknown' } : Object.assign({}, m, { min: m.min + k }); }      // a page that has been open for a while
  function light(d) {
    var m = d.mail; if (!m) return ''; if (m.gm) return gmLight(d, m); m = aged(m);
    if (m.on) return '<p class="ctlight on" id="ctLight"><i></i><span>Contract mail: on, last seen ' + esc(ago(m.min)) + '.</span></p>';
    if (m.why === 'unknown') return '<p class="ctlight" id="ctLight"><i></i><span>It is not known whether contract mail is on. Press Refresh to try again.</span></p>';
    var mine = lp(d), how = m.why === 'lp' ? 'This movie has a new line producer. ' : m.min >= 0 ? 'It was last seen ' + ago(m.min) + '. ' : '';
    return '<div class="ctlight" id="ctLight"><i></i><div><strong>Contract mail is off.</strong> <span>' + esc(how + (mine ? 'Contracts leave from your own email. Switch it on once: open the show\'s sheet on a computer and choose Docs > Contracts > Switch on contract mail. Then come back and press Refresh.' : 'The line producer switches it on in the show\'s sheet: Docs > Contracts > Switch on contract mail.')) + '</span></div>' + (m.link ? '<a class="obtn" id="ctSheet" target="_blank" rel="noopener noreferrer" href="' + esc(m.link) + '">Open the show\'s sheet</a>' : '') + '</div>';
  }
  // ---- a show on the sender list (Change 720): one Google approval, no timer ----
  var ASK = 'The Fixer will ask Google for permission to send mail as you. It is used only for mail about contracts on your new shows, including reminders and notices that go by themselves. It cannot read your mail. 6DS Cinema LLC keeps your address and a key until you switch this off.';      // B25, word for word
  function gmLight(d, m) {
    if (m.on) return '<p class="ctlight on" id="ctLight"><i></i><span>Contract mail: on. Contracts leave from ' + (m.mine ? 'your own' : 'the line producer\'s') + ' Gmail.</span></p>';
    if (m.why === 'unknown') return '<p class="ctlight" id="ctLight"><i></i><span>It is not known whether contract mail is on. Press Refresh to try again.</span></p>';
    var mine = m.mine && lp(d), again = m.why === 'ended';
    var say = mine ? (again ? 'Google no longer accepts the approval. Approve again. Mail that is waiting has not been sent.' : 'Contracts leave from your own Gmail. Approve it once, for all your new shows.')
      : 'The line producer switches it on here, in Contracts.';
    return '<div class="ctlight" id="ctLight"><i></i><div><strong>' + (again ? 'Contract mail: approve again.' : 'Contract mail is off.') + '</strong> <span>' + esc(say) + '</span></div>' + (mine ? '<button type="button" class="obtn" data-gm="1">' + (again ? 'Approve again' : 'Switch on contract mail') + '</button>' : '') + '</div>';
  }
  var ask = null;                                           // the explanation before Google's window
  function closeAsk() { if (!ask) return; ask.remove(); ask = null; var b = document.querySelector('[data-gm]'); if (b) b.focus(); }
  function openAsk() {
    closeAsk(); ask = document.createElement('div'); ask.className = 'mewrap'; document.body.appendChild(ask);
    ask.innerHTML = '<div class="mepan" role="dialog" aria-modal="true" aria-label="Contract mail"><div class="mehead"><strong>Contract mail</strong></div><p>' + esc(ASK) + '</p>' +
      '<p class="note">Choose the account with the email address you sign in to The Fixer with. On Google\'s page, tick the box "Send email on your behalf", then press Continue.</p><div id="gmOut" role="status"></div>' +
      '<div class="mebtns"><button type="button" class="bigbtn" id="gmYes">I agree</button><button type="button" class="obtn" id="gmNo">Not now</button></div></div>';
    var yes = ask.querySelector('#gmYes'), no = ask.querySelector('#gmNo'), out = ask.querySelector('#gmOut');
    no.onclick = closeAsk; ask.onclick = function (e) { if (e.target === ask) closeAsk(); }; ask.onkeydown = function (e) { if (e.key === 'Escape') closeAsk(); };
    yes.onclick = function () {
      var mine = ask; yes.disabled = true; out.textContent = 'One moment…';
      FxApi.mailBegin().then(function (r) {
        if (ask !== mine) return;
        if (!r || !r.ok || !/^https:\/\/accounts\.google\.com\//.test(r.url)) { yes.disabled = false; out.textContent = r && r.error || 'That did not work. Try again.'; return; }
        yes.remove(); no.textContent = 'Close';
        out.innerHTML = '<p><a class="bigbtn" id="gmGo" target="_blank" rel="noopener" href="' + esc(r.url) + '">Continue to Google</a></p><p class="note">This link works for ten minutes. When the new page says contract mail is on, come back and press Refresh.</p>';
      });
    };
    yes.focus();
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-gm]')) openAsk(); });
  function tick() { var e = document.getElementById('ctLight'), d = data(); if (e && d && d.mail && !d.mail.gm) { var t = light(d), b = e.querySelector('a'); if (!(b && b === document.activeElement) && t) e.outerHTML = t; } }
  setInterval(tick, 30000);
  // ---- on a card, and under the finished contract ----
  function button(c, cls) {
    var d = data(); if (!c || !d || !d.make || !lp(d) || !(c.sd || c.ag)) return '';
    var off = !d.mail || !d.mail.on, w = c.sd ? 'Review and send' : c.s === 'nomail' ? 'Try again' : 'Send again';
    return '<button type="button" class="' + cls + '" data-send="' + esc(c.id) + '"' + (c.ag ? ' data-again="1"' : '') + (off ? ' disabled title="Contract mail is off"' : '') + '>' + w + '</button>' + (off && cls === 'bigbtn' ? '<span class="ctnote">Contract mail is off. Go back to the list to see what to do.</span>' : '');
  }
  function buttons(c) { var b = button(c, 'obtn'); return b ? '<div class="mkbtns">' + b + '</div>' : ''; }
  function tie(h, d) { h.querySelectorAll('[data-send]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-send'), c = d.list.filter(function (x) { return x.id === id; })[0]; if (c) open(c); }; }); }

  // ---- the page before sending ----
  function draw() { if (page) page.paint(); }
  function open(c) { sent = ''; P = { id: c.id, again: !!c.ag, fresh: !c.ag || c.s === 'draft' || c.s === 'nomail', name: c.n || c.id, job: c.j, kind: c.k, key: c.s === 'draft' ? c.a : '' }; if (window.FxMake) FxMake.away(); draw(); window.scrollTo(0, 0); look(); }
  function look() { var me = P; me.err = ''; me.m = null; me.off = false; me.doc = null; me.docErr = ''; FxApi.contractRead(me.id).then(function (r) { if (r && r.ok) me.doc = r.doc; else me.docErr = r && r.error || 'The contract could not be opened.'; if (P === me && !me.busy) draw(); });      // Change 730: the contract is there to read, under the mail
    FxApi.contractLetter(me.id, me.again).then(function (r) { if (P !== me) return; if (r && r.ok) me.m = r; else { me.err = r && r.error || 'The mail could not be shown.'; me.done = !!(r && r.done); me.off = !!(r && r.off); } draw(); }); }
  function send() {
    var me = P; if (!me || me.busy || !me.m || me.end) return; me.busy = true; me.err = ''; draw();
    FxApi.contractSend(me.id, me.again).then(function (r) {
      me.busy = false; if (r && r.ok) me.end = true; else { var lost = !r || r._net || !r.error; me.err = lost ? 'It is not known whether the contract was sent. Go back to the list and look, before you try again.' : r.error; me.done = lost || !!(r.done || r.unsure); me.off = !!(r && r.off); }
      if (P !== me) { if (me.end && page) page.renew(); return; }
      if (me.end) { sent = who(me); back('them'); return; } draw();
    });
  }
  function back(tab) { P = null; if (tab && page) page.tab(tab); draw(); window.scrollTo(0, 0); if (page) { setTimeout(function () { window.scrollTo(0, 0); }, 0); page.renew(); } }
  function who(p) { return window.FxBoard ? FxBoard.first({ n: p.name, k: p.kind }) : p.name; }
  function banner() { return sent ? '<div class="ctsent" id="ctSentNow" role="status"><strong>Sent to ' + esc(sent) + '</strong><span>The email can take a few minutes to leave. The list below shows when it has.</span></div>' : ''; }
  function html() {
    var top = '<div class="bdhd"><button type="button" class="bdback" id="sdBack" aria-label="Back"' + (P.busy ? ' disabled' : '') + '><svg width="12" height="18" viewBox="0 0 12 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L3 9l7 7"/></svg></button><div><h1>' + esc(P.name) + '</h1><span>' + esc(P.job || '') + '</span></div></div>', m = P.m;
    var err = P.err ? '<div class="gerr" id="sdErr" role="alert">' + esc(P.err) + '</div>' : '';
    if (P.fresh && !P.done) top += '<div class="notsent" id="sdNot" role="alert"><strong>NOT SENT YET.</strong> Check this, then press Send.</div>';
    if (!m) return '<div class="ctpage mk">' + top + (P.err ? '<div class="box">' + err + (P.done || P.off ? '' : '<div class="mkbtns"><button type="button" class="bigbtn" id="sdLook">Try again</button></div>') + '</div>' : '<div class="loadbox" role="status"><div class="spin"></div><div>Opening the email…</div></div>') + '</div>';
    var row = function (k, v) { return '<div class="sdrow"><span>' + k + '</span><strong>' + esc(v) + '</strong></div>'; };
    return '<div class="bd mk">' + top + '<div class="box"><span class="h">' + (P.fresh ? 'Send this contract?' : 'Send it again?') + '</span><span class="sub">This is the email ' + esc(P.name) + ' gets. Nothing has left yet.</span>' +
      (m.test ? '<div class="gnote2" id="sdTest">This is a test movie. The email goes to the Studio\'s test address only, not to the person below.</div>' : '') + row('To', m.to) + (m.cc ? row('Copy', m.cc) : '') + row('From', m.from + ', your own email') + row('Subject', m.subject) + (m.files ? row('Attached', m.files === 1 ? '1 file' : m.files + ' files') : '') +
      '<div class="sdmail" id="sdMail" tabindex="0" aria-label="The email">' + esc(m.text) + '</div></div><h2 class="bdh2">The contract</h2>' + (P.doc ? FxSign.pages(P.doc) : '<p class="bdnote" role="status">' + esc(P.docErr || 'Opening the contract…') + '</p>') + err +
      (P.done || P.off ? '' : '<div class="bdfoot"><button type="button" class="bdgo" id="sdGo"' + (P.busy ? ' disabled' : '') + '>' + (P.busy ? 'Sending…' : P.fresh ? 'Send to ' + esc(who(P)) + ' now' : 'Send again') + '</button></div>') + (P.key && !P.busy && window.FxMake && FxMake.may() ? '<div class="mkbtns"><button type="button" class="obtn" id="sdChange">Change something</button></div>' : '') + '</div>';
  }
  function paint(h) { h.innerHTML = html(); var on = function (id, f) { var e = h.querySelector('#' + id); if (e) e.onclick = f; }; on('sdBack', function () { if (!P.busy) back(P.done || P.off ? 'you' : ''); }); on('sdLook', function () { look(); draw(); }); on('sdGo', send); on('sdChange', function () { var k = P.key; P = null; FxMake.change(k); }); }
  return { open: open, banner: banner, lp: function () { var d = data(); return !!d && lp(d); }, seen: function () { sent = ''; }, closeAsk: closeAsk, light: light, button: button, buttons: buttons, tie: tie, on: function () { return !!P; }, paint: paint, host: function (p) { page = p; if (!p) { P = null; sent = ''; closeAsk(); } }, _state: function () { return P; }, _tick: tick };
})();
