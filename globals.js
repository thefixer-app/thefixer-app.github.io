// The Fixer - Globals screen (7 steps). Real data only: an empty value shows "Not set yet". Sensitive boxes (EIN, routing, account) go one way only.
(function () {
  'use strict';
  var STEPS = ['Overview', 'Your company', 'Production', 'Days', 'Rates', 'Unions', 'Review & save'];
  var NS = 'Not set yet';
  var G = null;                       // state while the screen is open

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function show(v) { return v === '' || v == null ? NS : v; }
  function num(s) { var t = String(s == null ? '' : s).replace(/[$,\s]/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; }
  function one(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  // ---- values: vals = what the boxes hold, base = what the sheet held when loaded ----
  function fromServer(d) {
    var v = {}, c = d.company || {}, k;
    ['llcName', 'llcAddress', 'llcState', 'llcPhone', 'llcEmail', 'llcManager', 'bankName', 'bankBranch'].forEach(function (x) { v[x] = c[x] == null ? '' : c[x]; });
    ['ein', 'routing', 'account'].forEach(function (x) { v[x] = ''; });             // never loaded: empty means "no change"
    v.prepDay = d.days.prepDay; v.wrapDay = d.days.wrapDay; v.weekLen = d.days.weekLen;
    d.crew.concat(d.cast).forEach(function (r) { ['prep', 'shoot', 'wrap', 'post', 'weekly'].forEach(function (col) { if (r[col] !== undefined) v['rate:' + r.key + ':' + col] = r[col]; }); });
    d.unions.local.concat(d.unions.us).forEach(function (u) { v['union:' + u.name] = !!u.on; });
    var m = { 'office.addr': 'officeAddr', 'office.phone': 'officePhone', 'office.email': 'officeEmail', 'pay.name': 'payName', 'pay.contact': 'payContact', 'pay.phone': 'payPhone', 'pay.email': 'payEmail', 'acct.name': 'acctName', 'acct.contact': 'acctContact', 'acct.phone': 'acctPhone', 'acct.email': 'acctEmail' };
    for (k in m) v[k] = d.data[m[k]] || '';
    return v;
  }
  function changes() {
    var out = {}, k;
    for (k in G.vals) {
      if (k === 'ein' || k === 'routing' || k === 'account') { if (G.vals[k] !== '') out[k] = G.vals[k]; continue; }
      if (G.vals[k] !== G.base[k]) out[k] = G.vals[k];
    }
    return out;
  }
  function dirty() { return !!G && G.d.canEdit && Object.keys(changes()).length > 0; }

  // ---- html pieces ----
  function box(label, value) { return '<div class="gbox"><div class="gl">' + esc(label) + '</div>' + esc(show(value)) + '</div>'; }
  function field(key, label, opts) {
    opts = opts || {};
    if (!G.d.canEdit) return box(label, G.vals[key]);
    return '<label class="gf">' + esc(label) + '<input data-k="' + esc(key) + '" value="' + esc(G.vals[key]) + '" placeholder="' + (opts.ph || NS) + '"' + (opts.type ? ' type="' + opts.type + '"' : '') + ' autocomplete="off"' + (opts.sens ? ' inputmode="numeric" spellcheck="false"' : '') + '>' + (opts.after || '') + '</label>';
  }
  function sensField(key, label) {
    var s = (G.d.sens || {})[key] || { state: 'missing', last4: '' };
    var note = s.state === 'on file' ? 'On file' + (s.last4 ? ' · ending ' + s.last4 : '') + '. Leave empty to keep it.' : 'Missing. Type it once; it is never shown again.';
    return '<label class="gf">' + esc(label) + '<input data-k="' + key + '" type="password" value="" placeholder="' + (s.state === 'on file' ? 'On file' : 'Missing') + '" autocomplete="off" inputmode="numeric" spellcheck="false"><span class="gnote">' + esc(note) + '</span></label>';
  }
  function head(t) { return '<p class="gh">' + t + '</p>'; }
  function rateRow(r, cols) {
    return '<div class="rrow"><strong>' + esc(r.label) + '</strong>' + cols.map(function (c) {
      var k = 'rate:' + r.key + ':' + c[0];
      if ((r.dash || []).indexOf(c[0]) >= 0) return '<label class="rc"><span class="rcap">' + c[1] + '</span><span class="rv dash" aria-label="Not used for ' + esc(r.label) + '">—</span></label>';
      var inp = G.d.canEdit ? '<input data-k="' + k + '" value="' + esc(G.vals[k]) + '" placeholder="$" aria-label="' + esc(r.label + ' ' + c[1]) + '" inputmode="decimal" autocomplete="off">' : '<span class="rv">' + esc(show(G.vals[k])) + '</span>';
      return '<label class="rc"><span class="rcap">' + c[1] + '</span>' + inp + '</label>';
    }).join('') + '</div>';
  }
  function rateHead(cols) { return '<div class="rrow rhead"><span></span>' + cols.map(function (c) { return '<span>' + c[1] + '</span>'; }).join('') + '</div>'; }

  var CREW_COLS = [['prep', 'PREP DAY'], ['shoot', 'SHOOT DAY'], ['wrap', 'WRAP DAY'], ['weekly', 'WEEKLY']];
  var CAST_COLS = [['prep', 'PREP DAY'], ['shoot', 'SHOOT DAY'], ['post', 'POST DAY'], ['weekly', 'WEEKLY']];

  function weeks(days) { var w = num(G.vals.weekLen); var n = num(days); return w && n !== null ? one(n / w) : NS; }

  function stepHtml() {
    var d = G.d, o = d.overview, i = G.step;
    if (i === 0) {
      return '<h2>Overview</h2><p class="gp">All show and location details are set by the Executive Producer.</p><div class="gg">' +
        box('Movie title', o.title) + box('Type of film (from the Production Schedule)', o.typeOfFilm) + box('Production dates', (o.start && o.end) ? o.start + ' to ' + o.end : '') + box('Production days', o.days) +
        box('Location', o.location) + box('Currency', o.currency) + box('Exchange rate', o.rate) + box('Base incentive', o.baseIncentive) + box('Contracts', o.contracts) + box('Contingency', o.contingency) + '</div>' +
        head('APPROVERS ON THIS SHOW') + (d.approvers.length ? '<div class="gtab"><div class="gtr gth"><span>NAME</span><span>ROLE</span><span>CONTACT</span></div>' + d.approvers.map(function (a) { return '<div class="gtr"><span>' + esc(a.name) + '</span><span>' + esc(a.role) + '</span><span>' + esc(a.contact) + '</span></div>'; }).join('') + '</div>' : '<p class="gp">' + NS + '</p>');
    }
    if (i === 1) {
      var pick = d.canEdit ? '<div class="llcpick"><div id="llcList"></div><button class="glink" type="button" id="newLlc">' + (G.newLlc ? '✓ New LLC: fill in the fields below. It is saved in this show\'s file.' : 'Not in the list? Create a new LLC') + '</button></div>' : '';
      return '<h2>Your company</h2>' + field('llcName', 'LLC name', { after: pick, ph: 'Type 3 letters to find an LLC' }) +
        '<div class="gg">' + field('llcAddress', 'Address') + field('llcState', 'State') + '</div>' +
        '<div class="gdiv"></div>' + head('LINE PRODUCER') +
        '<div class="gg">' + box('Line producer name · set by the Studio', G.vals.llcManager) + box('Line producer email · set by the Studio', G.vals.llcEmail) + field('llcPhone', 'Line producer phone') + '</div>' +
        (d.canEdit ? '<div class="gdiv"></div>' + head('LLC BANK INFORMATION') + '<div class="gg">' + field('bankName', 'Bank name') + field('bankBranch', 'Branch address') + sensField('routing', 'Routing number') + sensField('account', 'Account number') + sensField('ein', 'EIN') + '</div>' : '<p class="gp">Bank details are shown to the LP and the Studio only.</p>');
    }
    if (i === 2) {
      var dd = d.data;
      return '<h2>Production</h2>' + head('PRODUCTION OFFICE') + '<div class="gg">' + field('office.addr', 'Address') + field('office.phone', 'Phone') + field('office.email', 'Email') + '</div>' +
        '<div class="gdiv"></div>' + head('PAYROLL COMPANY') + '<div class="gg">' + field('pay.name', 'Company') + field('pay.contact', 'Contact') + field('pay.phone', 'Phone') + field('pay.email', 'Email') + '</div>' +
        '<div class="gdiv"></div>' + head('INCENTIVE ACCOUNTANT') + '<div class="gg">' + field('acct.name', 'Firm') + field('acct.contact', 'Contact') + field('acct.phone', 'Phone') + field('acct.email', 'Email') + '</div>' +
        '<div class="gdiv"></div>' + head('WIRES COME FROM · SET BY THE STUDIO 🔒') + '<div class="gg">' + box('Bank', d.wires.bank) + box('Account', d.wires.account) + '</div><p class="gp small">Read only. The Studio sets this.</p>';
    }
    if (i === 3) {
      var wl = G.vals.weekLen, sel = d.canEdit ? '<select data-k="weekLen">' + (G.base.weekLen ? '' : '<option value=""' + (wl ? '' : ' selected') + '>' + NS + '</option>') + '<option value="5"' + (wl === '5' ? ' selected' : '') + '>5-day week</option><option value="6"' + (wl === '6' ? ' selected' : '') + '>6-day week</option></select>' : '<span class="rv">' + esc(wl ? wl + '-day week' : NS) + '</span>';
      var dayIn = function (k) { return d.canEdit ? '<input data-k="' + k + '" value="' + esc(G.vals[k]) + '" placeholder="Days" inputmode="decimal" autocomplete="off">' : '<span class="rv">' + esc(show(G.vals[k])) + '</span>'; };
      return '<h2>Days</h2><div class="gsub"><div class="gg"><div class="gbox big"><div class="gl">Total production days</div>' + esc(show(d.days.total)) + '<div class="gnote">From the Schedule. To change it, contact the studio.</div></div>' +
        '<label class="gf">Production week' + sel + '</label></div>' +
        '<p class="gp">Paid days for the budget (how many days crew are paid for prep and wrap). Weeks work out by themselves.</p>' +
        '<div class="drow dhead"><span></span><span>DAYS</span><span>WEEKS</span></div>' +
        '<div class="drow"><strong>Prep</strong>' + dayIn('prepDay') + '<span id="wkPrep" class="rv">' + esc(weeks(G.vals.prepDay)) + '</span></div>' +
        '<div class="drow"><strong>Pro</strong><span class="rv">' + esc(show(d.days.proDay)) + '</span><span id="wkPro" class="rv">' + esc(weeks(d.days.proDay)) + '</span></div>' +
        '<div class="drow"><strong>Wrap</strong>' + dayIn('wrapDay') + '<span id="wkWrap" class="rv">' + esc(weeks(G.vals.wrapDay)) + '</span></div></div>';
    }
    if (i === 4) {
      return '<h2>Rates</h2><div class="gsub">' + head('CREW RATES · starting points, each budget line can differ') + '<div class="gtabw">' + rateHead(CREW_COLS) + d.crew.map(function (r) { return rateRow(r, CREW_COLS); }).join('') + '</div>' +
        head('CAST RATES · prep = makeup, read-throughs, rehearsals · post = ADR, pick-ups') + '<div class="gtabw">' + rateHead(CAST_COLS) + d.cast.map(function (r) { return rateRow(r, CAST_COLS); }).join('') + '</div>' +
        head('FRINGES · ' + esc(show(d.overview.location))) + (d.fringes.length ? '<div class="gtabw narrow">' + d.fringes.map(function (f) { return '<div class="frow"><span>' + esc(f.label) + (f.code ? ' <span class="dim">(' + esc(f.code) + ')</span>' : '') + '</span><strong>' + esc(f.pct) + '</strong></div>'; }).join('') + '</div>' : '<p class="gp">' + NS + '</p>') + '</div>';
    }
    if (i === 5) {
      var u = d.unions, mk = function (arr) { return arr.map(function (x) { var on = G.vals['union:' + x.name]; return '<button type="button" class="ub" data-un="' + esc(x.name) + '"' + (d.canEdit ? '' : ' disabled') + '><span class="ubox' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>' + esc(x.name) + '</button>'; }).join(''); };
      return '<h2>Unions</h2><p class="gp">Tick every union on this show.</p>' + head('LOCAL · ' + esc(show(u.location))) + '<div class="gg ug">' + mk(u.local) + '</div>' + head('US GUILDS · always available, any location') + '<div class="gg ug">' + mk(u.us) + '</div>';
    }
    // review
    var v = G.vals, un = d.unions.local.concat(d.unions.us).filter(function (x) { return v['union:' + x.name]; }).map(function (x) { return x.name; });
    var rr = function (r) { return box(r.label, [r.prep, r.shoot, r.wrap !== undefined ? r.wrap : r.post, r.weekly].map(function (x) { return x === '' || x == null ? '—' : x; }).join(' / ')); };
    return '<h2>Review &amp; save</h2>' + (G.saved ? '<div class="gok">' + esc(G.saved) + '</div>' : '') +
      '<p class="gp">Everything you set, on one page. Click any section above to change it.</p>' +
      head('YOUR COMPANY') + '<div class="gg">' + box('LLC', v.llcName) + box('Line producer', v.llcManager) + box('Line producer email', v.llcEmail) + box('Line producer phone', v.llcPhone) + box('Address', v.llcAddress) + box('State', v.llcState) + '</div>' +
      head('PRODUCTION') + '<div class="gg">' + box('Production office', [v['office.addr'], v['office.phone']].filter(Boolean).join(' · ')) + box('Payroll company', [v['pay.name'], v['pay.contact'], v['pay.phone']].filter(Boolean).join(' · ')) + box('Incentive accountant', [v['acct.name'], v['acct.contact'], v['acct.phone']].filter(Boolean).join(' · ')) + '</div>' +
      head('DAYS &amp; UNIONS') + '<div class="gg">' + box('Week', v.weekLen ? v.weekLen + '-day' : '') + box('Total production days', d.days.total) + box('Prep days', v.prepDay) + box('Wrap days', v.wrapDay) + box('Unions', un.join(' · ')) + '</div>' +
      head('RATES') + '<div class="gg">' + d.crew.map(rr).join('') + d.cast.map(rr).join('') + '</div>';
  }

  function barHtml() {
    var dirt = dirty(), busy = G.saving;
    return '<div class="gbar">' + (dirt ? '<span class="gdirty">● Unsaved changes</span><button class="gsave" id="gsave"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Saving…' : 'Save now') + '</button>' : '<span></span>') +
      '<button class="gback" id="gback"' + (G.step === 0 ? ' disabled' : '') + '>Back</button>' +
      '<button class="gnext' + (nextDim() ? ' dim' : '') + '" id="gnext"' + (busy ? ' disabled' : '') + '>' + (G.step < 6 ? 'Next' : (dirt ? (busy ? 'Saving…' : 'Save Globals') : 'Done')) + '</button></div>';
  }
  function nextDim() { return !!G && G.d.canEdit && G.step === 1 && (G.vals.llcName || '').trim() === ''; }

  function view() {
    if (!G || (!G.d && !G.error)) return '<div class="loadbox" role="status"><div class="spin"></div><div>Loading your Globals…</div></div>';
    if (G.error && !G.d) return '<div class="gerr">' + esc(G.error) + '</div><button class="bigbtn" id="gretry">Try again</button>';
    var pills = STEPS.map(function (s, i) { return '<button class="gpill' + (i === G.step ? ' on' : i < G.step ? ' past' : '') + '" data-gs="' + i + '">' + esc(s) + '</button>'; }).join('');
    return '<div class="gwrap"><div class="gpills">' + pills + '</div><div class="gcard" id="gcard">' +
      (G.d.budgetLocked && G.step === 6 ? '<div class="gnote2">🔒 The budget is locked. New days reach the budget after the studio unlocks it.</div>' : '') +
      (G.error ? '<div class="gerr">' + esc(G.error) + '</div>' : '') + stepHtml() + '<div id="gbarwrap">' + barHtml() + '</div></div>' +
      (G.leave ? leaveHtml() : '') + '</div>';
  }
  function leaveHtml() {
    return '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="Save your Globals first?"><strong>Save your Globals first?</strong><p>You changed Globals but have not saved. The budget\'s starting numbers only update when you save.</p>' +
      '<div class="gdbtn"><button id="lvSave" class="gsave">Save and go</button><button id="lvDrop" class="gback">Don\'t save</button><button id="lvStay" class="gback">Stay here</button></div></div></div>';
  }

  // ---- mount / events ----
  var host = null;
  function paint() { if (host) { host.innerHTML = view(); bind(); } }
  function refreshBar() { var w = document.getElementById('gbarwrap'); if (w) { w.innerHTML = barHtml(); bindBar(); } }
  function bindBar() {
    var on = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    on('gsave', function () { save(); });
    on('gback', function () { if (G.step > 0) go(G.step - 1); });
    on('gnext', function () {
      if (nextDim()) { G.error = 'Add the LLC name first.'; paint(); return; }
      if (G.step < 6) go(G.step + 1); else if (dirty()) save(); else if (window.FxApp) window.FxApp.leave('home');
    });
  }
  function go(n) { G.step = n; G.error = ''; if (n !== 6) G.saved = ''; paint(); window.scrollTo(0, 0); }
  function bind() {
    if (!host) return;
    host.querySelectorAll('[data-gs]').forEach(function (b) { b.onclick = function () { go(Number(b.getAttribute('data-gs'))); }; });
    host.querySelectorAll('input[data-k], select[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      var upd = function () { G.vals[k] = el.value; G.saved = ''; if (k === 'prepDay' || k === 'wrapDay' || k === 'weekLen') { var e = document.getElementById('wkPrep'); if (e) e.textContent = weeks(G.vals.prepDay); e = document.getElementById('wkWrap'); if (e) e.textContent = weeks(G.vals.wrapDay); e = document.getElementById('wkPro'); if (e) e.textContent = weeks(G.d.days.proDay); } refreshBar(); if (k === 'llcName') llcFind(el.value); };
      el.oninput = upd; el.onchange = upd;
    });
    host.querySelectorAll('[data-un]').forEach(function (b) { b.onclick = function () { var k = 'union:' + b.getAttribute('data-un'); G.vals[k] = !G.vals[k]; G.saved = ''; paint(); }; });
    var nl = document.getElementById('newLlc'); if (nl) nl.onclick = function () { G.newLlc = !G.newLlc; paint(); };
    var rt = document.getElementById('gretry'); if (rt) rt.onclick = function () { open(host); };
    var s = document.getElementById('lvSave'); if (s) s.onclick = function () { save(true); };
    var dr = document.getElementById('lvDrop'); if (dr) dr.onclick = function () { var to = G.leave; G.leave = ''; G.vals = JSON.parse(JSON.stringify(G.base)); finishLeave(to); };
    var st = document.getElementById('lvStay'); if (st) st.onclick = function () { G.leave = ''; paint(); };
    bindBar();
  }

  // ---- LLC list ----
  var llcTimer = null;
  function llcFind(q) {
    clearTimeout(llcTimer);
    var el = document.getElementById('llcList'); if (!el) return;
    if ((q || '').trim().length < 3) { el.innerHTML = ''; return; }
    llcTimer = setTimeout(function () {
      FxApi.llcSearch(q.trim()).then(function (r) {
        var box = document.getElementById('llcList'); if (!box) return;
        if (!r.ok || !r.names.length) { box.innerHTML = ''; return; }
        box.innerHTML = '<div class="llcres">' + r.names.map(function (n) { return '<button type="button" class="llcb" data-llc="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div>';
        box.querySelectorAll('[data-llc]').forEach(function (b) { b.onclick = function () { llcPick(b.getAttribute('data-llc')); }; });
      });
    }, 250);
  }
  function llcPick(name) {
    FxApi.llcPick(name).then(function (r) {
      if (!r.ok || !r.llc) { G.error = (r && r.error) || 'That LLC could not be loaded.'; paint(); return; }
      ['llcName', 'llcAddress', 'llcState'].forEach(function (k) { if (r.llc[k] !== undefined) G.vals[k] = r.llc[k]; });   // never phone or email
      G.saved = ''; G.error = ''; paint();
    });
  }

  // ---- save ----
  function save(thenLeave) {
    if (G.saving || !dirty()) { if (thenLeave) finishLeave(G.leave); return Promise.resolve(); }
    var ch = changes(), base = {}, k;
    for (k in ch) base[k] = G.base[k] === undefined ? '' : G.base[k];
    G.saving = true; G.error = ''; refreshBar();
    return FxApi.saveGlobals(ch, base, G.newLlc).then(function (r) {
      G.saving = false;
      if (r && r.ok && r.globals) {
        var wasLocked = r.budgetLocked;
        G.d = r.globals; G.vals = fromServer(G.d); G.base = JSON.parse(JSON.stringify(G.vals)); G.newLlc = false;
        G.saved = '✓ Saved. The Budget screen will use these numbers.' + (wasLocked ? ' 🔒 The budget is locked. New days reach the budget after the studio unlocks it.' : '');
        if (thenLeave) { var to = G.leave; G.leave = ''; finishLeave(to); return; }
        G.step = 6; paint(); return;
      }
      G.error = (r && r.error) || 'The save did not finish. Nothing was saved.';
      if (thenLeave) G.leave = '';
      paint();
    });
  }
  function finishLeave(to) { var f = G.onLeave; G.leave = ''; if (f) f(to); }

  // ---- public ----
  function open(el) {
    host = el; G = { step: 0, d: null, vals: {}, base: {}, error: '', saved: '', saving: false, newLlc: false, leave: '' };
    paint();
    var t0 = Date.now();
    FxApi.globalsGet().then(function (r) {
      if (!r || !r.ok) { G.error = (r && r.error) || 'Globals could not be loaded.'; paint(); return; }
      G.d = r; G.vals = fromServer(r); G.base = JSON.parse(JSON.stringify(G.vals)); G.ms = Date.now() - t0; paint();
    });
  }
  // Called by the shell before it leaves this screen. Returns true when it is safe to go now.
  function guard(to, proceed) {
    if (!G || !dirty()) return true;
    G.leave = to; G.onLeave = proceed; paint(); return false;
  }
  function rehost(el) { host = el; paint(); }
  function isOpen() { return !!G; }
  function close() { G = null; host = null; }
  window.FxGlobals = { open: open, guard: guard, dirty: dirty, close: close, isOpen: isOpen, rehost: rehost, _state: function () { return G; } };
})();
