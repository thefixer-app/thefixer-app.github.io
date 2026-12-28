// The Fixer - budget approval (Change 650): the status line on top of the Budget, the review page, the history. Used by budget.js; Home takes its words from here too.
// The page only shows and asks. Who may do what, and whether the numbers are still the same, is decided by the back end.
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function when(t, clock) {                            // "2026-12-22" or a full time -> Dec 22, 2026
    var d = /^\d{4}-\d{2}-\d{2}$/.test(t || '') ? new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)) : new Date(t); if (!t || isNaN(d)) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + (clock && t.length > 10 ? ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');
  }
  function lastOne(l) { return 'Version ' + l.version + ' was approved' + (l.on ? ' on ' + when(l.on) : ''); }
  function words(a) {                                  // the status in plain words
    if (!a) return ''; var on = function (x) { return x.on ? ' (' + when(x.on) + ')' : ''; };
    if (a.state === 'approved') return 'Approved' + (a.version ? ', version ' + a.version : '') + on(a);
    if (a.state === 'waiting') return 'Waiting for approval since ' + when(a.at);
    if (a.state === 'sentback') return 'Sent back' + (a.byName ? ' by ' + a.byName : '') + (a.note ? ': “' + a.note + '”' : '');
    return 'Draft' + (a.last ? '. ' + lastOne(a.last) : '');
  }

  // Home > Today (Change 684): the budget as one thing to do. group: you, studio (wait for it), lp (with the line producer) or done. studio = the person is the Studio. Plain text: whoever shows it escapes it.
  function todo(a, studio) {
    a = a || { state: 'draft' }; var by = a.byName || '', at = when(a.at, true);
    if (a.state === 'approved') return { group: 'done', head: 'Budget: approved', text: [a.version ? 'Version ' + a.version : '', when(a.on)].filter(Boolean).join(', ') + (a.version || a.on ? '.' : ''), btn: 'See the budget' };
    if (a.state === 'waiting') return { group: studio ? 'you' : 'studio', head: 'Budget: waiting for approval', text: 'Sent' + (at ? ' ' + at : '') + (by ? ' by ' + by : '') + '.' + (studio ? '' : ' Nothing to do. You can take it back to change it.'), btn: 'See the budget' };
    if (a.state === 'sentback') return { group: studio ? 'lp' : 'you', head: 'Budget: sent back', text: [by ? 'By ' + by : '', at].filter(Boolean).join(', ') + (by || at ? '.' : ''), note: a.note || '', btn: studio ? 'See the budget' : 'Fix the budget' };
    if (a.last) return { group: studio ? 'lp' : 'you', head: 'Budget: open for changes', text: lastOne(a.last) + '. ' + (studio ? 'The line producer sends it again when it is done.' : 'Send it again when you are done.'), btn: studio ? 'See the budget' : 'Open the budget' };
    return { group: studio ? 'lp' : 'you', head: 'Budget: not sent yet', text: studio ? 'You get it here when the line producer sends it.' : 'The Studio gets it when you send it.', btn: studio ? 'See the budget' : 'Open the budget' };
  }

  // Was the line producer told by e-mail? (Change 689)
  function told(r) { return { sent: ' The line producer got an e-mail.', failed: ' ⚠ The line producer was not e-mailed. Please tell them yourself.', none: ' ⚠ Nobody was e-mailed: this movie has no active line producer.' }[r && r.lpMail] || ''; }
  function make(H) {
    function appr() { var d = H.B().d; return d.appr || { state: d.locked ? 'approved' : 'draft', version: 0, send: false, decide: false }; }
    function rv() { return H.B().rv || (H.B().rv = {}); }
    function btn(a, t, main) { return '<button type="button" class="' + (main ? 'gsave' : 'gback') + '" data-ap="' + a + '">' + t + '</button>'; }

    // ---- the line on top: the status and the one next thing to do ----
    function strip() {
      var B = H.B(), a = appr(), w = esc(words(a)), msg = B.apSent && a.state === 'waiting' ? '<div class="apsent" role="status"><strong>✓ Sent to the Studio</strong><span>' + esc(when(B.apSent, true)) + '. The Studio will look at it. You can take it back until it is approved.</span></div>' : B.apMsg ? '<div class="' + (B.apWarn ? 'gnote2' : 'gok') + '" role="status">' + esc(B.apMsg) + '</div>' : '', busy = B.apBusy, err = B.apErr ? '<div class="gerr" role="alert">' + esc(B.apErr) + '</div>' : '';
      if (B.tab === 'review') return '';
      if (B.d.locked) return msg + window.FxUnlock.bar(B.d, 'budget', words(a));
      var next = busy ? '<span class="gstat run" role="status">' + esc(busy) + '</span>' : a.state === 'waiting' ? (a.decide ? btn('review', 'Review it', 1) : a.send ? btn('take', 'Take it back') : '') : a.send ? btn('review', 'Review and send', 1) : '';
      return msg + err + '<div class="apline ap-' + a.state + '"><span>' + (a.state === 'waiting' ? '⏳ ' : a.state === 'sentback' ? '↩ ' : '') + w + '</span>' + next + '</div>';
    }

    // ---- "Check these": warnings only ----
    function checks() {
      var B = H.B(), d = B.d, o = [], M = window.FxBudgetMath, empty = [], hand = [], twice = [], lp = d.role !== 'Studio', R = rv().d || {};
      Object.keys(B.groups).forEach(function (k) {
        var g = B.groups[k], tier = H.tierOf(g);
        g.lines.forEach(function (w) {
          var tw = !w.hid && H.twice(w); if (tw) twice.push({ t: g.t, r: w.r, g: g, c: w.c, d: String(w.d || g.name || '').trim() + (w.p ? ' · ' + w.p : ''), x: tw.all + ' ' + tw.u + ' counted · ' + H.num('G:' + g.t + ':' + w.r) });      // everybody sees these, lines set by the Studio too
          if (!/^[ALNC]$/.test(w.k || '') || !/^\d{4}(-\d{2})?$/.test(w.c) || w.hid || (lp && w.s === 'OV')) return;
          var n = M.amount(w) || 0, r = M.rate(w) || 0, it = { t: g.t, r: w.r, g: g, c: w.c, d: String(w.d || g.name || '').trim() + (w.p ? ' · ' + w.p : '') }, lab = typeof w.a === 'string' && H.part(w.a);
          // Change 676: only a line somebody worked on. A line nobody touched holds 1 or a Globals choice, and X 1.
          if (!r && (w.ad || (!lab && n && n !== 1) || (w.x !== undefined && +w.x !== 1))) empty.push(Object.assign({}, it, { x: 'no rate' })); else if (r && !n) empty.push(Object.assign({}, it, { x: 'no amount' }));
          if (!r) return;
          var sd = H.dayFor(w), sr = H.rateFor(w, tier);
          if (sd && !lab && w.a !== undefined && !H.same(w.a, H.part(sd).v)) hand.push(Object.assign({}, it, { x: 'days ' + w.a + ', Globals ' + H.part(sd).v }));
          if (sr && !(typeof w.f === 'string' && H.part(w.f)) && !H.same(w.f, M.value(H.part(sr).v))) hand.push(Object.assign({}, it, { x: 'rate ' + H.money(+w.f) + ', Globals ' + H.part(sr).v }));
        });
      });
      var add = function (t, L, go, show) { o.push({ t: t, L: L || [], go: go, show: show }); };
      if (twice.length) add(twice.length + (twice.length === 1 ? ' line may count its days or weeks' : ' lines may count their days or weeks') + ' twice. X is how many people or items.', twice, null, true);
      if ((R.errs || []).length) add('The sheet shows an error at ' + R.errs.join(', ') + '. It counts as $0.');
      if (R.mode) add('The show file shows only part of the lines (Scope view). The total is not complete.');
      if (Math.abs(+H.total() || 0) < 0.005) add('The budget total is $0.');
      if (String(d.cont.s) === '') add('Contingency is not set.');
      // what Globals still needs: the back end's one rule (fxGlobalsNeed_ in Steps.js), the same that ticks the step on Start here (Change 686)
      var q = window.FxApi.pre.get('globals'), gl = q && q.v; if (!gl || !gl.need) add('The location, the company and the unions are not checked yet.', null, 'Globals');
      else gl.need.forEach(function (k) { add({ location: 'The location is not set.', company: 'Your company is not filled in.', union: 'No union is ticked.' }[k] || 'Something is missing in Globals.', null, 'Globals'); });
      if (empty.length) add(empty.length + (empty.length === 1 ? ' line was' : ' lines were') + ' started and not finished. ' + (empty.length === 1 ? 'It counts' : 'They count') + ' $0.', empty);
      if (hand.length) add(hand.length + (hand.length === 1 ? ' typed number differs' : ' typed numbers differ') + ' from Globals.', hand);
      return o;
    }
    function checksHtml() {
      var L = checks(), B = H.B(); if (!L.length) return '<div class="gok">✓ Nothing to check.</div>';
      return '<ul class="apchk">' + L.map(function (x, i) {
        if (!x.L.length) return '<li>' + esc(x.t) + (x.go ? ' <button type="button" class="glink" data-apgo="' + x.go + '">Open ' + x.go + '</button>' : '') + '</li>';
        var o = (B.rv.open || {})[i], op = o === undefined ? !!x.show : o;
        return '<li><button type="button" class="glink" data-apopen="' + i + '" aria-expanded="' + op + '">' + (op ? '▾' : '▸') + ' ' + esc(x.t) + '</button>' + (op ? '<div class="aplist">' + x.L.slice(0, 600).map(function (it) { return '<button type="button" data-apline="' + it.g.id + '|' + it.t + '|' + it.r + '"><b>' + esc(it.c) + '</b> ' + esc(it.d) + (it.x ? ' <em>' + esc(it.x) + '</em>' : '') + '</button>'; }).join('') + '</div>' : '') + '</li>';
      }).join('') + '</ul>';
    }

    // ---- what changed since the last approved version ----
    function changesHtml() {
      var R = rv().d; if (!R || !R.changes) return '';
      var b = R.before || {}, t = R.top, m = H.money2, row = function (c, d, o, n, cls) { var x = Math.round((n - o) * 100) / 100; return '<div class="aprow ' + (cls || '') + '"><span>' + esc(c) + '</span><span>' + esc(d) + '</span><span class="bn">' + m(o) + '</span><span class="bn">' + m(n) + '</span><span class="bn">' + (x > 0 ? '+' : '') + m(x) + '</span></div>'; };
      var L = R.changes.map(function (c) { return row(c.c, c.d + (c.x === 'new' ? ' (new line)' : c.x === 'gone' ? ' (line taken out)' : ''), c.o, c.n); }), end = [], o = [];
      if (b.total !== undefined) { if (Math.abs((+t.cont || 0) - b.cont) >= 0.005) L.push(row('7000', 'Contingency', b.cont, +t.cont || 0)); end.push(row('', 'BUDGET TOTAL', b.total, t.total, 'big')); if (Math.abs(b.less - t.less) >= 0.005) end.push(row('', 'Anticipated incentives', b.less, t.less)); }
      if (b.grand !== undefined) end.push(row('', 'NET AFTER INCENTIVES', b.grand, t.grand, 'big'));
      if (b.loc !== undefined && b.loc !== R.g.loc) o.push('Location: ' + (b.loc || 'not set') + ' → ' + (R.g.loc || 'not set'));
      (b.days || []).forEach(function (x, i) { var y = R.g.days[i]; if (y && x !== y) o.push(x + ' → ' + y); });
      return '<h2>Changed since version ' + b.v + '</h2>' + (L.length || o.length ? '<div class="aptab"><div class="aprow aphead"><span>CODE</span><span>LINE</span><span class="bn">VERSION ' + b.v + '</span><span class="bn">NOW</span><span class="bn">DIFFERENCE</span></div>' + L.join('') + end.join('') + '</div>' + (o.length ? '<ul class="apchk">' + o.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') : '<div class="gok">No line changed.</div>');
    }
    function historyHtml() {
      var h = H.B().hist; if (!h) return '<h2>History</h2><p class="gp">Loading…</p>'; if (h.error) return '<h2>History</h2><p class="gp">' + esc(h.error) + '</p>';
      return '<h2>History</h2>' + (h.list.length ? '<ul class="aphist">' + h.list.map(function (x) { return '<li><b>' + esc(x.w) + (x.v ? ' · version ' + x.v : '') + '</b> ' + esc(x.n) + ' · ' + esc(when(x.t, true)) + (x.note ? '<br><span>“' + esc(x.note) + '”</span>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="gp">Nothing yet.</p>');
    }
    function loadHist() { var mine = H.B(); return window.FxApi.budgetHistory().then(function (r) { if (H.B() !== mine) return; mine.hist = r && r.ok ? r : { error: (r && r.error) || 'The history could not be loaded.', list: [] }; if (mine.tab === 'review' || mine.tab === 'info') H.paint(); }); }

    // ---- the review page: the same for the line producer and the Studio ----
    function view() {
      var B = H.B(), a = appr(), v = rv(), g = B.d.g, q = window.FxApi.pre.get('globals'), gl = q && q.v, un = [], ready = v.d && !v.busy, n = function (id) { return '<span data-n="' + id + '">' + esc(H.num(id)) + '</span>'; };
      if (gl) (gl.unions.local || []).concat(gl.unions.us || []).forEach(function (u) { if (u.on) un.push(u.name); });
      var ver = (a.last ? a.last.version : 0) + 1, deciding = a.state === 'waiting' && a.decide, sending = !deciding && a.send && (a.state === 'draft' || a.state === 'sentback');
      var act = '', NOTSENT = '<div class="gnote2 apnot">Not sent yet. The Studio gets it when you press Send for approval.</div>', first = !sending ? '' : v.busy || (!v.d && !v.fail) ? '<div class="gnote2 apnot aptopsend"><strong>Not sent yet</strong><span class="gstat run">' + esc(v.busy || 'Getting the latest numbers…') + '</span></div>' : v.fail ? '<div class="gnote2 apnot aptopsend"><strong>Not sent yet</strong></div>' : '<div class="gnote2 apnot aptopsend"><strong>Not sent yet</strong>' + btn('send', 'Send for approval', 1) + '</div>';
      if (v.busy) act = '<div class="apwait" role="status"><div class="spin sm"></div><span>' + esc(v.busy) + '</span></div>';
      else if (!v.d && !v.fail) act = '<div class="apwait" role="status"><div class="spin sm"></div><span>Getting the latest numbers from the show file…</span></div>';
      else if (v.fail) act = '<div class="gerr" role="alert">' + esc(v.fail) + '</div><div class="gbar">' + btn('reload', 'Try again', 1) + FxReport.link(v.fail) + '</div>';
      else if (deciding) act = v.back ? '<label class="gf">What should change? The line producer reads this.<textarea id="apNote" maxlength="500" rows="3">' + esc(v.note || '') + '</textarea></label><div class="gbar">' + btn('cancelback', 'Cancel') + btn('sendback', 'Send it back', 1) + '</div>' : '<div class="gbar">' + btn('back', 'Send back') + btn('approve', 'Approve version ' + ver, 1) + '</div>';
      else if (sending) act = NOTSENT + '<label class="gf">Note to the Studio (you can leave it empty)<textarea id="apNote" maxlength="500" rows="2">' + esc(v.note || '') + '</textarea></label><div class="gbar">' + btn('send', 'Send for approval', 1) + '</div>';
      else if (a.state === 'waiting' && a.send) act = '<div class="gbar">' + btn('take', 'Take it back') + '</div>';
      var rec = function (l, id, id2, cls) { return '<div class="aprec ' + (cls || '') + '"><span>' + esc(l) + '</span><strong class="bn">' + n(id) + '</strong><span class="bn aploc">' + n(id2) + '</span></div>'; };
      return '<div class="gcard aprev"><div class="aptop"><button type="button" class="gback" data-ap="close">← Back to the budget</button>' + btn('print', '🖨 Print or save as PDF') + '</div><h2>' + (deciding ? 'Approve this budget?' : sending ? 'Review before you send' : 'Budget review') + '</h2><p class="gp">' + esc(words(a)) + (deciding && a.byName ? '. Sent by ' + esc(a.byName) : '') + '</p>' +
        (a.state === 'waiting' && a.note ? '<div class="gnote2">Note: “' + esc(a.note) + '”</div>' : '') + (v.d && v.d.moved ? '<div class="gnote2">The numbers changed after it was sent.</div>' : '') + (v.err ? '<div class="gerr" role="alert" id="apErr">' + esc(v.err) + '</div>' : '') + first +
        '<div class="apsum">' + H.SECS.map(function (s, i) { return rec(s, 's:' + i, 'sl:' + i); }).join('') + rec('Contingency', 'K:cont', 'KL:cont') + (H.num('ct:') ? '<div class="aprec apct"><span data-n="ct:">' + esc(H.num('ct:')) + '</span></div>' : '') + rec('BUDGET TOTAL', 'T:total', 'TL:total', 'big') + rec('Less anticipated incentives', 'T:less', 'TL:less') + rec('NET AFTER INCENTIVES', 'T:grand', 'TL:grand', 'big') + '</div>' +
        '<div class="gg">' + H.box('Days', g.days.filter(function (l) { return /day/i.test(H.part(l).n); }).map(function (l) { return H.part(l).n.replace(/^Pro\b/, 'Production').replace(/ Day$/, '') + ' ' + H.part(l).v; }).join(' · ')) + H.box('Location', g.loc) + H.box('Unions', gl ? un.join(' · ') : 'Loading…') + '</div>' +
        '<h2>Check these</h2>' + (ready || v.busy ? checksHtml() : '<p class="gp">Checking…</p>') + changesHtml() + '<div class="apact">' + act + '</div>' + historyHtml() + '</div>';
    }
    // the last step of General Info
    function step() { var a = appr(); return '<p class="gp">' + esc(words(a)) + '</p><div class="gbar apleft">' + btn('review', a.state === 'waiting' && a.decide ? 'Review it' : a.send && (a.state === 'draft' || a.state === 'sentback') ? 'Review and send' : 'See the review page', 1) + btn('print', '🖨 Print or save as PDF') + '</div>' + historyHtml(); }

    // ---- doing it ----
    function keep() { var e = document.getElementById('apNote'); if (e) rv().note = e.value; }
    function setAppr(a) { var B = H.B(); [B.srv, B.d].forEach(function (d) { if (!d) return; d.appr = a; if (a.state === 'waiting' && d.role !== 'Studio') d.canEdit = false; if (a.state === 'approved') { d.locked = true; d.canEdit = false; } }); window.FxApi.pre.forget('globals'); window.FxApi.pre.put('budget', B.srv); if (window.FxApp && window.FxApp.budget) window.FxApp.budget(a); }
    function open() {
      var B = H.B(); if (H.dirty() || H.busy()) { B.err = 'Save your changes first. Then open the review.'; H.bar(); return; }
      B.apMsg = B.apErr = B.apSent = ''; B.apWarn = false; B.tab = 'review'; B.rv = {}; H.paint(); window.scrollTo(0, 0); load();
    }
    function took(r) { var v = rv(); v.d = r; H.take(r); window.FxApi.pre.put('budget', r); }
    function load() {
      var mine = H.B(), v = mine.rv; v.fail = ''; if (!mine.hist) loadHist();
      var g = window.FxApi.pre.warm('globals', function () { return window.FxApi.globalsGet(); }); if (g && g.then) g.then(function () { if (H.B() === mine && mine.rv === v && mine.tab === 'review' && !v.busy) { keep(); H.paint(); } });
      return window.FxApi.budgetReview().then(function (r) { if (H.B() !== mine || mine.rv !== v) return; if (!r || !r.ok) v.fail = (r && r.error) || 'The numbers could not be loaded.'; else { keep(); took(r); } if (mine.tab === 'review') H.paint(); });
    }
    // Refresh on the review page (Change 682): the same page with new numbers; a note being written stays
    function renew() {
      var mine = H.B(), v = mine.rv;
      return window.FxApi.budgetReview().then(function (r) { if (!r || !r.ok) return r; return { ok: true, apply: function () { if (H.B() !== mine || mine.rv !== v || !v || v.busy) return; keep(); v.fail = v.err = ''; took(r); mine.hist = null; H.paint(); loadHist(); } }; });
    }
    // leaving the review page while the budget can still be sent, or is being sent: never silently (Change 675)
    function unsent() { var B = H.B(), a = appr(), v = rv(); return a.send && (a.state === 'draft' || a.state === 'sentback') && (!v.busy || v.sending); }
    function leaving() { var B = H.B(); if (unsent()) { B.apMsg = 'Not sent. The Studio has not received this budget. Press Review and send when you are ready.'; B.apWarn = true; } }
    function leaveBox() {
      var busy = rv().busy; return '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="The budget is not sent yet">' + (busy ? '<strong>The budget is being sent</strong><p>Wait until it says that it was sent. This takes a few seconds.</p><div class="gdbtn"><button id="lvStay" class="gsave">Wait for it</button></div>'
        : '<strong>The budget is not sent yet</strong><p>The Studio has not received it. To send it, stay here and press Send for approval.</p><div class="gdbtn"><button id="lvStay" class="gsave">Stay here</button><button id="lvGo" class="gback">Leave without sending</button></div>') + '</div></div>';
    }
    function failed(why) { window.FxApi.reportProblem({ kind: 'send', message: 'A budget was not sent for approval', detail: String(why || '').slice(0, 200) }); }     // the back end notes its own refusals too; this one also covers no answer at all
    function done(a, msg) { var B = H.B(); setAppr(a); B.rv = null; B.tab = 'sheet'; B.leave = ''; B.leaveSend = false; B.apWarn = false; B.apSent = a.state === 'waiting' ? a.at || new Date().toISOString() : ''; B.apMsg = msg; B.hist = null; H.paint(); window.scrollTo(0, 0); loadHist(); H.refresh(); }
    function answer(mine, v, r, msg, want) {
      if (H.B() !== mine) { window.FxApi.pre.forget('budget'); window.FxApi.pre.forget('globals'); if (r && r.ok && window.FxApp && window.FxApp.budget) window.FxApp.budget(r.appr); return; }
      if (r && r.ok) return done(r.appr, typeof msg === 'function' ? msg(r) : msg);
      if (r && r._net) return lost(mine, v, msg, want, 0);
      if (want === 'waiting') failed(r && r.error); v.sending = false; mine.leave = ''; mine.leaveSend = false;
      v.busy = ''; v.err = (want === 'waiting' ? 'Not sent. ' : '') + ((r && r.error) || 'That did not work. Try again.'); mine.hist = null; loadHist();
      if (r && r.tabs) took(r); else if (r && r.appr) { setAppr(r.appr); H.refresh(); } H.paint(); var e = document.getElementById('apErr'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' });
    }
    function lost(mine, v, msg, want, n) {             // no answer came back: look at what really happened instead of guessing
      v.busy = 'No answer came back. Looking at what happened…'; H.paint();
      setTimeout(function () {
        if (H.B() !== mine) return;
        window.FxApi.budgetReview().then(function (r) {
          if (H.B() !== mine) return;
          if (r && r.ok && r.appr.state === want) return done(r.appr, typeof msg === 'function' ? msg({ version: r.appr.version, lpMail: r.lpMail }) : msg);
          if (n < (want === 'approved' ? 7 : 1)) return lost(mine, v, msg, want, n + 1);
          if (want === 'waiting') failed('No answer came back. ' + (r && r.ok ? 'Looked again: still ' + r.appr.state : (r && r.error) || '')); v.sending = false; mine.leave = ''; mine.leaveSend = false;
          v.busy = ''; if (r && r.ok) { took(r); v.err = want === 'waiting' ? 'Not sent. It did not go through. Try again.' : 'It did not go through. Try again.'; } else v.err = (r && r.error) || 'The Fixer does not answer. Check your internet, then look here again.'; H.paint();
        });
      }, n ? 20000 : 4000);
    }
    function go(text, fn, msg, want) { var mine = H.B(), v = rv(); if (v.busy) return; keep(); v.busy = text; v.err = ''; H.paint(); if (want === 'waiting') window.scrollTo(0, 0); fn(v).then(function (r) { answer(mine, v, r, msg, want); }); }
    function click(k) {
      var B = H.B(), v = rv(), A = window.FxApi;
      if (k === 'review') return open();
      if (k === 'close') { if (v.busy) return; leaving(); B.tab = 'sheet'; B.rv = null; H.paint(); return; }
      if (k === 'reload') { v.d = null; v.fail = ''; H.paint(); load(); return; }
      if (k === 'print') { window.FxPrint.open(H); return; }
      if (k === 'back') { v.back = true; v.err = ''; H.paint(); document.getElementById('apNote').focus(); return; }
      if (k === 'cancelback') { keep(); v.back = false; H.paint(); return; }
      if (k === 'send') { if (!v.d || v.busy) return; v.sending = true; } if (k === 'send') return go('Sending…', function () { return A.sendBudget(v.d.sig, v.note || ''); }, '', 'waiting');
      if (k === 'approve') return go('Approving: locking the budget and building the actuals. This takes about two minutes. It carries on if you leave this page.', function () { return A.approveBudget(v.d.sig, v.d.appr.at); }, function (r) { return '✓ Approved as version ' + r.version + '.' + told(r); }, 'approved');
      if (k === 'sendback') { keep(); if ((v.note || '').trim().length < 3) { v.err = 'Write a note first, so the line producer knows what to change.'; H.paint(); return; } return go('Sending it back…', function () { return A.returnBudget(v.d.appr.at, v.note); }, function (r) { return '✓ Sent back. The line producer sees your note.' + told(r); }, 'sentback'); }
      if (k === 'take') {
        if (B.tab === 'review') return go('Taking it back…', function () { return A.takeBackBudget(); }, '✓ Taken back. It is a draft again.', 'draft');
        if (B.apBusy) return; var mine = B; B.apBusy = 'Taking it back…'; B.apMsg = B.apErr = B.apSent = ''; H.paint();
        A.takeBackBudget().then(function (r) { mine.apBusy = ''; if (H.B() !== mine) { A.pre.forget('budget'); A.pre.forget('globals'); if (r && r.ok && window.FxApp && window.FxApp.budget) window.FxApp.budget(r.appr); return; } if (r && r.ok) { setAppr(r.appr); mine.apMsg = '✓ Taken back. You can change it again.'; mine.hist = null; if (mine.d) mine.d.canEdit = mine.srv.canEdit = !mine.d.viewOnly; } else { mine.apErr = (r && r.error) || 'That did not work. Try again.'; if (r && r.appr) setAppr(r.appr); } H.paint(); loadHist(); H.refresh(); });
      }
    }
    function onClick(el) {                             // true = it was ours
      var a = function (x) { return el.getAttribute(x); }, B = H.B(), q;
      if (a('data-ap')) { click(a('data-ap')); return true; }
      if (a('data-apopen') !== null) { keep(); var o = rv().open || (rv().open = {}); o[a('data-apopen')] = a('aria-expanded') !== 'true'; H.paint(); return true; }
      if (a('data-apgo')) { if (window.FxApp) window.FxApp.leave(a('data-apgo')); return true; }
      if ((q = a('data-apline'))) { q = q.split('|'); var g = B.groups[q[0]]; B.open['s' + g.t] = B.open['c' + g.cat] = B.open['g' + g.id] = true; leaving(); B.tab = 'sheet'; B.rv = null; H.paint(); var e = document.querySelector('[data-row="' + q[1] + '|' + q[2] + '"]'); if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('apmark'); } return true; }
      return false;
    }
    return { renew: renew, strip: strip, view: view, step: step, onClick: onClick, open: open, loadHist: loadHist, checks: checks, appr: appr, unsent: unsent, leaving: leaving, leaveBox: leaveBox };
  }
  window.FxApprove = { make: make, words: words, when: when, todo: todo };
})();
