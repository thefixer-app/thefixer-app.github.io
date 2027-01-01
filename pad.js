// The Fixer - drawing a signature or initials (Change 725), and Profile > My signature. Drawings and the saved signature live in memory only.
var FxPad = (function () {
  'use strict';
  var OUT = { sig: [600, 200], ini: [200, 100] };
  var make = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  // Change 729. A smooth line through every point (Catmull-Rom); used on the screen and in the picture that goes into the contract.
  function trace(ctx, p) {
    ctx.moveTo(p[0][0], p[0][1]);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  }
  // Change 729. A finger that swipes to scroll the page and starts on the box drew a little arc that ran out of the top of the box (the stray mark).
  // Such a swipe: by finger, narrow, going one way up or down, nearly straight, and out of the box. It is taken away and the page scrolls. p = [[x, y]] on the screen.
  function swipe(p, box) {
    var a = p[0], z = p[p.length - 1], len = 0, steps = 0, x0 = a[0], x1 = a[0], i;
    for (i = 1; i < p.length; i++) { len += Math.sqrt(Math.pow(p[i][0] - p[i - 1][0], 2) + Math.pow(p[i][1] - p[i - 1][1], 2)); steps += Math.abs(p[i][1] - p[i - 1][1]); x0 = Math.min(x0, p[i][0]); x1 = Math.max(x1, p[i][0]); }
    var dy = z[1] - a[1], chord = Math.sqrt(Math.pow(z[0] - a[0], 2) + dy * dy);
    if (!(z[1] < box.top || z[1] > box.bottom) || x1 - x0 > box.width * 0.3 || Math.abs(dy) < box.height * 0.3 || Math.abs(dy) < steps * 0.85 || len > chord * 1.6) return 0;
    return -dy;
  }

  function scroll(from, by) {      // the panel the pad is in, else the page
    for (var e = from.parentNode; e && e !== document.body && e.nodeType === 1; e = e.parentNode) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { e.scrollTop += by; return; }
    window.scrollBy(0, by);
  }

  // The strokes are kept as parts of the box, so a turned phone or a new width draws the same signature again.
  function pad(key, title, changed) {
    var me = { locked: false }, box = make('div', 'fxpad' + (key === 'ini' ? ' ini' : '')), cv = make('canvas'), row = make('div', 'fxpadrow'), clear = make('button', 'obtn', 'Clear'), msg = make('div', 'fxpadmsg');
    var word = key === 'ini' ? 'initials' : 'signature', strokes = [], cur = null, sized = '', path = [], finger = false;
    box.appendChild(make('span', 'fxpadt', title)); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', title + '. Draw with a finger, stylus or mouse.'); box.appendChild(cv);
    clear.type = 'button'; msg.setAttribute('role', 'status'); row.appendChild(clear); row.appendChild(msg); box.appendChild(row);
    function paint(ctx, w, h, line) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000000'; ctx.fillStyle = '#000000'; ctx.lineWidth = line;
      strokes.forEach(function (s) {
        ctx.beginPath(); trace(ctx, s.map(function (q) { return [q[0] * w, q[1] * h]; }));
        if (s.length === 1) { ctx.arc(s[0][0] * w, s[0][1] * h, line / 2, 0, 7); ctx.fill(); } else ctx.stroke();
      });
    }
    function redraw() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      var d = window.devicePixelRatio || 1;
      if (sized !== w + 'x' + h + 'x' + d) { sized = w + 'x' + h + 'x' + d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      var ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); paint(ctx, cv.width, cv.height, Math.max(2, cv.width / 220));
    }
    function at(e) { var r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left - cv.clientLeft) / cv.clientWidth)), Math.min(1, Math.max(0, (e.clientY - r.top - cv.clientTop) / cv.clientHeight))]; }
    var every = function (e) { var l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; return l && l.length ? l : [e]; };
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); if (me.locked) return; cur = [at(e)]; strokes.push(cur); path = [[e.clientX, e.clientY]]; finger = e.pointerType === 'touch'; try { cv.setPointerCapture(e.pointerId); } catch (x) {} redraw(); });
    cv.addEventListener('pointermove', function (e) { if (!cur) return; e.preventDefault(); every(e).forEach(function (q) { cur.push(at(q)); path.push([q.clientX, q.clientY]); }); redraw(); });
    var stop = function () { if (!cur) return; var by = finger && path.length > 1 ? swipe(path, cv.getBoundingClientRect()) : 0; if (by) { strokes.pop(); redraw(); scroll(cv, by); } cur = null; say(); changed(); };
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    ['touchstart', 'touchmove'].forEach(function (n) { cv.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    clear.onclick = function () { if (me.locked) return; strokes = []; cur = null; redraw(); say(); changed(); };
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(cv);
    me.drawn = function () { return strokes.length > 0; };
    me.good = function () {
      var x0 = 1, x1 = 0, y0 = 1, y1 = 0, len = 0, ratio = key === 'ini' ? 0.5 : 1 / 3, min = key === 'ini' ? [0.3, 0.1, 0.2] : [0.5, 0.15, 0.12];
      strokes.forEach(function (s) { s.forEach(function (p, i) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) len += Math.sqrt(Math.pow(p[0] - s[i - 1][0], 2) + Math.pow((p[1] - s[i - 1][1]) * ratio, 2)); }); });
      return len >= min[0] && x1 - x0 >= min[1] && y1 - y0 >= min[2];
    };
    function say() {
      var bad = strokes.length && !me.good();
      msg.className = 'fxpadmsg' + (bad ? ' bad' : '');
      msg.textContent = bad ? 'That is too small. Please press Clear and draw your ' + word + '.' : strokes.length ? '' : 'Draw your ' + word + ' in the box with your finger, a stylus or the mouse.';
    }
    // Change 726: the picture holds the ink and nothing above or below it, so it stands on the signature line.
    function inked(o, line) {
      var W = o[0], H = o[1], c = document.createElement('canvas'), x0 = W, x1 = 0, y0 = H, y1 = 0; c.width = W; c.height = H;
      strokes.forEach(function (s) { s.forEach(function (p) { x0 = Math.min(x0, p[0] * W); x1 = Math.max(x1, p[0] * W); y0 = Math.min(y0, p[1] * H); y1 = Math.max(y1, p[1] * H); }); });
      var m = line, k = Math.min((W - 2 * m) / Math.max(1, x1 - x0), (H - 2 * m) / Math.max(1, y1 - y0), 4), ctx = c.getContext('2d');
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000000'; ctx.fillStyle = '#000000'; ctx.lineWidth = line;
      strokes.forEach(function (s) {
        var X = function (p) { return m + (p[0] * W - x0) * k; }, Y = function (p) { return H - m - (y1 - p[1] * H) * k; };
        ctx.beginPath(); trace(ctx, s.map(function (q) { return [X(q), Y(q)]; }));
        if (s.length === 1) { ctx.arc(X(s[0]), Y(s[0]), line / 2, 0, 7); ctx.fill(); } else ctx.stroke();
      });
      return c.toDataURL('image/png');
    }
    me.png = function () { return me.good() ? inked(OUT[key], key === 'ini' ? 5 : 8) : ''; };
    me.box = box; say();
    return me;
  }

  // ---- Profile > My signature ----
  var M = null;
  function close() { if (!M) return; var el = M.el; M = null; el.remove(); }
  function open() {
    close(); var el = make('div', 'mewrap'); el.id = 'fxsig'; document.body.appendChild(el);
    M = { el: el, d: null, err: '', say: '', busy: false, pads: {}, redo: {} };
    M.pads.sig = pad('sig', 'Signature', buttons); M.pads.ini = pad('ini', 'Initials', buttons);
    draw(); load();
  }
  function load() {
    var mine = M; mine.err = '';
    FxApi.sigGet().then(function (r) { if (M !== mine) return; if (r && r.ok) mine.d = r; else mine.err = r && r.error || 'It could not be loaded.'; draw(); });
  }
  function showing(k) { return !!(M.d && M.d[k] && !M.redo[k]); }
  function buttons() { var b = M && M.el.querySelector('#sgsSave'); if (b) b.disabled = M.busy || !['sig', 'ini'].some(function (k) { return !showing(k) && M.pads[k].good(); }); }
  function draw() {
    if (!M) return;
    var pan = make('div', 'mepan sigpan'), head = make('div', 'mehead'), x = make('button', 'mex', '✕');
    pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-modal', 'true'); pan.setAttribute('aria-label', 'My signature');
    x.type = 'button'; x.id = 'sgsX'; x.setAttribute('aria-label', 'Close My signature'); x.onclick = close; head.appendChild(make('strong', '', 'My signature')); head.appendChild(x); pan.appendChild(head);
    if (M.err) { var er = make('div', 'gerr', M.err); er.setAttribute('role', 'alert'); pan.appendChild(er); }
    if (!M.d) { if (M.err) { var again = make('button', 'obtn', 'Try again'); again.type = 'button'; again.onclick = function () { load(); draw(); }; pan.appendChild(again); } else pan.appendChild(make('div', 'note', 'Loading…')); }
    else {
      pan.appendChild(make('div', 'note', 'Saved for you only. Nothing is ever signed by itself: you still read each contract, tick the box and press Countersign and file.'));
      ['sig', 'ini'].forEach(function (k) {
        var word = k === 'sig' ? 'Signature' : 'Initials';
        if (!showing(k)) { pan.appendChild(M.pads[k].box); return; }
        var w = make('div', 'fxpad' + (k === 'ini' ? ' ini' : '')), im = make('img', 'fxsaved'), b = make('button', 'obtn', 'Redraw');
        w.appendChild(make('span', 'fxpadt', word + ' (saved)')); im.src = M.d[k]; im.alt = 'Your saved ' + word.toLowerCase(); w.appendChild(im); b.type = 'button'; b.id = 'sgsRe-' + k; b.onclick = function () { M.redo[k] = 1; draw(); }; w.appendChild(b); pan.appendChild(w);
      });
      var row = make('div', 'mebtns'), save = make('button', 'obtn', M.busy ? 'Saving…' : 'Save'); save.type = 'button'; save.id = 'sgsSave'; save.onclick = doSave; row.appendChild(save);
      if (M.d.sig || M.d.ini) { var del = make('button', 'obtn', 'Delete both'); del.type = 'button'; del.id = 'sgsDel'; del.disabled = M.busy; del.onclick = doDelete; row.appendChild(del); }
      pan.appendChild(row);
      if (M.say) { var s = make('div', 'note', M.say); s.setAttribute('role', 'status'); pan.appendChild(s); }
    }
    M.el.textContent = ''; M.el.appendChild(pan); buttons();
  }
  function done(mine, r, word) {
    if (M !== mine) return; mine.busy = false;
    if (r && r.ok) { mine.say = word; mine.redo = {}; mine.d = null; mine.pads.sig = pad('sig', 'Signature', buttons); mine.pads.ini = pad('ini', 'Initials', buttons); draw(); load(); return; }
    mine.err = r && r.error || 'It is not known whether it was saved. Close this and open it again.'; draw();
  }
  function doSave() {
    var mine = M, what = {}; if (mine.busy) return;
    ['sig', 'ini'].forEach(function (k) { if (!showing(k) && mine.pads[k].good()) what[k] = mine.pads[k].png(); });
    mine.busy = true; mine.err = ''; mine.say = ''; draw();
    FxApi.sigSave(what.sig || '', what.ini || '').then(function (r) { done(mine, r, 'Saved.'); });
  }
  function doDelete() {
    var mine = M; if (mine.busy || !window.confirm('Delete your saved signature and initials? Contracts you already signed do not change.')) return;
    mine.busy = true; mine.err = ''; mine.say = ''; draw();
    FxApi.sigDelete().then(function (r) { done(mine, r, 'Deleted.'); });
  }
  document.addEventListener('keydown', function (e) { if (M && e.key === 'Escape') { e.preventDefault(); close(); } });

  return { pad: pad, open: open, close: close, running: function () { return !!(M && M.busy); }, _state: function () { return M; } };
})();
