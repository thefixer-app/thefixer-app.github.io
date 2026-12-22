// The Fixer - the budget sheet's own maths, worked out in the browser while someone types (Change 636).
// Nothing here is invented: each line says which formula it uses (read from the sheet by the back end) and this file does what that formula does,
// including what it does badly (a decimal amount, a strict line). The sheet stays the authority: after a save every total is compared with the sheet's.
var FxBudgetMath = (function () {
  'use strict';
  function round(n, d) { var p = Math.pow(10, d); return (n < 0 ? -1 : 1) * Math.round(Math.abs(n) * p + 1e-7) / p; }
  // what the cell SHOWS (the sheet's formulas read the shown text, not the stored number)
  function text(v, fmt) {
    if (v === '' || v == null) return '';
    if (typeof v !== 'number') return String(v);
    if (/#,##0/.test(fmt || '')) {
      var d = (/\.(0+)/.exec(fmt) || [0, ''])[1].length, s = round(v, d).toFixed(d).split('.');
      return (/\$/.test(fmt) ? '$' : '') + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (s[1] ? '.' + s[1] : '');
    }
    return String(v);
  }
  function value(s) { var t = String(s).trim(); return t === '' ? 0 : /^-?\$?[\d,]*\.?\d+$|^-?\$?[\d,]+\.$/.test(t) ? Number(t.replace(/[$,]/g, '')) : NaN; }
  // how the sheet reads AMOUNT. kind L: the last run of digits of the shown text. kind N (strict): only text, a plain number is an error and the line counts $0. kind C: the plain number.
  // kind A (new shows, Change 640): a typed number as it is; of a Globals choice the number at its end, decimals too.
  function amount(row) {
    var v = row.a, t, m;
    if (row.k === 'A') { if (typeof v === 'number') return v; t = String(v == null ? '' : v).replace(/,/g, ''); m = /\d*\.?\d+$/.exec(t); return m ? Number(m[0]) : value(v || ''); }
    if (row.k === 'N') { if (typeof v === 'number' || v === '' || v == null) return NaN; m = /\d+$/.exec(v); return m ? Number(m[0]) : NaN; }
    if (row.k === 'C') return typeof v === 'number' ? v : value(v || '');
    t = text(v, row.cf); m = /\d+$/.exec(t); return m ? Number(m[0]) : value(typeof v === 'number' ? v : t);
  }
  function rate(row) { if (row.k === 'A' && typeof row.f === 'number') return row.f; var t = text(row.f, row.ff).replace(/,/g, ''), m = /\$([\d.]+)/.exec(t); return m ? value(m[1]) : value(t); }
  function line(row, mode) {
    if (row.w && mode && mode !== 'Both' && (mode === 'LP') === (row.s === 'OV')) return 0;      // the sheet's LP / Overview view hides this line
    var x = row.x === '' || row.x == null ? 0 : Number(row.x), n = amount(row) * x * rate(row);
    return isFinite(n) ? n : 0;
  }
  function clean(c) { return String(c || '').replace(/[^0-9\-]/g, ''); }
  function N(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }

  // m = { tabs:[{rows, inc:[rates], mode}], fr:[8 rates], top:{cats:[{c,sec}], cont, lessRefs}, fx } -> every number the sheet shows
  function compute(m) {
    var out = { tabs: [], cats: {}, inc: {}, sec: {}, secInc: {}, total: 0, less: 0, grand: 0 }, labels = {};
    m.tabs.forEach(function (tab) {
      var R = {}, G = {}, H = {}, S = {}, by = {}, tick = [];
      tab.rows.forEach(function (w) {
        R[w.r] = w; w._t = clean(w.c); w._p = w._t.slice(0, 4);
        if (/^f\d$/.test(w.k || '')) return;
        G[w.r] = w.k === '?' ? N(w.G) : w.k ? line(w, tab.mode) : null;
        if (w.t !== undefined && w.t) { for (var n = 0; n < 8; n++) if (w.t >> n & 1) (tick[n] = tick[n] || {})[w._t] = 1; }
        if (G[w.r] !== null && !/(00|99)$/.test(w._p)) { var k = w._t.slice(0, 2); (by[k] = by[k] || []).push(w); }
      });
      tab.rows.forEach(function (w) {                                       // XX99-0n: the ticked lines of this category
        var f = /^f(\d)$/.exec(w.k || ''); if (!f) return;
        var n = +f[1], sum = 0, on = tick[n] || {};
        (by[w._t.slice(0, 2)] || []).forEach(function (q) { if ((q.t >> n & 1) || on[q._p]) sum += G[q.r]; });
        G[w.r] = sum;
      });
      function h(r) {
        if (H[r] !== undefined) return H[r];
        var w = R[r]; if (!w) return H[r] = '';
        H[r] = 0; var p = String(w.h || '').split(' '), v = '', i;
        if (p[0] === 'G') { v = 0; for (i = +p[1]; i <= +p[2]; i++) v += N(G[i]); }
        else if (p[0] === 'F') v = N(G[r]) * N(w.f);
        else if (p[0] === 'H') { v = 0; for (i = +p[1]; i <= +p[2]; i++) if (i !== r) v += N(h(i)); }
        else if (p[0] === 'S') { v = 0; p[1].split(',').forEach(function (q) { v += N(h(+q)); }); }
        else if (p[0] === '?') v = w.H === undefined ? '' : w.H;
        return H[r] = v;
      }
      tab.rows.forEach(function (w) {
        h(w.r);
        if (w.i) { var q = 0; for (var n = 0; n < tab.inc.length; n++) if (w.i >> n & 1) q += N(tab.inc[n]); S[w.r] = N(H[w.r]) * q; }
        if (S[w.r] > 0) { var k = w._t.slice(0, 2); out.inc[k] = (out.inc[k] || 0) + S[w.r]; }
        if (w.l) { var c = /(\d{2}00)\b.*TOTAL/.exec(w.l); if (c && labels[c[1]] === undefined) labels[c[1]] = N(H[w.r]); }
      });
      out.tabs.push({ G: G, H: H, S: S });
    });
    m.top.cats.forEach(function (c) {
      var v = labels[c.c] || 0, i = out.inc[c.c.slice(0, 2)] || 0;
      out.cats[c.c] = v; out.sec[c.sec] = (out.sec[c.sec] || 0) + v; out.secInc[c.sec] = (out.secInc[c.sec] || 0) + i;
    });
    [0, 1, 2, 3].forEach(function (s) { out.sec[s] = out.sec[s] || 0; out.secInc[s] = out.secInc[s] || 0; out.total += out.sec[s]; });
    var cs = m.cont ? String(m.cont.s) : null;                               // contingency: 'p:7.5' = percent of the four sections, 'd:500' = dollars, '' = nothing yet
    out.cont = cs === null ? N(m.top.cont) : cs.charAt(0) === 'p' ? round(out.total * Number(cs.slice(2)) / 100, 2) : cs ? Number(cs.slice(2)) : 0;
    out.total += out.cont;
    (m.top.lessRefs || []).forEach(function (x) { out.less += /^s\d$/.test(x) ? out.secInc[+x.slice(1)] : (out.inc[String(x).slice(0, 2)] || 0); });
    out.grand = out.total - out.less;
    return out;
  }
  // every number that differs from the sheet's by a cent or more: [{what, page, sheet}]
  function compare(m, c) {
    var bad = [], near = function (a, b) { return Math.abs(N(a) - N(b)) < 0.005; };
    m.tabs.forEach(function (tab, ti) { tab.rows.forEach(function (w) {
      if (w.k && !near(c.tabs[ti].G[w.r], w.G)) bad.push({ what: (w.c || 'row ' + w.r) + ' sub-total', page: N(c.tabs[ti].G[w.r]), sheet: N(w.G) });
      if (w.h && w.h !== 'X' && !near(c.tabs[ti].H[w.r], w.H)) bad.push({ what: (w.c || w.l || 'row ' + w.r) + ' total', page: N(c.tabs[ti].H[w.r]), sheet: N(w.H) });
      if ((w.i || w.S) && !near(c.tabs[ti].S[w.r], w.S)) bad.push({ what: w.c + ' incentive', page: N(c.tabs[ti].S[w.r]), sheet: N(w.S) });
    }); });
    m.top.cats.forEach(function (x) { if (!near(c.cats[x.c], x.v)) bad.push({ what: x.c + ' on the top sheet', page: c.cats[x.c], sheet: N(x.v) }); if (!near(c.inc[x.c.slice(0, 2)], x.i)) bad.push({ what: x.c + ' incentives on the top sheet', page: c.inc[x.c.slice(0, 2)] || 0, sheet: N(x.i) }); });
    (m.top.secs || []).forEach(function (v, s) { if (!near(c.sec[s], v)) bad.push({ what: ['Above the line', 'Production', 'Post', 'Other'][s], page: c.sec[s], sheet: N(v) }); });
    [['cont', 'Contingency'], ['total', 'Budget total'], ['less', 'Anticipated incentives'], ['grand', 'Net after incentives']].forEach(function (x) { if (!near(c[x[0]], m.top[x[0]])) bad.push({ what: x[1], page: c[x[0]], sheet: N(m.top[x[0]]) }); });
    return bad;
  }
  return { compute: compute, compare: compare, amount: amount, rate: rate, text: text, value: value, line: line };
})();
if (typeof module !== 'undefined') module.exports = FxBudgetMath;
