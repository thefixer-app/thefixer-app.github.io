// The Fixer - app shell. Screens not built yet show their name, one line and "Coming next".
(function () {
  'use strict';
  var $app = document.getElementById('app');

  // One line per screen, from the mockup's Orientation text.
  var ONE = {
    'Globals': ['⚙', 'Set your company, days, rates and unions once. Budget and contracts fill in from here.'],
    'Budget': ['💵', 'Build the budget on the template. Upload the script and The Fixer suggests cast, extras and locations.'],
    'Cash Flow: Summary': ['📈', 'Spread every budget line across the weeks. The Studio approves it.'],
    'Cash Flow: Weekly': ['🗓', 'Each week, send your money request. Held lines must be fixed before it goes.'],
    'Contracts': ['✍', 'Make, send and countersign every deal. Signed copies file themselves.'],
    'Approvals': ['✅', 'Get breakage, cast, locations, lookbooks, makeup & hair and wardrobe approved, and see each answer.'],
    'Schedule': ['🎬', 'Strip board, DOOD, call sheets, Production Reports and the Calendar.'],
    'Transactions': ['🧾', 'Log what you spend, add receipt photos and code each payment to a budget line.'],
    'Inventory': ['📦', 'Request, pick up, check in and track studio props and wardrobe.'],
    'Search': ['🔍', 'Find cast, crew, locations and vendors the studio has worked with.'],
    'Reports': ['📘', 'Reports to download and step-by-step guides for every task.'],
    'Wrap Checklist': ['📋', 'Everything to close the show, in order.'],
    'Actualization': ['📊', 'Final costs against the budget, line by line, after wrap.'],
    'Incentives': ['⭐', 'The tax-credit steps for this location, with the contacts.'],
    'Permissions': ['🔐', 'Choose who on your team sees which screens and private fields.'],
    'Help': ['❓', 'Ask anything in your own words. Answers cover only what you can open.'],
    'Support': ['🛟', 'Open any show to help, without asking anyone for a screen grab.']
  };
  var APPROVE = ['Breakage (anything over the approved budget)', 'Cast', 'Locations', 'Lookbooks', 'Makeup & Hair', 'Wardrobe'];
  var TOP = ['Home', 'Help', 'Search'];
  function isStudio() { return !!(S.data && S.data.realRole === 'Studio'); }
  // A team member does not see the Budget at all until Permissions exists (the back end refuses it too).
  function allowed(x) { return x !== 'Budget' || !(S.data && /^team$/i.test(S.data.user.role || '')); }
  function topList() { return isStudio() ? TOP.concat(['Support']) : TOP; }
  var GROUPS = [['GENERAL', ['Approvals', 'Contracts', 'Globals', 'Incentives', 'Inventory', 'Permissions', 'Reports', 'Schedule']],
    ['MONEY', ['Budget', 'Cash Flow: Summary', 'Cash Flow: Weekly', 'Transactions']],
    ['WRAP', ['Actualization', 'Wrap Checklist']]];
  var TOUR_ORDER = ['Globals', 'Budget', 'Cash Flow: Summary', 'Contracts', 'Approvals', 'Schedule', 'Cash Flow: Weekly', 'Transactions', 'Inventory', 'Search', 'Reports', 'Wrap Checklist', 'Actualization', 'Incentives', 'Permissions'];
  var ICON = { Budget: 'budget', 'Cash Flow: Summary': 'cash', 'Cash Flow: Weekly': 'cash', Transactions: 'cash', Contracts: 'contract',
    Schedule: 'camera', Permissions: 'people', Globals: 'globe', Reports: 'report', Actualization: 'report', Incentives: 'star',
    Approvals: 'check', 'Wrap Checklist': 'check', Search: 'search', Inventory: 'box', Help: 'help' };
  var SVG = {
    budget: '<rect x="4" y="2" width="16" height="20" rx="2"></rect><rect x="7" y="5" width="10" height="4" rx="1"></rect><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"></path>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="3"></circle><path d="M6 10v4M18 10v4"></path>',
    contract: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6M8 13h8M8 17h5"></path>',
    camera: '<rect x="2" y="7" width="14" height="10" rx="2"></rect><path d="M16 11l6-3v8l-6-3"></path>',
    people: '<circle cx="9" cy="8" r="4"></circle><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"></path>',
    globe: '<circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"></path>',
    report: '<path d="M3 3v18h18"></path><path d="M7 15v3M12 10v8M17 6v12"></path>',
    star: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z"></path>',
    check: '<rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 9l2 2 4-4M8 16h8"></path>',
    search: '<circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.5-4.5"></path>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"></path><path d="M3 8l9 5 9-5M12 13v8"></path>',
    help: '<circle cx="12" cy="12" r="10"></circle><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"></path>'
  };

  var S = { view: 'loading', email: '', msg: '', err: '', busy: false, data: null, screen: 'home', tab: 'start', menu: false, tour: null, support: null, home: null, stale: false, slow: 0, refreshFail: '' };

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function label(x) { return x === 'Reports' ? 'Reports | Guides' : x; }
  function dateOf(iso) { if (!iso) return null; var p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function fmt(iso, long) {
    var d = dateOf(iso); if (!d) return 'Not set yet';
    return d.toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function days(a, b) { return Math.round((b - a) / 86400000); }

  // Where the show is today, from its own dates.
  function phase(show) {
    var t = today(), ps = dateOf(show.prepStart), ss = dateOf(show.shootStart), se = dateOf(show.shootEnd), po = dateOf(show.postStart);
    if (!ss) return { key: '', text: 'Dates not set yet' };
    if (t < ps) { var n = days(t, ps); return { key: '', text: 'Prep starts in ' + n + ' day' + (n === 1 ? '' : 's') }; }
    if (t < ss) return { key: 'prep', text: 'Prep · day ' + (days(ps, t) + 1) + ' of ' + days(ps, ss) };
    if (!se || t <= se) return { key: 'shoot', text: 'Shoot · day ' + (days(ss, t) + 1) + (se ? ' of ' + (days(ss, se) + 1) : '') };
    return { key: 'post', text: 'Post · day ' + (days(po, t) + 1) };
  }

  function tourSteps() {
    var title = S.data ? S.data.show.title || 'your show' : 'your show';
    return [['👋', 'Welcome to The Fixer', 'Everything for ' + title.toUpperCase() + ' lives here. This tour takes about two minutes.', 'home'],
      ['☰', 'The left menu', 'Home, Help and Search sit at the top. Your other screens are A to Z below.', 'home'],
      ['🏠', 'Home', 'Home changes with the phase: Prep, Shoot, Post. What is due today is at the top.', 'home'],
      ['❓', 'Help', ONE.Help[1] + ' The Ask the Admin button is there too.', 'Help']]
      .concat(TOUR_ORDER.filter(allowed).map(function (x) { return [ONE[x][0], x === 'Reports' ? 'Reports and Guides' : x, ONE[x][1], x]; }))
      .concat([['👁', 'Nothing goes out unseen', 'Every document is previewed before it is saved or sent.', 'home']]);
  }

  // ---------- rendering ----------
  function render() {
    if (S.view !== 'app') { closeProfile(); hush(); supRoom(); }
    if (S.view === 'movies' || S.view === 'noaccess') { closeScreens(); $app.innerHTML = S.view === 'movies' ? moviesHtml() : noAccessHtml(); bindMovies(); return; }
    if (S.view === 'loading') { $app.innerHTML = loadingHtml(); bindLoading(); return; }
    if (S.view === 'signin' || S.view === 'code') { $app.innerHTML = signinHtml(); bindSignin(); return; }
    if (S.view === 'install') { closeScreens(); $app.innerHTML = FxInstall.html(); FxInstall.bind({ render: function () { if (S.view === 'install') render(); }, go: function () { history.replaceState(null, '', location.pathname + location.search); leaveInstall(); } }); return; }
    if (S.view === 'loadfail') { $app.innerHTML = loadFailHtml(); bindLoadFail(); return; }
    $app.innerHTML = shellHtml();
    bindShell();
    if (S.screen === 'Support' && window.FxSupportUI) FxSupportUI.bind($app, supApp);
    var gh = document.getElementById('globalsHost');
    if (gh && window.FxGlobals) { if (FxGlobals.isOpen()) FxGlobals.rehost(gh); else FxGlobals.open(gh); }
    else if (window.FxGlobals && FxGlobals.isOpen()) FxGlobals.close();
    var bh = document.getElementById('budgetHost');
    if (bh && window.FxBudget) { if (FxBudget.isOpen()) FxBudget.rehost(bh); else FxBudget.open(bh); }
    else if (window.FxBudget && FxBudget.isOpen()) FxBudget.close();
    var ch = document.getElementById('contractsHost');
    if (ch) { if (FxContracts.isOpen()) FxContracts.rehost(ch); else FxContracts.open(ch); }
    else if (window.FxContracts && FxContracts.isOpen()) FxContracts.close();
    var sg = document.getElementById('signHost');      // Change 722: the Studio's countersigns on Approvals
    if (sg && window.FxSign) FxSign.approvals(sg);
    else if (window.FxSign && FxSign.approvalsOpen()) FxSign.leaveApprovals();
  }

  // Drawn at once on every open. After 6 s it explains the wait; after 25 s it offers Try again.
  function loadingHtml() {
    return '<div class="loading" role="status"><div class="spin"></div><div>Loading your show…</div>' +
      (S.slow >= 1 ? '<div class="loadmsg" id="loadMsg">Still working. The first open of the day takes a little longer.</div>' : '') +
      (S.slow >= 2 ? '<button class="bigbtn" id="loadAgain" type="button">Try again</button>' : '') + '</div>';
  }
  // The show could not be loaded. Still signed in: this is not the sign-in page's business.
  function loadFailHtml() {
    return '<div class="loading"><div class="loadmsg" role="alert">' + esc(S.err || 'Your show did not load.') + '</div><div class="tryrow"><button class="bigbtn" id="loadAgain" type="button">Try again</button>' + (window.FxReport ? FxReport.link(S.err) : '') + '</div>' +
      '<button class="linkbtn" type="button" id="toSignin">Sign in with a different email</button></div>';
  }
  function bindLoadFail() { bindLoading(); document.getElementById('toSignin').onclick = function () { S.view = 'signin'; S.err = ''; render(); }; }
  function bindLoading() { var b = document.getElementById('loadAgain'); if (b) b.onclick = function () { load(); }; }
  // While the saved copy of Home is showing and the back end has not answered yet.
  function staleBarHtml() {
    if (!S.stale) return '';
    var msg = S.refreshFail ? 'Could not update just now. This is your saved Home.' : S.slow >= 1 ? 'Still working. The first open of the day takes a little longer.' : '';
    if (!msg) return '';
    return '<div class="stalebar" role="status"><span>' + esc(msg) + '</span>' + ((S.refreshFail || S.slow >= 2) ? '<button type="button" id="staleAgain">Try again</button>' : '') + (S.refreshFail && window.FxReport ? FxReport.link(S.refreshFail) : '') + '</div>';
  }

  function signinHtml() {
    var codeStep = S.view === 'code';
    return '<div class="signin"><form id="sf" autocomplete="on">' +
      '<div class="brand" style="padding:0">THE FIXER</div>' +
      '<div class="head">Sign in</div>' +
      (codeStep
        ? '<div class="msg">' + esc(S.msg) + ' Check ' + esc(S.email) + '.</div>' +
          '<label>6-digit code<input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required></label>' +
          '<button class="bigbtn" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Checking…' : 'Sign in') + '</button>' +
          '<button class="linkbtn" type="button" id="again">Use a different email or send a new code</button>'
        : '<div class="msg">Enter your email. We will send you a 6-digit code.</div>' +
          '<label>Email<input id="email" type="email" autocomplete="email" inputmode="email" required value="' + esc(S.email) + '"></label>' +
          '<button class="bigbtn" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending…' : 'Send me a code') + '</button>') +
      (S.err ? '<div class="err">' + esc(S.err) + '</div>' : '') +
      '<div class="msg small">The Studio can open your show to help you.</div>' + (codeStep ? '' : installLink()) + '</form></div>';
  }

  // Only in a browser, never inside the installed app.
  function installLink() { return window.FxInstall && !FxInstall.isApp() ? '<a class="linkbtn" id="toInstall" href="#install">Install the app</a>' : ''; }
  function bindSignin() {
    var f = document.getElementById('sf');
    var first = document.getElementById(S.view === 'code' ? 'code' : 'email'); if (first) first.focus();
    f.onsubmit = function (e) {
      e.preventDefault(); if (S.busy) return;
      S.err = ''; S.busy = true;
      if (S.view === 'signin') {
        S.email = document.getElementById('email').value.trim(); render();
        FxApi.requestCode(S.email).then(function (r) {
          S.busy = false;
          if (r.ok) { S.view = 'code'; S.msg = r.message; } else S.err = r.error;
          render();
        });
      } else {
        var code = document.getElementById('code').value; render();
        FxApi.verifyCode(S.email, code).then(function (r) {
          S.busy = false;
          if (r.ok) { S.view = 'loading'; render(); load(); } else { S.err = r.error; render(); }
        });
      }
    };
    var again = document.getElementById('again');
    if (again) again.onclick = function () { S.view = 'signin'; S.err = ''; render(); };
  }

  // ---------- which movie (Change 680): one person, several movies. With one movie none of this shows. ----------
  function canSwitch() { return !S.support && (S.movies || []).length > 1; }
  function moviesHtml() {
    return '<div class="signin"><div class="incard mvcard"><div class="brand" style="padding:0">THE FIXER</div><div class="head">Which movie?</div>' + (S.note ? '<div class="msg" role="alert">' + esc(S.note) + '</div>' : '') +
      '<div class="mvlist">' + S.movies.map(function (m, i) { return '<button type="button" class="bigbtn mvbtn" data-movie="' + i + '">' + esc((m.title || 'Untitled movie').toUpperCase()) + (S.data && m.key === FxApi.movie() ? '<span>Open now</span>' : '') + '</button>'; }).join('') + '</div>' +
      (S.data ? '<button type="button" class="linkbtn" id="mvBack">Back</button>' : '<button type="button" class="linkbtn" id="mvOther">Use another email</button>') + '</div></div>';
  }
  function noAccessHtml() {                              // the same words for a wrong link and for a movie of somebody else; no title
    return '<div class="signin"><div class="incard mvcard"><div class="brand" style="padding:0">THE FIXER</div><div class="head" role="alert">' + esc(S.err) + '</div><button type="button" class="bigbtn" id="mvOther">Use another email</button><button type="button" class="linkbtn" id="mvMine">Open my movies</button></div></div>';
  }
  function bindMovies() {
    var on = function (id, fn) { var e = document.getElementById(id); if (e) e.onclick = fn; };
    $app.querySelectorAll('[data-movie]').forEach(function (b) { b.onclick = function () { openMovie(S.movies[+b.getAttribute('data-movie')].key); }; });
    on('mvBack', function () { S.view = 'app'; render(); });
    on('mvOther', signOut);                              // a movie link that is still waiting is tried again with the other email
    on('mvMine', function () { dropLink(); S.err = ''; load(); });
  }
  // Leaves the open screen first: unsaved changes are asked about, and only then something happens.
  function leaveScreen(to, then) {
    if (S.view === 'app' && window.FxMake && /^(movies|signout)$/.test(to) && !FxMake.guard(function () { leaveScreen(to, then); })) return;      // a contract that was started stays while the person looks around in this movie, not longer (Change 698)
    if (S.view === 'app' && S.screen === 'Globals' && window.FxGlobals && !FxGlobals.guard(to, then)) return;
    if (S.view === 'app' && S.screen === 'Budget' && window.FxBudget && !FxBudget.guard(to, then)) return;
    then();
  }
  function askMovie() { leaveScreen('movies', function () { S.view = 'movies'; S.menu = false; S.tour = null; S.note = ''; render(); window.scrollTo(0, 0); }); }
  function forgetMovie() { closeScreens(); endRefresh(); hush(); closeProfile(); if (window.FxPad) FxPad.close(); S.me = null; S.updated = ''; loadSeq++; clearTimers(); if (window.FxReport && FxReport.forget) FxReport.forget(); if (window.FxSupportUI) FxSupportUI.reset(); S.data = null; S.home = null; S.support = null; S.stale = false; S.refreshFail = ''; S.menu = false; S.tour = null; S.note = ''; }
  function openMovie(key) {
    if (S.data && key === FxApi.movie()) { S.view = 'app'; render(); return; }
    if (S.data) { S.screen = 'home'; S.tab = 'start'; history.replaceState(null, '', location.pathname + location.search); }      // out of an open movie: Home of the other one. From the first question: the screen in the address
    forgetMovie(); FxApi.setMovie(key); load();
  }
  FxApi.onGone && FxApi.onGone(function (why) { forgetMovie(); FxApi.setMovie(''); S.note = why || ''; load(); });

  // A movie link: #movie=CODE. It waits through the sign-in (also when the phone reloads the page meanwhile) and is used once.
  var LINK = 'fx_link', linkMem = '';
  var SIGN = 'fx_sign', signMem = '';      // Change 729: the contract a countersign mail points at; it waits through the sign-in like a movie link
  function atLink() { return location.hash.indexOf('#movie=') === 0 || location.hash.indexOf('#sign=') === 0; }
  function takeSign() { var m = /^#sign=([-\w]{20,60})\.([A-Za-z]{1,5}-?\d{1,6})$/.exec(location.hash); if (!m) return ''; signMem = m[2]; try { sessionStorage.setItem(SIGN, signMem); } catch (e) {} return 'sign~' + m[1]; }
  function signFor() { var id = signMem; if (!id) try { id = sessionStorage.getItem(SIGN) || ''; } catch (e) {} return id; }
  function openSign() {      // once the movie is there: straight to the signing screen of that contract
    var id = signFor(); if (!id || !window.FxSign || !S.data || S.support) return;
    signMem = ''; try { sessionStorage.removeItem(SIGN); } catch (e) {}
    var studio = /^studio$/i.test(S.data.user.role || '');
    if (studio) { go('Approvals'); FxSign.open({ id: id }, true); } else { FxSign.open({ id: id }, false); go('Contracts'); }
  }
  function takeLink() { if (!atLink()) return; linkMem = takeSign() || location.hash.slice(7, 67) || '-'; try { sessionStorage.setItem(LINK, linkMem); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); }
  function link() { if (linkMem) return linkMem; try { return sessionStorage.getItem(LINK) || ''; } catch (e) { return ''; } }
  function dropLink() { linkMem = ''; try { sessionStorage.removeItem(LINK); } catch (e) {} }
  function openLink() {                                  // a link was opened in a tab where The Fixer is already running
    var code = location.hash; history.replaceState(null, '', location.pathname + location.search + (S.data && S.screen !== 'home' ? '#' + encodeURIComponent(S.screen) : ''));      // the address stays right when the person decides to stay
    leaveScreen('movies', function () {
      history.replaceState(null, '', location.pathname + location.search + code); takeLink();
      if (S.view === 'install' && window.FxInstall) FxInstall.leave();
      clearInterval(fixTimer); if (S.support) FxApi.setSupport(null); forgetMovie(); S.screen = 'home'; S.tab = 'start';
      if (FxApi.hasToken()) load(); else { S.view = 'signin'; render(); }
    });
  }
  function signOut() { closeScreens(); FxApi.signOut(); clearInterval(fixTimer); forgetMovie(); S.movies = null; S.view = 'signin'; S.email = ''; S.err = ''; render(); }

  // Another window of The Fixer on this device signed in or out (Change 690): this one follows. Without it an old window kept asking for a sign-in while the device was signed in.
  FxApi.onKey && FxApi.onKey(function (what) {
    if (what === 'same') return;
    if (what === 'end' && S.view === 'app' && unsaved()) return;      // the typed text stays on the screen; the next save says that a sign-in is needed
    closeScreens(); clearInterval(fixTimer); forgetMovie(); S.movies = null; S.err = ''; S.busy = false; if (S.view === 'install') return;
    if (what === 'in') { load(); return; }
    S.view = 'signin'; S.email = ''; render();
  });

  function navHtml() {
    var tk = S.tour == null ? -1 : S.tour;
    var btn = function (x) {
      var on = (x === 'Home' && S.screen === 'home') || S.screen === x;
      return '<button class="nb' + (on ? ' on' : '') + '" data-go="' + esc(x === 'Home' ? 'home' : x) + '">' + esc(label(x)) + '</button>';
    };
    return '<nav class="menu' + (S.menu ? ' open' : '') + (tk === 1 ? ' orglow' : '') + '" id="menu">' +
      '<div class="brand">THE FIXER</div>' +
      (canSwitch() ? '<button type="button" class="showname mvname' + (tk === 0 ? ' orglow' : '') + '" id="mvSwitch">' + esc((S.data.show.title || 'Untitled movie').toUpperCase()) + '<span>Change movie ▾</span></button>'
        : '<div class="showname' + (tk === 0 ? ' orglow' : '') + '">' + esc((S.data.show.title || '').toUpperCase()) + '</div>') +
      topList().map(btn).join('') + '<div class="divider"></div>' +
      GROUPS.map(function (g) { return '<div class="grp">' + g[0] + '</div>' + g[1].filter(allowed).map(btn).join(''); }).join('') +
      (S.data.bar ? '<button type="button" class="nb bdnav" data-proxy="mePh">Profile</button><button type="button" class="nb bdnav" data-proxy="rfPh">Refresh</button>' : '') +
      '</nav>';
  }
  // Change 731: the bar at the bottom of a phone (David's design): Home, To do, Help, Menu. The number is the one on Home > Today.
  var BARIC = { home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', todo: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17h.01"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>' };
  function waiting() { return todayList().filter(function (x) { return x.group === 'you'; }).length; }
  function barHtml() {
    if (!S.data.bar) return '';
    var n = waiting(), on = S.menu ? 'menu' : S.screen === 'home' ? S.tab === 'today' ? 'todo' : 'home' : S.screen === 'Help' ? 'help' : '';
    return '<nav class="tabbar" aria-label="Main">' + [['home', 'Home'], ['todo', 'To do'], ['help', 'Help'], ['menu', 'Menu']].map(function (x) {
      return '<button type="button" data-tabbar="' + x[0] + '"' + (on === x[0] ? ' aria-current="page"' : '') + (x[0] === 'menu' ? ' aria-expanded="' + !!S.menu + '" aria-controls="menu"' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + BARIC[x[0]] + '</svg>' + x[1] + (x[0] === 'todo' && n ? '<span class="tbn">' + n + '</span>' : '') + '</button>';
    }).join('') + '</nav>';
  }
  function barTap(k) {
    if (k === 'menu') { S.menu = !S.menu; render(); return; }
    if (k === 'help') { go('Help'); return; }
    S.tab = k === 'todo' ? 'today' : 'start'; go('home');
  }

  function shellHtml() {
    var d = S.data, ph = phase(d.show), scrName = S.screen === 'home' ? 'Home' : label(S.screen);
    return (S.support ? supBarHtml() : '') + '<div class="root' + (S.support ? ' insup' : '') + (d.bar ? ' hasbar' : '') + '">' +
      '<div class="phbar"><button id="ham" aria-label="Menu">' + (S.menu ? '✕' : '☰') + '</button>' +
      '<div class="w"><span>THE FIXER · ' + esc((d.show.title || '').toUpperCase()) + '</span><strong>' + esc(scrName) + '</strong></div>' + refreshBtn('Ph') + meBtn('Ph') + '</div>' +
      navHtml() +
      '<main>' + staleBarHtml() +
      '<div class="top"><div class="toplt"><span class="date">' + esc(today().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</span><span class="phase">' + esc(ph.text) + '</span></div>' +
      '<span class="toprt">' + refreshBtn('Top') + meBtn('Top') + '</span></div>' +
      (S.screen === 'home' ? homeHtml(ph) : screenHtml(S.screen)) +
      '</main>' + barHtml() + tourHtml() + '</div>';
  }

  function homeHtml(ph) {
    var T = todayList(), mine = T.filter(function (x) { return x.group === 'you'; }).length;
    var tabs = [['start', 'Start here'], ['today', 'Today' + (mine ? ' · ' + mine : '')], ['overview', 'Overview']];
    var h = '<div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var phone = window.FxInstall ? FxInstall.phoneBox() : '';
    if (S.tab === 'start') return h + startHtml() + phone;
    if (S.tab === 'today') return h + todayHtml(T) + phone;
    return h + overviewHtml(ph) + phone;
  }

  // ---------- Today (Change 684): what needs this person first, then what waits for somebody else. All of it comes with `me`; nothing extra is asked. ----------
  function todayList() {
    if (S.stale) return S.data && S.data.bar ? held().concat(heldOther()) : [];      // Change 736: the last known cards until `me` answers
    if (!S.data || !allowed('Budget') || !/^(lp|studio)$/i.test(S.data.user.role || '')) return [];
    var studio = /^studio$/i.test(S.data.user.role), W = waits(), title = (S.data.show.title || 'This movie').toUpperCase();
    var L = W.map(function (w, i) { var o = FxApprove.todo({ state: 'waiting', at: w.at, byName: w.byName }, true); o.title = (w.title || (w.own ? title : 'A show')).toUpperCase(); o.wait = i; o.btn = 'Review it'; return o; });
    if (!W.some(function (w) { return w.own; })) { var b = FxApprove.todo(S.data.budget, studio); if (studio) b.title = title; L.push(b); }      // the same budget is never listed twice
    return (S.data.ct || held()).concat(L);
  }
  // Change 736: the number on "To do" is whole from the start. What is kept on the device: the lines of the contract cards (no names) and how many other cards there were.
  function card(head, to, btn) { return { group: 'you', head: head, text: 'Checking…', btn: btn, to: to }; }
  function held() { return S.data && S.data.bar && S.data.ct == null ? (S.data.ctl || []).map(function (h) { return card(h, 'Contracts', 'See the contracts'); }) : []; }
  function heldOther() { var o = []; for (var i = 0; i < (S.data.oth || 0); i++) o.push(card('Budget', 'Budget', 'Open the budget')); return o; }
  function keepHome() {
    var d = S.data; if (S.support || !d) return;
    if (d.bar && !S.stale) {
      if (d.ct != null) d.ctl = d.ct.filter(function (x) { return x.group === 'you'; }).map(function (x) { return /^\d/.test(x.head) ? x.head : 'Someone asked for a change'; });
      d.oth = waiting() - (d.ct != null ? d.ct.filter(function (x) { return x.group === 'you'; }).length : held().length);
    }
    FxApi.home.put(d);
  }
  function todayHtml(L) {
    var back = '<button class="obtn tdback" data-tab="start">← Back to Start here</button>';
    if (S.stale && !L.length) return '<div class="box"><span class="h">' + (S.refreshFail ? 'The budget status is not known yet' : 'Checking the budget…') + '</span>' + (S.refreshFail ? '<span class="sub">Press Try again above.</span>' : '') + back + '</div>';
    if (!L.length) return '<div class="box"><span class="h">Nothing is due yet</span><span class="sub">Your to-dos show up here as you work through Start here: contracts to send, money requests, approvals and deadlines.</span>' + back + '</div>';
    return '<div class="col today">' + [['you', 'YOUR TURN'], ['studio', 'WAITING FOR THE STUDIO'], ['lp', 'WITH THE LINE PRODUCER'], ['done', 'DONE']].map(function (g) {
      var M = L.filter(function (x) { return x.group === g[0]; }); if (!M.length) return '';
      return '<section class="tdgrp td-' + g[0] + '"><h2>' + g[1] + '</h2>' + M.map(function (x) {
        return '<div class="step tdcard"><div class="t">' + (x.title ? '<span class="tdshow">' + esc(x.title) + '</span>' : '') + '<span class="n">' + esc(x.head) + '</span>' + (x.text ? '<span class="d">' + esc(x.text) + '</span>' : '') + (x.note ? '<span class="tdnote">“' + esc(x.note) + '”</span>' : '') + '</div>' +
          '<button class="obtn" ' + (x.to ? 'data-go="' + esc(x.to) + '"' : x.wait === undefined ? 'data-go="Budget"' : 'data-wait="' + x.wait + '"') + '>' + esc(x.btn) + '</button></div>'; }).join('') + '</section>'; }).join('') + (S.data.ctBad ? '<p class="note" id="ctBad">The contracts could not be checked. Press Refresh to try again.</p>' : '') + back + '</div>';
  }

  function startHtml() {
    var d = S.data, steps = d.steps.filter(allowed), soon = d.soon || [], built = function (x) { return soon.indexOf(x) < 0; }, done = (d.progress || []).filter(allowed);
    var bw = d.budget && window.FxApprove ? FxApprove.words(d.budget) : '';
    var bs = !S.stale && d.budget ? d.budget.state : '';      // while the saved copy shows, the status is not known
    var next = steps.findIndex(function (x) { return built(x) && done.indexOf(x) < 0 && !(x === 'Budget' && bs === 'waiting'); }); if (S.stale && steps[next] === 'Budget') next = -1;
    var none = done.length === 0, left = steps.filter(function (x) { return done.indexOf(x) < 0; }).length;
    // Change 733: on a contracts show the box is a welcome, once: closed or used, it stays away. The tour stays on Help.
    var once = !!d.bar, hero = once && !d.welcome ? '' : '<div class="hero"><div class="t"><span class="kick">START HERE</span>' +
      '<span class="head">' + (once || none ? 'Welcome to ' + esc((d.show.title || '').toUpperCase()) : 'Your setup steps') + '</span>' +
      '<span class="sub">' + (once || none ? 'Do these in order. Each one fills in the next.' : 'Open any step again, or take the tour.') + '</span></div>' +
      '<button class="bigbtn" id="tour">▶ Take the 2-minute tour</button>' + (once ? '<button type="button" class="heroclose" id="welcomeClose" aria-label="Close">✕</button>' : '') + '</div>';
    return '<div class="col">' + waitingHtml() + hero +
      '<span class="left">' + (left && !steps.some(function (x) { return built(x) && done.indexOf(x) < 0; }) ? 'Everything that works so far is done. More is coming.' : left ? left + ' of ' + steps.length + ' to go' : '✓ All set up. Your to-dos are on Today. Come back here any time.') + '</span>' +
      steps.map(function (x, n) {
        var isDone = done.indexOf(x) >= 0, isNext = n === next;
        return '<div class="step"><span class="mark' + (isDone ? ' done' : isNext ? ' next' : '') + '">' + (isDone ? '✓' : n + 1) + '</span>' +
          '<div class="t"><span class="n">' + ONE[x][0] + ' ' + esc(x) + (built(x) ? '' : ' <span class="stsoon">Coming next</span>') + '</span><span class="d">' + esc(ONE[x][1]) + '</span>' + (x === 'Budget' && bw ? '<span class="bst' + (d.budget.state === 'approved' ? ' yes' : d.budget.state === 'sentback' ? ' back' : '') + '">' + esc(bw) + '</span>' : '') + '</div>' +
          '<button class="obtn" data-go="' + esc(x) + '">' + (x === 'Budget' && (bs === 'waiting' || bs === 'approved') ? 'See it' : x === 'Budget' && bs === 'sentback' ? 'Fix it' : isDone ? 'Open again' : isNext ? 'Start here →' : 'Open') + '</button></div>';
      }).join('') + '</div>';
  }

  // the Studio's Home: budgets that wait for an answer, of the shows it can open
  // The open movie's own budget follows its own status, which is the newer one when it was just sent or answered on this device.
  function waits() {
    if (S.support || S.stale || !S.data) return [];
    var b = S.data.budget, L = (S.data.waiting || []).filter(function (w) { return !w.own || !b || b.state === 'waiting'; });
    if (b && b.state === 'waiting' && /^studio$/i.test(S.data.user.role || '') && !L.some(function (w) { return w.own; })) L = [{ own: true, title: S.data.show.title, at: b.at, byName: b.byName }].concat(L);
    return L;
  }
  function waitingHtml() {
    var L = waits(); if (!L.length) return '';
    return '<div class="homewait" id="homeWait"><strong>Waiting for approval</strong>' + L.map(function (w, i) { return '<div><span>' + esc((w.title || 'A show').toUpperCase()) + ' · budget' + (w.byName ? ' · sent by ' + esc(w.byName) : '') + (w.at ? ' · ' + esc(FxApprove.when(w.at)) : '') + '</span><button class="obtn" data-wait="' + i + '">Review it</button></div>'; }).join('') + '</div>';
  }
  function openWaiting(w) { FxBudget.review(); if (w.own) go('Budget'); else enterSupport(w.show, w.as, 'Budget'); }
  function overviewHtml(ph) {
    var s = S.data.show;
    var card = function (key, l, v, sub) { return '<div class="card' + (ph.key === key ? ' now' : '') + '"><span class="l">' + l + '</span><span class="v">' + esc(v) + '</span>' + (sub ? '<span class="s">' + esc(sub) + '</span>' : '') + '</div>'; };
    return '<div class="ovhero"><span class="ovsmall">From the Production tab</span><strong>' + esc((s.title || 'Title not set yet').toUpperCase()) + '</strong></div>' +
      '<div class="grid">' +
      card('prep', 'PREP' + (ph.key === 'prep' ? ' · NOW' : ''), fmt(s.prepStart) + ' – ' + fmt(s.prepEnd), '42 days before the shoot') +
      card('shoot', 'SHOOT' + (ph.key === 'shoot' ? ' · NOW' : ''), fmt(s.shootStart) + ' – ' + fmt(s.shootEnd), '') +
      card('post', 'POST' + (ph.key === 'post' ? ' · NOW' : ''), s.postStart ? 'From ' + fmt(s.postStart) : 'Not set yet', '') +
      (S.stale ? card('-', 'LINE PRODUCER', 'Loading…', '') : card('-', 'LINE PRODUCER', s.lpName || 'Not filled in yet', s.lpName ? '' : 'The Studio adds this.')) +
      '</div><p class="note">Information only. It fills in from the show file.</p>';
  }

  function ctShow() { return !!window.FxContracts && !/^team$/i.test(S.data && S.data.user.role || ''); }      // a team member keeps the page that says Coming next: the back end gives them no contracts
  function crumb(x) {                                     // the way back, the title and the one line of a page
    return '<div class="crumbs"><button data-go="home">Home</button><span class="sep">›</span><span class="cur">' + esc(label(x)) + '</span></div>' +
      '<div class="hdr"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG[ICON[x] || 'help'] + '</svg></span><h1>' + esc(label(x)) + '</h1></div>' +
      '<p class="lead">' + esc((ONE[x] || ['', ''])[1]) + '</p>';
  }
  function screenHtml(x) {
    if (x === 'Support') return isStudio() ? FxSupportUI.html() : '<p class="lead">Not allowed.</p>';
    if (x === 'Globals') return '<div class="crumbs"><button data-go="home">Home</button><span class="sep">›</span><span class="cur">Globals</span></div><div id="globalsHost"></div>';
    if (x === 'Contracts' && ctShow()) return crumb(x) + '<div id="contractsHost"></div>';
    if (x === 'Budget') return '<div class="crumbs"><button data-go="home">Home</button><span class="sep">›</span><span class="cur">Budget</span></div><div id="budgetHost"></div>';
    if (x === 'Approvals' && window.FxSign && ctShow() && /^studio$/i.test(S.data && (S.data.realRole || S.data.user.role) || '')) return crumb(x) + '<div id="signHost"></div><div class="box">' + APPROVE.map(function (a) { return '<span class="h">' + esc(a) + '</span>'; }).join('') + '</div><span class="soon">COMING NEXT</span>';
    return crumb(x) + (x === 'Help' ? (S.data && S.data.bar ? '<div class="box"><span class="h">The tour</span><button type="button" class="obtn" id="tour">▶ Take the 2-minute tour</button></div>' : '') + '<div class="box"><span class="h">Ask the Admin</span><span class="sub">Write your question in one line. The Admin gets the details of the screen you were on, so you never need to send a screen grab. The Studio can open your show to help you.</span>' + (window.FxReport ? FxReport.ask() : '') + '</div>' + (installLink() ? '<div class="box"><span class="h">Install the app</span><span class="sub">Get The Fixer as an icon on this device.</span>' + installLink() + '</div>' : '') + (window.FxInstall ? FxInstall.phoneBox() : '') + (gmHelp()) + '<div class="box"><span class="h">Approvals</span><span class="sub">' + esc(ONE.Approvals[1]) + '</span></div>' : '') +
      (x === 'Approvals' ? '<div class="box">' + APPROVE.map(function (a) { return '<span class="h">' + esc(a) + '</span>'; }).join('') + '</div>' : '') + '<span class="soon">COMING NEXT</span>';
  }

  function tourHtml() {
    if (S.tour == null) return '';
    var st = tourSteps(), k = Math.min(S.tour, st.length - 1), c = st[k];
    return '<div class="orcard orin' + (k % 2) + '" role="dialog" aria-label="Orientation">' +
      '<div class="orhd"><span>🧭 ORIENTATION · ' + (k + 1) + ' of ' + st.length + '</span><button id="orx" aria-label="Close">✕</button></div>' +
      '<div class="ortrack"><div style="width:' + Math.round((k + 1) / st.length * 100) + '%"></div></div>' +
      '<div class="orbody"><span class="orico">' + c[0] + '</span><div style="display:flex;flex-direction:column;gap:4px"><span class="tt">' + esc(c[1]) + '</span><span class="tx">' + esc(c[2]) + '</span></div></div>' +
      '<div class="ordots">' + st.map(function (_, n) { return '<button data-or="' + n + '" class="' + (n === k ? 'cur' : n < k ? 'past' : '') + '" aria-label="Step ' + (n + 1) + '"></button>'; }).join('') + '</div>' +
      '<div class="ornav">' + (k > 0 ? '<button class="back" data-or="' + (k - 1) + '">← Back</button>' : '<span></span>') +
      '<button class="next" id="ornext">' + (k === st.length - 1 ? 'Done ✓' : 'Next →') + '</button></div></div>';
  }

  // ---------- actions ----------
  // sure = the person has already answered the question about unsaved work (asking again would never let them leave)
  function go(x, fromHash, sure) {
    if (!sure && S.screen === 'Globals' && x !== 'Globals' && window.FxGlobals && !FxGlobals.guard(x, function (to) { go(to, fromHash, true); })) return;   // unsaved changes: ask first
    if (!sure && S.screen === 'Budget' && x !== 'Budget' && window.FxBudget && !FxBudget.guard(x, function (to) { go(to, fromHash, true); })) return;
    if (x === 'Help' && S.screen !== 'Help' && S.tour == null && window.FxReport) FxReport.came(ctxNow());        // Ask the Admin on Help tells which screen the person came from
    S.screen = x; S.menu = false; closeProfile();
    var h = x === 'home' ? '' : '#' + encodeURIComponent(x);
    if (!fromHash && location.hash !== h) history.pushState(null, '', h || location.pathname);
    render(); window.scrollTo(0, 0);
  }
  function tourTo(n) {
    var st = tourSteps(); S.tour = n; S.menu = n <= 1;
    go(st[n][3], false); if (n <= 1) { S.menu = true; render(); }
  }

  function bindShell() {
    $app.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { go(b.getAttribute('data-go')); }; });
    $app.querySelectorAll('[data-wait]').forEach(function (b) { b.onclick = function () { openWaiting(waits()[+b.getAttribute('data-wait')]); }; });
    $app.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); render(); }; });
    $app.querySelectorAll('[data-or]').forEach(function (b) { b.onclick = function () { tourTo(Number(b.getAttribute('data-or'))); }; });
    var on = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    on('ham', function () { S.menu = !S.menu; render(); });
    $app.querySelectorAll('[data-tabbar]').forEach(function (b) { b.onclick = function () { barTap(b.getAttribute('data-tabbar')); }; });
    $app.querySelectorAll('[data-proxy]').forEach(function (b) { b.onclick = function () { S.menu = false; var n = b.closest('nav'); if (n) n.classList.remove('open'); var t = document.getElementById(b.getAttribute('data-proxy')); if (t) t.click(); }; });
    on('staleAgain', function () { load(); });
    on('supExit', function () { if (!window.FxMake || FxMake.guard(exitSupport)) exitSupport(); }); on('supFix', toggleFix);
    var welcomeDone = function () { if (S.data && S.data.welcome) { S.data.welcome = 0; FxApi.welcomeSeen(); } };
    on('tour', function () { welcomeDone(); tourTo(0); });
    on('welcomeClose', function () { welcomeDone(); render(); });
    on('orx', function () { S.tour = null; S.menu = false; render(); });
    on('ornext', function () { var last = tourSteps().length - 1; if (S.tour >= last) { S.tour = null; go('home'); } else tourTo(S.tour + 1); });
    on('mvSwitch', askMovie);
    ['Top', 'Ph'].forEach(function (k) { on('me' + k, openProfile); on('rf' + k, function () { refreshNow(); }); });
    supRoom();
  }

  // ---------- who is signed in, and Profile (Change 682). It only shows and switches; nothing is edited here. ----------
  // S.me = the person who signed in, as the back end says (never from the browser). In Support view this stays the Studio person. The saved Home copy only knows a first name.
  function me() { return S.me || (S.support ? {} : S.data && S.data.user) || {}; }
  function roleWord(r) { r = String(r || ''); return /^lp$/i.test(r) ? 'Line Producer' : r; }
  function initials(u) { var w = String(u.name || '').trim().split(/\s+/).filter(Boolean), one = function (x) { return Array.from(x)[0] || ''; }; return ((w.length ? one(w[0]) + (w.length > 1 ? one(w[w.length - 1]) : '') : one(String(u.email || ''))) || '?').toUpperCase(); }
  function meBtn(k) {
    var u = me(), t = [u.name || u.email || 'Profile', roleWord(u.role)].filter(Boolean).join(' · ');
    return '<button type="button" class="mebtn" id="me' + k + '" aria-haspopup="dialog" aria-label="Profile: ' + esc(t) + '"><span class="mebadge" aria-hidden="true">' + esc(initials(u)) + '</span>' + (k === 'Top' ? '<span class="mename">' + esc(t) + '</span>' : '') + '</button>';
  }
  // The Refresh symbol is a drawing, not a text character: the same on every device (Change 688). In the top bar it stands alone; inside Profile it keeps its word.
  var RFIC = '<svg class="rfic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.7"/><path d="M20 3.6v5.1h-5.1"/></svg>';
  function refreshBtn(k) { return '<button type="button" class="rfbtn" id="rf' + k + '" aria-label="Refresh"' + (k === 'Top' ? ' title="Refresh"' : '') + ' aria-busy="' + turning() + '">' + RFIC + '</button>'; }
  var prof = null;                                       // the open Profile; it lives beside #app, so a redraw underneath does not touch it
  function openProfile() { if (S.view !== 'app' || !S.data) return; closeProfile(); gmSay = null; prof = document.createElement('div'); prof.id = 'fxprof'; prof.className = 'mewrap'; document.body.appendChild(prof); drawProfile(); prof.querySelector('#pfX').focus(); }
  function closeProfile(back) { if (!prof) return; prof.remove(); prof = null; if (back) { var b = ['meTop', 'mePh'].map(function (i) { return document.getElementById(i); }).filter(function (e) { return e && e.offsetWidth; })[0]; if (b) b.focus({ preventScroll: true }); } }
  function drawProfile() {
    if (!prof || !S.data) return;
    var u = me(), wait = S.stale || !S.data.user.role ? 'Loading…' : 'Not set yet', title = (S.data.show.title || 'Untitled movie').toUpperCase(), had = document.activeElement && prof.contains(document.activeElement) ? document.activeElement.id : '';
    var row = function (l, v) { return '<div class="merow"><span>' + l + '</span><strong>' + esc(v) + '</strong></div>'; };
    prof.innerHTML = '<div class="mepan" role="dialog" aria-modal="true" aria-label="Profile"><div class="mehead"><span class="mebadge big" aria-hidden="true">' + esc(initials(u)) + '</span><strong>Profile</strong><button type="button" id="pfX" class="mex" aria-label="Close Profile">✕</button></div>' +
      row('Name', u.name || wait) + row('Email', u.email || wait) + row('Role on this movie', roleWord(u.role) || wait) +
      (canSwitch() ? '<label class="merow"><span>Movie</span><select id="pfMovie">' + S.movies.map(function (m, i) { return '<option value="' + i + '"' + (m.key === FxApi.movie() ? ' selected' : '') + '>' + esc((m.title || 'Untitled movie').toUpperCase()) + '</option>'; }).join('') + '</select></label>' : row('Movie', title)) +
      '<div class="mebtns"><button type="button" class="obtn" id="pfRf">' + RFIC + ' Refresh</button><button type="button" class="obtn" id="out">Sign out</button></div>' + (sigOn() ? '<div class="mebtns"><button type="button" class="obtn" id="pfSig">My signature</button></div>' : '') + gmProf() + (S.updated ? '<div class="note">Updated at ' + esc(S.updated) + '</div>' : '') + '</div>';
    var ms = document.getElementById('pfSig'); if (ms) ms.onclick = function () { closeProfile(); FxPad.open(); };
    var gs = document.getElementById('pfStop'); if (gs) gs.onclick = stopMail;
    var on = function (id, fn) { document.getElementById(id).onclick = fn; };
    on('pfX', function () { closeProfile(true); }); on('pfRf', function () { closeProfile(true); refreshNow(); }); on('out', function () { closeProfile(); leaveScreen('signout', signOut); });
    var mv = document.getElementById('pfMovie'); if (mv) mv.onchange = function () { var k = S.movies[+mv.value].key; closeProfile(); if (k !== FxApi.movie()) leaveScreen('movies', function () { openMovie(k); }); };      // Profile is drawn new the next time, so after "Stay here" it shows the movie that is really open
    prof.onclick = function (e) { if (e.target === prof) closeProfile(true); };
    if (had && document.getElementById(had)) document.getElementById(had).focus();
  }
  function gmHelp() {
    var c = FxApi.pre.get('contracts'), m = c && c.v && c.v.mail; if (!m || !m.gm) return '';
    return '<div class="box"><span class="h">Contract mail</span><span class="sub">To switch it off: open Profile and press Stop contract mail. You can also remove it at myaccount.google.com/linkedapps: choose The Fixer, See details, Remove access. To have your data deleted, write to 6DSCinema@gmail.com from your own address and say what you want deleted.</span></div>';
  }
  // Change 720: "Stop contract mail", only when the open movie is on the sender list (Contracts says so) and never in Support.
  var gmSay = null;
  // Change 725: "My signature", for the line producer and the Studio, on a movie with contracts, never in Support.
  function sigOn() { var c = FxApi.pre.get('contracts'); return !S.support && /^(lp|studio)$/i.test(me().role || '') && !!(S.data && S.data.sg || c && c.v && c.v.on); }      // Change 729: `me` says it, so nobody waits for the contracts list
  function gmOn() { var c = FxApi.pre.get('contracts'), m = c && c.v && c.v.mail; return !S.support && m && m.gm && m.mine ? m : null; }
  function gmProf() {
    var m = gmOn(); if (!m && !gmSay) return '';
    return '<div class="merow"><span>Contract mail</span><strong>' + esc(gmSay || (m.on ? 'On' : 'Off')) + '</strong></div>' + (m && m.on && !gmSay ? '<div class="mebtns"><button type="button" class="obtn" id="pfStop">Stop contract mail</button></div>' : '') + '<div class="note">How to switch it off or have data deleted: see Help.</div>';
  }
  function stopMail() {
    if (!window.confirm('Stop contract mail? Contracts, reminders and signed copies will not leave from your Gmail any more, on all your new shows.')) return;
    gmSay = 'Stopping…'; drawProfile();
    FxApi.mailStop().then(function (r) {
      var c = FxApi.pre.get('contracts');
      if (r && r.ok) { if (c && c.v && c.v.mail) { c.v.mail.on = false; c.v.mail.why = 'never'; } gmSay = r.google ? null : 'Off here. Also remove it at myaccount.google.com/linkedapps.'; }
      else gmSay = r && r.error || 'It is not known whether it is off. Try again.';
      drawProfile();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!prof) return;
    if (e.key === 'Escape') { e.preventDefault(); closeProfile(true); return; }
    if (e.key !== 'Tab') return;
    var L = Array.from(prof.querySelectorAll('button,select')), i = L.indexOf(document.activeElement), to = e.shiftKey ? (i <= 0 ? L.length - 1 : -1) : (i < 0 || i === L.length - 1 ? 0 : -1);
    if (to >= 0) { e.preventDefault(); L[to].focus(); }
  });
  // the height of the yellow support bar (it wraps on a phone): what sticks to the top sits under it
  var supEye = window.ResizeObserver ? new ResizeObserver(function () { supRoom(true); }) : null;
  function supRoom(seen) { var b = S.view === 'app' ? $app.querySelector('.supbar') : null; document.documentElement.style.setProperty('--sup', (b ? Math.floor(b.getBoundingClientRect().height) : 0) + 'px'); if (supEye && !seen) { supEye.disconnect(); if (b) supEye.observe(b); } }

  // ---------- Refresh (Change 682): new data for the open screen, the show and the budget status, without leaving the place ----------
  // Nothing on the screen changes until every answer is there. RF = the refresh that runs; a change of movie, person or support view ends it (its answers never come: see api.js).
  var RF = null, noteTimer = null;
  function hush() { clearTimeout(noteTimer); var e = document.getElementById('rfnote'); if (e) e.remove(); }
  function say(kind, text) {                             // run, ok, wait (go away by themselves) or bad (stays, with Try again)
    hush(); var e = document.createElement('div'); e.id = 'rfnote'; e.className = 'rfnote ' + kind; e.setAttribute('role', kind === 'bad' ? 'alert' : 'status');
    e.innerHTML = (kind === 'run' ? '<span class="spin sm"></span>' : '') + '<span>' + esc(text) + '</span>' + (kind === 'bad' ? '<button type="button" id="rfAgain">Try again</button><button type="button" id="rfX" aria-label="Close this message">✕</button>' : '');
    document.body.appendChild(e); if (kind === 'ok' || kind === 'wait') noteTimer = setTimeout(hush, kind === 'ok' ? 6000 : 8000);
    if (kind === 'bad') { document.getElementById('rfAgain').onclick = function () { refreshNow(); }; document.getElementById('rfX').onclick = hush; }
  }
  function updated() { S.updated = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); say('ok', '✓ Updated at ' + S.updated); drawProfile(); }
  function endRefresh() { if (RF) { RF = null; hush(); } rfButtons(); }
  function turning() { return !!(RF || S.stale && S.wantNote); }      // a Refresh pressed during the first load counts too
  function rfButtons() { $app.querySelectorAll('.rfbtn').forEach(function (b) { b.setAttribute('aria-busy', String(turning())); }); }
  function running() { return !!(window.FxPad && FxPad.running() || window.FxBudget && FxBudget.running && FxBudget.running() || window.FxGlobals && FxGlobals.running && FxGlobals.running() || window.FxUnlock && FxUnlock.busy && FxUnlock.busy() || window.FxMake && FxMake.running() || window.FxSign && FxSign.running()); }
  function refreshNow() {
    if (RF || S.view !== 'app' || !S.data) return;
    if (S.stale) { if (S.refreshFail) load(); S.wantNote = true; say('run', 'Refreshing…'); rfButtons(); return; }      // the first load is still on its way: that is the refresh
    if (running()) { say('wait', 'Something is still being saved or sent. Wait until it is finished, then press Refresh.'); return; }
    if (S.screen === 'Budget' && FxBudget.badBox && FxBudget.badBox()) { say('wait', 'One box holds something that does not work. Correct it first, then press Refresh.'); return; }
    if (S.screen === 'Budget' && FxBudget.reviewing && FxBudget.reviewing()) { doRefresh(); return; }      // the review page stays open, with its note: nothing is left, so nothing is asked
    leaveScreen('refresh', doRefresh);
  }
  function doRefresh() {
    if (RF || S.view !== 'app' || !S.data) return;
    var mine = RF = {}, t0 = Date.now(); say('run', 'Refreshing…'); rfButtons();
    var off = function () { return RF !== mine; };
    var fail = function (why) { if (off()) return; RF = null; rfButtons(); say('bad', 'Not refreshed. ' + (why || 'Try again.') + ' What you see is from before.'); };
    var go1 = function () {
      if (off()) return;
      if (running()) { if (Date.now() - t0 > 90000) return fail('A save is still running.'); setTimeout(go1, 300); return; }      // "Save and go": the budget lines still follow Globals
      mine.end = setTimeout(function () { fail('The Fixer takes too long to answer.'); }, 100000);
      FxApi.checkNew(true).then(function (v) {
        if (off()) return;
        if (v && Number(v) > tried() && !unsaved() && !running()) return prepare(Number(v)).then(function (ok) { if (off()) return; if (ok && !unsaved() && !running() && tried(v)) { clearTimeout(mine.end); loadNew(); return; } return part2(); });
        return part2();
      }).catch(function (e) { clearTimeout(mine.end); fail('Something went wrong on this page.'); if (window.console) console.warn(e); });
      function part2() {
        var scr = S.screen, part = scr === 'Globals' ? FxGlobals.renew() : scr === 'Budget' ? FxBudget.renew() : scr === 'Support' ? FxSupportUI.renew() : scr === 'Contracts' && FxContracts.isOpen() ? FxContracts.renew() : scr === 'Approvals' && window.FxSign && FxSign.approvalsOpen() ? FxSign.renew() : Promise.resolve({ ok: true });
        return Promise.all([FxApi.me(), FxApi.showRefresh(), part]).then(function (a) {
          clearTimeout(mine.end); if (off()) return;
          var r = a[0], x = a[1], p = a[2], bad = a.filter(function (q) { return !q || !q.ok; })[0];
          if (r && r.ok && r.user && scr === 'Budget' && /^team$/i.test(r.user.role || '')) { bad = !x || !x.ok ? x || {} : null; p = {}; }      // the role changed: this screen closes below
          if (bad !== undefined && bad !== null) { if (bad.signedOut && !unsaved()) { endRefresh(); closeScreens(); FxApi.pre.drop(); S.data = null; S.err = ''; S.view = 'signin'; render(); return; } return fail(bad.error); }
          if (r.choose) { RF = null; load(); return; }
          RF = null; FxApi.pre.drop(); took(r);
          if (x.show) S.data.show = x.show; if (x.waiting) S.data.waiting = x.waiting; if (x.budget) budgetNow(x.budget);
          if (!S.support) keepHome();
          if (p.apply) p.apply();
          if (!allowed(S.screen)) go('home', false, true); else redraw();
          updated(); warm();
        });
      }
    };
    go1();
  }
  function dataOf(r, role) { return { user: r.user, show: r.show, progress: (r.progress || []).slice(), steps: r.steps, soon: r.soon || [], tick: Object.assign({}, r.tick), realRole: role, budget: r.budget, bar: r.bar, welcome: r.welcome, sg: r.sg }; }
  // Ticks (Change 686). The back end decides; { step: { done, at } } comes with every answer that read or saved that page. The one that was read last counts. true = a tick changed.
  function ticked(d, t) {
    var ch = false; d.tick = d.tick || {};
    Object.keys(t || {}).forEach(function (k) {
      if (d.tick[k] && d.tick[k].at > t[k].at) return; d.tick[k] = t[k]; var on = d.progress.indexOf(k) >= 0; if (on === !!t[k].done) return;
      ch = true; d.progress = d.progress.filter(function (x) { return x !== k; }).concat(t[k].done ? [k] : []);
    });
    return ch;
  }
  if (FxApi.onTick) FxApi.onTick(function (t) {
    if (!S.data) return; if (S.support && S.home && S.support.movie && S.support.movie === FxApi.movie()) ticked(S.home, t);
    if (!ticked(S.data, t)) return;
    if (!S.support && !S.stale) keepHome();
    if (S.view === 'app' && S.screen === 'home') redraw();
  });
  // what `me` answered becomes what the shell shows (the first load and Refresh)
  function took(r) {
    if (r.me) S.me = r.me; else if (!S.support) S.me = r.user;
    if (!S.support) S.movies = r.movies || [];
    var old = S.data && S.data.tick, ct = S.data && S.data.ct, ctl = S.data && S.data.ctl;
    S.data = dataOf(r, S.support ? 'Studio' : r.user.role); S.data.waiting = r.waiting; S.data.ct = ct; S.data.ctl = ctl; ticked(S.data, old);      // what this page already heard about a step may be newer than what `me` found stored
    if (r.support) S.support = Object.assign(S.support || {}, { fixUntil: r.support.fixUntil });
  }
  // Draw again and stay in the same place. Globals and Budget draw themselves; only what is around them is changed, so nobody who types loses the box.
  function redraw() {
    var y = window.pageYOffset, n = $app.querySelector('nav.menu'), ny = n ? n.scrollTop : 0, f = document.activeElement && document.activeElement.id;
    if (S.screen === 'Globals' || S.screen === 'Budget' || S.screen === 'Contracts' && $app.querySelector('#contractsHost') && ctShow()) {
      var t = document.createElement('div'); t.innerHTML = shellHtml();
      ['.supbar', '.phbar', 'nav.menu', '.tabbar', '.top'].forEach(function (q) { var a = $app.querySelector(q), b = t.querySelector(q); if (a && b) a.replaceWith(b); }); bindShell();
    } else render();
    n = $app.querySelector('nav.menu'); if (n) n.scrollTop = ny; window.scrollTo(0, y); if (f && /^(me|rf)(Top|Ph)$/.test(f)) document.getElementById(f).focus({ preventScroll: true });
  }
  // ---- a newer version is loaded instead: the place is kept for that one reload (this tab only, wiped as soon as it is used) ----
  var PLACE = 'fx_place', place = null;
  function keepPlace() {
    if (place || S.view !== 'app' || !S.data || S.stale) return;
    try { sessionStorage.setItem(PLACE, JSON.stringify({ at: Date.now(), m: FxApi.movie(), screen: S.screen, tab: S.tab, y: window.pageYOffset, g: window.FxGlobals && FxGlobals.isOpen() ? FxGlobals.stepName() : '', b: window.FxBudget && FxBudget.keep ? FxBudget.keep() : null, c: window.FxContracts ? FxContracts.keep() : '', s: S.support ? { show: S.support.show, as: S.support.as } : null })); } catch (e) {}
  }
  function dropPlace() { place = null; try { sessionStorage.removeItem(PLACE); } catch (e) {} }
  function takePlace() {
    try { place = JSON.parse(sessionStorage.getItem(PLACE) || 'null'); } catch (e) {}
    if (!place || Date.now() - place.at > 120000 || !FxApi.hasToken() || link()) { dropPlace(); return; }
    S.tab = place.tab || 'start'; if (place.g) FxGlobals.wantStep(place.g); if (place.b) FxBudget.wantPlace(place.b); if (place.c) FxContracts.wantTab(place.c);
    var p = place, end = Date.now() + 40000, t = setInterval(function () {
      if (place !== p || Date.now() > end || /^(signin|code|movies|noaccess|install|loadfail)$/.test(S.view)) { clearInterval(t); if (place === p) dropPlace(); return; }
      if (S.view !== 'app' || S.stale || !!p.s !== !!S.support) return;
      if (S.screen === p.screen && (S.screen === 'Budget' ? !(FxBudget._state() || {}).d : S.screen === 'Globals' ? !(FxGlobals._state() || {}).d : S.screen === 'Contracts' && ctShow() ? !FxContracts.ready() : false)) return;
      clearInterval(t); dropPlace(); if (S.screen === p.screen) { if (p.b && S.screen === 'Budget') FxBudget.scrollTo(p.b); window.scrollTo(0, p.y || 0); } updated();
    }, 100);
  }

  // The Budget page (or the back end) knows the status better than the copy Home was drawn from.
  function budgetNow(a) {
    if (!S.data || !a) return; S.data.budget = a; S.data.progress = (S.data.progress || []).filter(function (x) { return x !== 'Budget'; }); if (a.state === 'approved') S.data.progress.push('Budget');
    if (S.data.waiting && !S.support && a.state !== 'waiting') S.data.waiting = S.data.waiting.filter(function (w) { return !w.own; });
    if (S.support && S.home && S.home.waiting && a.state !== 'waiting') S.home.waiting = S.home.waiting.filter(function (w) { return w.show !== S.support.show; });
    if (S.support && S.home && S.support.movie && S.support.movie === FxApi.movie()) { S.home.budget = a; S.home.progress = (S.home.progress || []).filter(function (x) { return x !== 'Budget'; }).concat(a.state === 'approved' ? ['Budget'] : []); }      // Support on the Studio person's own open movie
    if (!S.support && !S.stale) keepHome();
  }
  // From the Budget page, the review and Unlock: also when the person is back on Home before the answer comes (Change 684)
  function budgetTold(a) { budgetNow(a); if (S.view === 'app' && S.screen === 'home') redraw(); }
  function unlockedNow() { var b = S.data && S.data.budget; if (b && b.state === 'approved') budgetTold({ state: 'draft', version: 0, last: b.last || (b.version ? { version: b.version, on: b.on } : undefined) }); }
  function closeScreens() { if (window.FxMake) FxMake.drop(); if (window.FxGlobals) FxGlobals.close(); if (window.FxBudget) FxBudget.close(); if (window.FxContracts) FxContracts.close(); if (window.FxSign) FxSign.drop(); }
  function fromHash() {
    var x = ''; try { x = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    return ONE[x] && allowed(x) && (x !== 'Support' || isStudio()) ? x : 'home';
  }
  // ---------- the Install page: #install, with or without signing in ----------
  function atInstall() { return location.hash === '#install' && !!window.FxInstall; }
  function openInstall() { leaveScreen('home', showInstall); }    // unsaved changes: ask first
  function showInstall() {
    S.view = 'install'; S.menu = false; S.tour = null; FxInstall.open(); render(); window.scrollTo(0, 0);
  }
  function leaveInstall() {
    FxInstall.leave();
    if (S.data) { S.view = 'app'; S.screen = fromHash(); render(); warm(); } else start();
  }
  window.addEventListener('popstate', function () {
    if (atLink()) { openLink(); return; }
    if (atInstall()) { if (S.view !== 'install') openInstall(); return; }
    if (S.view === 'install') { leaveInstall(); return; }
    if (S.data && S.view === 'app') go(fromHash(), true);
  });

  // ---------- shared speed: load what the next screen needs quietly once Home is showing (memory only) ----------
  function warm() { if (S.data && S.data.bar && S.data.user && /^(lp|studio)$/i.test(S.data.user.role || '')) warmContracts();      // Change 736: not behind Globals and the budget
    if (window.FxApi && FxApi.pre) FxApi.pre.warm('globals', function () { return FxApi.globalsGet(); }).then(function () {          // then the budget, for the people who may see it
    if (S.data && !S.stale && /^(lp|studio)$/i.test(S.data.user.role || '') && FxApi.budgetGet) {
      var d = S.data; Promise.resolve(FxApi.pre.warm('budget', function () { return FxApi.budgetGet(); })).then(function (r) { if (S.data === d && !d.budget && r && r.ok && r.appr) budgetTold(r.appr); if (S.data === d) warmContracts(); }); } }); }      // a show without a status row: this answer comes anyway and knows better (Change 684)

  // Last of all, when Home has long been drawn: the contracts, for the Today list. Only the few lines Today shows are kept, in memory (never in fx_home). (Change 693)
  function warmContracts() { if (FxApi.contractsGet && window.FxContracts) { var m = FxApi.movie(), s = S.support; Promise.resolve(FxApi.pre.warm('contracts', function () { return FxApi.contractsGet(); })).then(function (r) { if (S.data && FxApi.movie() === m && S.support === s && r) contractsTold(r); }); } }      // Change 736: an answer is kept also when `me` has answered in between
  function barCount() { var b = $app.querySelector('[data-tabbar="todo"]'); if (!b) return; var s = b.querySelector('.tbn'), n = waiting(); if (!n) { if (s) s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = 'tbn'; b.appendChild(s); } s.textContent = n; }
  function contractsTold(r) { if (!S.data) return; var bad = !r.ok, T = bad ? S.data.ct : FxContracts.todo(r); if (bad === !!S.data.ctBad && S.data.ct != null && JSON.stringify(T) === JSON.stringify(S.data.ct)) return; S.data.ct = T; S.data.ctBad = bad; barCount(); if (!S.stale) keepHome(); if (S.view === 'app' && S.screen === 'home') redraw(); }

  // ---------- Studio support ----------
  var fixTimer = null;
  function supBarHtml() {
    var sp = S.support, left = sp.fixUntil ? Math.max(0, Math.ceil((sp.fixUntil - Date.now()) / 60000)) : 0;
    return '<div class="supbar" role="status"><span>SUPPORT · Seeing <b>' + esc((S.data.show.title || 'this show').toUpperCase()) + '</b> as <b>' + esc(sp.name || sp.as) + '</b></span>' +
      '<span class="supbtns"><button class="supfix' + (left ? ' on' : '') + '" id="supFix">' + (left ? 'Fix something: ON · ' + left + ' min left (turn off)' : 'View only · Fix something') + '</button><button class="supexit" id="supExit">Exit</button></span></div>';
  }
  var supApp = {
    render: function () { render(); },
    enter: function (show, email, screen, step) { enterSupport(show, email, screen, step); }
  };
  function enterSupport(show, email, screen, step) {
    if (window.FxGlobals && FxGlobals.dirty() && !confirm('You have unsaved Globals changes. Leave them?')) return;
    if (window.FxBudget && FxBudget.dirty() && !confirm('You have unsaved budget changes. Leave them?')) return;
    closeScreens(); endRefresh();
    var keep = S.support ? S.home : S.data;
    loadSeq++; clearTimers(); S.stale = false; S.refreshFail = '';          // a Home refresh still on its way must not replace the show being supported
    FxApi.setSupport({ show: show, as: email });
    S.view = 'loading'; render();
    FxApi.me().then(function (r) {
      if (!r.ok) { FxApi.setSupport(null); S.support = null; S.view = 'app'; render(); alert(r.error || 'Could not open that show.'); return; }
      if (!S.support) S.home = keep;
      if (r.me) S.me = r.me;
      S.support = { show: show, as: email, name: r.user.name, movie: r.support ? r.support.movie : '', fixUntil: r.support ? r.support.fixUntil : 0 };
      S.data = dataOf(r, 'Studio');
      S.view = 'app'; S.tab = 'start'; S.screen = ONE[screen] && screen !== 'Support' ? screen : 'home';
      if (window.FxGlobals && S.screen === 'Globals' && step) FxGlobals.wantStep(step);
      render(); warm(); clearInterval(fixTimer); fixTimer = setInterval(tickFix, 20000);
    });
  }
  function exitSupport() {
    closeScreens(); endRefresh(); closeProfile();
    FxApi.setSupport(null); clearInterval(fixTimer);
    S.data = S.home; S.support = null; S.home = null; S.screen = 'Support'; S.view = 'app'; render(); warm();
  }
  function tickFix() {
    if (!S.support) return;
    if (S.support.fixUntil && S.support.fixUntil <= Date.now()) {          // the back end already refuses writes; the screen follows
      S.support.fixUntil = 0; FxApi.pre.drop(); closeScreens(); render();
    } else if (S.support.fixUntil) { var b = document.getElementById('supFix'); if (b) { var left = Math.ceil((S.support.fixUntil - Date.now()) / 60000); b.textContent = 'Fix something: ON · ' + left + ' min left (turn off)'; } }
  }
  function toggleFix() {
    var on = !(S.support && S.support.fixUntil > Date.now());
    if (on && !confirm('Turn on Fix something for 30 minutes? Changes will be recorded as the Studio, for this person.')) return;
    FxApi.supportFix(on).then(function (r) {
      if (!r.ok) { alert(r.error || 'That did not work.'); return; }
      S.support.fixUntil = r.fixUntil || 0; FxApi.pre.drop(); closeScreens(); render();
    });
  }
  function ctxNow() { return { screen: S.support ? S.screen + ' (support)' : S.screen, step: (window.FxGlobals && FxGlobals.stepName ? FxGlobals.stepName() : '') || (window.FxBudget ? FxBudget.stepName() : '') }; }
  FxApi.setContext(ctxNow);

  // ---------- opening the app: draw something at once, then ask the back end ----------
  var loadSeq = 0, timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function slowTimers() {
    S.slow = 0; clearTimers();
    timers.push(setTimeout(function () { S.slow = 1; if (S.view === 'loading' || S.stale) render(); }, 6000));
    timers.push(setTimeout(function () { S.slow = 2; if (S.view === 'loading' || S.stale) render(); }, 25000));
  }
  function load() {
    var my = ++loadSeq, code = S.support ? '' : link(), c = S.support || code || (place && place.s) ? null : FxApi.home.get();
    S.refreshFail = '';
    if (c) {                                   // a saved copy of Home (title, dates, first name, ticks only): draw it now, refresh when the back end answers
      S.me = null; S.data = { user: { name: c.first, role: '' }, show: c.show, progress: c.progress, steps: c.steps, soon: c.soon || [], bar: c.bar, welcome: c.welcome, ctl: c.ctl, oth: c.oth, realRole: '' };
      S.stale = true; S.view = 'app'; S.screen = fromHash(); slowTimers(); render(); warm();
    } else { S.stale = false; S.view = 'loading'; slowTimers(); render(); }
    FxApi.me(code).then(function (r) {
      if (my !== loadSeq) return;              // a newer Try again took over
      clearTimers(); S.slow = 0;
      if (r.ok && r.choose) {                  // several movies and none chosen yet
        S.stale = false; S.data = null; S.movies = r.movies || []; if (S.view === 'install') return; S.view = 'movies'; render(); return;
      }
      if (!r.ok && r.noAccess) { S.data = null; S.stale = false; S.err = r.error; if (S.view === 'install') return; S.view = 'noaccess'; render(); return; }
      if (!r.ok) {
        if (S.wantNote) { S.wantNote = false; hush(); }
        if (S.stale && !r.signedOut) { S.refreshFail = r.error || 'Could not update.'; render(); return; }
        S.stale = false; S.data = null; S.err = r.signedOut ? '' : r.error; FxApi.pre.drop();
        if (S.view === 'install') return;       // leaving the Install page starts again
        S.view = r.signedOut ? 'signin' : 'loadfail'; render(); return;
      }
      var was = S.stale; S.stale = false; S.refreshFail = '';
      if (!S.support) { if (code) dropLink(); if (FxApi.setMovie) FxApi.setMovie(r.movie || ''); S.note = ''; }
      took(r);
      if (!S.support) keepHome();
      var sh = document.getElementById('splashShow'); if (sh) sh.textContent = (r.show.title || '').toUpperCase();
      if (S.view === 'install') return;         // the show is ready for when the person leaves the Install page
      if (place && place.s && !S.support) { if (isStudio()) { enterSupport(place.s.show, place.s.as, place.screen); return; } dropPlace(); }      // a new version was loaded in Support view: back to the same person
      S.view = 'app'; if (!was) S.screen = fromHash(); else if (S.screen === 'home') S.screen = fromHash();
      render(); warm(); drawProfile(); openSign(); if (S.wantNote) { S.wantNote = false; updated(); }
      // The back end answered from its stored copy of the show facts and says it is old: ask it to re-read the show file in the background (slow, nobody waits).
      if (r.factsStale && !S.support) FxApi.showRefresh().then(function (x) {
        if (my !== loadSeq || !x || !x.ok || !x.show || !S.data) return;
        S.data.show = x.show; if (x.waiting) S.data.waiting = x.waiting; if (x.budget) budgetNow(x.budget); keepHome();
        if (S.view === 'app' && S.screen === 'home') render();
      });
    });
  }

  // ---------- a newer version loads by itself, as soon as nothing can be lost (Change 687) ----------
  function unsaved() { return !!window.FxMake && FxMake.dirty() || !!window.FxSign && FxSign.dirty() || [window.FxGlobals, window.FxBudget].some(function (x) { return !!x && (x.dirty() || (x.busy && x.busy())); }); }
  var UPD = 'fx_upd', newV = 0, ready = 0, preparing = 0, noPrep = {}, nextPrep = 0, blockedAt = 0, lastBlock = 0, touchAt = 0, loading = false, SW = typeof navigator !== 'undefined' && navigator.serviceWorker || null;
  var APPV = Number(FxApi.version);
  document.addEventListener('pointerdown', function () { touchAt = Date.now(); }, true); document.addEventListener('keydown', function () { touchAt = Date.now(); }, true);
  // Which version this window already loaded by itself. Only one try per version, so it can never go round and round.
  function tried(v) { if (v) { try { sessionStorage.setItem(UPD, String(v)); return sessionStorage.getItem(UPD) === String(v); } catch (e) { return false; } } try { return Number(sessionStorage.getItem(UPD)) || 0; } catch (e) { return Infinity; } }
  // Why a reload would lose something now ('' = it is safe), in the words of the notice.
  function why() {
    if (window.FxMake && FxMake.dirty()) return 'Finish the contract you started first.';
    if (window.FxSign && FxSign.dirty()) return 'Finish signing first.';
    if (window.FxVoid && FxVoid.dirty()) return 'Finish or leave the cancel page first.';
    if (window.FxChange && FxChange.dirty()) return 'Finish or leave the representative page first.';
    if (unsaved()) return 'Save your changes first.';
    if (running() || FxApi.working && FxApi.working()) return 'Something is still being saved or sent.';
    if (S.view === 'code') return 'Finish signing in first.';
    if (window.FxInstall && FxInstall.state && FxInstall.state() === 'asking') return 'Finish installing first.';
    if (document.querySelector('[role="dialog"],#fxprint')) return 'Close the open window first.';
    var a = document.activeElement, box = function (e) { return !!e && (/^(TEXTAREA|SELECT)$/.test(e.tagName) || e.tagName === 'INPUT' && !/^(checkbox|radio|button|submit)$/.test(e.type)); };
    if (box(a) && Date.now() - touchAt < 60000) return 'Finish typing first.';
    if (Array.prototype.some.call(document.querySelectorAll('textarea,#email'), function (e) { return e.tagName === 'TEXTAREA' ? !!e.value.trim() : e.value !== e.defaultValue; })) return 'Finish typing first.';
    return '';
  }
  // All files of the new version are loaded and checked first; the reload then takes a moment and cannot end half old, half new.
  // Never reload within 3 seconds of a change of worker (the one from before 687 is replaced once): Chrome can lose such a reload.
  var swapAt = 0;
  function calm(ok) { var ms = swapAt + 3000 - Date.now(); return ms > 0 ? new Promise(function (r) { setTimeout(function () { r(ok); }, ms); }) : ok; }
  function prepare(v) {
    if (!SW || !SW.controller || !window.FxFiles || !window.caches) return Promise.resolve(true).then(calm);
    return FxFiles.late(FxFiles.prepare(v), 120000).then(calm, function () { return false; });
  }
  // The page keeps running until the new one arrives. If it does not arrive, ask again.
  function loadNew() { if (loading) return; loading = true; keepPlace(); var n = 0; location.reload(); var t = setInterval(function () { if (++n > 3) { clearInterval(t); loading = false; return; } keepPlace(); location.reload(); }, 12000); }
  function tellOld(v, what) {      // once per version and window
    var k = UPD + '_told'; try { if (sessionStorage.getItem(k) === String(v)) return; sessionStorage.setItem(k, String(v)); } catch (e) { return; }
    FxApi.tellUpdate({ message: 'The app did not update by itself', detail: 'page=' + APPV + ' new=' + v + ' ' + what });
  }
  function newBar(on, text) {
    var b = document.getElementById('newver');
    if (!on) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'newver'; b.className = 'newver'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>A new version is ready.</span><button type="button">Refresh</button>'; document.body.appendChild(b);
      b.querySelector('button').onclick = function () {
        var y = why(); if (y) { newBar(true, y + ' Then press Refresh, or wait: it loads by itself.'); b.until = Date.now() + 6000; return; }
        var v = newV; newBar(true, 'Loading the new version…'); b.until = Date.now() + 125000; prepare(v).then(function (ok) { b.until = 0; if (why()) return; if (ok) { tried(v); loadNew(); } else { newBar(true, 'Not loaded. Check your internet and try again.'); b.until = Date.now() + 6000; } });
      };
    }
    var s = b.querySelector('span'), x = text || (b.until > Date.now() ? s.textContent : 'A new version is ready.'); if (s.textContent !== x) s.textContent = x;
  }
  function step() {
    if (!newV || loading) return;
    var y = why(), now = Date.now(); if (y) lastBlock = now;
    if (tried() >= newV) { newBar(true); return; }                              // it was loaded once and the page is still old: say so, never again by itself
    if (ready < newV) {
      if (!preparing && now >= nextPrep) {
        var v = preparing = newV;
        prepare(v).then(function (ok) { preparing = 0; if (ok) { ready = v; step(); return; } noPrep[v] = (noPrep[v] || 0) + 1; nextPrep = Date.now() + (noPrep[v] < 4 ? 10000 : 60000); if (noPrep[v] === 3) tellOld(v, 'files not complete'); });
      }
      if (y || noPrep[newV]) { blockedAt = blockedAt || now; if (now - blockedAt > 1500) newBar(true); } else { blockedAt = 0; newBar(false); }
      return;
    }
    if (y) { blockedAt = blockedAt || now; if (now - blockedAt > 1500) newBar(true); return; }
    blockedAt = 0;
    if (now - lastBlock < 1200 || now - touchAt < 700) return;      // a save that just ended may start the next one; never under a finger
    if (tried(newV)) loadNew(); else newBar(true);
  }
  function newer(v) { v = Number(v); if (!(v > APPV) || v <= newV) return; var first = !newV; newV = v; noPrep[v] = 0; nextPrep = 0; if (first) setInterval(step, 500); step(); }
  FxApi.onNewVersion(newer);
  // When to ask: at the start, when the app comes back to the front, when the internet is back, after signing in and after an answer from a newer back end (api.js), and every 10 minutes.
  var ask = function () { if (!document.hidden) FxApi.checkNew(); };
  document.addEventListener('visibilitychange', ask);
  ['focus', 'pageshow', 'online'].forEach(function (n) { window.addEventListener(n, function (e) { if (n === 'pageshow' && !e.persisted) return; ask(); }); });
  setInterval(function () { if (!document.hidden && FxApi.checkedAt && Date.now() - FxApi.checkedAt() > 600000) FxApi.checkNew(false, 60000); }, 30000);

  // Splash is removed after it finishes (2.9 s).
  setTimeout(function () { var s = document.getElementById('splash'); if (s) s.remove(); }, 3000);
  if (SW) {
    SW.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
    SW.addEventListener('controllerchange', function () { swapAt = Date.now(); });
    // The set of this version, for opening without internet; older sets go.
    if (window.FxFiles && window.caches) FxFiles.prepare(APPV).then(function () { return FxFiles.tidy(APPV); }).catch(function () {});
  }
  // Tell the other windows of the app on this device which version there is.
  try { if (!(Number(localStorage.getItem('fx_ver')) >= APPV)) localStorage.setItem('fx_ver', String(APPV)); } catch (e) {}
  window.addEventListener('storage', function (e) { if (e.key === 'fx_ver') newer(e.newValue); });
  if (tried() > APPV && tried() !== Infinity) { newer(tried()); tellOld(tried(), 'after one reload'); }
  FxApi.checkNew(true);
  // Signed in: draw the loading screen (or the saved Home) BEFORE asking the back end, so the page is never blank.
  function start() { takeLink(); takePlace(); if (FxApi.hasToken()) load(); else { S.view = 'signin'; render(); } }
  if (atInstall()) { var spl = document.getElementById('splash'); if (spl) spl.remove(); openInstall(); } else start();
  window.addEventListener('beforeunload', function (e) { if (unsaved()) { e.preventDefault(); e.returnValue = ''; } });
  window.FxApp = { state: S, render: render, reload: function () { load(); }, budget: budgetTold, unlocked: unlockedNow, contracts: contractsTold, refresh: refreshNow, leave: function (to) { go(to); } };
})();
