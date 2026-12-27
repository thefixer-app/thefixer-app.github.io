// The Fixer - Budget screen, first part (Change 636): General Info (read) and the budget sheet (see, edit, save).
// Real data only. The show file stays the budget: totals are worked out here while someone types (budget-math.js) and checked against the sheet after every load and save.
(function () {
  'use strict';
  var M = window.FxBudgetMath, NS = 'Not set yet', NEXT = '<span class="bnext">Coming next</span>';
  var SECS = ['Above the line', 'Production', 'Post', 'Other'], UNITS = ['Daily', 'Weekly', 'Flat', 'Custom'];
  var STEPS = ['General', 'Uploads', 'Cast & extras', 'Locations', 'Flags', 'Fringes', 'Print & approve'];
  var KEY = { amt: 'a', unit: 'u', x: 'x', rate: 'f', desc: 'd', cont: 's' };
  var BIT = { amt: 1, unit: 2, x: 4, rate: 8, desc: 16, f: 32, i: 64, cont: 1 };
  var B = null, host = null;

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function money(n) { n = Math.round((n || 0) * 100) / 100; if (Object.is(n, -0)) n = 0; var whole = Math.abs(n - Math.round(n)) < 0.001; return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', whole ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money2(n) { n = Math.round((n || 0) * 100) / 100; if (Object.is(n, -0)) n = 0; return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function local(v) { return money(Math.round(v * B.d.g.fx)); }      // the local column is a guide: whole units
  function pct(p) { return (Math.round(p * 10000) / 100) + '%'; }
  var PHONE = '(max-width:700px), (max-height:500px) and (pointer:coarse)';      // the same words as in app.css: a phone held sideways is still a phone
  function phone() { return !!(window.matchMedia && matchMedia(PHONE).matches); }
  function touch() { return phone() || !!(window.matchMedia && matchMedia('(pointer:coarse)').matches); }      // a finger: Open all and Close all are in the bar that stays in view (Change 682)
  function clock(d) { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }

  // ---- Globals labels: "Pro Day - 6", "Crew Head Daily - $300". Screen names: Crew Key = sheet "Crew Head", Crew 2nd = sheet "Crew Key". ----
  function part(l) { var i = String(l).lastIndexOf(' - '); return i > 0 && /^\$?[\d.,]+$/.test(String(l).slice(i + 3).trim()) ? { n: String(l).slice(0, i).trim(), v: String(l).slice(i + 3).trim() } : null; }
  function dayText(l) { var p = part(l); if (!p) return String(l); var w = /week/i.test(p.n) ? 'week' : 'day'; return p.v + ' ' + w + (Number(p.v) === 1 ? '' : 's'); }
  function screenName(n) { return String(n).replace(/^Crew Key\b/i, 'Crew 2nd').replace(/^Crew Head\b/i, 'Crew Key').replace(/^ACTOR LEAD\b/, 'Lead actor').replace(/^ACTOR EXTRA\b/, 'Extra').replace(/^ACTOR\b/, 'Actor').replace(/\bDAILY$/, 'Daily').replace(/\bWEEKLY$/, 'Weekly'); }
  function stem(n) { return String(n).replace(/\s+(Prep|Daily|Weekly|Wrap|Post)$/i, ''); }
  function phaseKey(p) { p = String(p || '').toLowerCase(); return /^prep/.test(p) ? 'prep' : /^wrap/.test(p) ? 'wrap' : /^pro/.test(p) ? 'pro' : ''; }
  function dayFor(w) {                              // the Globals days this line would follow ('' when there is no such choice)
    var ph = phaseKey(w.p), un = w.u === 'Daily' ? 'day' : w.u === 'Weekly' ? 'week' : ''; if (!ph || !un || w.k === 'C') return '';
    var l = B.d.g.days.filter(function (x) { return part(x) && part(x).n.toLowerCase() === ph + ' ' + un; })[0] || '';
    return l && (w.k === 'A' || !/\d\.\d+$/.test(l)) ? l : '';       // part of a week cannot be read by an older show file
  }
  function rateFor(w, tier) {
    if (!tier || (w.u !== 'Daily' && w.u !== 'Weekly')) return '';
    var want = w.u === 'Weekly' ? ['weekly'] : phaseKey(w.p) === 'prep' ? ['prep', 'daily', ''] : ['daily', ''];
    for (var i = 0; i < want.length; i++) { var l = B.d.g.rates.filter(function (x) { return part(x).n.toLowerCase() === (tier + (want[i] ? ' ' + want[i] : '')).toLowerCase(); })[0]; if (l) return l; }
    return '';
  }
  // Change 679: the days (or weeks) are in Amount and the same number is in X again: 6 days x 6 = 36 days. Only a warning, it may be right (6 people for 6 days).
  function twice(w) {
    if (!w || !/^[ALNC]$/.test(w.k || '')) return null;
    var n = M.amount(w), x = w.x === '' || w.x == null ? 0 : Number(w.x), lab = typeof w.a === 'string' && part(w.a), u = w.u === 'Weekly' ? 'week' : w.u === 'Daily' ? 'day' : '';
    if (!(n > 1) || !(Math.abs(n - x) < 1e-9)) return null;
    if (lab) u = u || (/week/i.test(lab.n) ? 'week' : 'day');
    else if (!u || !B.d.g.days.some(function (l) { var p = part(l); return p && new RegExp(u, 'i').test(p.n) && same(p.v, n); })) return null;
    return { n: n, u: u + 's', all: (Math.round(n * x * 100) / 100).toLocaleString('en-US') };
  }
  function twHtml(t, r) {                               // right under X; the button only where this person can type X
    var w = find(B.d, t, r), q = twice(w); if (!q) return '';
    return '<span>⚠ This counts ' + q.n + ' ' + q.u + ' x ' + q.n + ' = ' + q.all + ' ' + q.u + '. X is how many people or items.</span>' + ((B.ed || boxes()) && editable() && (w.e || 0) & 4 ? '<button type="button" class="gback" data-x1="' + t + '|' + r + '">Make X 1</button>' : '');
  }
  function tw(t, r) { return '<div class="btw" data-tw="' + t + '|' + r + '">' + twHtml(t, r) + '</div>'; }
  function tiers() { var o = []; B.d.g.rates.forEach(function (l) { var s = stem(part(l).n); if (o.indexOf(s) < 0) o.push(s); }); return o; }
  function tierOf(g) { var t = ''; g.lines.forEach(function (w) { var p = typeof w.f === 'string' && part(w.f); if (p && !t) t = stem(p.n); }); return t || B.tier[g.id] || ''; }

  // ---- the model: B.srv = what the sheet holds, B.d = the same with what was typed ----
  function tn(t) { return t === 'k' ? 'k' : +t; }
  function find(d, t, r) { if (t === 'k') return d.cont; var L = d.tabs[t]._by; if (!L) { L = {}; d.tabs[t].rows.forEach(function (w) { L[w.r] = w; }); Object.defineProperty(d.tabs[t], '_by', { value: L, enumerable: false }); } return L[r]; }
  function get(w, f) { if (!w) return ''; if (KEY[f]) { var v = w[KEY[f]]; return v === undefined ? '' : v; } return !!((f.charAt(0) === 'f' ? w.t : w.i) >> +f.slice(1) & 1); }
  function put(w, f, v) { if (KEY[f]) { w[KEY[f]] = v; return; } var k = f.charAt(0) === 'f' ? 't' : 'i', b = 1 << +f.slice(1); w[k] = v ? w[k] | b : w[k] & ~b; }
  function same(a, b) { return typeof a === 'boolean' || typeof b === 'boolean' ? !!a === !!b : a !== '' && b !== '' && !isNaN(a) && !isNaN(b) ? Number(a) === Number(b) : String(a) === String(b); }
  function keys() { return Object.keys(B.edits); }
  function pending() { return B ? keys().filter(function (k) { return !(B.sent && k in B.sent && same(B.sent[k], B.edits[k])); }) : []; }
  function dirty() { return pending().length > 0; }
  function busy() { return !!(B && B.sent); }
  function editable() { return !!(B && B.d && B.d.canEdit); }
  function boxes() { return editable() && !phone() && !B.ed; }               // boxes in the table: computer and tablet. On a phone a line opens in the panel (Change 675); the rules are the same
  function set(t, r, f, v) {
    var w = find(B.d, t, r), k = t + '|' + r + '|' + f, s = find(B.srv, t, r); if (!w || !editable() || !((w.e || 0) & (BIT[f] || BIT[f.charAt(0)]))) return;
    if (!(k in B.base)) B.base[k] = get(s, f);
    put(w, f, v);
    if (same(v, B.base[k]) && !(B.sent && k in B.sent)) { delete B.edits[k]; delete B.base[k]; } else B.edits[k] = v;
    calc();
  }
  function model(d) { return { tabs: d.tabs, fr: d.g.fr, top: d.top, cont: d.cont, fx: d.g.fx }; }
  function calc() { B.c = M.compute(model(B.d)); }
  var AGAIN = [4000, 8000, 15000, 30000, 60000], SOON = [4000, 10000, 20000];     // after a save; after only opening (the sheet may still be working on a Globals save)
  function check(wait) {                                 // the page's maths against the sheet's own numbers
    B.c0 = M.compute(model(B.srv)); B.bad = M.compare(model(B.srv), B.c0);
    if (!B.bad.length) { if (B.settle && B.savedAt) B.savedNote = 'Totals match the sheet.'; B.settle = 0; B.badSig = ''; B.looks = null; return; }
    if (wait) { B.settle = 1; B.looks = AGAIN; } else if (!B.settle && !B.badSig) { B.settle = 1; B.looks = SOON; }                          // right after a save the sheet is still working its totals out: show ours, ask again a few times, only then call it a problem
    if (B.settle && B.settle <= B.looks.length) { var mine = B, my = B.settle++; B.bad = []; B.savedNote = 'Checking the totals with the sheet…'; setTimeout(function () { if (B === mine && !B.sent && B.settle === my + 1) refresh(); }, B.looks[my - 1]); return; }
    B.settle = 0; B.savedNote = '';
    var txt = B.bad.slice(0, 5).map(function (x) { return x.what + ': page ' + x.page.toFixed(2) + ', sheet ' + x.sheet.toFixed(2); }).join('; ');
    if (txt !== B.badSig) { B.badSig = txt; FxApi.reportProblem({ kind: 'totals', message: 'A budget total on the page differs from the sheet', detail: B.bad.length + ' differ. ' + txt }); }
  }
  // what to show: the sheet's number, moved by what was typed since (so when nothing is typed it is exactly the sheet's)
  function shown(now, before, sheet) { if (B.settle) return now || 0; return (now || 0) + ((typeof sheet === 'number' ? sheet : 0) - (before || 0)); }
  function num(id) {
    var p = id.split(':'), c = B.c, c0 = B.c0, t = +p[1], r = +p[2], s = p[0], v;
    if (s === 'G' || s === 'H' || s === 'L') { var K = s === 'G' ? 'G' : 'H'; v = shown(+c.tabs[t][K][r] || 0, +c0.tabs[t][K][r] || 0, find(B.srv, t, r)[K]); return s === 'L' ? local(v) : money(v); }
    if (s === 'g' || s === 'gl') { v = groupTotal(t, r); return s === 'gl' ? local(v) : money(v); }
    if (s === 'gi') return incText(groupOf(t, r));
    if (s === 'gf') return frText(groupOf(t, r));
    if (s === 'c' || s === 'cl') { v = catTotal(p[1]); return s === 'cl' ? local(v) : money(v); }
    if (s === 'ci') { v = catInc(p[1]); return v ? money(v) : ''; }
    if (s === 's' || s === 'sl') { v = shown(c.sec[t], c0.sec[t], B.srv.top.secs[t]); return s === 'sl' ? local(v) : money(v); }
    if (s === 'si') { v = 0; B.srv.top.cats.forEach(function (x) { if (x.sec === t) v += catInc(x.c); }); return v ? money(v) : ''; }
    if (s === 'K' || s === 'KL') { if (String(B.d.cont.s) === '') return s === 'K' ? NS : ''; v = shown(c.cont, c0.cont, B.srv.top.cont); return s === 'KL' ? local(v) : money(v); }
    if (s === 'ct') return contText();
    if (s === 'T' || s === 'TL') { v = shown(c[p[1]], c0[p[1]], B.srv.top[p[1]]); if (p[1] === 'less') v = -v; return s === 'TL' ? local(v) : money(v); }
    return '';
  }
  function val(id) {                                    // the plain number behind num(): for the printable budget
    var p = id.split(':'), t = +p[1], r = +p[2]; if (p[0] === 'c') return catTotal(p[1]); if (p[0] === 'g') return groupTotal(t, r);
    return shown(+B.c.tabs[t][p[0]][r] || 0, +B.c0.tabs[t][p[0]][r] || 0, find(B.srv, t, r)[p[0]]);
  }
  function catTotal(code) { var x = B.srv.top.cats.filter(function (q) { return q.c === code; })[0]; return shown(B.c.cats[code], B.c0.cats[code], x && x.v); }
  function catInc(code) { var k = code.slice(0, 2), x = B.srv.top.cats.filter(function (q) { return q.c === code; })[0]; return shown(B.c.inc[k], B.c0.inc[k], x && x.i); }
  function groupOf(t, r) { return B.groups[t + ':' + r]; }
  function groupTotal(t, r) { var v = 0; groupOf(t, r).tot.forEach(function (w) { v += shown(+B.c.tabs[t].H[w.r] || 0, +B.c0.tabs[t].H[w.r] || 0, find(B.srv, t, w.r).H); }); return v; }
  function marks(g, k) { var L = g.all.filter(function (w) { return w[k] !== undefined && (k === 't' || w.h); }), any = 0, all = -1; L.forEach(function (w) { any |= w[k]; all &= w[k]; }); return { rows: L, any: any, all: L.length ? all : 0 }; }
  function frText(g) { var m = marks(g, 't'), n = 0, p = 0; B.d.g.fr.forEach(function (f, i) { if (m.any >> i & 1) { n++; p += f.p; } }); return n ? n + ' fringe' + (n > 1 ? 's' : '') + ' · ' + pct(p) : 'No fringes'; }
  function incText(g) { var inc = B.d.tabs[g.t].inc, m = marks(g, 'i'), p = 0, v = 0; inc.forEach(function (q, i) { if (m.any >> i & 1) p += q; }); g.all.forEach(function (w) { v += +B.c.tabs[g.t].S[w.r] || 0; }); return m.any ? pct(p) + ' · ' + money(v) : 'No incentive'; }

  // The template heads the camera lines (33xx) with 3200 while the top sheet calls them 3300. The top sheet's code finds the total, so it wins; .at keeps the sheet's own for adding a line.
  function topCode(rows, i, code) {
    var has = function (c) { return B.srv.top.cats.some(function (q) { return q.c === c; }); }; if (has(code)) return code;
    for (var j = i + 1; j < rows.length && !rows[j].cat; j++) if (/^\d{4}/.test(rows[j].c || '')) { var c = rows[j].c.slice(0, 2) + '00'; return has(c) && !rows.some(function (w) { return w.cat && w.c === c; }) ? c : code; }
    return code;
  }
  // section > category > sub-category > lines, in the sheet's own order
  function outline() {
    B.groups = {}; B.cats = [[], [], [], []];
    B.d.tabs.forEach(function (tab, t) {
      var cat = null, g = null;
      tab.rows.forEach(function (w, i) {
        if (w.cat) { cat = { t: t, code: topCode(tab.rows, i, w.c), at: w.c, name: w.d, n: w.n, groups: [], fr: [], total: null }; B.cats[t].push(cat); g = null; return; }
        if (!cat) return;
        if (w.l) { cat.total = w; return; }
        if (/^f\d$/.test(w.k || '')) { cat.fr.push(w); return; }
        if (/^\d{4}$/.test(w.c) && /99$/.test(w.c)) { if (w.k && (w.a !== undefined && w.h)) cat.fr.push(w); return; }
        if (!g || /^\d{4}$/.test(w.c) || w.c.slice(0, 4) !== g.code) { g = { id: t + ':' + w.r, t: t, r: w.r, code: w.c.slice(0, 4), name: w.d, cat: cat.code, at: cat.at, head: w, all: [], lines: [], tot: [] }; cat.groups.push(g); B.groups[g.id] = g; }
        g.all.push(w); if (w.k) g.lines.push(w); if (w.h) g.tot.push(w);
      });
    });
    Object.keys(B.groups).forEach(function (k) { var q = B.groups[k]; if (q.head.h) q.tot = [q.head]; });      // the head row already adds its lines up
  }

  // ---- drawing ----
  function n(id, cls) { return '<span class="bn ' + (cls || '') + '" data-n="' + id + '">' + esc(num(id)) + '</span>'; }
  function tri(open) { return '<i class="btri">' + (open ? '▾' : '▸') + '</i>'; }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function amountCell(t, w, ed) {
    var p = typeof w.a === 'string' && part(w.a), sug = dayFor(w), a = ' data-e="' + t + '|' + w.r + '|amt"', id = t + '|' + w.r + '|amt';
    if (p) return ed & 1 ? '<button type="button" class="bglob" data-own="' + id + '" title="Follows Globals (' + esc(p.n) + '). Click to type your own.">🌐 ' + esc(dayText(w.a)) + '</button>' + pick(t, w, 'amt')
      : '<span class="bglob ro">🌐 ' + esc(dayText(w.a)) + '</span>';
    var v = w.a === undefined ? '' : w.a, hand = sug && w.f !== undefined && w.f !== '' && w.f !== 0 && !same(v, part(sug).v), badge = hand ? '<i class="bhand" title="Days by hand · Globals ' + esc(part(sug).v) + '">✋</i>' : '';
    if (!(ed & 1)) return '<span>' + esc(v) + '</span>' + badge;
    if (w.k === 'N') return '<span title="This line only works with a Globals choice.">' + esc(v) + '</span>' + pick(t, w, 'amt', 1);
    return '<input class="bin sm" inputmode="decimal"' + a + ' value="' + esc(v) + '" aria-label="Amount">' + badge + (sug ? '<button type="button" class="bglob" data-use="' + id + '" title="Use Globals: ' + esc(dayText(sug)) + '">🌐<em> ' + esc(part(sug).v) + '</em></button>' : w.k !== 'C' ? pick(t, w, 'amt') : '');
  }
  function rateCell(t, w, ed, tier) {
    var p = typeof w.f === 'string' && part(w.f), sug = rateFor(w, tier), id = t + '|' + w.r + '|rate';
    if (p) return ed & 8 ? '<button type="button" class="bglob" data-own="' + id + '" title="Follows Globals (' + esc(screenName(p.n)) + '). Click to type your own.">🌐 ' + esc(p.v) + '</button>' + pick(t, w, 'rate') : '<span class="bglob ro" title="' + esc(screenName(p.n)) + '">🌐 ' + esc(p.v) + '</span>';
    var v = w.f === undefined ? '' : w.f, hand = sug && v !== '' && v !== 0 && !same(v, M.value(part(sug).v)), badge = hand ? '<i class="bhand" title="Rate by hand · Globals ' + esc(part(sug).v) + '">✋</i>' : '';
    if (!(ed & 8)) return '<span>' + (v === '' ? '' : esc(money(+v))) + '</span>' + badge;
    return '<input class="bin" inputmode="decimal" data-e="' + id + '" value="' + esc(v) + '" placeholder="$" aria-label="Rate">' + badge + (sug ? '<button type="button" class="bglob" data-use="' + id + '" title="Use Globals: ' + esc(screenName(part(sug).n)) + '">🌐<em> ' + esc(part(sug).v) + '</em></button>' : pick(t, w, 'rate'));
  }
  function pick(t, w, f, wide) {                    // the list of Globals choices
    var L = f === 'amt' ? B.d.g.days.map(function (l) { return [l, part(l).n + ' · ' + dayText(l)]; }) : B.d.g.rates.map(function (l) { return [l, screenName(part(l).n) + ' · ' + part(l).v]; });
    L = L.filter(function (o) { return f !== 'amt' || w.k === 'A' || !/\d\.\d+$/.test(o[0]); });
    return '<span class="bpick' + (wide ? ' wide' : '') + '" title="Choose from Globals">' + (wide ? '🌐 Choose' : '▾') + '<select data-e="' + t + '|' + w.r + '|' + f + '" aria-label="Choose from Globals">' + opts([['', 'Choose from Globals']].concat(L), get(w, f)) + '</select></span>';
  }
  function lineHtml(t, w, g, tier) {
    var ed = boxes() ? w.e || 0 : 0, id = t + '|' + w.r + '|', b = !/^\d{4}(-\d{2})?$/.test(w.c), tap = editable() && phone() && opens(w);
    return '<div class="brow bline' + (w.s === 'OV' ? ' bov' : '') + (tap ? ' btap' : '') + '" data-row="' + t + '|' + w.r + '"' + (tap ? ' data-ed="' + t + '|' + w.r + '"' : '') + '><span class="bcode">' + esc(w.c) + (tap ? pen(t + '|' + w.r, w.c + ' ' + String(w.d || '').trim()) : '') + '</span>' +
      '<span class="bdesc">' + (ed & 16 ? '<input class="bin" data-e="' + id + 'desc" value="' + esc(w.d) + '" maxlength="120" aria-label="Description">' : esc(String(w.d || '').trim())) + (w.s === 'OV' ? '<i class="btag">Set by the Studio</i>' : b ? '<i class="btag">Breakage</i>' : '') + (w.ad && boxes() && !w.G ? '<button type="button" class="brm" data-rm="' + t + '|' + w.r + '" title="Remove this added line">Remove</button>' : '') + '</span>' +
      '<span>' + esc(w.p || '') + '</span><span class="bcell">' + amountCell(t, w, ed) + '</span>' +
      '<span>' + (ed & 2 ? '<select class="bin" data-e="' + id + 'unit" aria-label="Unit">' + opts((UNITS.indexOf(w.u || '') < 0 ? [[w.u || '', w.u || '—']] : []).concat(UNITS.map(function (u) { return [u, u]; })), w.u || '') + '</select>' : esc(w.u || '')) + '</span>' +
      '<span>' + (ed & 4 ? '<input class="bin" inputmode="decimal" data-e="' + id + 'x" value="' + esc(w.x === undefined ? '' : w.x) + '" aria-label="X">' : esc(w.x === undefined ? '' : w.x)) + '</span>' +
      '<span class="bcell">' + rateCell(t, w, ed, tier) + '</span>' + n('G:' + t + ':' + w.r) + (w.h && g.tot.length > 1 ? n('H:' + t + ':' + w.r) + n('L:' + t + ':' + w.r, 'bloc') : '<span></span><span></span>') + '<span></span><span></span>' + tw(t, w.r) + '</div>';
  }
  function tickList(g, k, inPanel) {
    var m = marks(g, k), ed = (inPanel ? editable() : boxes()) && m.rows.some(function (w) { return w.e & (k === 't' ? 32 : 64); });
    var L = k === 't' ? B.d.g.fr.map(function (f, i) { return { i: i, n: f.n, p: f.p }; }) : B.d.tabs[g.t].names.map(function (x, i) { return { i: i, n: x, p: B.d.tabs[g.t].inc[i] }; });
    L = L.filter(function (o) { return (o.n && (k === 't' || o.p)) || m.any >> o.i & 1; });
    return '<div class="bticks" role="group" aria-label="' + (k === 't' ? 'Fringes' : 'Incentives') + ' for ' + esc(g.name) + '"><b>' + (k === 't' ? 'Fringes' : 'Incentives') + '</b>' + L.map(function (o) {
      var on = m.all >> o.i & 1, some = !on && m.any >> o.i & 1;
      return '<label class="btick' + (on || some ? ' on' : '') + '"><input type="checkbox" data-t="' + g.id + '|' + (k === 't' ? 'f' : 'i') + o.i + '"' + (on ? ' checked' : '') + (some ? ' data-some="1"' : '') + (ed ? '' : ' disabled') + '> ' + esc(o.n || 'Fringe ' + (o.i + 1)) + ' <em>' + pct(o.p) + '</em>' + (some ? ' <em>(some lines)</em>' : '') + '</label>';
    }).join('') + '</div>';
  }
  function addBtn(t, cat, under, name) { return '<div class="badd' + (under ? '' : ' bcadd') + '"><button type="button" class="gback" data-add="' + t + '|' + cat + '|' + under + '">+ Add a line to ' + esc(String(name || '').trim()) + '</button></div>'; }
  function groupHtml(g) {
    var op = !!B.open['g' + g.id], h = '', id = g.t + ':' + g.r, tier = tierOf(g), hasF = marks(g, 't').rows.length, hasI = marks(g, 'i').rows.length;
    var tierable = editable() && g.lines.some(function (w) { return w.e & 8 && phaseKey(w.p) && (w.u === 'Daily' || w.u === 'Weekly'); });
    h = '<div class="brow bsub"><span class="bcode">' + esc(g.code) + '</span><button type="button" class="bname" data-o="g' + g.id + '" aria-expanded="' + op + '">' + tri(op) + esc(String(g.name || '').trim()) + (g.head.s === 'OV' ? '<i class="btag">Set by the Studio</i>' : '') + '</button>' +
      '<span class="btier' + (op && tierable ? ' bts' : '') + '">' + (op && tierable ? '<select class="bin" data-tier="' + g.id + '" aria-label="Globals rates for ' + esc(g.name) + '">' + opts([['', '🌐 Rates from Globals…']].concat(tiers().map(function (s) { return [s, '🌐 ' + screenName(s) + ' rates']; })), tier) + '</select>' : tier ? '<i class="btag">🌐 ' + esc(screenName(tier)) + ' rates</i>' : '') + '</span>' +
      n('g:' + id, 'bt') + n('gl:' + id, 'bloc') +
      (hasF ? '<button type="button" class="bpill" ' + (tapTicks(g, 't') ? 'data-ed="f' : 'data-o="f') + g.id + '" data-n="gf:' + id + '">' + esc(frText(g)) + '</button>' : '<span class="bdash">—</span>') +
      (hasI ? '<button type="button" class="bpill inc" ' + (tapTicks(g, 'i') ? 'data-ed="i' : 'data-o="i') + g.id + '" data-n="gi:' + id + '">' + esc(incText(g)) + '</button>' : '<span class="bdash">—</span>') + '</div>';
    if (B.open['f' + g.id] && hasF && !tapTicks(g, 't')) h += tickList(g, 't');
    if (B.open['i' + g.id] && hasI && !tapTicks(g, 'i')) h += tickList(g, 'i');
    if (op) h += '<div class="bopen">' + g.lines.map(function (w) { return lineHtml(g.t, w, g, tier); }).join('') + (editable() && g.head.n ? addBtn(g.t, g.at, g.code, g.name) : '') + '</div>';
    return h;
  }
  function catHtml(c) {
    var op = !!B.open['c' + c.code], fo = !!B.open['x' + c.code];
    var h = '<div class="brow bcat"><span class="bcode">' + esc(c.code) + '</span><button type="button" class="bname" data-o="c' + c.code + '" aria-expanded="' + op + '">' + tri(op) + esc(c.name) + '</button><span class="bgap"></span>' + n('c:' + c.code, 'bt') + n('cl:' + c.code, 'bloc') + '<span></span>' + n('ci:' + c.code, 'binc') + '</div>';
    if (!op) return h;
    h += c.groups.map(groupHtml).join('') + (editable() && c.n ? addBtn(c.t, c.at, '', c.code + ' ' + c.name) : '');
    if (c.fr.length) {
      h += '<div class="brow bfr"><span class="bcode">' + c.code.slice(0, 2) + '99</span><button type="button" class="bname" data-o="x' + c.code + '" aria-expanded="' + fo + '">' + tri(fo) + 'Fringes · from the ticked boxes</button><span class="bgap"></span>' + '<span class="bn bt" data-fr="' + c.t + '|' + c.code + '">' + esc(frTotal(c)) + '</span><span></span><span></span><span></span></div>';
      if (fo) h += '<div class="bopen"><div class="brow bfrh"><span></span><span></span><span class="bg4"></span><span>RATE</span><span class="bn">TICKED LINES</span><span class="bn">AMOUNT</span></div>' + c.fr.map(function (w) { return '<div class="brow bfrl"><span class="bcode">' + esc(w.c) + '</span><span class="bdesc">' + esc(w.d) + '</span><span class="bg4"></span><span>' + (/^f/.test(w.k) ? pct(w.f || 0) : '') + '</span>' + n('G:' + c.t + ':' + w.r) + n('H:' + c.t + ':' + w.r) + n('L:' + c.t + ':' + w.r, 'bloc') + '<span></span><span></span></div>'; }).join('') + '</div>';
    }
    return h + '<div class="brow bctot"><span></span><span class="bname">' + esc(c.name) + ' TOTAL</span><span class="bgap"></span>' + n('c:' + c.code, 'bt') + n('cl:' + c.code, 'bloc') + '<span></span>' + n('ci:' + c.code, 'binc') + '</div>';
  }
  function frTotal(c) { var v = 0; c.fr.forEach(function (w) { v += +B.c.tabs[c.t].H[w.r] || 0; }); return money(v); }
  function contParts() { var s = String(B.d.cont.s), m = s.charAt(0); return { m: m || B.contMode || 'p', v: s.slice(2) }; }
  function contText() {                                // never to be misread: "5% = $5,578.83" or "$5,000.00 = 4.5%"
    var s = String(B.d.cont.s), v = Number(s.slice(2)), base = B.c.total - B.c.cont, p, r; if (s === '') return '';
    if (s.charAt(0) === 'p') return v + '% = ' + money2(B.c.cont);
    p = base ? v / base * 100 : 0; r = Math.round(p * 10) / 10 || Math.round(p * 1000) / 1000;
    return money2(v) + (base ? ' = ' + r + '%' : '');
  }
  function contBox(q) {
    var b = function (m, t, n) { return '<button type="button" data-cm="' + m + '" aria-pressed="' + (q.m === m) + '" aria-label="' + n + '">' + t + '</button>'; };
    return '<input class="bin sm" id="contV" inputmode="decimal" autocomplete="off" value="' + esc(raw('cont', q.v)) + '" placeholder="Not set yet" aria-label="Contingency"><span class="bseg" role="group" aria-label="Percent or dollars">' + b('p', '%', 'Percent') + b('d', '$', 'Dollars') + '</span>';
  }
  function contRow() {                                 // percent or dollars, typed here; it counts in the budget total
    var q = contParts(), can = editable() && B.d.cont.e, ed = can && boxes(), tap = can && phone();
    return '<div class="brow brec bcont' + (tap ? ' btap" data-ed="k|0' : '') + '"><span class="bname">7000 Contingency' + (tap ? pen('k|0', 'Contingency') : '') + '</span><span class="bgap bcontin">' + (ed ? contBox(q) : '') + '<b class="bct" data-n="ct:">' + esc(contText()) + '</b></span>' + n('K:cont', 'bt') + n('KL:cont', 'bloc') + '<span></span><span></span></div>';
  }
  function setCont(m, raw) {
    var el = document.getElementById('contV'), e = '', to = /%/.test(raw) ? 'p' : /\$/.test(raw) ? 'd' : m;      // "5%" is a percent and "$5000" is dollars, whatever was chosen before
    if (to !== m) { m = to; host.querySelectorAll('[data-cm]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-cm') === m)); }); }
    var s = String(raw).replace(/[$,%\s]/g, ''), v = Number(s);
    if (s !== '' && (!isFinite(v) || v < 0)) e = 'Contingency must be a number.'; else if (m === 'p' && v > 100) e = 'Contingency cannot be more than 100%. For dollars, press $.';
    if (el) el.classList.toggle('bbad', !!e);
    if (e) { B.err = e + ' Not counted until it is fixed.'; B.badKey = 'cont'; bar(); return; }
    if (B.badKey === 'cont') { B.err = ''; B.badKey = ''; }
    B.contMode = m; set('k', 0, 'cont', s === '' ? '' : m + ':' + (m === 'p' ? Math.round(v * 1000) / 1000 : Math.round(v * 100) / 100)); if (s === '') B.contMode = m; numbers();
  }

  // ---- the panel on a phone (Change 675): one line at a time, large boxes. Its boxes carry the same data-e marks as the table's, so typing goes through the same onType, clean, set and save.
  // B.ed = { id: '1|17' a line, 'k|0' contingency, 'f1:15' / 'i1:15' the ticks of a group; was: what each touched field held before; raw: what was typed, letter by letter }
  function pen(id, name) { return '<button type="button" class="bpen" data-ed="' + id + '" aria-label="Change ' + esc(name) + '">✎\uFE0E</button>'; }
  function opens(w) { return !!((w.e || 0) & 31) || !!(w.ad && !w.G); }
  function tapTicks(g, k) { return editable() && phone() && marks(g, k).rows.some(function (w) { return (w.e || 0) & (k === 't' ? 32 : 64); }); }
  function raw(k, v) { return B.ed && k in B.ed.raw ? B.ed.raw[k] : v; }
  function edKind() { return /^[fi]\d/.test(B.ed.id) ? B.ed.id.charAt(0) : B.ed.id.charAt(0) === 'k' ? 'k' : 'l'; }
  function edLine() { var p = B.ed.id.split('|'); return find(B.d, +p[0], +p[1]); }
  function groupWith(t, r) { return Object.keys(B.groups).map(function (k) { return B.groups[k]; }).filter(function (g) { return g.t === t && g.lines.some(function (w) { return w.r === r; }); })[0]; }
  function edField(label, html) { return '<div class="edf"><span class="edl">' + label + '</span>' + html + '</div>'; }
  function edGlob(t, w, f, sug) {                       // amount or rate: follows Globals, or typed by hand
    var id = t + '|' + w.r + '|' + f, cur = get(w, f), p = typeof cur === 'string' && part(cur), say = function (l) { return f === 'amt' ? dayText(l) : screenName(part(l).n) + ' ' + part(l).v; }, strict = f === 'amt' && w.k === 'N', o = '';
    if (p) o = '<button type="button" class="bglob" ' + (strict ? 'disabled' : 'data-own="' + id + '"') + '>🌐 ' + esc(say(cur)) + (strict ? '' : '<em>Type my own</em>') + '</button>';
    else if (!strict) o = '<input class="bin" inputmode="decimal" autocomplete="off" data-e="' + id + '" value="' + esc(raw(id, cur)) + '"' + (f === 'rate' ? ' placeholder="$"' : '') + ' aria-label="' + (f === 'amt' ? 'Amount' : 'Rate') + '">' + (sug ? '<button type="button" class="bglob" data-use="' + id + '">🌐 Use Globals: ' + esc(say(sug)) + '</button>' : '');
    if (f === 'amt' && w.k === 'C') return o;
    var L = (f === 'amt' ? B.d.g.days : B.d.g.rates).filter(function (l) { return f !== 'amt' || w.k === 'A' || !/\d\.\d+$/.test(l); }).map(function (l) { return [l, screenName(part(l).n) + ' · ' + (f === 'amt' ? dayText(l) : part(l).v)]; });
    return o + '<select class="bin" data-e="' + id + '" aria-label="' + (f === 'amt' ? 'Amount' : 'Rate') + ' from Globals">' + opts([['', 'Choose from Globals…']].concat(L), p ? cur : '') + '</select>';
  }
  function edTotal() { if (!B.ed) return ''; var k = edKind(); return k === 'k' ? num('K:cont') : k === 'l' ? num('G:' + B.ed.id.replace('|', ':')) : num('g:' + B.ed.id.slice(1)); }
  function edErr() { return B.err ? '<div class="gerr" role="alert">' + esc(B.err) + '</div>' : ''; }
  function panel() {
    if (!B.ed) return ''; var k = edKind(), name = '', sub = '', h = '', p = B.ed.id.split('|');
    if (k === 'k') { name = '7000 Contingency'; h = edField('Percent or dollars', '<div class="edcont">' + contBox(contParts()) + '</div><b class="bct" data-n="ct:">' + esc(contText()) + '</b>'); }
    else if (k === 'l') {
      var t = +p[0], w = edLine(), g = groupWith(t, w.r), e = w.e || 0, id = t + '|' + w.r + '|'; name = w.c + ' ' + String(w.d || g.name || '').trim(); sub = [w.p, e & 2 ? '' : w.u].filter(Boolean).join(' · ');
      if (e & 16) h += edField('Description', '<input class="bin" data-e="' + id + 'desc" value="' + esc(raw(id + 'desc', w.d === undefined ? '' : w.d)) + '" maxlength="120" autocomplete="off" aria-label="Description">');
      if (e & 1) h += edField('Amount', edGlob(t, w, 'amt', dayFor(w)));
      if (e & 2) h += edField('Unit', '<select class="bin" data-e="' + id + 'unit" aria-label="Unit">' + opts((UNITS.indexOf(w.u || '') < 0 ? [[w.u || '', w.u || '—']] : []).concat(UNITS.map(function (u) { return [u, u]; })), w.u || '') + '</select>');
      if (e & 4) h += edField('X', '<input class="bin" inputmode="decimal" autocomplete="off" data-e="' + id + 'x" value="' + esc(raw(id + 'x', w.x === undefined ? '' : w.x)) + '" aria-label="X">' + tw(t, w.r));
      if (e & 8) h += edField('Rate', edGlob(t, w, 'rate', rateFor(w, tierOf(g))));
      if (w.ad && !w.G) h += '<button type="button" class="gback edrm" data-rm="' + B.ed.id + '">Remove this line</button>';
    } else { var q = B.groups[B.ed.id.slice(1)]; name = q.code + ' ' + String(q.name || '').trim(); h = tickList(q, k === 'f' ? 't' : 'i', true); }
    return '<div class="edwrap"><div class="edpan" role="dialog" aria-modal="true" aria-label="' + esc(name) + '"><div class="edtop"><button type="button" class="gback" id="edNo">Cancel</button><div class="edsum"><span>' + esc(name) + '</span><strong data-tot="1">' + esc(edTotal()) + '</strong></div><button type="button" class="gsave" id="edOk">Done</button></div><div class="edbody"><div id="edErr">' + edErr() + '</div>' + (sub ? '<div class="edsub">' + esc(sub) + '</div>' : '') + h + '</div></div></div>';
  }
  function edOpen(id) { if (!editable() || B.line || B.leave) return; if (B.badKey) { bar(); return; } B.err = ''; B.ed = { id: id, was: {}, raw: {}, mode: B.contMode }; if (edKind() === 'l') B.ed.c0 = edLine().c; paint(); var d = host.querySelector('.edpan'); if (d) { d.classList.add('up'); d.tabIndex = -1; d.focus({ preventScroll: true }); } }
  function edNote(t, r, f) { if (!B.ed) return; var k = t + '|' + r + '|' + f; if (!(k in B.ed.was)) B.ed.was[k] = get(find(B.d, t, r), f); }
  function edClose() { B.ed = null; if (B.badKey) { B.badKey = ''; } B.err = ''; paint(); }
  function edCancel() { var was = B.ed.was, m = B.ed.mode; B.ed = null; Object.keys(was).forEach(function (k) { var p = k.split('|'); set(tn(p[0]), +p[1], p[2], was[k]); }); B.contMode = m; edClose(); }
  function edDone() { if (B.badKey) { bar(); return; } edClose(); }
  function fit() {                                      // the part of the screen that the phone's keyboard leaves free: the panel and the windows live inside it
    var v = window.visualViewport, st = document.documentElement.style; if (!v) return;
    st.setProperty('--vt', Math.round(v.offsetTop) + 'px'); st.setProperty('--vh', Math.round(v.height) + 'px');
    var a = document.activeElement; if (B && B.ed && a && a.closest && a.closest('.edbody') && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' });
  }
  var ALL = '<button type="button" class="gback" id="bOpen">Open all</button><button type="button" class="gback" id="bClose">Close all</button>';
  function sheetHtml() {
    var loc = B.d.g.cur || 'LOCAL', h = '<div class="brow bhead"><span>CODE</span><span>DESCRIPTION</span><span>PHASE</span><span>AMOUNT</span><span>UNIT</span><span>X</span><span>RATE</span><span class="bn">SUB-TOTAL</span><span class="bn">TOTAL</span><span class="bn">' + esc(loc) + '</span><span>FRINGES</span><span>INCENTIVE</span></div>';
    SECS.forEach(function (s, i) {
      var op = !!B.open['s' + i];
      h += '<div class="brow bsec"><button type="button" class="bname" data-o="s' + i + '" aria-expanded="' + op + '">' + tri(op) + esc(s.toUpperCase()) + '</button><span class="bgap"></span>' + n('s:' + i, 'bt') + n('sl:' + i, 'bloc') + '<span></span>' + n('si:' + i, 'binc') + '</div>';
      if (op) h += B.cats[i].map(catHtml).join('');
    });
    var rec = function (lab, a, b, cls) { return '<div class="brow brec ' + (cls || '') + '"><span class="bname">' + lab + '</span><span class="bgap"></span>' + a + b + '<span></span><span></span></div>'; };
    h += '<div class="bsp"></div>' + SECS.map(function (s, i) { return rec(esc(s), n('s:' + i, 'bt'), n('sl:' + i, 'bloc')); }).join('') +
      contRow() +
      rec('BUDGET TOTAL', n('T:total', 'bt'), n('TL:total', 'bloc'), 'big') + rec('Less anticipated incentives', n('T:less', 'bt'), n('TL:less', 'bloc'), 'inc') + rec('NET AFTER INCENTIVES', n('T:grand', 'bt'), n('TL:grand', 'bloc'), 'big');
    return '<div class="btools">' + (touch() ? '' : ALL) + '<button type="button" class="gback" data-ap="print">🖨 Print or save as PDF</button></div>' +
      (phone() && B.d.canEdit ? '<div class="gp small">Tap a line with ✎\uFE0E to change it.</div>' : '') +
      '<div class="bsheet" id="bsheet" tabindex="0" aria-label="Budget sheet"><div class="bgrid">' + h + '</div></div>';
  }
  function box(l, v) { return '<div class="gbox"><span class="gl">' + esc(l) + '</span><strong>' + esc(v === '' || v == null ? NS : v) + '</strong></div>'; }
  function generalHtml() {
    var q = FxApi.pre.get('globals'), g = q && q.v, o = g ? g.overview : {}, f = B.d.g, un = [], load = !g ? 'Loading…' : '';
    if (g) (g.unions.local || []).concat(g.unions.us || []).forEach(function (u) { if (u.on) un.push(u.name); });
    var pills = '<div class="gpills">' + STEPS.map(function (s, i) { return '<button type="button" class="gpill' + (i === B.step ? ' on' : '') + '" data-bs="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div>';
    if (B.step === 6) return pills + '<div class="gcard"><h2>' + esc(STEPS[6]) + '</h2>' + AP.step() + '</div>';
    if (B.step) return pills + '<div class="gcard"><h2>' + esc(STEPS[B.step]) + '</h2><p class="gp">' + esc({ 1: 'Upload the script or a Movie Magic file.', 2: 'The cast and extras found in the script.', 3: 'The locations found in the script.', 4: 'Things to look at before the budget goes for approval.', 5: 'Choose the fringes and build the budget from Globals and the script.' }[B.step]) + '</p><div>' + NEXT + '</div></div>';
    return pills + '<div class="gcard"><h2>General</h2><div class="gg">' + '<div class="gbox btotal"><span class="gl">BUDGET TOTAL</span><strong>' + n('T:total') + '</strong><span class="sub">' + n('TL:total') + ' ' + esc(f.cur) + '</span></div>' +
      '<div class="gbox"><span class="gl">ANTICIPATED INCENTIVES</span><strong>' + n('T:less') + '</strong></div><div class="gbox"><span class="gl">NET AFTER INCENTIVES</span><strong>' + n('T:grand') + '</strong></div></div>' +
      '<div class="gg">' + box('Location', f.loc) + box('Start', load || o.start) + box('End', load || o.end) + f.days.map(function (l) { return box(part(l).n.replace(/^Pro\b/, 'Production').replace(/D(ay)$|W(eek)$/, function (x) { return x.toLowerCase(); }) + 's', part(l).v); }).join('') + box('Unions', load || un.join(' · ')) + box('Currency', f.cur ? f.cur + ' · 1 USD = ' + Math.round(f.fx * 10000) / 10000 : '') + box('Status', window.FxApprove.words(AP.appr())) + '</div>' +
      '<h2>Rates</h2><div class="gg">' + f.rates.map(function (l) { return box(screenName(part(l).n), part(l).v); }).join('') + '</div>' +
      '<h2>Fringes</h2><div class="gg">' + f.fr.filter(function (x) { return x.n; }).map(function (x) { return box(x.n, pct(x.p)); }).join('') + '</div>' +
      '<div class="gbar"><button type="button" class="gsave" id="bGlob">Change in Globals</button></div></div>';
  }
  function statusHtml() {
    if (B.sent) return '<span class="gstat run" role="status">Saving…</span>';
    if (B.fail) return '<span class="gstat bad" role="alert">Not saved: ' + esc(B.fail) + ' What you typed is still here. ' + (B.conflict ? '<button type="button" class="wrongbtn" id="bReload">Reload the budget</button> ' : '<button type="button" class="wrongbtn" id="bTry">Try again</button>') + '</span>';
    if (dirty()) return '<span class="gdirty gstat">● Unsaved changes</span>';
    if (!B.savedAt && B.settle) return '<span class="gstat run" role="status">Checking the totals with the sheet…</span>';
    if (B.savedAt) return '<span class="gstat ok" role="status">✓ Saved at ' + esc(clock(B.savedAt)) + (B.savedNote ? '. ' + esc(B.savedNote) : '') + '</span>';
    return '<span class="gstat"></span>';
  }
  function barHtml() { return '<div class="gbar' + (touch() && B.tab === 'sheet' ? ' btouch' : '') + '">' + (touch() && B.tab === 'sheet' ? '<span class="ball">' + ALL + '</span>' : '') + (B.err ? '<div class="gerr" role="alert">' + esc(B.err) + '</div>' : '') + statusHtml() + (B.d.canEdit ? '<button type="button" class="gsave" id="bSave"' + (dirty() ? '' : ' disabled') + '>' + (busy() && dirty() ? 'Save next' : 'Save budget') + '</button>' : '') + '</div>'; }
  // ---- "+ Add a line" and taking an added line away (Change 641). The line goes into the budget and the cash flow together, or not at all. ----
  function lineHtmlBox() {
    var q = B.line, add = q.a === 'add';
    return '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="' + (add ? 'Add a line' : 'Remove this line') + '"><strong>' + (add ? 'Add a line to ' + esc(q.name) : 'Remove ' + esc(q.code) + ' ' + esc(q.name) + '?') + '</strong>' +
      (add ? '<p>It gets the next free number. It is added to the budget and to the cash flow at the same time.</p><label class="gf">What is it for?<input id="lnName" maxlength="120" autocomplete="off" value="' + esc(q.desc || '') + '"' + (q.busy ? ' disabled' : '') + '></label>' : '<p>It is taken out of the budget and the cash flow. This only works while it holds no money.</p>') +
      (q.err ? '<div class="gerr" role="alert">' + esc(q.err) + '</div>' : '') + '<div class="gdbtn">' + (q.busy ? '<span class="gstat run" role="status">' + (add ? 'Adding the line and checking every amount' : 'Removing the line and checking every amount') + '… This takes about a minute. Keep this page open.</span>' : '<button type="button" class="gsave" id="lnGo">' + (add ? 'Add the line' : 'Remove it') + '</button><button type="button" class="gback" id="lnNo">Cancel</button>') + '</div></div></div>';
  }
  function lineGo() {
    var q = B.line, mine = B, add = q.a === 'add'; if (!q || q.busy) return;
    if (add) { q.desc = document.getElementById('lnName').value.trim(); if (!q.desc) { q.err = 'Write a name for the new line first.'; paint(); return; } }
    q.busy = true; q.err = ''; paint();
    (add ? FxApi.addLine(q.t, q.cat, q.under, q.desc) : FxApi.removeLine(q.t, q.code)).then(function (r) {
      FxApi.pre.forget('budget'); if (B !== mine) return;
      if (!r || !r.ok) { q.busy = false; q.err = r && r._net ? 'No answer came back, so it is not certain that this worked. Reload the budget and look before you try again.' : (r && r.error) || 'That did not work.'; paint(); return; }
      return FxApi.budgetGet().then(function (d) {
        if (B !== mine) return; B.line = null;
        if (!d || !d.ok) { B.fail = 'The line was ' + (add ? 'added' : 'removed') + ', but the budget could not be loaded again.'; B.conflict = true; paint(); return; }
        var at = add ? r.row : q.r, o = {}; Object.keys(B.open).forEach(function (k) { var m = /^([gfi])(\d):(\d+)$/.exec(k), n = m && +m[3]; o[m && +m[2] === q.t && n >= at ? m[1] + m[2] + ':' + (n + (add ? 1 : -1)) : k] = B.open[k]; }); B.open = o; B.tier = {};
        FxApi.pre.put('budget', d); take(d, true); B.savedAt = new Date(); B.savedNote = r.code + (add ? ' was added.' : ' was removed.'); paint();
      });
    });
  }
  function modal() {
    if (B.line) return lineHtmlBox();
    if (!B.leave) return panel();
    if (B.leaveSend) return AP.leaveBox();
    return '<div class="gmodal"><div class="gdlg" role="dialog" aria-label="' + (B.leaveBusy ? 'A save is still running' : 'Save your budget first?') + '">' + (B.leaveBusy ? '<strong>A save is still running</strong><p>Your changes are being saved right now. If you leave before it finishes, it may not be saved.</p><div class="gdbtn"><button id="lvWait" class="gsave">Wait for it</button><button id="lvGo" class="gback">Leave anyway</button></div>'
      : '<strong>Save your budget first?</strong><p>You changed the budget but have not saved.</p><div class="gdbtn"><button id="lvSave" class="gsave">Save and go</button><button id="lvDrop" class="gback">Don\'t save</button><button id="lvStay" class="gback">Stay here</button></div>') + '</div></div>';
  }
  function view() {
    if (!B || (!B.d && !B.error)) return '<div class="loadbox" role="status"><div class="spin"></div><div>Loading your budget…</div></div>';
    if (!B.d) return '<div class="gerr">' + esc(B.error) + '</div>' + (B.notAllowed ? '' : '<div class="tryrow"><button class="bigbtn" id="bRetry">Try again</button>' + FxReport.link(B.error) + '</div>');
    return '<div class="bwrap"><div class="tabs"><button class="tab' + (B.tab === 'info' ? ' on' : '') + '" data-bt="info">General Info</button><button class="tab' + (B.tab === 'sheet' ? ' on' : '') + '" data-bt="sheet">Budget</button></div>' +
      AP.strip() + (B.d.viewOnly ? '<div class="gnote2">👁 Support view only. Nothing here can be changed.</div>' : '') +
      (B.bad.length ? '<div class="gnote2" id="bBad">' + B.bad.length + ' total' + (B.bad.length > 1 ? 's' : '') + ' on this page did not match the sheet. The sheet\'s numbers are shown and the Studio has been told.</div>' : '') +
      '<div id="bbarwrap" class="bbar">' + (B.tab === 'review' ? '' : barHtml()) + '</div>' + (B.tab === 'review' ? AP.view() : B.tab === 'info' ? generalHtml() : sheetHtml()) + modal() + '</div>';
  }
  function paint() {
    if (!host) return; var nt = document.getElementById('apNote'); if (nt && B && B.rv) B.rv.note = nt.value;                 // a note being written survives a redraw
    var ln = document.getElementById('lnName'); if (ln && B && B.line) B.line.desc = ln.value;                             // and the name of a new line
    var s = document.getElementById('bsheet'), x = s ? [s.scrollLeft, s.scrollTop] : null, eb = host.querySelector('.edbody'), et = eb ? eb.scrollTop : 0, a = document.activeElement, f = a && host.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) ? (a.id ? '#' + a.id : a.hasAttribute('data-e') ? 'input[data-e="' + a.getAttribute('data-e') + '"]' : '') : '', c = f && a.type !== 'checkbox' ? [a.selectionStart, a.selectionEnd] : null;
    host.innerHTML = view(); s = document.getElementById('bsheet'); if (s && x) { s.scrollLeft = x[0]; s.scrollTop = x[1]; }
    eb = host.querySelector('.edbody'); if (eb) eb.scrollTop = et; document.documentElement.classList.toggle('edlock', !!(B && B.ed));
    if (B && B.ed) { var bad = B.badKey === 'cont' ? document.getElementById('contV') : B.badKey && host.querySelector('.edpan input[data-e="' + B.badKey + '"]'); if (bad) bad.classList.add('bbad'); }
    if (f && (B && (B.ed || B.line))) { var e2 = host.querySelector(f); if (e2) { e2.focus({ preventScroll: true }); try { if (c) e2.setSelectionRange(c[0], c[1]); } catch (z) {} } }
    host.querySelectorAll('[data-some]').forEach(function (c) { c.indeterminate = true; });
  }
  // the bar is only drawn again when it says something else: otherwise the Save button was replaced under the finger and the first click did nothing (679)
  function bar() { var w = document.getElementById('bbarwrap'), e = document.getElementById('edErr'), k = document.getElementById('edOk'), h; h = B.tab === 'review' ? '' : barHtml(); if (w && w._h !== h) { w.innerHTML = h; w._h = h; } if (e) e.innerHTML = edErr(); if (k) k.disabled = !!B.badKey; }
  function numbers() {
    if (!host) return;
    host.querySelectorAll('[data-n]').forEach(function (e) { var v = num(e.getAttribute('data-n')); if (e.textContent !== v) e.textContent = v; });
    host.querySelectorAll('[data-fr]').forEach(function (e) { var p = e.getAttribute('data-fr').split('|'), c = B.cats[+p[0]].filter(function (q) { return q.code === p[1]; })[0]; e.textContent = frTotal(c); });
    host.querySelectorAll('[data-tw]').forEach(function (e) { var p = e.getAttribute('data-tw').split('|'), h = twHtml(+p[0], +p[1]); if (e.innerHTML !== h) e.innerHTML = h; });
    host.querySelectorAll('[data-tot]').forEach(function (e) { e.textContent = edTotal(); });
    bar();
  }
  function redrawRow(t, r) { if (B.ed) { paint(); return; } var e = host.querySelector('[data-row="' + t + '|' + r + '"]'), g = null; Object.keys(B.groups).forEach(function (k) { if (B.groups[k].t === t && B.groups[k].lines.some(function (w) { return w.r === r; })) g = B.groups[k]; }); if (e && g) e.outerHTML = lineHtml(t, find(B.d, t, r), g, tierOf(g)); numbers(); }

  // ---- typing ----
  function clean(f, raw, w) {                        // -> {v} or {e: what is wrong}
    if (f === 'unit') return { v: raw }; if (f === 'desc') return raw.trim() ? { v: raw.trim() } : { e: 'The description cannot be empty.' };
    var s = String(raw).replace(/[$,\s]/g, ''); if (s === '') return { v: '' };
    if (part(raw)) return { v: raw };
    var v = Number(s); if (!isFinite(v) || v < 0) return { e: (f === 'amt' ? 'Amount' : f === 'x' ? 'X' : 'Rate') + ' must be a number.' };
    if (f === 'amt' && w.k !== 'C' && w.k !== 'A' && Math.floor(v) !== v) return { e: 'Amount must be a whole number. Put the part in X instead (for half, X = 0.5).' };
    if (f === 'amt' && w.k !== 'C' && w.k !== 'A' && v >= 1000 && /#,##0/.test(w.cf || '')) return { e: 'Amount must be under 1,000 on this line. Use X for more.' };
    return { v: f === 'amt' && typeof w.a === 'string' && !part(w.a) ? s : v };
  }
  function onType(e) {
    var el = e.target, d = el.getAttribute && el.getAttribute('data-e'); if (el.id === 'contV') { edNote('k', 0, 'cont'); if (B.ed) B.ed.raw.cont = el.value; return setCont(contMode(), el.value); } if (!d) return;
    var p = d.split('|'), t = +p[0], r = +p[1], w = find(B.d, t, r), sel = el.tagName === 'SELECT', q = clean(p[2], el.value, w);
    if (sel && e.type === 'input') return;
    if (sel && p[2] !== 'unit' && !el.value) return;
    if (B.ed) { edNote(t, r, p[2]); if (sel) delete B.ed.raw[d]; else B.ed.raw[d] = el.value; }
    el.classList.toggle('bbad', !!q.e);
    if (q.e) { B.err = q.e + ' Not counted until it is fixed.'; B.badKey = d; bar(); return; }
    if (B.badKey === d) { B.err = ''; B.badKey = ''; }
    set(t, r, p[2], q.v);
    if (e.type === 'change' && !(B.ed && !sel)) redrawRow(t, r); else numbers();
  }
  function contMode() { var b = host.querySelector('[data-cm][aria-pressed="true"]'); return b ? b.getAttribute('data-cm') : 'p'; }
  function onTick(el) {
    var p = el.getAttribute('data-t').split('|'), g = B.groups[p[0]], f = p[1], k = f.charAt(0) === 'f' ? 't' : 'i';
    marks(g, k).rows.forEach(function (w) { edNote(g.t, w.r, f); set(g.t, w.r, f, el.checked); }); paint();
  }
  function onClick(e) {
    var el = e.target.closest ? e.target.closest('button,[data-o],[data-ed]') : null; if (!el || !B || !host.contains(el)) return;
    var a = function (x) { return el.getAttribute(x); }, q;
    if (B.d && AP.onClick(el)) return;
    if (a('data-ed')) { edOpen(a('data-ed')); return; }
    if (a('data-o')) { B.open[a('data-o')] = !B.open[a('data-o')]; paint(); return; }
    if (a('data-unlock')) { var mu = B; var gl = FxApi.pre.get('globals'), lk = gl && gl.v && gl.v.locks; FxUnlock.open('budget', { budget: true, contracts: !!(lk && lk.contracts), out: lk ? lk.out : 0 }, function () { if (B === mu) { B.d = null; B.srv = null; B.hist = null; B.apMsg = ''; paint(); refreshAll(mu); } }); return; }
    if ((q = a('data-add')) || a('data-rm')) {
      if (dirty() || busy()) { B.err = 'Save your changes first. Then add or remove a line.'; bar(); return; }
      B.ed = null;
      if (q) { q = q.split('|'); var ag = B.cats[+q[0]].filter(function (c) { return c.at === q[1]; })[0], gg = q[2] && ag.groups.filter(function (x) { return x.code === q[2]; })[0]; B.line = { a: 'add', t: +q[0], cat: q[1], under: q[2], name: String((gg || ag).name || '').trim() }; }
      else { q = a('data-rm').split('|'); var rw = find(B.d, +q[0], +q[1]); B.line = { a: 'rm', t: +q[0], r: +q[1], code: rw.c, name: String(rw.d || '').trim() }; }
      B.err = ''; paint(); var li = document.getElementById('lnName'); if (li) li.focus(); return;
    }
    if (a('data-bt')) { if (B.rv && B.rv.busy) return; if (B.tab === 'review') AP.leaving(); B.tab = a('data-bt'); B.rv = null; paint(); return; }
    if (a('data-bs')) { B.step = +a('data-bs'); paint(); if (B.step === 6 && !B.hist) AP.loadHist(); return; }
    if ((q = a('data-cm'))) {                          // % <-> $: the same money, written the other way
      if (q === contMode()) return; edNote('k', 0, 'cont'); var cv = document.getElementById('contV'), base = B.c.total - B.c.cont, to = '';
      if (cv.value !== '' && B.badKey !== 'cont') to = q === 'd' ? String(Math.round(B.c.cont * 100) / 100) : base ? String(Math.round(B.c.cont / base * 100000) / 1000) : '';
      host.querySelectorAll('[data-cm]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-cm') === q)); });
      cv.value = to; if (B.ed) B.ed.raw.cont = to; setCont(q, to); return;
    }
    if ((q = a('data-x1'))) {                          // the same as typing 1 in X
      var ac = document.activeElement; if (ac && host.contains(ac) && ac.tagName === 'INPUT') ac.blur();       // what was being typed is taken first
      q = q.split('|'); var xk = q.join('|') + '|x'; edNote(+q[0], +q[1], 'x'); if (B.ed) delete B.ed.raw[xk]; if (B.badKey === xk) { B.err = ''; B.badKey = ''; }
      set(+q[0], +q[1], 'x', 1); redrawRow(+q[0], +q[1]); if (!B.ed) { var xi = host.querySelector('input[data-e="' + xk + '"]'); if (xi) xi.focus({ preventScroll: true }); } return;
    }
    if ((q = a('data-own'))) { q = q.split('|'); var w = find(B.d, +q[0], +q[1]); if (q[2] === 'amt' && w.k === 'N') { B.err = 'This line only works with a Globals choice. Pick one from the ▾ list.'; bar(); return; } edNote(+q[0], +q[1], q[2]); if (B.ed) delete B.ed.raw[q.join('|')]; set(+q[0], +q[1], q[2], M.value(part(get(w, q[2])).v)); redrawRow(+q[0], +q[1]); var i = host.querySelector('input[data-e="' + q.join('|') + '"]'); if (i) { i.focus(); i.select(); } return; }
    if ((q = a('data-use'))) { q = q.split('|'); var w2 = find(B.d, +q[0], +q[1]), g = Object.keys(B.groups).map(function (k) { return B.groups[k]; }).filter(function (x) { return x.lines.indexOf(w2) >= 0; })[0]; edNote(+q[0], +q[1], q[2]); if (B.ed) { delete B.ed.raw[q.join('|')]; if (B.badKey === q.join('|')) { B.err = ''; B.badKey = ''; } } set(+q[0], +q[1], q[2], q[2] === 'amt' ? dayFor(w2) : rateFor(w2, tierOf(g))); redrawRow(+q[0], +q[1]); return; }
    switch (el.id) {
      case 'edOk': edDone(); break;
      case 'edNo': edCancel(); break;
      case 'lnGo': lineGo(); break;
      case 'lnNo': B.line = null; paint(); break;
      case 'bOpen': SECS.forEach(function (_, i) { B.open['s' + i] = true; B.cats[i].forEach(function (c) { B.open['c' + c.code] = B.open['x' + c.code] = true; c.groups.forEach(function (x) { B.open['g' + x.id] = true; }); }); }); stay(); break;
      case 'bClose': B.open = {}; paint(); toSheet(); break;
      case 'bSave': case 'bTry': save(); break;
      case 'bReload': reload(); break;
      case 'bRetry': open(host); break;
      case 'bGlob': if (window.FxApp) window.FxApp.leave('Globals'); break;
      case 'lvSave': B.after = B.leave; B.leave = ''; save(); paint(); break;
      case 'lvDrop': var to = B.leave; B.leave = ''; B.d = copy(B.srv); B.edits = {}; B.base = {}; B.fail = ''; finish(to); break;
      case 'lvStay': case 'lvWait': B.leave = ''; B.leaveBusy = B.leaveSend = false; paint(); break;
      case 'lvGo': var t2 = B.leave; B.leave = ''; B.leaveBusy = B.leaveSend = false; finish(t2); break;
    }
  }
  // Open all: the row at the top stays where it is, although hundreds of lines appear above it. Close all: back to the top of the budget, never an empty part of the page.
  function edge() { var s = document.getElementById('bsheet'), w = document.getElementById('bbarwrap'); return inner(s) ? s.getBoundingClientRect().top : w ? w.getBoundingClientRect().bottom : 0; }
  function inner(s) { return !!s && s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY); }
  function stay() {
    var top = edge(), el = Array.from(host.querySelectorAll('.bsheet [data-o]')).filter(function (x) { return x.getBoundingClientRect().top >= top; })[0], k = el && el.getAttribute('data-o'), y = el && el.getBoundingClientRect().top; paint();
    el = k && Array.from(host.querySelectorAll('.bsheet [data-o]')).filter(function (x) { return x.getAttribute('data-o') === k; })[0]; if (!el) return;
    var d = el.getBoundingClientRect().top - y, s = document.getElementById('bsheet'); if (inner(s)) s.scrollTop += d; else if (d) window.scrollBy(0, d);
  }
  function toSheet() { var s = document.getElementById('bsheet'), w = document.getElementById('bbarwrap'); if (!s || !w) return; s.scrollTop = 0; var d = s.getBoundingClientRect().top - w.getBoundingClientRect().bottom - 8; if (d < 0) window.scrollBy(0, d); }
  function onChange(e) {
    var el = e.target, id = el.getAttribute('data-tier');
    if (el.hasAttribute('data-t')) return onTick(el);
    if (id !== null) { var g = B.groups[id]; B.tier[id] = el.value; if (el.value) g.lines.forEach(function (w) { var l = phaseKey(w.p) && rateFor(w, el.value); if (l && w.e & 8) set(g.t, w.r, 'rate', l); }); paint(); return; }
    onType(e);
  }

  // ---- load, save ----
  function take(d, wait) { if (d.appr && window.FxApp && window.FxApp.budget) window.FxApp.budget(d.appr); if (!d.cont) d.cont = { s: d.top.cont === '' ? '' : 'd:' + d.top.cont, e: 0 }; B.srv = d; B.d = copy(d); keys().forEach(function (k) { var p = k.split('|'), w = find(B.d, tn(p[0]), +p[1]); if (w) put(w, p[2], B.edits[k]); }); outline(); check(wait); calc(); if (B.ed && (!d.canEdit || (edKind() === 'l' ? !edLine() || edLine().c !== B.ed.c0 && B.ed.c0 : edKind() !== 'k' && !B.groups[B.ed.id.slice(1)]))) { B.ed = null; B.err = B.badKey = ''; } }
  function typing() { var a = document.activeElement; return !!(a && host && host.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); }
  function show() { if (typing()) numbers(); else paint(); }
  function save() {
    if (!B || !B.d.canEdit) return Promise.resolve();
    if (B.err && B.badKey) { B.after = ''; paint(); return Promise.resolve(); }
    if (B.sent) { B.again = true; bar(); return Promise.resolve(); }
    var L = pending(); if (!L.length) { settle(); return Promise.resolve(); }
    B.sent = {}; L.forEach(function (k) { B.sent[k] = B.edits[k]; }); B.fail = ''; B.conflict = false; B.err = ''; bar();
    var mine = B, ch = L.map(function (k) { var p = k.split('|'); return { t: p[0] === 'k' ? 'k' : +p[0], r: +p[1], f: p[2], c: p[0] === 'k' ? '7000' : find(B.d, tn(p[0]), +p[1]).c, b: B.base[k], v: B.edits[k] }; });
    return FxApi.saveBudget(ch).then(function (r) {
      if (B !== mine) { FxApi.pre.forget('budget'); return; }
      var sent = B.sent; B.sent = null;
      if (r && r.ok) {
        var d = copy(B.srv); Object.keys(r.tabs).forEach(function (t) { d.tabs[t] = r.tabs[t]; }); d.top = r.top; if (r.cont) d.cont = r.cont; B.apMsg = '';
        if ('k|0|cont' in sent && FxApi.pre.forget) FxApi.pre.forget('globals');
        Object.keys(sent).forEach(function (k) { var p = k.split('|'); if (same(B.edits[k], sent[k])) { delete B.edits[k]; delete B.base[k]; } else B.base[k] = get(find(d, tn(p[0]), +p[1]), p[2]); });   // typed again meanwhile: saved next
        B.savedNote = ''; B.settle = 0; take(d, true); FxApi.pre.put('budget', d); B.savedAt = new Date();
        var next = B.again; B.again = false; show();
        if ((next || B.after) && dirty()) return save();
        settle(); return;
      }
      B.fail = (r && r.error) || 'The save did not finish.'; B.conflict = !!(r && r.conflict); B.again = false; B.after = '';
      if (r && r.waiting) { refresh(); }
      if (r && (r.locked || r.waiting)) B.ed = null;
      if (r && r.locked) { B.srv.locked = B.d.locked = true; B.srv.canEdit = B.d.canEdit = false; paint(); } else bar();
    });
  }
  function settle() { var to = B.after; B.after = ''; if (to && !dirty() && !B.fail) finish(to); else bar(); }
  function finish(to) { var f = B.onLeave; if (f) f(to); }
  function reload() {                                // after "someone else changed": the sheet's new values become the starting point, what was typed stays
    var mine = B; B.fail = ''; B.conflict = false; bar();
    return FxApi.budgetGet().then(function (r) { if (B !== mine) return; if (!r || !r.ok) { B.fail = (r && r.error) || 'The budget could not be loaded.'; bar(); return; } keys().forEach(function (k) { var p = k.split('|'); B.base[k] = get(find(r, tn(p[0]), +p[1]), p[2]); }); FxApi.pre.put('budget', r); take(r); paint(); });
  }
  function refreshAll(mine) { FxApi.budgetGet().then(function (r) { if (B !== mine) return; if (!r || !r.ok) { B.error = (r && r.error) || 'The budget could not be loaded.'; paint(); return; } FxApi.pre.put('budget', r); take(r); paint(); }); }
  function refresh() { var mine = B; return FxApi.budgetGet().then(function (r) { if (!r || !r.ok) { if (B && B === mine && B.settle) { B.settle = 0; B.savedNote = ''; if (B.d) numbers(); } return; } FxApi.pre.put('budget', r); if (B !== mine || !B || !B.d || B.sent) return; take(r); show(); }); }
  // ---- Refresh (Change 682) ----
  function running() { return !!B && !!(B.sent || B.line && B.line.busy || B.rv && B.rv.busy || B.apBusy); }
  function groupKeys() { var n = {}, o = {}; Object.keys(B.groups || {}).forEach(function (id) { var g = B.groups[id], k = g.t + '|' + g.code; n[k] = (n[k] || 0) + 1; o[id] = k + '|' + n[k]; }); return o; }      // a sub-category by its code: its row moves when somebody adds a line
  function renew() {                                     // get now, show only when the app says so: opened groups, tab, place and anything typed meanwhile stay
    var mine = B; if (!B) return Promise.resolve({ ok: true });
    if (B.d && B.tab === 'review') return AP.renew();
    return Promise.all([FxApi.budgetGet(), FxApi.globalsGet()]).then(function (a) {
      var r = a[0], g = a[1]; if (!r || !r.ok) return r; if (!g || !g.ok) return g;
      if (B === mine && B.d && keys().some(function (k) { var p = k.split('|'), n; if (p[0] === 'k') return false; n = r.tabs[+p[0]].rows.filter(function (w) { return w.r === +p[1]; })[0]; return !n || n.c !== find(B.srv, +p[0], +p[1]).c; })) return { ok: false, error: 'Somebody added or removed a line while you were typing.' };
      return { ok: true, apply: function () {
        if (B !== mine || B.sent) return; FxApi.pre.put('budget', r); FxApi.pre.put('globals', g); if (!B.d) { open(host); return; }
        var was = groupKeys(), op = B.open, ti = B.tier, now = {}; B.apMsg = B.apErr = B.apSent = ''; B.hist = null; take(r);
        var ids = groupKeys(); Object.keys(ids).forEach(function (id) { now[ids[id]] = id; });
        B.open = {}; Object.keys(op).forEach(function (k) { var m = /^([gfi])(\d+:\d+)$/.exec(k), n = m && now[was[m[2]]]; if (!m) B.open[k] = op[k]; else if (n) B.open[m[1] + n] = op[k]; });
        B.tier = {}; Object.keys(ti).forEach(function (id) { if (now[was[id]]) B.tier[now[was[id]]] = ti[id]; });
        show(); if (B.tab === 'info' && B.step === 6) AP.loadHist();
      } };
    });
  }
  var wantAt = null;                                     // a new version was loaded: the place from before
  function keepAt() { if (!B || !B.d) return null; var s = document.getElementById('bsheet'), n = document.getElementById('apNote'); return { tab: B.tab, step: B.step, open: B.open, tier: B.tier, x: s ? s.scrollLeft : 0, y: s ? s.scrollTop : 0, note: n ? n.value : B.rv && B.rv.note || '', back: !!(B.rv && B.rv.back) }; }
  function boxTo(w) { var s = document.getElementById('bsheet'); if (s) { s.scrollLeft = w.x; s.scrollTop = w.y; } }
  function backTo(w) {
    if (w.tab === 'review') { AP.open(); if (B.rv) { B.rv.note = w.note; B.rv.back = w.back; } var t = document.getElementById('apNote'); if (t) t.value = w.note; return; }
    B.tab = w.tab === 'info' ? 'info' : 'sheet'; B.step = w.step || 0; B.open = w.open || B.open; B.tier = w.tier || {}; paint(); if (B.tab === 'info' && B.step === 6) AP.loadHist();
  }
  function open(el) {
    host = el; B = { d: null, srv: null, edits: {}, base: {}, sent: null, again: false, fail: '', conflict: false, err: '', badKey: '', error: '', open: { s0: true, s1: true, s2: true, s3: true }, tier: {}, tab: "sheet", step: 0, bad: [], badSig: '', savedAt: null, savedNote: '', settle: 0, leave: '', after: '', leaveBusy: false, onLeave: null };
    wire();
    var mine = B, t0 = Date.now(), first = function (r) { if (B !== mine) return; if (!r || !r.ok) { B.error = (r && r.error) || 'The budget could not be loaded.'; B.notAllowed = !!(r && r.notAllowed); paint(); return; } take(r); B.ms = Date.now() - t0; paint(); if (wantReview) { wantReview = false; AP.open(); } else if (wantAt) backTo(wantAt); wantAt = null; };
    var g = FxApi.pre.warm('globals', function () { return FxApi.globalsGet(); }); if (g && g.then) g.then(function () { if (B === mine && B.d && B.tab === 'info') paint(); });
    var c = FxApi.pre.get('budget'); if (c) { first(c.v); if (Date.now() - (c.at || 0) > 15000) refresh(); return; }
    paint(); (FxApi.pre.pending('budget') || FxApi.pre.warm('budget', function () { return FxApi.budgetGet(); })).then(first);
  }
  var wantReview = false;                              // Home asked for the review page
  var AP = window.FxApprove.make({ B: function () { return B; }, SECS: SECS, money: money, money2: money2, pct: pct, part: part, same: same, dayFor: dayFor, twice: twice, rateFor: rateFor, tierOf: tierOf, num: num, val: val, box: box, dirty: dirty, busy: busy, take: take, refresh: refresh, paint: function () { if (B && host) paint(); }, bar: bar, total: function () { return shown(B.c.total, B.c0.total, B.srv.top.total); } });
  var seen = null;                                     // turned sideways, or the keyboard came up: draw again only when phone <-> computer changes
  function turn() { fit(); if (B && host && B.d && seen !== null && seen !== phone()) paint(); seen = phone(); }
  if (window.addEventListener) { window.addEventListener('resize', turn); if (window.visualViewport) { visualViewport.addEventListener('resize', turn); visualViewport.addEventListener('scroll', fit); } }
  function wire() { fit(); seen = phone(); if (host._bw) return; host._bw = 1; host.addEventListener('click', onClick); host.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-x1]')) e.preventDefault(); }); host.addEventListener('input', function (e) { if (B && !e.target.hasAttribute('data-t') && !e.target.hasAttribute('data-tier')) onType(e); }); host.addEventListener('change', function (e) { if (B) onChange(e); }); }
  function guard(to, proceed) {                         // true = go on
    if (B && B.d && B.tab === 'review' && AP.unsent()) { B.leave = to; B.leaveSend = true; B.leaveBusy = false; B.onLeave = proceed; paint(); return false; }
    if (!B || !B.d || !B.d.canEdit) return true;
    if (dirty() || B.fail) { B.leave = to; B.leaveBusy = false; B.onLeave = proceed; paint(); return false; }
    if (B.sent) { B.leave = to; B.leaveBusy = true; B.onLeave = proceed; paint(); return false; }
    return true;
  }
  window.FxBudget = { running: running, renew: renew, keep: keepAt, scrollTo: boxTo, wantPlace: function (w) { wantAt = w; }, badBox: function () { return !!(B && B.badKey); }, reviewing: function () { return !!(B && B.d && B.tab === 'review'); }, open: open, review: function () { if (B && B.d) AP.open(); else wantReview = true; }, rehost: function (el) { host = el; wire(); paint(); }, guard: guard, dirty: dirty, busy: busy, pending: pending, refresh: refresh, isOpen: function () { return !!B; }, close: function () { B = null; host = null; document.documentElement.classList.remove('edlock'); },
    stepName: function () { return B ? (B.tab === 'info' ? 'General Info · ' + STEPS[B.step] : 'Budget') : ''; }, _state: function () { return B; } };
})();
