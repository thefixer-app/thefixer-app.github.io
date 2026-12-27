// The Fixer - "Ask the Admin" (one button on Help, a small link where a screen did not load; Change 660), layout picture, and the Studio Support screen (Change 631). Nothing typed is ever read here.
var FxReport = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var SEL = 'button,input,select,textarea,label,h1,h2,nav,.gbox,.gcard,.card,.box,.err,.gerr,.gtr,.rrow,.step,.hdr,.supbar';
  // A picture of the page's layout drawn from box positions only. No text, no values: inputs are empty rectangles.
  function layout() {
    var out = [], els = document.querySelectorAll(SEL), sx = window.pageXOffset || 0, sy = window.pageYOffset || 0;
    for (var i = 0; i < els.length && out.length < 300; i++) {
      var el = els[i], r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      var tag = el.tagName.toLowerCase(), cls = (el.className && el.className.baseVal === undefined ? String(el.className) : '');
      var t = tag === 'button' ? 'b' : tag === 'input' || tag === 'textarea' ? 'i' : tag === 'select' ? 's' : /^h[12]$/.test(tag) ? 'h' : tag === 'nav' ? 'n' : /err/.test(cls) ? 'e' : tag === 'label' ? 'l' : 'c';
      var key = el.getAttribute('data-k') || el.getAttribute('data-go') || el.getAttribute('data-gs') || el.getAttribute('data-tab') || el.id || '';
      out.push([Math.round(r.left + sx), Math.round(r.top + sy), Math.round(r.width), Math.round(r.height), t, key]);
    }
    return out;
  }
  var COL = { b: '#4fe3ff', i: '#ffffff', s: '#ffffff', h: '#8fa3bf', n: '#6f89ad', e: '#ff7a8a', l: '#46597a', c: '#46597a' };
  function svg(pic) {
    if (!pic || !pic.boxes) return '';
    var w = Math.max(pic.vw && pic.vw.w || 800, 300), h = Math.max(pic.vw && pic.vw.h || 600, 200), s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" style="background:#1b2a40;border-radius:10px">';
    pic.boxes.forEach(function (b) { s += '<rect x="' + (+b[0]) + '" y="' + (+b[1]) + '" width="' + (+b[2]) + '" height="' + (+b[3]) + '" fill="none" stroke="' + (COL[b[4]] || '#999') + '" stroke-width="2"' + (b[4] === 'i' || b[4] === 's' ? ' stroke-dasharray="6 3"' : '') + '/>'; });
    return s + '</svg>';
  }
  function link(msg) { return ' <button type="button" class="asklink" data-wrong="' + esc(msg || '') + '">Ask the Admin</button>'; }   // only beside Try again, where a screen did not load
  function ask() { return '<button type="button" class="bigbtn" id="askAdmin" data-wrong="" style="align-self:flex-start">Ask the Admin</button>'; }        // the Help page
  // The screen the person was on before Help: names and box positions only. The names also survive a refresh.
  var before = null, BK = 'fx_before';
  function came(c) { before = { screen: c.screen, step: c.step || '', layout: layout(), vw: size().vw, vh: size().vh }; try { sessionStorage.setItem(BK, JSON.stringify([before.screen, before.step])); } catch (e) {} }
  function cameFrom() { if (!before) { try { var b = JSON.parse(sessionStorage.getItem(BK) || 'null'); if (b && b[0]) before = { screen: String(b[0]), step: String(b[1] || '') }; } catch (e) {} } return before; }
  function forget() { before = null; try { sessionStorage.removeItem(BK); } catch (e) {} }
  function size() { var de = document.documentElement; return { vw: Math.min(de.scrollWidth, 4000), vh: Math.min(de.scrollHeight, 6000) }; }
  var host = null;
  function close() { if (host) { host.remove(); host = null; } }
  function open(msg, from) {
    close();
    var w = from && from.screen ? from.screen.replace(/^home/, 'Home') + (from.step ? ' › ' + from.step : '') : '';
    host = document.createElement('div'); host.className = 'gmodal';
    host.innerHTML = '<div class="gdlg" role="dialog" aria-label="Ask the Admin"><strong>Ask the Admin</strong>' +
      '<p>Write your question in one line. You can also leave it empty. The details of the screen you were on go with it, so you don\'t need a screen grab.</p>' + (w ? '<p id="askFrom">You were on: <b>' + esc(w) + '</b></p>' : '') +
      '<input id="wrongNote" maxlength="300" placeholder="Your question (optional)" autocomplete="off"><div class="gdbtn"><button id="wrongSend" class="gsave">Send</button><button id="wrongCancel" class="gback">Cancel</button></div><div id="wrongOut" role="status"></div></div>';
    document.body.appendChild(host);
    document.getElementById('wrongCancel').onclick = close;
    document.getElementById('wrongSend').onclick = function () {
      var b = this, note = document.getElementById('wrongNote').value; b.disabled = true; b.textContent = 'Sending…';
      FxApi.reportProblem({ kind: 'user', message: msg || 'Asked the Admin', note: note, layout: from && from.layout || layout(), vw: from && from.vw || size().vw, vh: from && from.vh || size().vh }, from).then(function (r) {
        var o = document.getElementById('wrongOut'); if (!o) return;
        if (r && r.ok) { host.querySelector('.gdbtn').innerHTML = '<button id="wrongDone" class="gsave">Close</button>'; document.getElementById('wrongDone').onclick = close; o.className = 'gok'; o.textContent = r.message; document.getElementById('wrongNote').style.display = 'none'; }
        else { b.disabled = false; b.textContent = 'Try again'; o.className = 'gerr'; o.textContent = (r && r.error) || 'It did not send. Try again.'; }
      });
    };
    document.getElementById('wrongNote').focus();
  }
  document.addEventListener('click', function (e) { var el = e.target && e.target.closest ? e.target.closest('[data-wrong]') : null; if (el) { e.preventDefault(); open(el.getAttribute('data-wrong'), el.id === 'askAdmin' ? cameFrom() : null); } });
  return { link: link, ask: ask, came: came, forget: forget, open: open, close: close, layout: layout, svg: svg };
})();

// The Studio "Support" screen: pick any show in the Users list, see it as its LP or a team member, and read the Problems list.
var FxSupportUI = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var T = { tab: 'shows', shows: null, problems: null, filter: 'New', pic: null, picId: '', err: '', loading: false, mail: null };
  function ago(iso) { var m = Math.round((Date.now() - Date.parse(iso)) / 60000); if (isNaN(m)) return ''; return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; }
  function html() {
    var h = '<div class="crumbs"><button data-go="home">Home</button><span class="sep">›</span><span class="cur">Support</span></div><div class="hdr"><h1>Support</h1></div>' +
      '<p class="lead">Open any show to help, without asking anyone for a screen grab. You start in view only.</p>' +
      '<div class="tabs"><button class="tab' + (T.tab === 'shows' ? ' on' : '') + '" data-sup="tab:shows">Shows</button><button class="tab' + (T.tab === 'problems' ? ' on' : '') + '" data-sup="tab:problems">Problems</button></div>';
    if (T.err) h += '<div class="gerr">' + esc(T.err) + '</div>';
    if (T.loading) return h + '<div class="loadbox" role="status"><div class="spin"></div><div>Loading…</div></div>';
    if (T.tab === 'shows') {
      if (!T.shows) return h;
      return h + '<div class="supgrid">' + T.shows.map(function (s, i) {
        return '<div class="box"><span class="h">' + esc((s.title || 'Untitled show').toUpperCase()) + '</span>' + s.people.map(function (p, j) {
          return '<div class="suprow"><span>' + esc(p.name || p.email) + ' <span class="dim">· ' + esc(p.role) + '</span></span><button class="obtn" data-sup="see:' + i + ':' + j + '">See it as ' + esc((p.name || p.email).split(' ')[0]) + '</button><button class="obtn" data-sup="mail:' + i + ':' + j + '">Welcome email</button></div>'; }).join('') + '</div>'; }).join('') + '</div>' + mailHtml();
    }
    if (!T.problems) return h;
    var list = T.problems.filter(function (p) { return T.filter === 'All' || p.status === T.filter; });
    h += '<div class="tabs">' + ['New', 'Fixed', 'All'].map(function (f) { return '<button class="tab' + (T.filter === f ? ' on' : '') + '" data-sup="filter:' + f + '">' + f + '</button>'; }).join('') + '</div>';
    if (!list.length) return h + '<p class="lead">Nothing here.</p>';
    return h + list.map(function (p) {
      return '<div class="box prob"><div class="suprow"><span class="h">' + esc(p.message) + '</span><span class="chip ' + (p.status === 'Fixed' ? 'ok' : 'new') + '">' + esc(p.status) + (p.count > 1 ? ' · ' + p.count + '×' : '') + '</span></div>' +
        '<span class="sub">' + esc(p.person) + ' · ' + esc(p.show || 'no show') + ' · ' + esc(p.screen || '—') + (p.step ? ' › ' + esc(p.step) : '') + ' · ' + esc(ago(p.last)) + '</span>' +
        (p.note ? '<span class="sub">“' + esc(p.note) + '”</span>' : '') +
        '<span class="sub dim">' + esc(p.kind) + ' · ' + esc(p.online) + ' · ' + esc(p.version) + '</span><span class="sub dim">' + esc(p.device) + '</span>' + (p.detail ? '<span class="sub dim">' + esc(p.detail) + '</span>' : '') + (p.actions ? '<span class="sub dim">Last actions: ' + esc(p.actions) + '</span>' : '') +
        '<div class="suprow"><button class="obtn" data-sup="open:' + esc(p.id) + '">Open this screen</button>' + (p.pic ? '<button class="obtn" data-sup="pic:' + esc(p.id) + '">' + (T.picId === p.id ? 'Hide layout' : 'See layout') + '</button>' : '') +
        '<button class="obtn" data-sup="mark:' + esc(p.id) + ':' + (p.status === 'Fixed' ? 'New' : 'Fixed') + '">' + (p.status === 'Fixed' ? 'Mark New' : 'Mark Fixed') + '</button></div>' +
        (T.picId === p.id && T.pic ? '<div class="piclay">' + FxReport.svg(T.pic) + '</div>' : '') + '</div>'; }).join('');
  }
  // The welcome email of one person for one movie (Change 680). Shown and copied here; nothing is sent.
  function mailHtml() {
    var m = T.mail; if (!m) return '';
    return '<div class="gmodal"><div class="gdlg mvmail" role="dialog" aria-label="Welcome email"><strong>Welcome email for ' + esc(m.name) + '</strong>' +
      (m.err ? '<div class="gerr" role="alert">' + esc(m.err) + '</div>' : !m.html ? '<div class="loadbox" role="status"><div class="spin"></div><div>Making the email…</div></div>'
        : '<p>The Fixer does not send it. Copy it into a new message in your own mail.</p><p>Subject: <b>' + esc(m.subject) + '</b></p><iframe sandbox="" title="The email" srcdoc="' + esc('<!doctype html><meta charset="utf-8"><body style="margin:0;padding:12px;background:#dbe6f0">' + m.html) + '"></iframe>') +
      '<div class="gdbtn">' + (m.html ? '<button type="button" class="gsave" data-sup="copy:subject">Copy subject</button><button type="button" class="gsave" data-sup="copy:html">Copy email</button>' : '') + '<button type="button" class="gback" data-sup="mailclose">Close</button></div><div class="gok" id="mailOut" role="status">' + esc(m.said || '') + '</div></div></div>';
  }
  function copy(m, what) {                               // the email with its look, and as plain text for programs that take only that
    var text = what === 'html' ? m.text : m.subject, html = what === 'html' ? m.html : '';
    var old = function () {
      var ok = false, fn = function (e) { e.clipboardData.setData('text/plain', text); if (html) e.clipboardData.setData('text/html', html); e.preventDefault(); ok = true; }, t = document.createElement('textarea');
      t.value = 'x'; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); document.addEventListener('copy', fn); try { document.execCommand('copy'); } catch (e) {} document.removeEventListener('copy', fn); t.remove(); return ok;
    };
    try {
      if (html && window.ClipboardItem) return navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]).then(function () { return true; }, old);
      if (!html) return navigator.clipboard.writeText(text).then(function () { return true; }, old);
    } catch (e) {}
    return Promise.resolve(old());
  }
  // app = { render(), enter(show, email, screen, step), toast }
  function bind(root, app) {
    if (T.tab === 'shows' && !T.shows && !T.loading) { T.loading = true; FxApi.supportShows().then(function (r) { T.loading = false; if (r.ok) { T.shows = r.shows; T.err = ''; } else T.err = r.error; app.render(); }); }
    if (T.tab === 'problems' && !T.problems && !T.loading) { T.loading = true; FxApi.problems().then(function (r) { T.loading = false; if (r.ok) { T.problems = r.problems; T.err = ''; } else T.err = r.error; app.render(); }); }
    root.querySelectorAll('[data-sup]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-sup').split(':'), k = a[0];
        if (k === 'tab') { T.tab = a[1]; T.err = ''; app.render(); }
        else if (k === 'filter') { T.filter = a[1]; app.render(); }
        else if (k === 'see') { var s = T.shows[+a[1]]; app.enter(s.show, s.people[+a[2]].email, 'home', ''); }
        else if (k === 'mail') {
          var sh = T.shows[+a[1]], pe = sh.people[+a[2]], mine = T.mail = { name: pe.name || pe.email }; app.render();
          FxApi.supportWelcome(sh.show, pe.email).then(function (r) { if (T.mail !== mine) return; if (r && r.ok) { mine.subject = r.subject; mine.html = r.html; mine.text = r.text; } else mine.err = (r && r.error) || 'The email could not be made. Try again.'; app.render(); });
        }
        else if (k === 'mailclose') { T.mail = null; app.render(); }
        else if (k === 'copy') { var m = T.mail; copy(m, a[1]).then(function (ok) { m.said = ok ? (a[1] === 'html' ? 'Email copied. Paste it into a new message.' : 'Subject copied.') : 'It could not be copied. Try another browser.'; var o = document.getElementById('mailOut'); if (o && T.mail === m) o.textContent = m.said; }); }
        else if (k === 'open') { var p = T.problems.filter(function (x) { return x.id === a[1]; })[0]; if (p) app.enter(p.showId, p.person, p.screen, p.step); }
        else if (k === 'pic') { if (T.picId === a[1]) { T.picId = ''; app.render(); } else FxApi.problemPic(a[1]).then(function (r) { T.picId = a[1]; T.pic = r.layout; app.render(); }); }
        else if (k === 'mark') FxApi.problemStatus(a[1], a[2]).then(function (r) { if (r.ok) { T.problems.forEach(function (x) { if (x.id === a[1]) x.status = a[2]; }); } else T.err = r.error; app.render(); });
      };
    });
  }
  function renew() {                                     // Refresh (Change 682): the open list; the other one is asked again when it is opened
    var shows = T.tab === 'shows';
    return (shows ? FxApi.supportShows() : FxApi.problems()).then(function (r) { return r && r.ok ? { ok: true, apply: function () { T.err = ''; T.shows = shows ? r.shows : null; T.problems = shows ? null : r.problems; } } : r; });
  }
  function reset() { T.shows = null; T.problems = null; T.err = ''; T.loading = false; T.picId = ''; T.mail = null; }
  return { html: html, bind: bind, reset: reset, renew: renew };
})();
