// The Fixer - the Install page (#install, Change 660). Opens without signing in and never talks to the back end.
// Chrome and Edge give a real button (beforeinstallprompt, caught early in index.html). Everywhere else: the steps for this device only.
var FxInstall = (function () {
  'use strict';
  var FLAG = 'fx_installed', st = 'ready', copied = '', wait = null, H = null;      // st: ready | menu | asking | installing | done | already
  function flag(v) { try { if (v === undefined) return localStorage.getItem(FLAG) === '1'; if (v) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch (e) {} return false; }
  // Is this page running as the installed app?
  function isApp() {
    try { if (navigator.standalone === true) return true; return ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some(function (m) { return window.matchMedia('(display-mode: ' + m + ')').matches; }); } catch (e) { return false; }
  }
  // Which device and browser. An iPad in Safari calls itself a Mac, but a Mac has no touch screen.
  function detect(ua, touch) {
    var ver = Number((/Version\/(\d+)/.exec(ua) || [0, 0])[1]), pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
    if (/iPhone|iPod/.test(ua) || pad) {
      var other = !ver || !/Safari\//.test(ua) || /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Ddg\/|YaBrowser|FBA[NV]|Instagram|LinkedInApp|Line\/|MicroMessenger|Snapchat|Pinterest/.test(ua);
      return { kind: other ? 'ios-other' : pad ? 'ipad' : 'iphone', v: ver };
    }
    if (/Firefox\//.test(ua)) return { kind: 'firefox', v: 0 };
    var chromium = /Chrom(e|ium)\//.test(ua), odd = /OPR\/|SamsungBrowser|YaBrowser|Vivaldi|DuckDuckGo|Ddg\//.test(ua);
    if (/Android/.test(ua)) return { kind: /; wv\)|FBA[NV]|Instagram|LinkedInApp|Line\/|MicroMessenger|Snapchat|Pinterest/.test(ua) ? 'android-other' : !chromium || odd ? 'other' : /EdgA\//.test(ua) ? 'edge-android' : 'chrome-android', v: 0 };
    if (chromium) return { kind: odd ? 'other' : /Edg\//.test(ua) ? 'edge' : 'chrome', v: 0 };
    if (/Macintosh/.test(ua) && ver && /Safari\//.test(ua)) return { kind: ver >= 17 ? 'mac-safari' : 'other', v: ver };
    return { kind: 'other', v: 0 };
  }
  function here() { return detect(navigator.userAgent || '', navigator.maxTouchPoints || 0); }

  // Small drawings of the real symbols (checked against the makers' help pages, 2026-12-25).
  function pic(name, body, box) { return '<svg class="insym" viewBox="0 0 24 24" role="img" aria-label="' + name + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (box ? '<circle cx="12" cy="12" r="11" stroke="none" fill="rgba(255,255,255,.2)"/>' : '') + body + '</svg>'; }
  var P = {
    share: pic('Share', '<path d="M8.5 9H6.2A1.7 1.7 0 0 0 4.5 10.7v9.1a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-9.1A1.7 1.7 0 0 0 17.8 9H15.5M12 15V2.5M8.5 5.7L12 2.3l3.5 3.4"/>'),
    lines: pic('Page Menu', '<path d="M4 7h16M4 12h16M4 17h11"/>'),
    dots: pic('More', '<path stroke-width="3.2" d="M7 12h.01M12 12h.01M17 12h.01"/>', true),
    edge: pic('Settings and more', '<path stroke-width="3" d="M5 12h.01M12 12h.01M19 12h.01"/>'),
    vdots: pic('More', '<path stroke-width="3" d="M12 5h.01M12 12h.01M12 19h.01"/>'),
    plus: pic('Add to Home Screen', '<rect x="3" y="3" width="18" height="18" rx="4.5"/><path d="M12 8v8M8 12h8"/>'),
    on: '<svg class="insym wide" viewBox="0 0 40 24" role="img" aria-label="Switched on"><rect x="1" y="2" width="38" height="20" rx="10" fill="#3ddc84"/><circle cx="29" cy="12" r="8" fill="#fff"/></svg>',
    file: '<svg class="insym wide" viewBox="0 0 40 24" role="img" aria-label="File menu"><rect x="1" y="3" width="38" height="18" rx="4" fill="rgba(255,255,255,.2)"/><text x="20" y="16.5" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">File</text></svg>',
    dock: pic('Dock', '<rect x="2" y="14" width="20" height="7" rx="2.5"/><path d="M12 2v8M8.5 7L12 10.5 15.5 7"/>'),
    install: pic('Install', '<path d="M12 3H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2M8 21h8M17 3v7M13.8 7.2L17 10.4l3.2-3.2"/>'),
    copy: pic('Copy', '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>'),
    compass: pic('Safari', '<circle cx="12" cy="12" r="10"/><path d="M16 8l-2.6 5.4L8 16l2.6-5.4z"/>'),
    globe: pic('Browser', '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>')
  };
  // [picture, words, small words under it]
  function steps(d) {
    var add = [P.on, 'Leave <b>Open as Web App</b> on and tap <b>Add</b>'], home = [P.plus, 'Scroll down and tap <b>Add to Home Screen</b>'];
    if (d.kind === 'iphone') return d.v >= 26
      ? [[(d.v >= 27 ? P.lines : P.dots) + P.share, 'Tap ' + (d.v >= 27 ? 'the <b>three lines</b> beside the web address' : 'the <b>three dots</b> beside the web address') + ', then <b>Share</b>', 'If you see the Share symbol already, tap that.'], home, add]
      : [[P.share, 'Tap <b>Share</b> in the bar'], home, [P.plus, 'Tap <b>Add</b>']];
    if (d.kind === 'ipad') return [[P.share, 'Tap <b>Share</b> in the bar'], d.v >= 27 ? [P.plus, 'Tap <b>View More</b>, then <b>Add to Home Screen</b>'] : d.v >= 26 ? [P.dots + P.plus, 'Tap <b>More</b>, then <b>Add to Home Screen</b>'] : [P.plus, 'Tap <b>Add to Home Screen</b>'], d.v >= 26 ? add : [P.plus, 'Tap <b>Add</b>']];
    if (d.kind === 'mac-safari') return [[P.file, 'In the menu bar at the top, click <b>File</b>'], [P.dock, 'Click <b>Add to Dock</b>, then <b>Add</b>']];
    if (d.kind === 'chrome') return [[P.vdots, 'Click the <b>three dots</b> at the top right'], [P.install, '<b>Cast, save, and share</b>, then <b>Install page as app</b>']];
    if (d.kind === 'chrome-android') return [[P.vdots, 'Tap the <b>three dots</b> beside the web address'], [P.install, '<b>Install and create shortcut</b>, then <b>Install</b>', 'On some phones it says Add to home screen.']];
    if (d.kind === 'edge') return [[P.edge, 'Click the <b>three dots</b> at the top right'], [P.install, '<b>More tools</b>, <b>Apps</b>, then <b>Install this site as an app</b>']];
    if (d.kind === 'ios-other') return [[P.copy, 'Tap <b>Copy link</b>'], [P.compass, 'Open <b>Safari</b> and paste it where the web address goes']];
    if (d.kind === 'android-other') return [[P.copy, 'Tap <b>Copy link</b>'], [P.globe, 'Open <b>Chrome</b> and paste it where the web address goes']];
    return [[P.copy, 'Press <b>Copy link</b>'], [P.globe, 'Open <b>Chrome</b> or <b>Edge</b> and paste it where the web address goes']];
  }
  function list(d) { return '<ol class="insteps">' + steps(d).map(function (s, i) { return '<li><span class="innum">' + (i + 1) + '</span><span class="inpic">' + s[0] + '</span><span class="inwords">' + s[1] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</span></li>'; }).join('') + '</ol>'; }
  function hasButton(d) { return !!window.FXBIP || /^(chrome|edge|chrome-android|edge-android)$/.test(d.kind); }
  function link() { return location.origin + location.pathname + '#install'; }
  var COPY = '<button type="button" class="bigbtn" id="inCopy">Copy link</button>';
  function copyNote() { return '<div class="msg small" id="inCopied" role="status">' + (copied === 'ok' ? 'Copied.' : copied === 'no' ? 'It could not be copied. The address is <span class="insel">' + link().replace(/[&<>"]/g, '') + '</span>' : '') + '</div>'; }

  function html() {
    var d = here(), top = '<div class="signin"><div class="incard"><div class="brand" style="padding:0">THE FIXER</div>', end = '</div></div>';
    var useIt = '<button type="button" class="linkbtn" id="inGo">Use it in the browser instead</button>';
    var on = '<button type="button" class="bigbtn" id="inGo">Continue</button>';
    if (isApp()) return top + '<div class="head">You are in the app</div><div class="msg">The Fixer is already installed on this device.</div>' + on + end;
    if (st === 'done') return top + '<div class="head" role="status">Installed.</div><div class="msg">Open The Fixer from its icon.</div>' + useIt + end;
    if (st === 'already') return top + '<div class="head">Already installed</div><div class="msg">Open The Fixer from its icon, or go on here.</div>' + on + '<button type="button" class="linkbtn" id="inAgain">It is not on this device. Install it</button>' + end;
    if (hasButton(d)) {
      var busy = st === 'asking' || st === 'installing';
      return top + '<button type="button" class="bigbtn inbig" id="inBtn"' + (busy ? ' disabled' : '') + '>' + (st === 'installing' ? 'Installing…' : 'Install The Fixer') + '</button>' +
        (st === 'menu' && d.kind === 'edge-android' ? '<div class="msg" role="status">Open this page in Chrome to install it.</div>' + list({ kind: 'android-other' }) + COPY + copyNote()
          : st === 'menu' ? '<div class="msg" role="status">Use the browser\'s own menu:</div>' + list(d) : '') + useIt + end;
    }
    var h = top + '<div class="head">' + (d.kind === 'ios-other' ? 'Open this page in Safari' : d.kind === 'android-other' ? 'Open this page in Chrome' : /^(firefox|other)$/.test(d.kind) ? 'Use Chrome or Edge' : 'Install The Fixer') + '</div>' + list(d);
    if (/^(ios-other|android-other|firefox|other)$/.test(d.kind)) h += COPY + copyNote();
    else if (/^(iphone|ipad)$/.test(d.kind)) h += '<div class="msg small">Not in the list? ' + (d.kind === 'iphone' ? 'Scroll to its end and tap <b>Edit Actions</b>. Or ' : '') + '<button type="button" class="inline" id="inCopy">Copy link</button> and open it in the Safari app.</div>' + copyNote();
    return h + useIt + end;
  }
  function paint() { if (H) H.render(); }
  function doCopy() {
    var t = link(), old = function () { var a = document.createElement('textarea'), ok = false; a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, 999); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; };
    var end = function (ok) { copied = ok ? 'ok' : 'no'; paint(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { end(true); }, function () { end(old()); }); else end(old());
  }
  function press() {
    var e = window.FXBIP;
    if (!e) { st = 'menu'; paint(); return; }                 // the browser has not offered its window (yet): its own menu does the same
    window.FXBIP = null; st = 'asking'; paint();              // one event can be used once
    var no = function () { if (st === 'asking' || st === 'installing') { st = window.FXBIP ? 'ready' : 'menu'; paint(); } };
    try {
      Promise.resolve(e.prompt()).then(function () { return e.userChoice; }).then(function (c) {
        if (!c || c.outcome !== 'accepted') { if (st === 'asking') { st = 'ready'; paint(); } return; }
        if (st !== 'done') { st = 'installing'; paint(); setTimeout(function () { if (st === 'installing') { st = 'already'; paint(); } }, 60000); }
      }).catch(no);
    } catch (x) { no(); }
  }
  // h = { render(), go() }; go() leaves this page for sign-in, or for the open show.
  function bind(h) {
    H = h; var on = function (id, fn) { var b = document.getElementById(id); if (b) b.onclick = fn; };
    on('inBtn', press); on('inCopy', doCopy); on('inGo', function () { leave(); h.go(); });
    on('inAgain', function () { flag(false); st = 'ready'; paint(); });
    if (isApp() && !wait) wait = setTimeout(function () { if (H) { var g = H; leave(); g.go(); } }, 2500);
  }
  function leave() { H = null; clearTimeout(wait); wait = null; copied = ''; if (st !== 'asking' && st !== 'installing') st = 'ready'; }
  function open() {
    if (st === 'ready' && !window.FXBIP && flag()) st = 'already';
    try { if (navigator.getInstalledRelatedApps && !isApp()) navigator.getInstalledRelatedApps().then(function (a) { if (a && a.length && !window.FXBIP && st === 'ready') { st = 'already'; paint(); } }, function () {}); } catch (e) {}
  }
  if (isApp()) flag(true);                                     // Chrome and Edge share this note between the app and the browser page
  // The browser offers to install: so it is not installed (any more).
  window.addEventListener('beforeinstallprompt', function () { flag(false); if (st === 'menu' || st === 'already') st = 'ready'; paint(); });
  window.addEventListener('appinstalled', function () { window.FXBIP = null; flag(true); st = 'done'; paint(); });
  return { html: html, bind: bind, open: open, leave: leave, isApp: isApp, detect: detect, steps: steps, state: function () { return st; } };
})();
