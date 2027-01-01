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
  // pending = typed but not yet sent. A value being sent right now (G.sent) is not "unsaved" any more, but a save is still running.
  function pending() {
    var ch = changes(), out = [], k;
    for (k in ch) { if (G.sent && Object.prototype.hasOwnProperty.call(G.sent, k) && G.sent[k] === ch[k]) continue; out.push(k); }
    return out;
  }
  function busy() { return !!G && !!G.sent; }
  function dirty() { return !!G && G.d.canEdit && (pending().length > 0 || busy()); }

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
  function feeds() { return G.d.canEdit && !G.d.budgetLocked; }      // days, rates and unions feed the budget: closed while it is locked (Change 639)
  function locLocked() { return !!(G.d.locks && G.d.locks.any); }
  function rateRow(r, cols) {
    return '<div class="rrow"><strong>' + esc(r.label) + '</strong>' + cols.map(function (c) {
      var k = 'rate:' + r.key + ':' + c[0];
      if ((r.dash || []).indexOf(c[0]) >= 0) return '<label class="rc"><span class="rcap">' + c[1] + '</span><span class="rv dash" aria-label="Not used for ' + esc(r.label) + '">—</span></label>';
      var inp = feeds() ? '<input data-k="' + k + '" value="' + esc(G.vals[k]) + '" placeholder="$" aria-label="' + esc(r.label + ' ' + c[1]) + '" inputmode="decimal" autocomplete="off">' : '<span class="rv">' + esc(show(G.vals[k])) + '</span>';
      return '<label class="rc"><span class="rcap">' + c[1] + '</span>' + inp + '</label>';
    }).join('') + '</div>';
  }
  function rateHead(cols) { return '<div class="rrow rhead"><span></span>' + cols.map(function (c) { return '<span>' + c[1] + '</span>'; }).join('') + '</div>'; }

  // ---- location picker (Change 631) ----
  function locField(o) {
    var d = G.d;
    if (!d.canEdit || !d.locations || !d.locations.length || (locLocked() && d.role !== 'Studio')) return box('Location', o.location ? friendly(o.location) : '');
    var inList = d.locations.some(function (x) { return x.value === o.location; });
    var opts = (o.location ? '' : '<option value="" selected>' + NS + '</option>') + (o.location && !inList ? '<option value="' + esc(o.location) + '" selected>' + esc(o.location) + '</option>' : '') +
      d.locations.map(function (x) { return '<option value="' + esc(x.value) + '"' + (x.value === o.location ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('');
    return '<label class="gf">Location<select id="locSel"' + (G.loc ? ' disabled' : '') + '>' + opts + '</select><span class="gnote">Pick where the show shoots. You see what changes before anything is saved.</span></label>';
  }
  function friendly(v) { var x = ((G.d && G.d.locations) || []).filter(function (l) { return l.value === v; })[0]; return x ? x.label : v; }
  function locRow(l, a, b) { return '<div class="lrow"><span>' + esc(l) + '</span><span class="lold">' + esc(show(a)) + '</span><span class="larr">→</span><strong>' + esc(show(b)) + '</strong></div>'; }
  function fringeText(f) { return f && f.length ? f.map(function (x) { return x.label + ' ' + x.pct; }).join(' · ') : ''; }
  function locModal() {
    var L = G.loc; if (!L) return '';
    if (L.busy) return '<div class="gmodal"><div class="gdlg" role="dialog"><div class="loadbox" role="status"><div class="spin"></div><div>Checking what would change…</div></div></div></div>';
    if (L.saving) return '<div class="gmodal"><div class="gdlg" role="dialog"><div class="loadbox" role="status"><div class="spin"></div><div>Saving the location. The sheet is working out the currency, rate and fringes. This can take a few seconds…</div></div></div></div>';
    var p = L.preview;
    if (L.error) return '<div class="gmodal"><div class="gdlg" role="dialog"><strong>Location</strong><div class="gerr">' + esc(L.error) + '</div><div class="gdbtn">' + (L.pending ? '<button id="locAgain" class="gsave">Try again</button>' : '') + '<button id="locClose" class="gback">Close</button></div></div></div>';
    if (!p) return '';
    if (p.blockedForLp) return '<div class="gmodal"><div class="gdlg" role="dialog"><strong>Location</strong><p>' + esc(p.message) + '</p><div class="gdbtn"><button id="locClose" class="gsave">OK</button></div></div></div>';
    var f = p.from, t = p.to;
    return '<div class="gmodal"><div class="gdlg wide" role="dialog" aria-label="Change location"><strong>Change location?</strong>' +
      (p.warn ? '<div class="gerr">⚠ ' + esc(p.warn) + '</div>' : '') +
      '<div class="ltab">' + locRow('Location', f.label, t.label) + locRow('Currency', f.currency, t.currency || 'Worked out by the sheet') + locRow('Exchange rate', f.rate, t.rate || 'Worked out when saved') + locRow('Base incentive', f.incentive, t.incentive) + locRow('Contracts', f.contracts, t.contracts) +
      '<div class="lrow col"><span>Fringes</span><span class="lold">' + esc(show(fringeText(f.fringes))) + '</span><strong>' + esc(show(fringeText(t.fringes))) + '</strong></div>' +
      '<div class="lrow col"><span>Local unions</span><span class="lold">' + esc(show((p.unionsFrom || []).join(' · '))) + '</span><strong>' + esc(show((p.unionsTo || []).join(' · '))) + '</strong></div></div>' +
      (p.clearUnions && p.clearUnions.length ? '<p class="gp">These union ticks belong only to the old location and will be cleared: <strong>' + esc(p.clearUnions.join(', ')) + '</strong>.</p>' : '') +
      '<div class="gdbtn"><button id="locGo" class="gsave">Change location</button><button id="locKeep" class="gback">Keep the current one</button></div></div></div>';
  }
  function locPick(to) {
    G.loc = { busy: true, to: to, from: G.d.overview.location }; paint();
    FxApi.locationPreview(to).then(function (r) {
      if (!r || !r.ok) { G.loc.busy = false; G.loc.error = (r && r.error) || 'The location could not be checked.'; paint(); return; }
      G.loc.busy = false; G.loc.preview = r; paint();
    });
  }
  function locApply(r) {
    var was = G.d.overview.location;
    mergeFresh(r.globals); FxApi.pre.put('globals', r.globals);
    G.loc = null; G.error = ''; G.locMsg = '✓ Saved. Location is now ' + friendly(G.d.overview.location) + '. Currency ' + (G.d.overview.currency || NS) + ', rate ' + (G.d.overview.rate || NS) + ', incentive ' + (G.d.overview.baseIncentive || NS) + '.' + (r.cleared && r.cleared.length ? ' Cleared: ' + r.cleared.join(', ') + '.' : '');
    paint();
  }
  function locSave() {
    var L = G.loc, p = L.preview; L.saving = true; paint();
    FxApi.saveLocation(L.to, L.from, !!(p && p.warn)).then(function (r) {
      L.saving = false;
      if (r && r.ok && r.globals) { locApply(r); return; }
      L.error = (r && r.error) || 'The location was not saved.'; L.pending = !!(r && r.pending); paint();
    });
  }
  function locAgain() {
    var L = G.loc; L.error = ''; L.pending = false; L.saving = true; paint();
    FxApi.locationCheck().then(function (r) {
      L.saving = false;
      if (r && r.ok && r.globals) { locApply(r); return; }
      L.error = (r && r.error) || 'The sheet is still working. Try again in a moment.'; L.pending = true; paint();
    });
  }

  var CREW_COLS = [['prep', 'PREP DAY'], ['shoot', 'SHOOT DAY'], ['wrap', 'WRAP DAY'], ['weekly', 'WEEKLY']];
  var CAST_COLS = [['prep', 'PREP DAY'], ['shoot', 'SHOOT DAY'], ['post', 'POST DAY'], ['weekly', 'WEEKLY']];

  function weeks(days) { var w = num(G.vals.weekLen); var n = num(days); return w && n !== null ? one(n / w) : NS; }

  function contBox(o) { return '<div class="gbox"><span class="gl">Contingency</span><strong>' + esc(o.contingency || NS) + '</strong>' + (G.d.canEdit ? '<button class="glink" type="button" id="toBudget">Change it in Budget</button>' : '') + '</div>'; }
  function stepHtml() {
    var d = G.d, o = d.overview, i = G.step;
    if (i === 0) {
      return '<h2>Overview</h2><p class="gp">' + (d.canEdit && d.locations && d.locations.length ? 'You choose the location. Everything else here is set by the Executive Producer.' : 'All show and location details are set by the Executive Producer.') + '</p>' + (G.locMsg ? '<div class="gok">' + esc(G.locMsg) + '</div>' : '') + '<div class="gg">' +
        box('Movie title', o.title) + box('Type of film (from the Production Schedule)', o.typeOfFilm) + box('Production dates', (o.start && o.end) ? o.start + ' to ' + o.end : '') + box('Production days', o.days) +
        locField(o) + box('Currency', o.currency) + box('Exchange rate', o.rate) + box('Base incentive', o.baseIncentive) + box('Contracts', o.contracts) + contBox(o) + '</div>' +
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
      var wl = G.vals.weekLen, sel = feeds() ? '<select data-k="weekLen">' + (G.base.weekLen ? '' : '<option value=""' + (wl ? '' : ' selected') + '>' + NS + '</option>') + '<option value="5"' + (wl === '5' ? ' selected' : '') + '>5-day week</option><option value="6"' + (wl === '6' ? ' selected' : '') + '>6-day week</option></select>' : '<span class="rv">' + esc(wl ? wl + '-day week' : NS) + '</span>';
      var dayIn = function (k) { return feeds() ? '<input data-k="' + k + '" value="' + esc(G.vals[k]) + '" placeholder="Days" inputmode="decimal" autocomplete="off">' : '<span class="rv">' + esc(show(G.vals[k])) + '</span>'; };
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
      var u = d.unions, mk = function (arr) { return arr.map(function (x) { var on = G.vals['union:' + x.name]; return '<button type="button" class="ub" data-un="' + esc(x.name) + '"' + (feeds() ? '' : ' disabled') + '><span class="ubox' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>' + esc(x.name) + '</button>'; }).join(''); };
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

  // The small status: Saving… / ✓ Saved at 10:42 (only after the read-back) / the reason a save failed, with Try again. Typing never waits for it.
  function clock(d) { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  function statusHtml() {
    if (G.sent) return '<span class="gstat run" id="gstat" role="status">Saving…</span>';
    if (G.failMsg) return '<span class="gstat bad" id="gstat" role="alert">Not saved: ' + esc(G.failMsg) + ' What you typed is still here. <button type="button" class="wrongbtn" id="gtry">Try again</button></span>';
    if (pending().length) return '<span class="gdirty gstat" id="gstat">● Unsaved changes</span>';
    if (G.savedAt) return '<span class="gstat ok" id="gstat" role="status">✓ Saved at ' + esc(clock(G.savedAt)) + (G.moved ? '. ' + esc(G.moved) : '') + '</span>';
    return '<span class="gstat" id="gstat"></span>';
  }
  function barHtml() {
    var pend = pending().length > 0, run = busy();
    return '<div class="gbar">' + statusHtml() + (pend || G.failMsg ? '<button class="gsave" id="gsave">' + (run ? 'Save next' : 'Save now') + '</button>' : '') +
      '<button class="gback" id="gback"' + (G.step === 0 ? ' disabled' : '') + '>Back</button>' +
      '<button class="gnext' + (nextDim() ? ' dim' : '') + '" id="gnext">' + (G.step < 6 ? 'Next' : (pend ? 'Save Globals' : 'Done')) + '</button></div>';
  }
  function nextDim() { return !!G && G.d.canEdit && G.step === 1 && (G.vals.llcName || '').trim() === ''; }

  function view() {
    if (!G || (!G.d && !G.error)) return '<div class="loadbox" role="status"><div class="spin"></div><div>Loading your Globals…</div></div>';
    if (G.error && !G.d) return '<div class="gerr">' + esc(G.error) + '</div><div class="tryrow"><button class="bigbtn" id="gretry">Try again</button>' + FxReport.link(G.error) + '</div>';
    var pills = STEPS.map(function (s, i) { return '<button class="gpill' + (i === G.step ? ' on' : i < G.step ? ' past' : '') + '" data-gs="' + i + '">' + esc(s) + '</button>'; }).join('');
    return '<div class="gwrap"><div class="gpills">' + pills + '</div><div class="gcard" id="gcard">' +
      (G.step === 0 && locLocked() ? FxUnlock.bar(G.d, 'location', 'Location') : G.d.budgetLocked && G.step >= 3 ? FxUnlock.bar(G.d, 'globals') : '') +
      (G.error ? '<div class="gerr">' + esc(G.error) + '</div>' : '') + stepHtml() + '<div id="gbarwrap">' + barHtml() + '</div></div>' +
      (G.leave ? (G.leaveBusy ? busyHtml() : leaveHtml()) : '') + locModal() + (G.d.viewOnly ? '<div class="gnote2">👁 Support view only. Nothing here can be changed.</div>' : '') + '</div>';
  }
  function busyHtml() {
    return '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="A save is still running"><strong>A save is still running</strong><p>Your changes are being saved right now. If you leave before it finishes, it may not be saved.</p>' +
      '<div class="gdbtn"><button id="lvWait" class="gsave">Wait for it</button><button id="lvGo" class="gback">Leave anyway</button></div></div></div>';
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
    on('gtry', function () { save(); });
    on('gback', function () { if (G.step > 0) go(G.step - 1); });
    on('gnext', function () {
      if (nextDim()) { G.error = 'Add the LLC name first.'; paint(); return; }
      if (G.step < 6) go(G.step + 1); else if (pending().length || G.failMsg) save(); else if (busy()) { G.waitLeave = true; refreshBar(); } else if (window.FxApp) window.FxApp.leave('home');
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
    var ls = document.getElementById('locSel'); if (ls) ls.onchange = function () { if (ls.value && ls.value !== G.d.overview.location) locPick(ls.value); };
    var lg = document.getElementById('locGo'); if (lg) lg.onclick = locSave;
    var lk = document.getElementById('locKeep'); if (lk) lk.onclick = function () { G.loc = null; paint(); };
    var lc = document.getElementById('locClose'); if (lc) lc.onclick = function () { G.loc = null; paint(); };
    var la = document.getElementById('locAgain'); if (la) la.onclick = locAgain;
    host.querySelectorAll('[data-unlock]').forEach(function (b) { b.onclick = function () { var mu = G; FxUnlock.open(b.getAttribute('data-unlock'), G.d.locks || { budget: true }, function () { FxApi.globalsGet().then(function (r) { if (G !== mu || !r || !r.ok) return; FxApi.pre.put('globals', r); mergeFresh(r); G.locMsg = '✓ Unlocked.'; paint(); }); }); }; });
    var tb = document.getElementById('toBudget'); if (tb) tb.onclick = function () { if (window.FxApp) window.FxApp.leave('Budget'); };
    var nl = document.getElementById('newLlc'); if (nl) nl.onclick = function () { G.newLlc = !G.newLlc; paint(); };
    var rt = document.getElementById('gretry'); if (rt) rt.onclick = function () { open(host); };
    var s = document.getElementById('lvSave'); if (s) s.onclick = function () { save(true); };
    var dr = document.getElementById('lvDrop'); if (dr) dr.onclick = function () { var to = G.leave; G.leave = ''; G.vals = JSON.parse(JSON.stringify(G.base)); G.failMsg = ''; finishLeave(to); };
    var st = document.getElementById('lvStay'); if (st) st.onclick = function () { G.leave = ''; G.leaveBusy = false; paint(); };
    var lw = document.getElementById('lvWait'); if (lw) lw.onclick = function () { G.leaveBusy = false; G.leave = ''; paint(); };
    var lg2 = document.getElementById('lvGo'); if (lg2) lg2.onclick = function () { var to = G.leave; G.leave = ''; G.leaveBusy = false; finishLeave(to); };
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

  // ---- fresh data from the server (the quiet refresh, or a saved location): never touches a box the person has changed ----
  function mergeFresh(d) {
    var nv = fromServer(d), k;
    for (k in nv) { if (!(k in G.vals) || G.vals[k] === G.base[k]) G.vals[k] = nv[k]; G.base[k] = nv[k]; }
    for (k in G.base) if (!(k in nv)) { delete G.base[k]; delete G.vals[k]; }
    G.d = d;
  }
  // ---- check numbers and week length here first, so a typing mistake is reported at once (the back end checks again) ----
  var COLN = { prep: 'prep day', shoot: 'shoot day', wrap: 'wrap day', post: 'post day', weekly: 'weekly' };
  function fieldName(k) {
    var m = /^rate:([a-zA-Z0-9]+):([a-z]+)$/.exec(k);
    if (m) { var row = G.d.crew.concat(G.d.cast).filter(function (r) { return r.key === m[1]; })[0]; return (row ? row.label : 'A') + ' ' + (COLN[m[2]] || 'rate') + ' rate'; }
    return { prepDay: 'Prep days', wrapDay: 'Wrap days', weekLen: 'Production week' }[k] || 'a field';
  }
  function validate(ch) {
    var out = [], k;
    for (k in ch) {
      var v = ch[k];
      if (/^rate:/.test(k)) { if (String(v).trim() !== '' && (num(v) === null || num(v) < 0)) out.push(fieldName(k) + ' must be a number'); }
      else if (k === 'prepDay' || k === 'wrapDay') { if (num(v) === null || num(v) < 0) out.push(fieldName(k) + ' must be a number'); }
      else if (k === 'weekLen') { if (num(v) !== 5 && num(v) !== 6) out.push('Production week must be 5 or 6 days'); }
    }
    return out;
  }
  // ---- save: one at a time, in order; the person keeps working while it runs ----
  // Sends what was typed (a snapshot). If a field is typed again while that save runs, the newer text stays in the box and is saved next:
  // the answer to the older save only updates what the sheet showed back, never the text now in the box.
  function applySaved(d, sent) {
    var nv = fromServer(d), k;
    for (k in nv) {
      var typedNow = G.vals[k], wasSent = sent && Object.prototype.hasOwnProperty.call(sent, k);
      if (!(k in G.vals) || typedNow === G.base[k] || (wasSent && typedNow === sent[k])) G.vals[k] = nv[k];   // not touched, or exactly what was sent: take what the sheet shows back
      G.base[k] = nv[k];
    }
    ['ein', 'routing', 'account'].forEach(function (x) { if (sent && Object.prototype.hasOwnProperty.call(sent, x) && G.vals[x] === sent[x]) G.vals[x] = ''; });   // sensitive: never shown again
    for (k in G.base) if (!(k in nv)) { delete G.base[k]; delete G.vals[k]; }
    G.d = d;
  }
  function settle() {                          // idle: leave if the person was waiting to, and show the status
    var go = G.afterSave; G.afterSave = '';
    if (G.then && !go && !pending().length && !G.failMsg && String(G.base[G.then.key] || '').trim()) { var then = G.then.fn; G.then = null; setTimeout(then, 0); return; }
    if (go && !pending().length && !G.failMsg) { finishLeave(go); return; }
    if (G.waitLeave && !pending().length && !G.failMsg) { G.waitLeave = false; if (window.FxApp) window.FxApp.leave('home'); return; }
    G.waitLeave = false;
  }
  function typing() { var a = document.activeElement; return !!(a && host && host.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); }
  function save(thenLeave) {
    if (!G) return Promise.resolve();
    if (thenLeave) G.afterSave = G.leave;
    if (G.sent) { G.again = true; refreshBar(); return Promise.resolve(); }             // one at a time: this one goes next
    var pend = pending();
    if (!pend.length && !G.failMsg) { G.leave = ''; settle(); refreshBar(); return Promise.resolve(); }
    var ch = changes(), base = {}, k, bad = validate(ch);
    if (bad.length) { G.error = 'Not saved: ' + bad.join('; ') + '. Nothing was sent.'; G.afterSave = ''; G.leave = ''; G.again = false; paint(); return Promise.resolve(); }
    for (k in ch) base[k] = G.base[k] === undefined ? '' : G.base[k];
    G.error = ''; G.failMsg = ''; G.moved = ''; G.sent = JSON.parse(JSON.stringify(ch)); G.leave = ''; G.leaveBusy = false;
    if (thenLeave && G.afterSave) paint(); else refreshBar();
    var mine = G;
    return FxApi.saveGlobals(ch, base, G.newLlc).then(function (r) {
      if (r && r.ok) budgetSync(mine);
      if (G !== mine) return;                                  // the screen was closed meanwhile
      var sent = G.sent; G.sent = null;
      if (r && r.ok && r.globals) {
        var again = G.again; G.again = false;
        applySaved(r.globals, sent); G.newLlc = false; FxApi.pre.put('globals', r.globals);
        G.savedAt = new Date(); G.failMsg = '';
        G.saved = '✓ Saved at ' + clock(G.savedAt) + '. The Budget screen will use these numbers.';
        var again2 = pending().some(function (kk) { return Object.prototype.hasOwnProperty.call(sent, kk); });   // the same field was typed again during the save
        if ((again || again2) && pending().length && !validate(changes()).length) { if (typing()) refreshBar(); else paint(); return save(); }
        if (typing()) refreshBar(); else paint();
        settle(); return;
      }
      G.failMsg = (r && r.error) || 'The save did not finish.'; G.again = false; G.afterSave = ''; G.waitLeave = false;
      if (r && r.conflict) { G.failMsg = r.error; }
      if (typing()) refreshBar(); else paint();
    });
  }
  // The budget lines that follow Globals get the new days and rates (typed numbers stay). Runs behind the scenes after every Globals save.
  function budgetSync(mine) {
    if (!FxApi.budgetSync || mine.d && mine.d.viewOnly) return;
    if (FxApi.pre.forget) FxApi.pre.forget('budget');
    syncs++; FxApi.budgetSync().then(function (r) {
      syncs--;
      if (FxApi.pre.forget) FxApi.pre.forget('budget');
      if (window.FxBudget && FxBudget.isOpen()) FxBudget.refresh(); else if (FxApi.budgetGet) FxApi.pre.warm('budget', function () { return FxApi.budgetGet(); });
      if (G !== mine) return;
      G.moved = !r || !r.ok ? 'The budget lines did not update: ' + ((r && r.error) || 'try saving Globals again.') : r.locked ? '🔒 The budget is locked, so its lines did not change.'
        : (r.moved ? r.moved + ' budget line' + (r.moved === 1 ? '' : 's') + ' now use' + (r.moved === 1 ? 's' : '') + ' the new numbers.' : '') + (r.left ? ' ' + r.left + ' kept the old number, because the sheet cannot read part of a week ("' + r.leftTo + '").' : '');
      if (G.moved && !G.sent) refreshBar();
    });
  }
  function finishLeave(to) { var f = G.onLeave; G.leave = ''; if (f) f(to); }

  // ---- public ----
  var wantStep = '', wantThen = null;      // Change 731: opened for one box; when it is saved, go back
  function open(el) {
    host = el; G = { step: 0, d: null, vals: {}, base: {}, error: '', saved: '', saving: false, sent: null, again: false, failMsg: '', savedAt: null, afterSave: '', waitLeave: false, leaveBusy: false, newLlc: false, leave: '', loc: null, locMsg: '', then: wantThen }; wantThen = null;
    var t0 = Date.now(), first = function (r) {
      if (!G) return;
      if (!r || !r.ok) { G.error = (r && r.error) || 'Globals could not be loaded.'; paint(); return; }
      G.d = r; G.vals = fromServer(r); G.base = JSON.parse(JSON.stringify(G.vals)); G.ms = Date.now() - t0;
      if (wantStep) { var i = STEPS.indexOf(wantStep); if (i >= 0) G.step = i; wantStep = ''; }
      paint(); if (G.then) { var box = host.querySelector('input[data-k="' + G.then.key + '"]'); if (box) box.focus(); }
    };
    var c = FxApi.pre.get('globals');
    if (c) {                                   // Home already loaded it quietly: show it at once, then refresh behind the scenes
      first(c.v);
      FxApi.globalsGet().then(function (r) { if (!G || !r || !r.ok) return; FxApi.pre.put('globals', r); mergeFresh(r); var a = document.activeElement; if (!(a && host && host.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) paint(); });
      return;
    }
    paint();
    (FxApi.pre.pending('globals') || FxApi.pre.warm('globals', function () { return FxApi.globalsGet(); })).then(first);
  }
  // Called by the shell before it leaves this screen. Returns true when it is safe to go now.
  function guard(to, proceed) {
    if (!G || !G.d || !G.d.canEdit) return true;
    if (pending().length || G.failMsg) { G.leave = to; G.leaveBusy = false; G.onLeave = proceed; paint(); return false; }   // typed but not sent: ask
    if (G.sent) { G.leave = to; G.leaveBusy = true; G.onLeave = proceed; paint(); return false; }                              // a save is running: ask
    return true;
  }
  var syncs = 0;                                         // the budget lines still follow a save
  function running() { return syncs > 0 || !!G && !!(G.sent || G.loc && (G.loc.saving || G.loc.busy)); }
  function renew() {                                     // Refresh (Change 682): get now, show only when the app says so
    var mine = G; if (!G) return Promise.resolve({ ok: true });
    return FxApi.globalsGet().then(function (r) {
      if (!r || !r.ok) return r;
      return { ok: true, apply: function () { if (G !== mine) return; if (G.sent) return; FxApi.pre.put('globals', r); if (!G.d) { open(host); return; } mergeFresh(r); G.error = ''; if (typing()) refreshBar(); else paint(); } };
    });
  }
  function rehost(el) { host = el; paint(); }
  function stepName() { return G ? STEPS[G.step] || '' : ''; }
  function isOpen() { return !!G; }
  function close() { G = null; host = null; }
  window.FxGlobals = { running: running, renew: renew, stepName: stepName, wantStep: function (n) { wantStep = n; }, wantBack: function (key, step, fn) { wantStep = step; wantThen = { key: key, fn: fn }; }, open: open, guard: guard, dirty: dirty, busy: busy, pending: function () { return G ? pending() : []; }, close: close, isOpen: isOpen, rehost: rehost, _state: function () { return G; } };
})();
