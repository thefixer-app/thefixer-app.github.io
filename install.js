// The Fixer - the Install page (#install, Changes 660 and 661). Opens without signing in and never talks to the back end.
// Chrome and Edge give a real button (beforeinstallprompt, caught early in index.html). Everywhere else: the steps for this device only.
// Rule: whatever looks like a button works, and no button only shows instructions. Steps are plain text.
var FxInstall = (function () {
  'use strict';
  // How an iPhone or iPad gets the app: THE one place. Empty = add this web page to the Home Screen (the steps below).
  // When there is a real iPhone app, put its https address here. The QR code and every link stay the same, because they lead to this page.
  var IOS_APP = '';
  var FLAG = 'fx_installed', st = 'ready', copied = '', wait = null, timer = null, H = null;   // st: ready | waiting | menu | asking | installing | done | already
  var stuck = false, away = false;                                                 // stuck: "Open in Safari / Chrome" was pressed and this page is still showing
  function flag(v) { try { if (v === undefined) return localStorage.getItem(FLAG) === '1'; if (v) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch (e) {} return false; }
  // Is this page running as the installed app?
  function isApp() {
    try { if (navigator.standalone === true) return true; return ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some(function (m) { return window.matchMedia('(display-mode: ' + m + ')').matches; }); } catch (e) { return false; }
  }
  // Which device and browser. An iPad in Safari calls itself a Mac, but a Mac has no touch screen. dev: phone | tablet | computer
  function detect(ua, touch) {
    var ver = Number((/Version\/(\d+)/.exec(ua) || [0, 0])[1]), pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
    var app = /FBA[NV]|Instagram|LinkedInApp|Line\/|MicroMessenger|Snapchat|Pinterest|GSA\/|musical_ly|BytedanceWebview|Twitter/.test(ua);      // a page inside another program
    if (/iPhone|iPod/.test(ua) || pad) {
      var dev = pad ? 'tablet' : 'phone', os = /OS (\d+)_(\d+)/.exec(ua), old = os && (+os[1] < 16 || (+os[1] === 16 && +os[2] < 4));   // since iOS 16.4 other browsers can add a page too
      var own = app || old ? '' : /CriOS/.test(ua) ? 'ios-chrome' : /EdgiOS/.test(ua) ? 'ios-edge' : /FxiOS/.test(ua) ? 'ios-firefox' : '';
      if (own) return { kind: own, v: 0, dev: dev };
      var other = app || !ver || !/Safari\//.test(ua) || /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Ddg\/|YaBrowser/.test(ua);
      return { kind: other ? 'ios-other' : pad ? 'ipad' : 'iphone', v: ver, dev: dev };
    }
    var chromium = /Chrom(e|ium)\//.test(ua), odd = /OPR\/|SamsungBrowser|YaBrowser|Vivaldi|DuckDuckGo|Ddg\//.test(ua);
    if (/Android/.test(ua) || (/X11; Linux/.test(ua) && touch > 1)) return { kind: /; wv\)/.test(ua) || app || !chromium || odd ? 'android-other' : /EdgA\//.test(ua) ? 'edge-android' : 'chrome-android', v: 0, dev: /Mobile/.test(ua) ? 'phone' : 'tablet' };
    if (/Firefox\//.test(ua)) return { kind: 'firefox', v: 0, dev: 'computer' };
    if (chromium) return { kind: odd ? 'other' : /Edg\//.test(ua) ? 'edge' : 'chrome', v: 0, dev: 'computer' };
    if (/Macintosh/.test(ua) && ver && /Safari\//.test(ua)) return { kind: ver >= 17 ? 'mac-safari' : 'other', v: ver, dev: 'computer' };
    return { kind: 'other', v: 0, dev: 'computer' };
  }
  function here() { return detect(navigator.userAgent || '', navigator.maxTouchPoints || 0); }

  // Small drawings of the real symbols (checked against the makers' help pages, 2026-12-25).
  function pic(name, body) { return '<svg class="insym" viewBox="0 0 24 24" role="img" aria-label="' + name + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>'; }
  var P = {
    share: pic('Share', '<path d="M8.5 9H6.2A1.7 1.7 0 0 0 4.5 10.7v9.1a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-9.1A1.7 1.7 0 0 0 17.8 9H15.5M12 15V2.5M8.5 5.7L12 2.3l3.5 3.4"/>'),
    lines: pic('Page Menu', '<path d="M4 7h16M4 12h16M4 17h11"/>'),
    dots: pic('More', '<path stroke-width="3.2" d="M6 12h.01M12 12h.01M18 12h.01"/>'),
    edge: pic('Settings and more', '<path stroke-width="3" d="M5 12h.01M12 12h.01M19 12h.01"/>'),
    vdots: pic('More', '<path stroke-width="3" d="M12 5h.01M12 12h.01M12 19h.01"/>'),
    plus: pic('Add to Home Screen', '<rect x="3" y="3" width="18" height="18" rx="4.5"/><path d="M12 8v8M8 12h8"/>'),
    dock: pic('Dock', '<rect x="2" y="14" width="20" height="7" rx="2.5"/><path d="M12 2v8M8.5 7L12 10.5 15.5 7"/>'),
    install: pic('Install', '<path d="M12 3H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2M8 21h8M17 3v7M13.8 7.2L17 10.4l3.2-3.2"/>')
  };
  // [picture, words, small words under it]
  function steps(d) {
    var add = ['', 'Leave <b>Open as Web App</b> on and tap <b>Add</b>'], home = [P.plus, 'Scroll down and tap <b>Add to Home Screen</b>'];
    if (d.kind === 'iphone') return d.v >= 26
      ? [[(d.v >= 27 ? P.lines : P.dots) + P.share, 'Tap ' + (d.v >= 27 ? 'the <b>three lines on the left</b> of the web address' : 'the <b>three dots on the right</b> of the web address') + ', then <b>Share</b>', 'If you see the Share symbol already, tap that.'], home, add]
      : [[P.share, 'Tap <b>Share</b> in the bar'], home, ['', 'Tap <b>Add</b>']];
    if (d.kind === 'ipad') return [[P.share, 'Tap <b>Share</b> in the bar'], d.v >= 27 ? [P.plus, 'Tap <b>View More</b>, then <b>Add to Home Screen</b>'] : d.v >= 26 ? [P.dots + P.plus, 'Tap <b>More</b>, then <b>Add to Home Screen</b>'] : [P.plus, 'Tap <b>Add to Home Screen</b>'], d.v >= 26 ? add : ['', 'Tap <b>Add</b>']];
    if (d.kind === 'mac-safari') return [['', 'In the menu bar at the top, click <b>File</b>'], [P.dock, 'Click <b>Add to Dock</b>, then <b>Add</b>']];
    if (d.kind === 'chrome') return [[P.vdots, 'Click the <b>three dots</b> at the top right'], [P.install, '<b>Cast, save, and share</b>, then <b>Install page as app</b>']];
    if (d.kind === 'chrome-android') return [[P.vdots, 'Tap the <b>three dots</b> beside the web address'], [P.install, '<b>Install and create shortcut</b>, then <b>Install</b>', 'On some phones it says Add to home screen.']];
    if (d.kind === 'edge') return [[P.edge, 'Click the <b>three dots</b> at the top right'], [P.install, '<b>More tools</b>, <b>Apps</b>, then <b>Install this site as an app</b>']];
    if (d.kind === 'ios-edge') return [[P.share, 'Tap <b>Share</b>', 'Beside the web address, or under the three dots.'], home, ['', 'Tap <b>Add</b>', 'If it asks, leave Open as Web App on.']];
    if (/^ios-(chrome|firefox)$/.test(d.kind)) return [[P.share, 'Tap <b>Share</b> beside the web address'], home, ['', 'Tap <b>Add</b>', 'If it asks, leave Open as Web App on.']];
    return [];
  }
  function list(d) { return '<ol class="insteps">' + steps(d).map(function (s) { return '<li>' + s[1] + (s[0] ? ' <span class="inpic">' + s[0] + '</span>' : '') + (s[2] ? '<small>' + s[2] + '</small>' : '') + '</li>'; }).join('') + '</ol>'; }
  function hasButton(d) { return !!window.FXBIP || /^(chrome|edge|chrome-android|edge-android)$/.test(d.kind); }
  function link() { return location.origin + location.pathname + '#install'; }
  var COPY = '<button type="button" class="bigbtn" id="inCopy">Copy link</button>';
  function copyNote() { return '<div class="msg small" id="inCopied" role="status">' + (copied === 'ok' ? 'Copied.' : copied === 'no' ? 'It could not be copied. The address is <span class="insel">' + link().replace(/[&<>"]/g, '') + '</span>' : '') + '</div>'; }

  // Out of a mail or chat program, into the real browser. ?install instead of #install: some programs cut a second # off (index.html turns it back).
  // iPhone: Apple has no documented way; x-safari-https works in many programs, not in all. Android: Google's documented intent link (without Chrome it opens the Play Store).
  function outside(d) { var a = location.host + location.pathname + '?install'; return d.kind.indexOf('i') === 0 ? { name: 'Safari', url: 'x-safari-https://' + a } : { name: 'Chrome', url: 'intent://' + a + '#Intent;scheme=https;package=com.android.chrome;end' }; }
  function openBtn(d, cls) { var o = outside(d); return '<a class="' + cls + '" id="inOpen" href="' + o.url + '">Open in ' + o.name + '</a>'; }
  function openPart(d, words) { return stuck ? '<div class="msg" role="status">' + outside(d).name + ' did not open. Copy the link and paste it into ' + outside(d).name + '.</div>' + COPY + copyNote() : words; }

  // Points at this page. Drawn once (29 squares, error correction M, white border of 4) and checked with three readers: test/run_qr.py. It holds the address and nothing else.
  var QR = 'M4 4h7v1h-7zM14 4h3v1h-3zM20 4h5v1h-5zM26 4h7v1h-7zM4 5h1v1h-1zM10 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM19 5h1v1h-1zM22 5h1v1h-1zM24 5h1v1h-1zM26 5h1v1h-1zM32 5h1v1h-1zM4 6h1v1h-1zM6 6h3v1h-3zM10 6h1v1h-1zM12 6h2v1h-2zM15 6h2v1h-2zM18 6h3v1h-3zM23 6h2v1h-2zM26 6h1v1h-1zM28 6h3v1h-3zM32 6h1v1h-1zM4 7h1v1h-1zM6 7h3v1h-3zM10 7h1v1h-1zM12 7h3v1h-3zM17 7h5v1h-5zM26 7h1v1h-1zM28 7h3v1h-3zM32 7h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h2v1h-2zM17 8h1v1h-1zM20 8h1v1h-1zM23 8h2v1h-2zM26 8h1v1h-1zM28 8h3v1h-3zM32 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM14 9h1v1h-1zM16 9h1v1h-1zM18 9h3v1h-3zM26 9h1v1h-1zM32 9h1v1h-1zM4 10h7v1h-7zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h7v1h-7zM12 11h2v1h-2zM16 11h1v1h-1zM22 11h3v1h-3zM4 12h1v1h-1zM6 12h5v1h-5zM15 12h1v1h-1zM17 12h5v1h-5zM23 12h1v1h-1zM26 12h5v1h-5zM7 13h2v1h-2zM12 13h1v1h-1zM14 13h2v1h-2zM17 13h1v1h-1zM20 13h4v1h-4zM25 13h4v1h-4zM32 13h1v1h-1zM8 14h1v1h-1zM10 14h1v1h-1zM14 14h3v1h-3zM18 14h2v1h-2zM22 14h1v1h-1zM25 14h2v1h-2zM4 15h1v1h-1zM6 15h2v1h-2zM9 15h1v1h-1zM12 15h1v1h-1zM15 15h1v1h-1zM20 15h1v1h-1zM22 15h1v1h-1zM27 15h3v1h-3zM31 15h1v1h-1zM6 16h3v1h-3zM10 16h2v1h-2zM13 16h4v1h-4zM21 16h1v1h-1zM24 16h1v1h-1zM29 16h2v1h-2zM4 17h1v1h-1zM6 17h2v1h-2zM9 17h1v1h-1zM14 17h1v1h-1zM17 17h1v1h-1zM20 17h1v1h-1zM23 17h2v1h-2zM26 17h3v1h-3zM32 17h1v1h-1zM5 18h1v1h-1zM7 18h1v1h-1zM10 18h2v1h-2zM13 18h3v1h-3zM17 18h4v1h-4zM25 18h6v1h-6zM5 19h1v1h-1zM7 19h1v1h-1zM9 19h1v1h-1zM11 19h2v1h-2zM15 19h3v1h-3zM19 19h1v1h-1zM25 19h1v1h-1zM27 19h2v1h-2zM31 19h1v1h-1zM4 20h7v1h-7zM13 20h2v1h-2zM16 20h1v1h-1zM18 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM29 20h2v1h-2zM4 21h1v1h-1zM6 21h4v1h-4zM13 21h1v1h-1zM15 21h1v1h-1zM20 21h1v1h-1zM22 21h7v1h-7zM30 21h1v1h-1zM32 21h1v1h-1zM4 22h1v1h-1zM10 22h2v1h-2zM14 22h3v1h-3zM19 22h4v1h-4zM24 22h1v1h-1zM28 22h1v1h-1zM30 22h1v1h-1zM4 23h1v1h-1zM16 23h1v1h-1zM18 23h1v1h-1zM22 23h1v1h-1zM31 23h1v1h-1zM4 24h2v1h-2zM8 24h1v1h-1zM10 24h1v1h-1zM13 24h3v1h-3zM19 24h1v1h-1zM21 24h2v1h-2zM24 24h5v1h-5zM30 24h3v1h-3zM12 25h3v1h-3zM16 25h3v1h-3zM21 25h2v1h-2zM24 25h1v1h-1zM28 25h5v1h-5zM4 26h7v1h-7zM13 26h2v1h-2zM16 26h6v1h-6zM23 26h2v1h-2zM26 26h1v1h-1zM28 26h3v1h-3zM4 27h1v1h-1zM10 27h1v1h-1zM12 27h1v1h-1zM15 27h3v1h-3zM20 27h1v1h-1zM22 27h3v1h-3zM28 27h1v1h-1zM32 27h1v1h-1zM4 28h1v1h-1zM6 28h3v1h-3zM10 28h1v1h-1zM12 28h1v1h-1zM15 28h1v1h-1zM18 28h1v1h-1zM21 28h1v1h-1zM24 28h5v1h-5zM30 28h1v1h-1zM4 29h1v1h-1zM6 29h3v1h-3zM10 29h1v1h-1zM12 29h1v1h-1zM14 29h2v1h-2zM17 29h1v1h-1zM21 29h3v1h-3zM29 29h4v1h-4zM4 30h1v1h-1zM6 30h3v1h-3zM10 30h1v1h-1zM12 30h1v1h-1zM16 30h1v1h-1zM18 30h3v1h-3zM22 30h3v1h-3zM26 30h6v1h-6zM4 31h1v1h-1zM10 31h1v1h-1zM13 31h1v1h-1zM16 31h1v1h-1zM20 31h1v1h-1zM24 31h2v1h-2zM28 31h2v1h-2zM31 31h1v1h-1zM4 32h7v1h-7zM12 32h2v1h-2zM15 32h4v1h-4zM21 32h1v1h-1zM25 32h6v1h-6z';
  function qr() { return '<svg class="inqr" width="222" height="222" viewBox="0 0 37 37" shape-rendering="crispEdges" role="img" aria-label="QR code that opens the install page"><path fill="#fff" d="M0 0h37v37H0z"/><path fill="#000" d="' + QR + '"/></svg>'; }
  var TWO = '<div class="msg small" id="inTwo">The app on a computer and the app on a phone are two separate installs. Both open the same movies.</div>';
  var POINT = 'Point your phone\'s camera at this.';
  // Home and Help, on a computer only (also inside the installed app).
  function phoneBox() { return here().dev === 'computer' ? '<div class="box phonebox"><div><span class="h">Put it on your phone</span><span class="sub">' + POINT + '</span></div>' + qr() + '</div>' : ''; }

  // What this device gets, without the frame around it.
  function mine(d) {
    var head = '<div class="head">Install The Fixer</div>', on = '<button type="button" class="bigbtn" id="inGo">Continue</button>';
    if (st === 'done') return '<div class="head" role="status">Installed.</div><div class="msg">Open The Fixer from its icon.</div>';
    if (IOS_APP && /^(iphone|ipad|ios-)/.test(d.kind)) return '<a class="bigbtn inbig" id="inStore" href="' + IOS_APP + '">Get The Fixer</a>';
    if (st === 'already') return '<div class="head">Already installed</div><div class="msg">Open The Fixer from its icon, or go on here.</div>' + on + '<button type="button" class="linkbtn" id="inAgain">It is not on this device. Install it</button>';
    if (d.kind === 'android-other' && !window.FXBIP || d.kind === 'ios-other' || (d.kind === 'edge-android' && st === 'menu')) return head + openPart(d, '<div class="msg">This page has to be open in ' + outside(d).name + ' first.</div>' + openBtn(d, 'bigbtn inbig'));
    if (hasButton(d)) {
      if (st === 'menu') return head + '<div class="msg" role="status">Use the browser\'s own menu:</div>' + list(d) + (d.kind === 'chrome-android' ? openPart(d, '<div class="msg small">Not in the menu? ' + openBtn(d, 'inline') + ' first.</div>') : '');
      return '<button type="button" class="bigbtn inbig" id="inBtn"' + (st === 'ready' ? '' : ' disabled') + '>' + (st === 'waiting' ? 'Getting ready…' : st === 'installing' ? 'Installing…' : 'Install The Fixer') + '</button>';
    }
    if (/^(firefox|other)$/.test(d.kind)) return head + '<div class="msg">Open this page in Chrome or Edge.</div>' + COPY + copyNote();
    return head + list(d) + (d.kind === 'mac-safari' ? '' : openPart(d, '<div class="msg small">' + (d.kind === 'iphone' ? 'No Add to Home Screen? Tap <b>View More</b>, or scroll to the end and tap <b>Edit Actions</b>. ' : '') + (/^ios-/.test(d.kind) ? 'Not in the list? ' : 'Opened from a mail or a chat? ') + openBtn(d, 'inline') + ' first.</div>'));
  }
  function html() {
    var d = here(), brand = '<div class="brand" style="padding:0">THE FIXER</div>';
    if (isApp()) return '<div class="signin"><div class="incard">' + brand + '<div class="head">You are in the app</div><div class="msg">The Fixer is already installed on this device.</div><button type="button" class="bigbtn" id="inGo">Continue</button></div></div>';
    var use = st === 'already' ? '' : '<button type="button" class="linkbtn" id="inGo">Use it in the browser instead</button>';
    if (d.dev === 'phone') return '<div class="signin"><div class="incard">' + brand + mine(d) + TWO + use + '</div></div>';
    return '<div class="signin"><div class="incard two">' + brand + '<div class="inparts"><section><h2>On this ' + d.dev + '</h2>' + mine(d) + use + '</section><section><h2>On your phone</h2><div class="msg">' + POINT + '</div>' + qr() + '</section></div>' + TWO + '</div></div>';
  }
  function paint() { if (H) H.render(); }
  function doCopy() {
    var t = link(), old = function () { var a = document.createElement('textarea'), ok = false; a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, 999); try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; };
    var end = function (ok) { copied = ok ? 'ok' : 'no'; paint(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { end(true); }, function () { end(old()); }); else end(old());
  }
  // The browser has not offered its window yet: wait up to 5 seconds, then show its own menu.
  function press() {
    if (st !== 'ready') return;
    if (window.FXBIP) { offer(); return; }
    st = 'waiting'; paint(); clearTimeout(timer); timer = setTimeout(function () { if (st === 'waiting') { st = 'menu'; paint(); } }, 5000);
  }
  function offer() {
    var e = window.FXBIP; clearTimeout(timer);
    window.FXBIP = null; st = 'asking'; paint();              // one event can be used once
    var no = function (x) { if (x && x.name === 'NotAllowedError' && !window.FXBIP) window.FXBIP = e;      // the press was too long ago for the browser: the button is ready again
      if (st === 'asking' || st === 'installing') { st = window.FXBIP ? 'ready' : 'menu'; paint(); } };
    try {
      Promise.resolve(e.prompt()).then(function () { return e.userChoice; }).then(function (c) {
        if (!c || c.outcome !== 'accepted') { if (st === 'asking') { st = 'ready'; paint(); } return; }
        if (st !== 'done') { st = 'installing'; paint(); setTimeout(function () { if (st === 'installing') { st = 'already'; paint(); } }, 60000); }
      }).catch(no);
    } catch (x) { no(x); }
  }
  // The link itself opens the other browser. If this page is still showing a moment later, it did not work here.
  function tryOpen() { away = false; clearTimeout(timer); timer = setTimeout(function () { if (!away && !document.hidden && H) { stuck = true; paint(); } }, 2000); }
  // h = { render(), go() }; go() leaves this page for sign-in, or for the open show.
  function bind(h) {
    H = h; var on = function (id, fn) { var b = document.getElementById(id); if (b) b.onclick = fn; };
    on('inBtn', press); on('inCopy', doCopy); on('inOpen', tryOpen); on('inGo', function () { leave(); h.go(); });
    on('inAgain', function () { flag(false); st = 'ready'; paint(); });
    if (isApp() && !wait) wait = setTimeout(function () { if (H) { var g = H; leave(); g.go(); } }, 2500);
  }
  function leave() { H = null; clearTimeout(wait); wait = null; clearTimeout(timer); copied = ''; stuck = false; if (st !== 'asking' && st !== 'installing') st = 'ready'; }
  function open() {
    if (st === 'ready' && !window.FXBIP && flag()) st = 'already';
    try { if (navigator.getInstalledRelatedApps && !isApp()) navigator.getInstalledRelatedApps().then(function (a) { if (a && a.length && !window.FXBIP && st === 'ready') { st = 'already'; paint(); } }, function () {}); } catch (e) {}
  }
  if (isApp()) flag(true);                                     // Chrome and Edge share this note between the app and the browser page
  // The browser offers to install: so it is not installed (any more).
  window.addEventListener('beforeinstallprompt', function () { flag(false); if (st === 'waiting') { offer(); return; } if (st === 'menu' || st === 'already') st = 'ready'; paint(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) away = true; });
  window.addEventListener('pagehide', function () { away = true; });
  window.addEventListener('appinstalled', function () { window.FXBIP = null; flag(true); st = 'done'; paint(); });
  return { html: html, bind: bind, open: open, leave: leave, isApp: isApp, detect: detect, steps: steps, phoneBox: phoneBox, state: function () { return st; } };
})();
