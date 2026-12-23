// The Fixer - printable budget (Change 650): top sheet and detail, made here from the numbers on the screen, shown as pages first. The browser prints them or saves them as a PDF.
(function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var P = null;
  function status(H) { var a = H.B().d.appr || {}, dirty = H.dirty(); if (a.state === 'approved' && !dirty) return { t: 'APPROVED' + (a.version ? ' · VERSION ' + a.version : '') + (a.on ? ' · ' + window.FxApprove.when(a.on) : ''), ok: 1, f: a.version ? 'v' + a.version : 'approved' }; return { t: 'DRAFT' + (dirty ? ' · CHANGES NOT SAVED' : a.state === 'waiting' ? ' · WAITING FOR APPROVAL' : ''), f: 'DRAFT' }; }

  // rows: {h: html, k: 'h' = stays with the next row, 't' = stays with the two rows before it, c: name repeated on the next page, np: starts a new page}
  function rows(H, all) {
    var B = H.B(), d = B.d, o = [], N = H.num, loc = d.g.cur || 'LOCAL', c = function (x, cls) { return '<span class="' + (cls || '') + '">' + esc(x) + '</span>'; }, val = function (id) { return H.val(id); };
    var push = function (kind, cls, cells, extra) { o.push(Object.assign({ k: kind, h: '<div class="prw ' + cls + '">' + cells.join('') + '</div>' }, extra || {})); };
    var facts = [['Location', d.g.loc || 'Not set yet'], ['Days', d.g.days.filter(function (l) { return /day/i.test(H.part(l).n); }).map(function (l) { return H.part(l).n.replace(/^Pro\b/, 'Production').replace(/ Day$/, '') + ' ' + H.part(l).v; }).join(' · ')], ['Currency', loc + ' · 1 USD = ' + Math.round(d.g.fx * 10000) / 10000]];
    o.push({ k: 'h', h: '<div class="prt">Top sheet</div><div class="prf">' + facts.map(function (f) { return '<span><b>' + esc(f[0]) + '</b> ' + esc(f[1]) + '</span>'; }).join('') + '</div>' });
    push('h', 'top hd', [c('CODE'), c('CATEGORY'), c('BUDGET', 'r'), c(loc, 'r'), c('INCENTIVE', 'r')]);
    H.SECS.forEach(function (s, i) {
      push('h', 'top sec', [c(''), c(s.toUpperCase()), c(''), c(''), c('')], { c: s });
      B.cats[i].forEach(function (x) { push('r', 'top', [c(x.code), c(x.name), c(N('c:' + x.code), 'r'), c(N('cl:' + x.code), 'r'), c(N('ci:' + x.code), 'r')], { c: s }); });
      push('t', 'top tot', [c(''), c('TOTAL ' + s.toUpperCase()), c(N('s:' + i), 'r'), c(N('sl:' + i), 'r'), c(N('si:' + i), 'r')], { c: s });
    });
    [['Contingency', 'K:cont', 'KL:cont', ''], ['BUDGET TOTAL', 'T:total', 'TL:total', 'tot'], ['Less anticipated incentives', 'T:less', 'TL:less', ''], ['NET AFTER INCENTIVES', 'T:grand', 'TL:grand', 'tot']].forEach(function (x, i) { push(i ? 't' : 'r', 'top ' + x[3], [c(i ? '' : '7000'), c(x[0]), c(N(x[1]), 'r'), c(N(x[2]), 'r'), c('')]); });
    var first = true, start = function () { if (!first) return; first = false; o.push({ k: 'h', np: 1, h: '<div class="prt">Detail</div>' }); push('h', 'det hd', ['CODE', 'DESCRIPTION', 'PHASE', 'AMOUNT', 'UNIT', 'X', 'RATE', 'SUB-TOTAL', 'TOTAL'].map(function (x, i) { return c(x, i === 3 || i > 4 ? 'r' : ''); })); };
    H.SECS.forEach(function (s, i) { B.cats[i].forEach(function (x) {
      if (!all && Math.abs(val('c:' + x.code)) < 0.005) return; start(); var nm = x.code + ' ' + x.name;
      push('h', 'det sec', [c(x.code), c(x.name, 'w')], { c: nm });
      x.groups.forEach(function (g) {
        if (!all && !g.lines.some(function (w) { return Math.abs(val('G:' + g.t + ':' + w.r)) >= 0.005; }) && Math.abs(val('g:' + g.id)) < 0.005) return;
        var L = g.lines.filter(function (w) { return all || Math.abs(val('G:' + g.t + ':' + w.r)) >= 0.005; }), one = g.lines.length === 1 && g.lines[0] === g.head;
        if (!one) push('h', 'det grp', [c(g.code), c(String(g.name || '').trim(), 'w'), c(N('g:' + g.id), 'r')], { c: nm });
        L.forEach(function (w) { var p = typeof w.a === 'string' && H.part(w.a), q = typeof w.f === 'string' && H.part(w.f), sub = N('G:' + g.t + ':' + w.r);
          push('r', 'det' + (one ? ' one' : ''), [c(w.c), c(String(w.d || '').trim()), c(w.p || ''), c(p ? p.v : w.a === undefined ? '' : w.a, 'r'), c(w.u || ''), c(w.x === undefined ? '' : w.x, 'r'), c(q ? q.v : w.f === undefined || w.f === '' ? '' : H.money(+w.f), 'r'), c(sub, 'r'), c(one ? N('g:' + g.id) : '', 'r')], { c: nm }); });
      });
      var fr = x.fr.filter(function (w) { return all || Math.abs(val('H:' + x.t + ':' + w.r)) >= 0.005; });
      fr.forEach(function (w) { push('r', 'det', [c(w.c), c(w.d), c('Fringe'), c(''), c(''), c(''), c(/^f/.test(w.k) ? H.pct(w.f || 0) : '', 'r'), c(N('G:' + x.t + ':' + w.r), 'r'), c(N('H:' + x.t + ':' + w.r), 'r')], { c: nm }); });
      push('t', 'det tot', [c(''), c('TOTAL ' + x.name, 'w'), c(N('c:' + x.code), 'r')], { c: nm });
    }); });
    return o;
  }
  // Which row starts each page. Pure: heights in, starts out. A heading never ends a page; a total never starts one without the two rows before it.
  function split(R, room, cont) {
    var pages = [], a = 0;
    while (a < R.length) {
      var used = a && R[a].c && R[a].c === R[a - 1].c && R[a].k !== 'h' ? cont : 0, i = a;
      while (i < R.length && (i === a || (!R[i].np && used + R[i].y <= room))) { used += R[i].y; i++; }
      if (i < R.length && !R[i].np) {
        var j = i; if (R[j].k === 't') { var back = 0; while (j - 1 > a && (R[j].k === 't' || back < 2) && R[j - 1].k !== 'h') { if (R[j - 1].k === 'r') back++; j--; } }
        while (j - 1 > a && R[j - 1].k === 'h') j--;
        if (j > a) i = j;
      }
      pages.push([a, i]); a = i;
    }
    return pages;
  }
  function draw() {
    var H = P.H, st = status(H), title = P.title, R = rows(H, P.all), e = document.getElementById('fxprint'), day = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    e.innerHTML = '<div class="pbar"><button type="button" class="gsave" id="prGo">🖨 Print or save as PDF</button><label><input type="checkbox" id="prAll"' + (P.all ? ' checked' : '') + '> Show the empty lines too</label><button type="button" class="gback" id="prNo">Close</button></div><div class="pwrap"><div class="ppage"><div class="pbody" id="prM">' + R.map(function (r) { return '<div>' + r.h + '</div>'; }).join('') + '</div></div></div>';
    var m = document.getElementById('prM'); Array.prototype.forEach.call(m.children, function (x, i) { R[i].y = x.getBoundingClientRect().height; });
    var S = split(R, 905, 24), W = e.querySelector('.pwrap'), head = '<div class="phead"><strong>' + esc(title) + '</strong><span>Budget</span><b class="' + (st.ok ? 'pok' : 'pdraft') + '">' + esc(st.t) + '</b></div>';
    W.innerHTML = S.map(function (q, n) {
      var r0 = R[q[0]], more = q[0] && r0.c && r0.c === R[q[0] - 1].c && r0.k !== 'h';
      return '<section class="ppage">' + head + '<div class="pbody">' + (more ? '<div class="prc">' + esc(r0.c) + ' (continued)</div>' : '') + R.slice(q[0], q[1]).map(function (r) { return r.h; }).join('') + '</div><div class="pfoot"><span>' + esc(st.t) + '</span><span>Printed ' + esc(day) + '</span><span>Page ' + (n + 1) + ' of ' + S.length + '</span></div></section>';
    }).join('');
    var z = Math.min(1, (window.innerWidth - 24) / 816); W.style.zoom = z < 1 ? z : '';
    document.getElementById('prNo').onclick = close; document.getElementById('prAll').onchange = function (x) { P.all = x.target.checked; draw(); };
    document.getElementById('prGo').onclick = function () { var was = document.title; document.title = (title + ' - Budget ' + st.f).replace(/[\\\/:*?"<>|]/g, ' '); var back = function () { document.title = was; window.removeEventListener('afterprint', back); }; window.addEventListener('afterprint', back); window.print(); };
  }
  function key(x) { if (x.key === 'Escape') close(); }
  function close() { P = null; var e = document.getElementById('fxprint'); if (e) e.remove(); document.body.classList.remove('printing'); document.removeEventListener('keydown', key); }
  function open(H) {
    close(); var s = window.FxApp && window.FxApp.state.data, e = document.createElement('div'); e.id = 'fxprint'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Printable budget'); document.body.appendChild(e); document.body.classList.add('printing'); document.addEventListener('keydown', key);
    P = { H: H, all: false, title: String((s && s.show && s.show.title) || 'Budget').toUpperCase() }; draw();
  }
  window.FxPrint = { open: open, close: close, _split: split };
})();
