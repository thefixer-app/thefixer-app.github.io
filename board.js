// The Fixer - the Contracts list as David's design of 2027-01-01 draws it (Change 730): one box per contract, three steps with a check box.
// It only draws. Every button carries the same mark as before (data-send, data-cs, data-vd, data-ch, data-doc, data-chg), so the same code does the work and the server checks it again.
var FxBoard = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var open = {}, q = '', searching = false;      // open = which triangles are open: 'o:CON-1' other choices, 'd:CON-1' a done one, 'x' the cancelled ones
  function support() { return !!(window.FxApp && FxApp.state.support); }
  function isLp(d) { return !support() && /^lp$/i.test(d.role || ''); }
  function isStudio(d) { return support() || /^studio$/i.test(d.role || ''); }
  function mayMake() { var s = window.FxApp && FxApp.state.support; return !s || s.fixUntil > Date.now(); }
  function key(c, i) { return c.id || '#' + i; }
  function sending(c) { return c.s === 'sent' && c.l && c.m === 'wait'; }
  function first(c) {                                      // "Send to Raj"; a company keeps its whole name
    var n = String(c.n || '').trim(); if (!n) return 'them';
    return c.k === 'Vendor' || /\b(llc|inc|corp|co|ltd|company|productions?|studios?|services?|rentals?|group)\b\.?/i.test(n) ? n : n.split(/\s+/)[0];
  }
  function date(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return '';
    var d = new Date(+m[1], m[2] - 1, +m[3]), t = new Date();
    if (d.toDateString() === t.toDateString()) return 'Today';
    return d.toLocaleDateString('en-US', t - d < 3e10 ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // ---- whose turn ----
  function second(c, d) {                                  // who signs last: true = the person looking
    return c.by === 'studio' || c.cs === 'studio' ? isStudio(d) : isLp(d);
  }
  function lastName(c, d) { return c.by === 'studio' || c.cs === 'studio' ? 'The Studio' : d.lpName || 'The line producer'; }
  // Change 731: a contract that only waits for something somebody else fills in is not this person's turn
  function theirs(c) { return c.s === 'draft' && !!c.miss && !/c/.test(c.miss); }
  function mine(c, d) {
    if (c.s === 'void') return !!c.tell && isLp(d);
    if (theirs(c) && isLp(d)) return false;
    if (c.psa && c.s === 'sent') return isLp(d) && !sending(c);
    if (c.s === 'draft' || c.s === 'nomail' || c.s === 'ask' || c.s === 'pscask' || c.s === 'repok') return c.psa ? isStudio(d) : isLp(d);
    if (c.s === 'ready') return second(c, d) && !!c.cs;
    if (c.s === 'approve') return second(c, d);
    return false;
  }

  // ---- the check box and one step ----
  var TICK = '<svg class="bdbox done" role="img" aria-label="Done" viewBox="0 0 28 28"><rect width="28" height="28" rx="8"/><path d="M8 14.5l4 4 8-9"/></svg>';
  var EMPTY = '<svg class="bdbox" role="img" aria-label="Not done yet" viewBox="0 0 28 28"><rect x="1.5" y="1.5" width="25" height="25" rx="7"/></svg>';
  // o = { done, now (this is the step that is open), turn (it is the user's), when, btn: [label, attribute], outline }
  function step(words, o) {
    var cls = o.done ? 'done' : o.turn ? 'turn' : o.now ? 'now' : 'later';
    var inner = (o.done ? TICK : EMPTY) + '<span class="bdw">' + esc(words) + '</span>';
    if (o.btn && o.turn) return '<li><button type="button" class="bdstep turn" ' + o.btn[1] + '>' + inner + '<span class="bdpill">' + esc(o.btn[0]) + '</span></button></li>';
    return '<li class="bdstep ' + cls + '">' + inner + (o.btn ? '<button type="button" class="bdpill line" ' + o.btn[1] + '>' + esc(o.btn[0]) + '</button>' : o.when ? '<span class="bdwhen">' + esc(o.when) + '</span>' : '') + '</li>';
  }
  function at(attr, v) { return attr + '="' + esc(v) + '"'; }
  function vd(what, c) { return 'data-vd="' + what + '" data-id="' + esc(c.id) + '"'; }
  function ch(what, c) { return 'data-ch="' + what + '" data-id="' + esc(c.id) + '"'; }

  // The three steps of one contract, and the lines of plain words under them.
  function steps(c, d, said) {
    var P = first(c), you = mine(c, d), me2 = second(c, d), notes = [], warn = false, s = [], psa = c.psa, lpv = isLp(d);
    var sentTo = psa ? (lpv ? 'Sent to you' : 'Sent to ' + (d.lpName || 'the line producer')) : 'Sent to ' + P;
    var signs = psa ? (lpv ? 'You sign' : (d.lpName || 'The line producer') + ' signs') : P + ' signs';
    var signed = psa ? (lpv ? 'You signed' : (d.lpName || 'The line producer') + ' signed') : P + ' signed';
    var last = me2 ? 'You sign' : lastName(c, d) + ' signs', lastDone = me2 ? 'You signed' : lastName(c, d) + ' signed';
    var one, two, three = step(last, {});
    var offMail = d.mail && !d.mail.on;
    // Change 731: an orange step always has a button that solves it. What the app cannot do itself is done in the show's sheet.
    var sheet = function () { return you && d.sheet ? ['Open the sheet', 'data-sheet="1"'] : null; };
    var mailOn = function () { return you && lpv && d.mail && d.mail.gm && d.mail.mine ? [d.mail.why === 'ended' ? 'Approve contract mail' : 'Switch on contract mail', 'data-gm="1"'] : sheet(); };
    var sendBtn = function (again) {
      if (!you) return null;
      if (!psa && lpv && (c.sd || c.ag)) return offMail ? mailOn() : ['Review and send', at('data-send', c.id) + (again || c.ag ? ' data-again="1"' : '')];
      return sheet();
    };
    var draftBtn = function () {
      if (you && lpv && c.g && window.FxMake) {
        if (c.miss && /c/.test(c.miss)) return ['Add company name', at('data-company', c.id)];
        if (c.fx && c.a && d.make && mayMake()) return offMail ? mailOn() : ['Review and send', at('data-remake', c.id)];
        return sheet();
      }
      return sendBtn();
    };
    if (c.s === 'draft') {
      one = step('Not sent yet', { now: true, turn: you, btn: draftBtn() }); two = step(signs, {});
      if (c.cg) notes.push('Changed, not sent yet. The old link no longer works.' + (c.cg === 'back' ? ' They have to sign again.' : ''));
      if (c.g && window.FxMake) {
        if (c.miss) notes.push(FxMake.why({ g: c.miss }) + (theirs(c) ? ' The Studio adds this in the show\'s sheet.' : ''));
        else if (!(c.fx && c.a)) notes.push('It was made without something that is filled in now. Make it again in the show\'s sheet.');
      }
      if (!lpv && !psa) notes.push((d.lpName || 'The line producer') + ' sends it.');
      warn = lpv && !psa && !!(c.sd || c.fx && c.a && d.make);      // Change 737: made, and still to be sent by the person looking
    } else if (c.s === 'nomail') {
      one = step('The mail was not sent', { now: true, turn: you, btn: sendBtn(true) }); two = step(signs, {});
    } else if (sending(c)) {
      one = step(c.late ? 'Mail not sent yet' : 'Sending to ' + P + '…', { now: true }); two = step(signs, {});
      if (c.late && (lpv || isStudio(d))) {      // mail on: there is only looking again; mail off: the line producer switches it on
        if (offMail) notes.push('Contract mail is off.');
        two = step(signs, {}); one = step('Mail not sent yet', { now: true, turn: lpv && offMail, btn: offMail ? (lpv && d.mail.gm && d.mail.mine ? ['Switch on contract mail', 'data-gm="1"'] : lpv && d.sheet ? ['Open the sheet', 'data-sheet="1"'] : null) : ['Look again', 'data-again-look="1"'] });
      }
    } else if (c.s === 'sent') {
      one = step(sentTo, { done: true, when: date(c.ds || c.d) });
      if (psa && lpv) { two = step('You sign', { now: true, turn: you }); notes.push('Use the link in your email to sign it.'); }
      else two = step((psa ? (d.lpName || 'The line producer') : P) + ' has not signed', { now: true, btn: c.u && c.ag && lpv && !offMail ? ['Send it again', at('data-send', c.id) + ' data-again="1"'] : c.rm && !c.st && (lpv || isStudio(d)) ? [said.busy === 'remind' ? 'Sending…' : 'Remind', vd('remind', c) + (said.busy ? ' disabled' : '')] : null });
      if (c.st) notes.push('Reminders are stopped.');
    } else if (c.s === 'ask') {
      one = step(sentTo, { done: true, when: date(c.ds) });
      two = step(P + ' asked for changes', { now: true, turn: you, btn: you && c.ch && c.a ? ['Change it', ch(c.ch, c)] : sheet() });
      if (you && c.ch && !c.a) notes.push('This one was made in the show\'s sheet. Change it there.');
    } else if (c.s === 'rep') {
      one = step('With their rep', { now: true }); two = step(signs, {});
      if (lpv && c.rr) notes.push('You can send it to ' + P + ' from Other choices.');
    } else if (c.s === 'repok') {
      one = step('Their rep has no changes', { now: true, turn: you, btn: you && c.rr ? ['Send to ' + P, ch('ready', c)] : sheet() }); two = step(signs, {});
    } else if (c.s === 'psc' || c.s === 'pscask') {
      one = step(c.s === 'psc' ? 'With the service company' : 'The service company asked for a change', { now: true, turn: you, btn: sheet() }); two = step(signs, {});
    } else if (c.s === 'ready') {
      one = step(sentTo, { done: true, when: date(c.ds) }); two = step(signed, { done: true, when: date(c.dr) });
      three = step(last, { now: true, turn: you, btn: you ? ['Sign', c.by === 'studio' || c.cs === 'studio' && isStudio(d) ? 'data-csgo="' + esc(c.id) + '"' : at('data-cs', c.id)] : null });
    } else if (c.s === 'approve') {
      one = step(sentTo, { done: true, when: date(c.ds) }); two = step(signed, { done: true, when: date(c.dr) });
      three = step(me2 ? 'You approve it' : lastName(c, d) + ' approves it', { now: true, turn: you, btn: sheet() });
      if (you) notes.push('Approve it in the show\'s sheet.');
    } else if (c.s === 'filed') {
      one = step(sentTo, { done: true, when: date(c.ds) }); two = step(signed, { done: true, when: date(c.dr) }); three = step(lastDone, { done: true, when: date(c.d) });
    } else if (c.s === 'void' || c.s === 'none') {
      one = two = three = '';
      notes.push((c.s === 'none' ? 'Not needed.' : 'Cancelled.') + (c.vr ? ' Reason: ' + c.vr + (/[.!?]$/.test(c.vr) ? '' : '.') : '') + (c.told === 1 ? ' They were told by email.' : c.told === 2 ? ' They were not told.' : '') + (c.vb ? ' Cancelled by ' + c.vb.replace(/ \(Studio\)$/, '') + '.' : ''));
      if (c.tell && lpv) one = step('Tell ' + P + ' it is cancelled?', { now: true, turn: true, btn: ['Choose', vd('tellpage', c)] });
      else if (c.tell) notes.push((d.lpName || 'The line producer') + ' chooses whether to tell ' + P + '.');
    } else { one = step('Look at it in the show\'s sheet', { now: true }); two = ''; three = ''; }
    if (c.ask) notes.unshift((c.r ? 'Their rep wrote: ' : 'They wrote: ') + '“' + c.ask + '”');
    if (c.u) notes.push('It is not known whether this email left. Look in your Sent folder before you send it again.');
    if (c.m === 'fail' && !c.l && isStudio(d)) notes.push('One email could not be sent. The Admin has been told.');      // Change 731: the line producer hears of mail only when there is something to do
    return '<ol class="bdsteps">' + (one || '') + (two || '') + (c.s === 'void' || c.s === 'none' ? '' : three) + '</ol>' + (warn ? '<p class="bdnot">Not sent. You still have to review and send it.</p>' : '') + notes.map(function (n) { return '<p class="bdnote">' + esc(n) + '</p>'; }).join('') + (said.text ? '<p class="bdnote" role="status">' + esc(said.text) + '</p>' : '');
  }

  // ---- other choices: only what is possible for this status and this person ----
  function choices(c, d) {
    var L = [], lpv = isLp(d), may = lpv || isStudio(d), b = function (attr, words) { L.push('<button type="button" class="bdlink" ' + attr + '>' + esc(words) + '</button>'); }, P = first(c);
    if (!d.make || !c.id) return L;
    if (c.s === 'draft' && c.a) b(at('data-doc', c.a) + ' data-n="' + esc(c.n) + '" data-i="' + esc(c.id) + '"', 'Read it');
    else if (c.s !== 'none' && !(c.s === 'ready' && mine(c, d)) && may) b(at('data-read', c.id), c.s === 'filed' ? 'Open the signed contract' : 'Read it');
    if (lpv && c.rs) b(ch('rep', c), 'Send to their agent or manager');
    if (lpv && c.rr && c.s === 'rep') b(ch('ready', c), 'Send to ' + P + ' to sign');
    if (lpv && c.s === 'draft' && c.a && mayMake()) b(at('data-chg', c.a), 'Change it');
    else if (lpv && c.ch === 'resend' && c.a && c.s !== 'ask') b(ch('resend', c), 'Change it');
    if (lpv && c.ch === 'back' && c.a) b(ch('back', c), 'Fix it and send it back');
    if (lpv && c.ag && c.s === 'sent' && !(d.mail && !d.mail.on)) b(at('data-send', c.id) + ' data-again="1"', 'Send it again');
    if (isStudio(d) && c.s === 'sent' && c.rm && !c.st) b(vd('stop', c), 'Stop reminders');
    if (isStudio(d) && c.rm && c.st) b(vd('start', c), 'Start reminders again');
    if (may && c.s !== 'void' && c.s !== 'none' && (isStudio(d) || !c.so)) b(vd('voidpage', c), 'Cancel it');
    if (may && c.s === 'void' && c.mk && mayMake()) b(vd('new', c), 'Make a new one');
    if (lpv && c.ch && !c.a && c.s !== 'ask') L.push('<p class="bdnote">Made in the show\'s sheet. To change it, change it there, or cancel it and make a new one.</p>');
    return L;
  }
  function tri(k, words, cls) { return '<button type="button" class="' + cls + '" data-tri="' + esc(k) + '" aria-expanded="' + !!open[k] + '"><i aria-hidden="true"></i>' + words + '</button>'; }
  function others(c, d, k) {
    var L = choices(c, d); if (!L.length) return '';
    return '<div class="bdmore">' + tri('o:' + k, '<span>Other choices</span>', 'bdother') + '<div class="bdlinks"' + (open['o:' + k] ? '' : ' hidden') + '>' + L.join('') + '</div></div>';
  }

  // ---- one box ----
  function box(c, d, k, twin, said) {
    var job = [c.j || c.k, twin ? c.id : ''].filter(Boolean).join(' · '), head = '<h2>' + esc(c.n || c.id || 'No name') + '</h2><div class="bdjob">' + esc(job) + '</div>';
    if (c.s === 'filed' || (c.s === 'void' && !(c.tell && isLp(d))) || c.s === 'none') {
      var done = c.s === 'filed';
      return '<section class="bdbx short" data-box="' + esc(k) + '">' + tri('d:' + k, '<span class="bdn">' + esc(c.n || c.id || 'No name') + ' <span>' + esc(job) + '</span></span>' + (done ? TICK + '<span class="bdok">Done</span>' : ''), 'bdline') +
        '<div class="bdbody"' + (open['d:' + k] ? '' : ' hidden') + '>' + steps(c, d, said) + (c.id ? '<p class="bdnum">Contract ' + esc(c.id) + '</p>' : '') + others(c, d, k) + '</div></section>';
    }
    return '<section class="bdbx' + (mine(c, d) ? ' you' : '') + '" data-box="' + esc(k) + '"><div class="bdhead">' + head + '</div><div class="bdbody">' + steps(c, d, said) + others(c, d, k) + '</div></section>';
  }

  // ---- the list ----
  function match(c) { var t = (c.n + ' ' + c.j + ' ' + c.id).toLowerCase(); return q.toLowerCase().trim().split(/\s+/).filter(Boolean).every(function (w) { return t.indexOf(w) >= 0; }); }
  function list(d, say) {
    var seen = {}, groups = [[], [], [], []];
    d.list.forEach(function (c) { var t = (c.n + '|' + c.j).toLowerCase(); seen[t] = (seen[t] || 0) + 1; });
    d.list.forEach(function (c, i) {
      if (!match(c)) return;
      var g = c.s === 'void' && c.tell && isLp(d) ? 0 : c.s === 'filed' ? 2 : c.s === 'void' || c.s === 'none' ? 3 : mine(c, d) ? 0 : 1;
      groups[g].push(box(c, d, key(c, i), seen[(c.n + '|' + c.j).toLowerCase()] > 1, say(c.id)));
    });
    var h = groups[0].join('') + groups[1].join('') + groups[2].join('');
    if (groups[3].length) h += '<div class="bdcancel">' + tri('x', '<span>Cancelled</span><b>' + groups[3].length + '</b>', 'bdcanc') + '<div class="bdcancbox"' + (open.x || q ? '' : ' hidden') + '>' + groups[3].join('') + '</div></div>';
    if (!d.list.length) h = '<p class="bdempty">No contracts yet.</p>'; else if (!h) h = '<p class="bdempty">Nobody found here.</p>';
    return h;
  }
  // Opening and closing only shows and hides what is already there, so the box that was touched stays where it is.
  function tie(h) {
    h.querySelectorAll('[data-tri]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-tri'), v = !open[k], page = b.closest('.bd'); open[k] = v; if (!v && page) page.style.minHeight = page.offsetHeight + 'px';      // a shorter page must not pull the box down
 b.setAttribute('aria-expanded', v); var n = b.nextElementSibling; if (n) n.hidden = !v; }; });
  }
  return {
    list: list, tie: tie, mine: mine, first: first,
    q: function (v) { if (v === undefined) return q; q = v; }, searching: function (v) { if (v === undefined) return searching; searching = v; if (!v) q = ''; },
    drop: function () { open = {}; q = ''; searching = false; }
  };
})();
