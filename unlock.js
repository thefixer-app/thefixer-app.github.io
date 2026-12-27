// The Fixer - locks (Change 639). One wording and one Unlock window for Budget, Globals and Location. The button is drawn for the Studio only; the back end checks again.
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var W = null;
  // d = a budget or Globals answer (role, viewOnly). What a locked screen says.
  function bar(d, area, what) {
    if (d.waiting && !(area === 'location' && d.locks && d.locks.contracts)) return '<div class="gnote2 lockbar">' + (what ? '<strong>' + esc(what) + ':</strong> ' : '') + '⏳ The budget is waiting for approval. Take it back on the Budget page to change this.</div>';
    var studio = d.role === 'Studio' && !d.viewOnly;
    return '<div class="gok block lockbar">' + (what ? '<strong>' + esc(what) + ':</strong> ' : '') + (studio ? '🔒 Locked. <button type="button" class="wrongbtn" data-unlock="' + area + '">Unlock</button>' : '🔒 Locked. Ask the Studio to unlock it.') + '</div>';
  }
  function text(area, k) {                            // k = { budget: true/false, contracts: true/false, out: number }
    var o = [], m = [];
    if (k.budget) {
      o.push('The budget: every line and the contingency.', 'In Globals: the days, rates and unions.');
      if (!k.contracts) o.push('The location.');
      m.push('The approved budget is kept as it was. Numbers changed now will not match it, or the actuals built from it, until the budget is approved again. That makes a new version.');
    }
    if (area === 'location' && k.contracts) {
      o.push('The location, for one change. It locks again after that, or when another contract goes out.');
      m.push((k.out === 1 ? '1 contract has' : k.out + ' contracts have') + ' already gone out. Contracts already sent keep the old location. They are not changed and not sent again.');
    } else if (k.contracts) m.push('The location stays locked, because contracts are out. It has its own Unlock.');
    return { open: o, match: m };
  }
  function draw() {
    var e = document.getElementById('fxunlock'); if (!e) { e = document.createElement('div'); e.id = 'fxunlock'; document.body.appendChild(e); }
    if (!W) { e.innerHTML = ''; return; }
    var t = text(W.area, W.k), ul = function (L) { return '<ul>' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
    e.innerHTML = '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="Unlock"><strong>Unlock?</strong><p>This opens again for the line producer and the Studio:</p>' + ul(t.open) + '<p>What may no longer match:</p>' + ul(t.match) +
      '<label class="gf">Why? (the line producer sees this in the history)<input id="unWhy" maxlength="200" autocomplete="off" value="' + esc(W.why || '') + '"' + (W.busy ? ' disabled' : '') + '></label>' + (W.err ? '<div class="gerr" role="alert">' + esc(W.err) + '</div>' : '') +
      '<div class="gdbtn">' + (W.busy ? '<span class="gstat run" role="status">Unlocking…</span>' : '<button type="button" class="gsave" id="unGo">Unlock</button><button type="button" class="gback" id="unNo">Keep it locked</button>') + '</div></div></div>';
    document.getElementById('unWhy').focus();
    if (W.busy) return;
    document.getElementById('unNo').onclick = function () { W = null; draw(); };
    document.getElementById('unGo').onclick = go;
  }
  function go() {
    var w = W; w.why = document.getElementById('unWhy').value.trim();
    if (w.why.length < 3) { w.err = 'Write a short reason first.'; draw(); return; }
    w.busy = true; w.err = ''; draw();
    window.FxApi.unlock(w.area, w.why).then(function (r) {
      w.busy = false;
      if (!r || !r.ok) { w.err = (r && r.error) || 'It could not be unlocked. Try again.'; if (W === w) draw(); return; }
      if (W === w) { W = null; draw(); }
      if (window.FxApp && FxApp.unlocked && (r.already ? w.area !== 'location' : (r.opened || []).some(function (x) { return /^budget/.test(x); }))) FxApp.unlocked();      // Home > Today follows at once (Change 684)
      if (FxApi.pre.forget) { FxApi.pre.forget('budget'); FxApi.pre.forget('globals'); }
      w.done(r);
    });
  }
  window.FxUnlock = { bar: bar, open: function (area, k, done) { W = { area: area, k: k || { budget: true }, done: done || function () {}, why: '' }; draw(); }, close: function () { W = null; draw(); }, busy: function () { return !!(W && W.busy); }, _text: text };
})();
