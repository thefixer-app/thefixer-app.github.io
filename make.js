// The Fixer - making a cast or crew contract (Change 698): Who, Job, Pay and dates, Add-ons, Review, then the real document. It makes a Draft; sending is in send.js.
// What is typed lives in memory only (M), also while the person looks at another screen. Fields, add-ons and jobs come from the back end; nothing of the contract is written here.
// The work runs on the server: the page asks for it (contractMake), starts it (contractRun) and looks until it is ready (contractState). Closing the page stops nothing.
var FxMake = (function () {
  'use strict';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var STEPS = ['Who', 'Job', 'Pay and dates', 'Add-ons', 'Review'], M = null, V = null, W = {}, page = null, ask = null;
  // M = the contract being filled in. V = the document that is open, or the one being made. W = keys that are being watched. page = the Contracts page that hosts this.
  var SOON = 'It can be sent.', CATS = { Compensation: 'PAY', 'Grant of Rights': 'RIGHTS' }, PAYADD = ['prep', 'kit_fee'];
  // Plain words for what the Library calls its fields and add-ons (Change 699). Only what is shown: the fields themselves come from the Library. What is not named here keeps the Library's words.
  var SAY = {
    FullName: 'Name', LegalName: 'Full legal name, as on their ID', RolePosition: 'Job', Rate: 'Rate in US dollars', RateType: 'How they are paid', ProdDays: 'How many days or weeks?', LocationShoot: 'Where they work', CreditAs: 'Name on screen', Email: 'Email', Phone: 'Phone', Mail: 'Address', MailingAddress: 'Address', SSN: 'Social Security number', Birthdate: 'Date of birth',
    LLC: 'Name of their company', LLC_State: 'State where the company is registered', LLCAdd: 'Address of the company', EIN: 'Tax number of the company (EIN)', AgentCompany: 'Agency', Agent: 'Agent', AgentEmail: 'Agent\'s email', ManagerCompany: 'Management company', Manager: 'Manager', ManagerEmail: 'Manager\'s email', LawyerCompany: 'Law firm', Lawyer: 'Lawyer', LawyerEmail: 'Lawyer\'s email',
    OvertimeRate: 'Overtime rate for one hour, in US dollars', OverageDayRate: 'Rate for each extra day, in US dollars', AgentManagerPercent: 'Percent that goes to the agent or manager', AgentManagerPayee: 'Name of the agent or manager who gets it', ProfitPercent: 'Percent of the net profits', FlatPayAmount: 'Flat fee in US dollars', FlatPaySchedule: 'When it is paid',
    TravelFrom: 'From', TravelTo: 'To', TravelDepartDate: 'Leaves on', TravelReturnDate: 'Comes back on', TravelClass: 'Class, e.g. economy', LodgingArrivalDate: 'Arrives at the hotel on', LodgingDepartDate: 'Leaves the hotel on', CarRentalStart: 'Car from', CarRentalEnd: 'Car until', PerDiem: 'Per diem for one day, in US dollars',
    PhotoApprovalIndividualPct: 'Percent of photos of them alone that they must approve', PhotoApprovalGroupPct: 'Percent of group photos that they must approve', PhotoApprovalTurnaround: 'Days they have to answer', LikenessDisapprovalLimit: 'How many times they can turn down a drawing or other likeness', DietType: 'What they eat or cannot eat',
    PrepRate: 'Prep rate in US dollars', PrepRateType: 'Prep is paid by day, week or flat', PrepDays: 'How many prep days or weeks?', KitFeeAmount: 'Kit fee in US dollars', KitFeePer: 'For how many days or weeks?', InsuranceType: 'Kind of insurance', InsuranceAmount: 'Amount covered', DepositAmount: 'Deposit in US dollars', DepositDue: 'Deposit is due on', DepositReturn: 'Days until it is paid back', Notes: 'What the contract should say'
  }, ADDS = {
    pay_or_play: ['Pay or Play', 'They are paid even if they are not used.'], overtime: ['Overtime', 'Extra pay after 12 hours in one work day.'], overage_days: ['Extra days', 'A rate for days beyond the ones agreed.'], escrow_wire: ['Payment by wire or escrow', 'They fill in their bank details when they sign.'], agent_payment: ['Agent or manager payment', 'Part of the pay goes to their agent or manager.'], profit_participation: ['Share of the profits', 'A percent of the movie\'s net profits.'], flat_pay: ['Flat fee', 'One fee, no matter how many days they work.'],
    travel_general: ['Travel: ID and emergency contact', 'They fill in passport, license and emergency contact when they sign.'], travel_air: ['Travel: flights', 'A round trip, with places and dates.'], travel_ground: ['Travel: rides', 'Rides to and from the airport, the hotel and the set.'], travel_lodging: ['Travel: hotel', 'A hotel while they are on location.'], travel_car_rental: ['Travel: rental car', 'A rental car for the dates you set.'], travel_per_diem: ['Travel: per diem', 'Money for each day on location.'], travel_assistant: ['Travel: with an assistant', 'One personal assistant travels too.'],
    single_card_credit: ['Single card credit', 'Their name alone on screen in the main titles.'], no_credit: ['No credit', 'They agree that they get no credit.'], merchandising: ['Merchandise', 'They must agree before they are used in merchandise.'], streamer_publicity: ['Publicity for streaming', 'They help promote the movie on streaming services.'], additional_publicity: ['More publicity', 'Behind-the-scenes and blooper footage can be used to promote the movie.'], photo_approval: ['Photo approval', 'They approve photos and drawings of themselves before they are used.'],
    dressing_room: ['Dressing room', 'A private dressing room, as good as anybody else\'s.'], nudity: ['Nudity', 'They agree to nude or simulated sex scenes, on a closed set.'], stunts: ['Stunts', 'They agree to stunts. A stunt coordinator must be there.'], special_diet: ['Special diet', 'Food that fits their diet during the shoot.'], hair_wardrobe: ['Hair and makeup talks', 'They are asked about hair and makeup. The final word is yours.'], consultation: ['Wardrobe and script talks', 'They are asked about wardrobe, makeup and script changes. The final word is yours.'],
    festival: ['Premiere', 'An invitation to the premiere, with one guest.'], dvd_screener: ['Copy of the movie', 'They get a copy when the movie is out.'], eo_insurance: ['Added to our insurance (E&O)', 'They are named on the movie\'s errors and omissions insurance.'], wardrobe_sizes: ['Wardrobe sizes', 'They fill in their sizes when they sign.'], notes: ['Notes', 'Your own words in the contract.'], prep: ['Prep', 'A rate and a number of days for prep.'], kit_fee: ['Kit fee', 'A fee for using their own equipment.'], nda: ['NDA', 'They promise to keep things confidential.'], insurance: ['Insurance', 'The kind of insurance and the amount covered.'], deposit: ['Deposit that is paid back', 'The amount, when it is due and when it is paid back.']
  }, GROUPS = { Publicity: 'PUBLICITY', Other: 'MORE' };
  // What the contract prints from Globals or the show's sheet: the word for it, and the letter in the list of contracts.
  var GAPS = { ProducerCompany: ['company name', 'c'], ProjectTitle: ['movie title', 't'], StartDate: ['first shoot day', 's'], EndDate: ['last shoot day', 'e'], ProducerName: ['line producer\'s name', 'p'], LineProducer: ['line producer\'s name', 'p'] };
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function uuid() { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('') + '-fx'; }
  function draw() { if (page) page.paint(); }
  function fresh(type) { return { step: 0, type: type || '', party: '', id: '', name: '', p: null, llc: '', comps: null, line: '', f: {}, riders: [], q: '', rq: '', add: null, key: '', from: null, change: '', err: '', busy: '' }; }

  // ---- what the back end gave ----
  function form() { var c = M && M.type && FxApi.pre.get('ctform:' + M.type); return c ? c.v : null; }
  function people() { var c = M && M.type && FxApi.pre.get('ctpeople:' + M.type); return c ? c.v : null; }
  function side() { var fo = form(); return fo ? fo.parties[M.party || 'Individual'] : null; }
  function fields(s) { var p = side(); return p ? p.fields.filter(function (x) { return x.s === s; }) : []; }
  function field(k) { var p = side(); return p ? p.fields.filter(function (x) { return x.k === k; })[0] : null; }
  function lab(x) { return has(SAY, x.k) ? SAY[x.k] : x.l; }
  function addName(r) { return has(ADDS, r.id) ? ADDS[r.id][0] : r.n; }
  function addText(r) { return has(ADDS, r.id) ? ADDS[r.id][1] : r.d; }
  function gaps() { var fo = form(); return fo && fo.gaps || []; }
  function noFirm() { return gaps().some(function (g) { return g.k === 'ProducerCompany'; }); }
  function gapWord(g) { return has(GAPS, g.k) ? GAPS[g.k][0] : g.n; }
  function gapHtml() {                                    // before any work: what the contract needs from Globals or the show's sheet and does not get
    var L = gaps().filter(function (g) { return g.k !== 'ProducerCompany'; }).map(gapWord), st = window.FxApp && FxApp.state.data && FxApp.state.data.user && /^studio$/i.test(FxApp.state.data.user.role);
    return (noFirm() ? '<div class="gnote2 mkwarn" id="mkGap" role="alert"><span>⚠ Your company name is missing. Add it in Globals first.</span><button type="button" class="obtn" data-mk="globals">Go to Globals</button><span>What you typed here stays.</span></div>' : '') +
      (L.length ? '<div class="gnote2 mkwarn" id="mkGap2" role="alert"><span>⚠ Missing for the contract: ' + esc(L.join(', ')) + '. ' + (st ? 'Add it in the show\'s sheet first.' : 'Ask the Studio to add it.') + '</span></div>' : '');
  }
  function own() { var fo = form(), cur = M ? get('RolePosition') : ''; if (!fo || !cur || M.line === '?') return ''; var j = fo.jobs.filter(function (q) { return q.l === cur && (!M.line || q.c === M.line); })[0]; return j && j.x || ''; }      // this job needs another contract: the sentence that says so
  // the words on a Draft: ready, or what it was printed without
  function why(c) { var g = c && c.g || ''; if (!g) return ''; var L = []; Object.keys(GAPS).forEach(function (k) { if (g.indexOf(GAPS[k][1]) >= 0 && L.indexOf(GAPS[k][0]) < 0) L.push(GAPS[k][0]); }); if (!L.length) return ''; return 'Cannot be sent yet: ' + (g.indexOf('c') >= 0 ? 'your ' : 'the ') + L.join(' and the ') + (L.length > 1 ? ' are' : ' is') + ' missing.'; }
  function rider(id) { var fo = form(); return fo ? fo.riders.filter(function (r) { return r.id === id; })[0] : null; }
  function company() { return M.llc && M.comps ? M.comps.filter(function (c) { return c.id === M.llc; })[0] : null; }
  function start0(k) { var c = company(); if (c && has(c.v, k)) return c.v[k]; if (c && /^LLC/.test(k)) return ''; if (M.p && has(M.p.vals, k)) return M.p.vals[k]; if (k === 'LocationShoot') return form() ? form().show.loc : ''; return ''; }
  function val(x) { return has(M.f, x.k) ? M.f[x.k] : start0(x.k) || (x.d !== undefined ? x.d : ''); }
  function get(k) { var x = field(k); return x ? val(x) : has(M.f, k) ? M.f[k] : ''; }
  function onFile(k) { var c = company(); return !!(c && /EIN/.test(k) ? c.file.indexOf(k) >= 0 : M.p && M.p.file.indexOf(k) >= 0); }
  // a protected field: whether it is on file. Of a Social Security number and an EIN also the last four digits, cut on the server (Change 700); kept in memory only.
  function filed(k) {
    var two = k === 'SSN' || k === 'EIN', c = company(), src = c && k === 'EIN' ? c : M.p, e = src && src.ends && src.ends[k] || ''; if (!two) return onFile(k) ? 'On file' : 'They fill this in when they sign.';
    if (k === 'EIN' && M.comps === false) return 'Looking for it…'; if (!onFile(k)) return 'Not on file. They fill it in when they sign.';
    return e === 'odd' ? 'On file, but it does not look right. They correct it when they sign.' : 'On file' + (/^\d{4}$/.test(e) ? ', ends in ' + e : '') + '. They check it when they sign.';
  }
  function num(v) { var n = Number(String(v).replace(/[$,\s]/g, '')); return isFinite(n) && n > 0 ? n : 0; }
  function money(n) { return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 3 }); }
  // the same sum as the contract prints
  function total() { var r = num(get('Rate')), t = get('RateType'), d = get('ProdDays'), n = Number(d); if (!r || !t) return 0; if (t === 'Flat') return r; n = isFinite(n) ? n : parseFloat(d); return n > 0 ? r * n : 0; }

  // ---- loading ----
  function load() {
    var m = M, t = M.type; if (!t) return; if (!m.p) m.asked = Date.now(); getForm();
    freshNames(t); warmNames(t).then(function (r) { if (M !== m) return; if (!r || !r.ok) m.err = r && r.error || 'The list of people could not be loaded.'; draw(); });
  }
  // The form comes the long way (10 to 18 seconds). Nobody waits for it before typing a name (Change 707): the name box needs only the names, the form is loaded behind it.
  function warmForm(t) { return FxApi.pre.warm('ctform:' + t, function () { return FxApi.contractForm(t); }); }
  function warmNames(t) { return FxApi.pre.warm('ctpeople:' + t, function () { return FxApi.contractPeople(t); }); }
  // names that were loaded more than ten minutes ago: shown at once, and fetched again behind the page
  function freshNames(t) { var c = FxApi.pre.get('ctpeople:' + t); if (!c || Date.now() - c.at < 600000) return; c.at = Date.now(); FxApi.contractPeople(t).then(function (r) { if (!r || !r.ok) return; FxApi.pre.put('ctpeople:' + t, r); if (M && M.type === t && !M.id && document.getElementById('mkSug')) draw(); }); }
  function getForm() { var m = M; if (!form()) m.since = Date.now(); warmForm(m.type).then(function (r) { if (M !== m) return; if (!r || !r.ok) m.err = r && r.error || 'The form could not be loaded.'; draw(); }); }
  // called when the list of contracts is on screen, for somebody who may make one: one call, both lists (Change 708). Who chooses Crew before it is back waits for the same call.
  function ahead() {
    var p = FxApi.pre.warm('ctpeople:Cast', function () { return FxApi.contractPeople('Cast', true); });
    FxApi.pre.warm('ctpeople:Crew', function () { return p.then(function (r) { return r && r.ok && Array.isArray(r.other) ? { ok: true, list: r.other } : FxApi.contractPeople('Crew'); }); });
  }
  function plain(s) { return String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); }      // the same name, however it is written (698: old entries of the show's list can point to another record)
  function pick(id, name, keep) {
    var m = M; m.id = id; m.name = name; m.p = null; m.llc = keep ? m.llc : ''; m.comps = null; m.err = ''; m.key = ''; m.add = null; m.asked = Date.now(); if (!form() && !FxApi.pre.pending('ctform:' + m.type)) getForm();      // it did not come the first time
    if (!keep && form()) { var lp = {}; ['Individual', 'LLC'].forEach(function (q) { form().parties[q].fields.forEach(function (x) { if (x.s === 'lp') lp[x.k] = 1; }); }); form().riders.forEach(function (r) { r.f.forEach(function (x) { lp[x.k] = 1; }); }); Object.keys(m.f).forEach(function (k) { if (!lp[k]) delete m.f[k]; }); }      // a new person: what was typed about the other one goes
    FxApi.contractPerson(m.type, id).then(function (r) { if (M !== m || m.id !== id) return; var other = r && r.ok && !keep && name && plain(r.name) !== plain(name); if (r && r.ok && !other) { m.p = r; m.name = r.name || name; } else { if (other) r = { error: 'The entry "' + name + '" in the list opens the record of somebody else, so nobody was chosen. Search for the name again, or tell the Studio.' }; m.err = r && r.error || 'This person could not be opened.'; if (!keep) { m.id = ''; m.name = ''; } } draw(); });
    if (m.party === 'LLC') companies(keep); draw();
  }
  function companies(keep) {
    var m = M, id = M.id; if (!id || m.comps) return; m.comps = false;
    FxApi.contractCompany(m.type, id).then(function (r) { if (M !== m || m.id !== id) return; m.comps = r && r.ok ? r.list : []; if (!keep && m.comps.length === 1) m.llc = m.comps[0].id; if (keep && m.llc && !company()) m.llc = ''; draw(); });
  }

  // ---- what is missing ----
  function missing() {
    var o = []; if (!M.type) o.push([0, 'Cast or crew']); if (!M.id) o.push([0, 'The person']); if (!M.party) o.push([0, 'Own company, yes or no']); if (!form()) return o.length ? o : [[0, 'The rest of the contract is still loading']];
    if (M.id && M.p && !String(get('Email')).trim()) o.push([0, 'Email']);
    fields('lp').forEach(function (x) { if (!x.r) return; var v = String(val(x)).trim(), at = x.k === 'RolePosition' ? 1 : 2; if (!v) o.push([at, x.k === 'ProdDays' ? weeks() : x.k === 'RolePosition' ? 'The job' : lab(x)]); else if (x.k === 'Rate' && !num(v)) o.push([2, 'The rate as a number']); else if (x.k === 'ProdDays' && !(get('RateType') === 'Weekly' ? parseFloat(v) > 0 : num(v))) o.push([2, weeks() + ' as a number']); });
    if (own()) o.push([1, 'A job this contract is for']); if (gaps().length) o.push([0, gaps().map(function (g) { return (g.k === 'ProducerCompany' ? 'your ' : 'the ') + gapWord(g); }).join(', ')]); return o;
  }
  function blanks() { var o = []; M.riders.forEach(function (id) { var r = rider(id); if (r) r.f.forEach(function (x) { if (!String(val(x)).trim()) o.push(addName(r) + ': ' + lab(x)); }); }); return o; }
  function weeks() { var t = get('RateType'); return t === 'Weekly' ? 'How many weeks?' : t === 'Daily' ? 'How many days?' : 'How many days or weeks?'; }

  // ---- drawing ----
  function box(x, cls) {
    var v = val(x), id = 'mk_' + x.k;
    if (x.p) return '<div class="mkf"><span>' + esc(lab(x)) + '</span><em>' + esc(filed(x.k)) + '</em></div>';
    var need = x.r && (x.s === 'lp' || x.k === 'Email') ? ' <b class="mkreq">needed</b>' : '';
    return '<label class="mkf ' + (cls || '') + '"><span>' + esc(x.k === 'ProdDays' ? weeks() : lab(x)) + need + '</span>' + (x.o ? '<select id="' + id + '" data-f="' + x.k + '"><option value="">Choose</option>' + x.o.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'
      : '<input id="' + id + '" data-f="' + x.k + '" type="' + (x.t === 'date' ? 'date' : x.k === 'Email' ? 'email' : 'text') + '"' + (/^(Rate|ProdDays)$/.test(x.k) ? ' inputmode="decimal"' : '') + ' maxlength="2000" autocomplete="off" value="' + esc(v) + '"' + (x.s === 'recipient' ? ' placeholder="They fill this in when they sign"' : '') + '>') + '</label>';
  }
  function pills(L, on, what) { return '<div class="gpills" role="group">' + L.map(function (x) { return '<button type="button" class="gpill' + (x[0] === on ? ' on' : '') + '" data-mk="' + what + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (x[0] === on) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  function wait(L, at) { return '<div class="mkwait" role="status"><span class="spin sm"></span><span' + (L.join ? ' data-turn="' + esc(JSON.stringify(L)) + '" data-at="' + at + '"' : '') + '>' + esc(L.join ? turn(L, at) : L) + '</span></div>'; }
  // Words that change while somebody waits. L = [[from this second on, words], ...]. The line itself is changed, never the page around it.
  function turn(L, at) { var s = (Date.now() - at) / 1000, t = L[0][1]; L.forEach(function (x) { if (s >= x[0]) t = x[1]; }); return t; }
  function tick() { var E = document.querySelectorAll('[data-turn]'); if (!E.length) { clearInterval(clock); clock = 0; return; } E.forEach(function (e) { var t = turn(JSON.parse(e.getAttribute('data-turn')), +e.getAttribute('data-at')); if (e.textContent !== t) e.textContent = t; }); }
  function makingWords() { return [[0, 'Making the contract… The first step is the pay, the dates and the add-ons.'], [12, 'Making the contract… Now the document is written.'], [35, 'Still making the contract. It is nearly there.'], [70, 'This one takes longer than usual. Stay here.']]; }
  function who() {
    var h = '<h2>Who are you hiring?</h2>' + (M.from ? '' : pills([['Cast', 'Cast'], ['Crew', 'Crew']], M.type, 'type')) + '<p class="ctnote">For a director, editor, composer, writer, voice work, extras, a vendor or anybody under 18, use the show\'s sheet for now.</p>';
    if (!M.type) return h; if (!people()) return h + gapHtml() + (M.err ? '' : wait([[0, 'Loading the people…'], [6, 'Loading the people. The list is long.'], [15, 'Still loading. It is nearly there.']], M.asked || Date.now())); h += gapHtml();
    if (form() && form().show.outside) h += '<div class="gnote2">This movie shoots outside the USA (' + esc(form().show.outside) + '). This contract prints US dollars only. For another currency use the show\'s sheet.</div>';
    if (!M.id) {
      h += '<input id="mkQ" type="search" maxlength="80" autocomplete="off" placeholder="Type a name" aria-label="Type a name" value="' + esc(M.q) + '"><div id="mkSug" class="mksug">' + sug() + '</div>';
      return h + (M.add ? newHtml() : '<button type="button" class="linkbtn mkleft" data-mk="add">+ Not listed. Click here to add a name.</button>');
    }
    h += '<div class="mkpicked"><span>✓ <strong>' + esc(M.name) + '</strong> · ' + esc(M.type) + '</span><button type="button" class="obtn" data-mk="clear">Change</button></div>'; if (!M.p) return h + (M.err ? '' : wait([[0, 'Opening ' + M.name + '…'], [6, 'Still opening ' + M.name + '…'], [15, 'This takes longer than usual. It goes on.']], M.asked || Date.now()));
    h += '<div class="mkq">Do they work through their own company (an LLC)?</div>' + pills([['Individual', 'No'], ['LLC', 'Yes']], M.party, 'party'); if (!M.party) return h; if (!form()) return h + (M.err ? '' : late());
    if (M.party === 'LLC') h += M.comps === false ? wait('Looking for their company…') : M.comps && M.comps.length > 1 ? '<div class="mkq">Which company?</div>' + pills(M.comps.map(function (c) { return [c.id, c.n]; }).concat([['', 'None of these']]), M.llc, 'llc') : '';
    var v = fields('vendor').filter(function (x) { return x.k !== 'FullName'; }), r = fields('recipient').filter(function (x) { return !/^(CreditAs|LegalName)$/.test(x.k) && !x.p; }), p = fields('recipient').filter(function (x) { return x.p; });
    return h + '<div class="mkgrid">' + v.concat(p).map(function (x) { return box(x); }).join('') + '</div><p class="ctnote">A change here goes into this contract only. Their record stays as it is.</p>' + (r.length ? '<details class="mkmore"' + (r.some(function (x) { return val(x); }) ? ' open' : '') + '><summary>Their agent, manager and lawyer</summary><div class="mkgrid">' + r.map(function (x) { return box(x); }).join('') + '</div></details>' : '');
  }
  function late() { return wait([[0, 'Getting the rest of the contract…'], [8, 'Still at it. It is nearly there.'], [20, 'This takes longer than usual. It goes on.']], M.since || Date.now()); }
  function sug() {
    var q = M.q.toLowerCase().trim(); if (!q) return ''; var L = people().list.filter(function (p) { return p[1].toLowerCase().indexOf(q) >= 0; }), s = L.slice(0, 12);
    return s.length ? s.map(function (p) { return '<button type="button" data-mk="pick" data-v="' + esc(p[0]) + '" data-n="' + esc(p[1].replace(/\s*✦\s*$/, '')) + '">' + esc(p[1].replace(/\s*✦\s*$/, '')) + (/✦/.test(p[1]) ? ' <em>new</em>' : '') + '</button>'; }).join('') + (L.length > 12 ? '<span>' + (L.length - 12) + ' more. Type more of the name.</span>' : '') : '<span>No one by that name yet.</span>';
  }
  function newHtml() {
    var a = M.add, i = function (k, l, t, m) { return '<label class="mkf"><span>' + l + '</span><input data-n="' + k + '" id="mkn_' + k + '" type="' + (t || 'text') + '" maxlength="' + (m || 60) + '" autocomplete="off" value="' + esc(a[k]) + '"></label>'; };
    return '<div class="mkadd"><strong>Add a name</strong><div class="mkgrid">' + i('first', 'First name') + i('middle', 'Middle name (optional)') + i('last', 'Last name') + i('email', 'Email', 'email', 120) + i('phone', 'Cell (optional)', 'tel', 40) + '</div>' + (M.type === 'Cast' ? pills([['actor', 'Actor'], ['actress', 'Actress']], a.cast, 'cast') : '') +
      (a.err ? '<div class="gerr" role="alert">' + esc(a.err) + '</div>' : '') + '<p class="ctnote">This adds the person to the list that every movie uses.</p><div class="mkbtns"><button type="button" class="bigbtn" data-mk="save"' + (a.busy ? ' disabled' : '') + '>' + (a.busy ? 'Adding…' : 'Add and use this name') + '</button><button type="button" class="obtn" data-mk="noadd"' + (a.busy ? ' disabled' : '') + '>Cancel</button></div></div>';
  }
  function first() { return M.type && M.id ? M.err ? '' : late() : '<p class="ctnote">Choose the person first.</p>'; }
  function job() {
    var fo = form(); if (!fo) return '<h2>What\'s the job?</h2>' + first(); var cur = get('RolePosition'), found = fo.jobs.some(function (j) { return j.l === cur && (!M.line || j.c === M.line); }), out = M.line === '?' || cur && !found, b = fo.budget, x = own();
    return '<h2>What\'s the job?</h2><label class="mkf wide"><span>' + (M.type === 'Cast' ? 'Pick the part' : 'Pick the position') + '</span><select id="mkJob"><option value="">Choose</option><optgroup label="IN THE BUDGET">' + fo.jobs.map(function (j, i) { return '<option value="' + i + '"' + (j.l === cur && (!M.line || j.c === M.line) ? ' selected' : '') + '>' + esc(j.l) + (j.c ? ' · ' + esc(j.c) : '') + '</option>'; }).join('') + '</optgroup><optgroup label="NOT IN THE BUDGET"><option value="?"' + (out ? ' selected' : '') + '>' + (cur && !found ? esc(cur) : M.type === 'Cast' ? 'Another part' : 'Another position') + '</option></optgroup></select></label>' +
      (x ? '<div class="gnote2 mkwarn" id="mkOwn" role="alert"><span>⚠ ' + esc(x) + '</span></div>' : '') + (out ? '<div class="gnote2 mkwarn" role="alert"><span>⚠ This job is not in the budget. A contract needs a line in the budget first.</span>' + (b === 'locked' ? '<strong>The budget is locked. Ask the Studio to unlock it.</strong>' : b === 'waiting' ? '<strong>The budget is waiting for approval. Ask the Studio.</strong>' : '<button type="button" class="obtn" data-mk="line">Add a line</button><span>What you typed here stays. Come back when the line is there.</span>') + '</div>' : '') + (fo.jobs.length ? '' : '<p class="ctnote">There is no job in the budget yet.</p>');
  }
  function sum() { var t = total(); return !field('ProdDays') ? '<span>This contract names the rate, not a total.</span>' : '<span>Total in the contract</span><strong>' + (t ? money(t) : '–') + '</strong>'; }
  function pay() {
    var fo = form(); if (!fo) return '<h2>Pay and dates</h2>' + first(); var s = fo.show, c = field('CreditAs'), l = field('LegalName'), loc = field('LocationShoot'), row = function (n, L) { return '<div class="mkrow"><strong>' + n + '</strong><div class="mkgrid">' + L.map(function (x) { return box(x); }).join('') + '</div></div>'; };
    return '<h2>Pay and dates</h2><div class="mkpay">' + row('Production', [field('RateType'), field('Rate'), field('ProdDays')].filter(Boolean)) + '<div class="mktotal" id="mkTotal" aria-live="polite">' + sum() + '</div>' +
      PAYADD.map(rider).filter(Boolean).map(function (r) { var on = M.riders.indexOf(r.id) >= 0; return '<label class="mktick"><input type="checkbox" data-r="' + r.id + '"' + (on ? ' checked' : '') + '><span><strong>' + esc(addName(r)) + '</strong> ' + esc(addText(r)) + '</span></label>' + (on ? '<div class="mkgrid mkin">' + r.f.map(function (x) { return box(x); }).join('') + '</div>' : ''); }).join('') + '</div>' +
      '<div class="mkgrid"><div class="mkf"><span>First day</span><em>' + esc(s.start || 'Not set yet') + '</em></div><div class="mkf"><span>Last day</span><em>' + esc(s.end || 'Not set yet') + '</em></div>' + (loc ? box(loc) : '') + '</div><p class="ctnote">These are the shoot dates of the movie. The Studio sets them.</p>' + (c || l ? '<div class="mkgrid">' + [c, l].filter(Boolean).map(function (x) { return box(x); }).join('') + '</div><p class="ctnote">Name on screen is how the credits show them. Leave it empty and they fill it in when they sign.</p>' : '');
  }
  function addons() { var fo = form(); return '<h2>Add-ons</h2>' + (fo ? '<p class="ctnote">Tick what\'s part of the deal. Each one adds the right section to the contract. Prep and Kit are already on Pay and dates.</p><input id="mkR" type="search" maxlength="60" autocomplete="off" placeholder="Search add-ons, e.g. per diem" aria-label="Search add-ons" value="' + esc(M.rq) + '"><div id="mkAdds">' + adds() + '</div>' : first()); }
  function adds() {
    var fo = form(), q = M.rq.toLowerCase().trim(), h = fo.cats.map(function (c) {
      var L = fo.riders.filter(function (r) { return r.c === c && PAYADD.indexOf(r.id) < 0 && (!q || (addName(r) + ' ' + addText(r) + ' ' + r.n + ' ' + r.d).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return addName(a).localeCompare(addName(b)); }); if (!L.length) return '';
      return '<section class="mkcat"><h3>' + esc(CATS[c] || GROUPS[c] || c.toUpperCase()) + '</h3>' + L.map(function (r) { var on = M.riders.indexOf(r.id) >= 0; return '<label class="mktick"><input type="checkbox" data-r="' + r.id + '"' + (on ? ' checked' : '') + '><span><strong>' + esc(addName(r)) + '</strong> ' + esc(addText(r)) + '</span></label>' + (on && r.f.length ? '<div class="mkgrid mkin">' + r.f.map(function (x) { return box(x); }).join('') + '</div>' : ''); }).join('') + '</section>';
    }).join(''); return h || '<p class="ctnote">No add-on by that name.</p>';
  }
  function twin() { var c = FxApi.pre.get('contracts'), j = get('RolePosition'); return c && c.v.list ? c.v.list.filter(function (x) { return x.n === M.name && x.j === j && !/^(void|none)$/.test(x.s) && !(M.from && x.id === M.from.id); })[0] : null; }
  function review() {
    var no = missing(), bl = no.length ? [] : blanks(), t = total(), c = company(), dup = twin(), row = function (n, v, at) { return '<div class="mkrev"><span>' + n + '</span><strong>' + (esc(v) || '–') + '</strong><button type="button" class="linkbtn" data-mk="step" data-v="' + at + '">Edit</button></div>'; }, s = form() ? form().show : {};
    var days = field('ProdDays') ? get('ProdDays') + ({ Weekly: ' weeks', Daily: ' days' }[get('RateType')] || '') : '';
    return '<h2>Review</h2><div class="mkrevs">' + row('Who', M.name + (M.party === 'LLC' ? ' through ' + (get('LLC') || (c && c.n) || 'their company') : ''), 0) + row('Job', get('RolePosition'), 1) + row('Pay', num(get('Rate')) ? [money(num(get('Rate'))) + ' ' + get('RateType'), days.trim(), t && field('ProdDays') ? 'total ' + money(t) : ''].filter(Boolean).join(' · ') : '', 2) + row('Dates', s.start || s.end ? (s.start || '?') + ' to ' + (s.end || '?') : '', 2) +
      row('Add-ons', M.riders.map(function (id) { var r = rider(id); return r ? addName(r) : id; }).join(', ') || 'None', 3) + row('Goes to', get('Email'), 0) + '</div>' + gapHtml() +
      (no.length ? '<div class="gnote2" id="mkMissing">Missing: ' + no.map(function (x) { return '<button type="button" class="linkbtn" data-mk="step" data-v="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join(', ') + '</div>' : '') +
      (bl.length ? '<div class="gnote2" id="mkBlank">Not filled in, so the contract shows a blank there: ' + esc(bl.join(', ')) + '.</div>' : '') + (dup ? '<div class="gnote2" id="mkDup">There is already a contract for ' + esc(dup.n) + ' as ' + esc(dup.j) + (dup.id ? ' (' + esc(dup.id) + ')' : '') + '. This makes another one.</div>' : '') +
      (M.change ? '<div class="gnote2" id="mkChange"><span>As soon as you press the button, the version they have can no longer be signed. ' + (M.change === 'back' ? 'Their signature comes off and they sign again. A copy of what they signed is kept. ' : '') + 'Nothing is sent until you press Send.</span></div>' : '') + '<p class="ctnote">This makes the real contract. Nothing is sent. You read it here before anybody else does.</p><div class="mkbtns"><button type="button" class="bigbtn" id="mkGo" data-mk="make"' + (no.length || M.busy ? ' disabled' : '') + '>' + (M.busy ? 'Starting…' : M.from ? 'Make ' + esc(M.from.id) + ' again' : 'Make the contract') + '</button></div>';
  }
  function wizard() {
    var s = M.step, body = [who, job, pay, addons, review][s](), off = !!own();
    return '<div class="ctpage mk"><div class="mktop"><strong>' + (M.from ? 'Changing ' + esc(M.from.id) : 'New contract') + (M.name ? ' · ' + esc(M.name) : '') + '</strong><button type="button" class="obtn" data-mk="list">Back to the list</button></div><div class="gpills mksteps" role="group" aria-label="Steps">' + STEPS.map(function (n, i) { return '<button type="button" class="gpill' + (i === s ? ' on' : i < s ? ' past' : '') + '" data-mk="step" data-v="' + i + '"' + (off && i > 1 && i !== s ? ' disabled' : '') + (i === s ? ' aria-current="step"' : '') + '>' + (i + 1) + '. ' + n + '</button>'; }).join('') + '</div><div class="box mkbox">' + body + (M.err ? '<div class="gerr" role="alert">' + esc(M.err) + '</div>' + (M.type && !(form() && people()) ? '<button type="button" class="obtn mkleft" data-mk="again">Try again</button>' : '') : '') + '</div>' +
      '<div class="mkbtns">' + (s ? '<button type="button" class="obtn" data-mk="step" data-v="' + (s - 1) + '">← Back</button>' : '') + (s < 4 ? '<button type="button" class="bigbtn" data-mk="step" data-v="' + (s + 1) + '"' + (off && s > 0 ? ' disabled' : '') + '>Next →</button>' : '') + '</div></div>';
  }
  function runs(r) { return (r || []).map(function (x) { var t = esc(x[0]).replace(/[\n\r\v]/g, '<br>').replace(/\t/g, '&emsp;'); if (x[1] & 4) t = '<u>' + t + '</u>'; if (x[1] & 2) t = '<em>' + t + '</em>'; return x[1] & 1 ? '<b>' + t + '</b>' : t; }).join(''); }
  // Change 726: a drawn signature or initials, as the contract shows it. Only a PNG written into the answer itself is ever shown; it lives in this page's memory only.
  function pics(L) { return (L || []).map(function (x) { return /^data:image\/png;base64,[A-Za-z0-9+\/]+={0,2}$/.test(x.d) ? '<img class="mkpic ' + (x.k === 'ini' ? 'ini' : 'sig') + '" alt="' + (x.k === 'ini' ? 'Their initials' : 'Their signature') + '" src="' + x.d + '">' : ''; }).join(''); }
  function blocks(L) { return (L || []).map(function (b) { var a = b.a === 'c' ? ' class="mc"' : b.a === 'r' ? ' class="mr"' : ''; if (b.t === 'tb') return '<div class="mdt"><table>' + b.c.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + blocks(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; if (b.t === 'li') return '<div class="mli" style="margin-left:' + (18 + 22 * Math.min(6, b.n || 0)) + 'px">' + pics(b.pics) + runs(b.r) + '</div>'; return b.t === 'h' ? '<h3' + a + '>' + pics(b.pics) + runs(b.r) + '</h3>' : '<p' + a + '>' + (pics(b.pics) + runs(b.r) || '&nbsp;') + '</p>'; }).join(''); }
  function docHtml() {
    var top = '<div class="mktop"><strong>' + esc([V.name, V.id].filter(Boolean).join(' · ')) + '</strong><button type="button" class="obtn" data-mk="list">Back to the list</button></div>';
    if (V.wait) return '<div class="ctpage mk">' + top + notSent(sends() ? 'Stay here. Next you review the contract, then you press Send.' : 'Stay here. The line producer reviews it and sends it.') + '<div class="loadbox" role="status" id="mkMaking"><div class="spin"></div><div data-turn="' + esc(JSON.stringify(makingWords())) + '" data-at="' + V.at + '">' + esc(turn(makingWords(), V.at)) + '</div><div class="ctnote">This can take a minute.</div></div></div>';
    if (V.err) return '<div class="ctpage mk">' + top + '<div class="box"><div class="gerr" role="alert">' + esc(V.err) + '</div><div class="mkbtns">' + (V.failed ? (mayMake() ? '<button type="button" class="bigbtn" data-mk="reopen">Open the answers again</button>' : '') : '<button type="button" class="bigbtn" data-mk="reload">Try again</button>') + '</div></div></div>';
    if (!V.doc) return '<div class="ctpage mk">' + top + '<div class="loadbox" role="status"><div class="spin"></div><div>Opening the contract…</div></div></div>';
    return '<div class="ctpage mk">' + top + notSent(sends() ? 'Check this, then press Send.' : 'The line producer sends it.') + '<div class="box mkdone"><span class="h">Not sent yet</span><span class="sub" id="mkReady">' + esc((inList(V.id) || {}).fx ? 'Press Review and send. It is made again with what was missing, and you see the email before it leaves.' : why(inList(V.id)) ? why(inList(V.id)) + fix(inList(V.id)) : SOON) + '</span>' + ((inList(V.id) || {}).cg ? '<span class="sub">This is the new version. The old link no longer works.</span>' : '') + '<span class="sub">Read the whole contract before you send it. ' + (/\bends in \d{4}\b/.test(JSON.stringify(V.doc)) ? '"Ends in" and four digits stands for a number on file. The contract itself has the whole number, and they check it when they sign. ' : '') + '"On file" stands for what only the contract itself shows. Words in [ ] are filled in when they sign.</span>' + (mayMake() ? '<div class="mkbtns">' + (window.FxSend ? FxSend.button(inList(V.id), 'bigbtn') : '') + ((inList(V.id) || {}).fx ? '<button type="button" class="bigbtn" data-mk="remake">Review and send</button>' : '') + '<button type="button" class="obtn" data-mk="change">Change something</button></div>' : '') + '</div><article class="mkdoc" id="mkDoc" tabindex="0" aria-label="The contract">' + blocks(V.doc) + '</article></div>';
  }
  function sends() { return !!window.FxSend && FxSend.lp(); }
  function notSent(w) { return '<div class="notsent" role="alert"><strong>NOT SENT YET.</strong> ' + w + '</div>'; }
  // Change 737: a contract the person waited for goes straight to the page with Send on it
  function toReview(key, j, doc) {
    var v = V, go = function () { if (V !== v) return; var c = inList(j.id), d = FxApi.pre.get('contracts'); if (c && c.s === 'draft' && c.sd && d && d.v.make && d.v.mail && d.v.mail.on) { V = null; showing = false; FxSend.open(c); } else openDoc(key, j.n, j.id, doc); };
    FxApi.pre.forget('contracts'); page.renew().then(go, go);
  }
  function inList(id) { var c = FxApi.pre.get('contracts'); return id && c && c.v.list ? c.v.list.filter(function (x) { return x.id === id; })[0] || null : null; }
  function fix(c) { if (c.fx) return ''; return (c.g.indexOf('c') >= 0 ? ' Add it in Globals, then ' : ' When it is there, ') + (c.a ? 'press Change and make the contract again.' : 'make the contract again in the show\'s sheet.'); }
  function html() { return V ? docHtml() : wizard(); }

  // ---- doing ----
  function mayMake() { var s = window.FxApp && FxApp.state.support; return !s || s.fixUntil > Date.now(); }
  function top() { window.scrollTo(0, 0); }
  function to(n) { if (n > 1 && own()) n = 1; M.step = Math.max(0, Math.min(4, n)); M.err = M.err && !(form() && people()) ? M.err : ''; draw(); top(); }
  function act(w, v, el) {
    if (w === 'list') { V = null; showing = false; draw(); top(); return; }
    if (V) { if (w === 'change' || w === 'reopen') change(V.key); if (w === 'reload') openDoc(V.key, V.name, V.id); if (w === 'remake') { var rc = inList(V.id); if (rc) remake(rc); } return; }
    if (w === 'step') return to(+v);
    if (w === 'again') { M.err = ''; load(); return draw(); }
    if (w === 'type') { if (v === M.type) return; M = fresh(v); load(); return draw(); }
    if (w === 'pick') return pick(v, el.getAttribute('data-n'));
    if (w === 'clear') { M.id = ''; M.name = ''; M.p = null; M.comps = null; M.llc = ''; M.key = ''; M.err = ''; return draw(); }
    if (w === 'party') { M.party = v; M.key = ''; if (v === 'LLC') companies(); return draw(); }
    if (w === 'llc') { M.llc = v; M.key = ''; ['LLC', 'LLC_State', 'LLCAdd'].forEach(function (k) { delete M.f[k]; }); return draw(); }
    if (w === 'add') { M.add = { first: '', middle: '', last: '', email: '', phone: '', cast: '' }; var a = M.q.trim().split(/\s+/); if (a[0]) { M.add.first = a[0]; M.add.last = a.slice(1).join(' '); } return draw(); }
    if (w === 'noadd') { M.add = null; return draw(); }
    if (w === 'cast') { M.add.cast = v; return draw(); }
    if (w === 'save') return addPerson();
    if (w === 'line') { FxApi.pre.forget('ctform:' + M.type); M.stale = true; FxApp.leave('Budget'); return; }
    if (w === 'globals') { FxApi.pre.forget('ctform:' + M.type); M.stale = true; FxApp.leave('Globals'); return; }
    if (w === 'make') return make();
  }
  function addPerson() {
    var m = M, a = M.add; if (a.busy) return; a.err = !a.first.trim() || !a.last.trim() ? 'Type the first and the last name.' : !/^\S+@\S+\.\S+$/.test(a.email.trim()) ? 'Type a working email address.' : m.type === 'Cast' && !a.cast ? 'Choose actor or actress.' : ''; if (a.err) return draw();
    a.busy = true; draw(); FxApi.contractNew(m.type, { first: a.first, middle: a.middle, last: a.last, email: a.email, phone: a.phone, cast: a.cast }).then(function (r) {
      if (M !== m || m.add !== a) return; a.busy = false; if (!r || !r.ok) { a.err = r && r.error || 'The person was not added.'; return draw(); }
      var p = people(); if (p) p.list.push([r.id, r.name + ' ✦']); pick(r.id, r.name); });
  }
  function make() {
    var m = M; if (m.busy || missing().length) return; m.key = m.key || uuid(); m.busy = 'make'; m.err = ''; draw();
    var f = {}; Object.keys(m.f).forEach(function (k) { f[k] = m.f[k]; }); f.RolePosition = get('RolePosition');
    FxApi.contractMake(m.key, m.type, { party: m.party, id: m.id, llcId: m.party === 'LLC' ? m.llc : '', riders: m.riders.slice(), line: m.line, f: f }, m.name, m.from ? m.from.key : '', m.change).then(function (r) {
      m.busy = ''; if (!r || !r.ok) { m.err = r && r._net ? r.error + ' Press the button again: it makes only one contract.' : r && r.error || 'That did not work.'; if (M === m) draw(); return; }
      if (M === m) { V = { key: m.key, name: m.name, id: m.from ? m.from.id : '', wait: true, at: Date.now() }; M = null; top(); }
      put(r.job); watch(m.key, true); if (m.failed) { put({ key: m.failed, s: 'gone' }); FxApi.contractDrop(m.failed); } draw();
    });
  }
  // the list of the page knows at once what is being made
  function put(j) { var c = FxApi.pre.get('contracts'); if (!c || !c.v.on || !j) return; var L = c.v.jobs || (c.v.jobs = []); c.v.jobs = (/^(asked|making|failed)$/.test(j.s) ? [j] : []).concat(L.filter(function (x) { return x.key !== j.key; })); }
  function watch(key, run) {                              // looks every few seconds. A page that was closed and opened again goes on here too.
    if (W[key]) return; var me = W[key] = { n: 0, runs: 0, at: Date.now(), out: 0, doc: null }, begin = function () { if (me.runs < 4 && mayMake()) { me.runs++; me.out++; FxApi.contractRun(key).then(function (r) { me.out--; if (r && r.ok) { if (r.doc) me.doc = r.doc; seen(r.job); } }); } };
    var seen = function (j) {
      if (W[key] !== me || !j) return; if (j.s === 'asked' && j.again && Date.now() - me.at > 25000 * me.runs) begin(); if (j.s === 'asked' || j.s === 'making') return;
      if (j.s === 'ready' && V && V.key === key && !me.doc && me.out && Date.now() - me.at < 65000) { me.late = me.late || Date.now(); if (Date.now() - me.late < 12000) return; }      // the row says it is ready; the contract itself is on its way with the answer of the run (Change 699). Not longer than that.
      delete W[key]; put(j); if (V && V.key === key) { if (j.s === 'ready' && V.send) return toSend(V.send); if (j.s === 'ready' && j.id && page && sends() && mayMake()) return toReview(key, j, me.doc); if (j.s === 'ready') openDoc(key, j.n, j.id, me.doc); else { V.wait = false; V.failed = true; V.err = j.m || 'The contract was not made.'; } }
      draw(); if (page) page.renew(); else { FxApi.pre.forget('contracts'); FxApi.pre.warm('contracts', function () { return FxApi.contractsGet(); }).then(function (r) { if (r && r.ok && window.FxApp) FxApp.contracts(r); }); } };
    var look = function () { if (W[key] !== me) return; if (Date.now() - me.at > 900000) { delete W[key]; return; } FxApi.contractState(key).then(function (r) { if (W[key] !== me) return; if (r && r.ok) seen(r.job); else if (r && !r._net && !/went wrong|answering/i.test(r.error || '')) { delete W[key]; return; } setTimeout(look, me.n++ < 20 ? 3000 : 6000); }); };
    if (run) begin(); setTimeout(look, 3000);
  }
  // Change 731: a Draft printed without the company name is made again under its number, then the mail is shown. Nothing leaves before the person presses Send there.
  function remake(c) {
    var v = V = { key: c.a, name: c.n, id: c.id, wait: true, at: Date.now(), send: { id: c.id, n: c.n, j: c.j } }; showing = true; draw(); top();
    var bad = function (t) { if (V !== v) return; v.wait = false; v.failed = true; v.err = t; draw(); };
    FxApi.contractAnswers(c.a).then(function (r) {
      if (V !== v) return; if (!r || !r.ok) return bad(r && r.error || 'The contract could not be made again.');
      var a = r.answers, key = uuid();
      FxApi.contractMake(key, a.type, { party: a.party, id: a.id, llcId: a.llcId || '', riders: a.riders || [], line: a.line || '', f: a.f || {} }, r.name, r.from || c.a, '').then(function (q) {
        if (V !== v) return; if (!q || !q.ok) return bad(q && q.error || 'The contract could not be made again.');
        v.key = key; put(q.job); watch(key, true); draw();
      });
    });
  }
  // the list is read again first, so the page after this knows the new contract
  function toSend(c) {
    var v = V, go = function () { if (V !== v) return; V = null; showing = false; FxSend.open(inList(c.id) || c); };
    FxApi.pre.forget('contracts'); if (page) page.renew().then(go, go); else go();
  }
  function openDoc(key, name, id, doc) { V = { key: key, name: name, id: id }; var v = V; if (doc) { v.doc = doc; draw(); top(); return; } draw(); top(); FxApi.contractView(key).then(function (r) { if (V !== v) return; if (r && r.ok) { v.doc = r.doc; v.id = r.id; v.name = r.name; } else v.err = r && r.error || 'The contract could not be opened.'; draw(); }); }
  function change(key, mode) {      // Change 728: mode 'resend' | 'back' = a sent or signed one, made again under its number
    var go = function () {
      M = null; V = { key: key, name: '', id: '' }; showing = true; var v = V; draw(); FxApi.contractAnswers(key).then(function (r) {
        if (V !== v) return; if (!r || !r.ok) { v.err = r && r.error || 'The answers could not be opened.'; return draw(); }
        var a = r.answers; V = null; M = fresh(a.type); M.party = a.party; M.llc = a.llcId || ''; M.line = a.line || ''; M.f = a.f || {}; M.riders = a.riders || []; M.from = r.from ? { key: r.from, id: r.id } : null; M.failed = r.from === key ? '' : key; M.change = mode || (r.from === key ? '' : a.change || ''); M.step = 4; load(); pick(a.id, r.name, true); top(); }); };
    if (dirty()) question(go); else go();
  }
  // Change 727: "Make a new one" from a void contract. copy: the answers of the one made here, as a NEW contract with a new number. fresh: made in the sheet, only the name is known.
  function copy(key) {
    var go = function () {
      M = null; V = { key: key, name: '', id: '' }; showing = true; var v = V; draw(); top(); FxApi.contractAnswers(key).then(function (r) {
        if (V !== v) return; if (!r || !r.ok) { v.err = r && r.error || 'The answers could not be opened.'; return draw(); }
        var a = r.answers; V = null; M = fresh(a.type); M.party = a.party; M.llc = a.llcId || ''; M.line = a.line || ''; M.f = a.f || {}; M.riders = a.riders || []; M.step = 4; load(); pick(a.id, r.name, true); top(); }); };
    if (dirty()) question(go); else go();
  }
  function fromName(type, name) { var go = function () { begin(); if (type) { M = fresh(type); M.q = String(name || ''); load(); draw(); } }; if (dirty()) question(go); else { M = null; go(); } }
  function begin() { V = null; M = fresh(''); showing = true; draw(); top(); ahead(); warmForm('Cast'); warmForm('Crew'); }      // while somebody chooses cast or crew
  function dirty() { return !!M && !!(M.id || M.add || Object.keys(M.f).length || M.riders.length); }
  // a contract that was started is thrown away only after a question
  function question(then) { if (ask) return; ask = then; var d = document.createElement('div'); d.id = 'mkAskHost'; d.innerHTML = askHtml(); document.body.appendChild(d); var end = function () { ask = null; d.remove(); }; d.querySelector('#mkStay').onclick = end; d.querySelector('#mkDrop').onclick = function () { end(); M = null; then(); }; d.querySelector('#mkStay').focus({ preventScroll: true }); }
  function askHtml() { return '<div class="gmodal" id="mkAsk"><div class="gdlg" role="dialog" aria-label="Throw away what you typed?"><strong>Throw away what you typed?</strong><p>You started a contract' + (M && M.name ? ' for ' + esc(M.name) : '') + '. It is not made yet.</p><div class="gdbtn"><button type="button" id="mkStay" class="gsave">Keep it</button><button type="button" id="mkDrop" class="gback">Throw it away</button></div></div></div>'; }
  function guard(then) { if (!dirty()) return true; question(then); return false; }

  function bind(h) {
    h.querySelectorAll('[data-mk]').forEach(function (b) { b.onclick = function () { act(b.getAttribute('data-mk'), b.getAttribute('data-v'), b); }; });
    if (V || !M) return; var q = function (s) { return h.querySelector(s); }, on = function (s, f) { var e = q(s); if (e) e.oninput = f; };
    on('#mkQ', function () { M.q = this.value; q('#mkSug').innerHTML = sug(); q('#mkSug').querySelectorAll('[data-mk]').forEach(function (b) { b.onclick = function () { act('pick', b.getAttribute('data-v'), b); }; }); });
    on('#mkR', function () { M.rq = this.value; q('#mkAdds').innerHTML = adds(); boxes(q('#mkAdds')); });
    h.querySelectorAll('[data-n]').forEach(function (e) { if (e.tagName === 'INPUT') e.oninput = function () { M.add[e.getAttribute('data-n')] = e.value; }; });
    var j = q('#mkJob'); if (j) j.onchange = function () { var x = form().jobs[+j.value]; M.key = ''; if (j.value === '' || j.value === '?') { delete M.f.RolePosition; M.line = j.value; } else { M.f.RolePosition = x.l; M.line = x.c; } draw(); };
    boxes(h);
  }
  function boxes(h) {
    h.querySelectorAll('[data-f]').forEach(function (e) { e.oninput = function () { var k = e.getAttribute('data-f'); M.f[k] = e.value; M.key = ''; var t = document.getElementById('mkTotal'); if (t && /^(Rate|ProdDays)$/.test(k)) t.innerHTML = sum(); if (k === 'RateType') draw(); }; });
    h.querySelectorAll('[data-r]').forEach(function (e) { e.onchange = function () { var id = e.getAttribute('data-r'), i = M.riders.indexOf(id); if (e.checked && i < 0) M.riders.push(id); if (!e.checked && i >= 0) M.riders.splice(i, 1); M.key = ''; draw(); }; });
  }
  function paint(h) {                                     // called by the Contracts page when this is open
    if (M && M.stale && M.type && !V) { M.stale = false; load(); }
    var a = document.activeElement, id = a && h.contains(a) ? a.id : '', sel = null; try { sel = id && a.tagName === 'INPUT' ? [a.selectionStart, a.selectionEnd] : null; } catch (e) {}
    h.innerHTML = html(); bind(h); if (!clock && h.querySelector('[data-turn]')) clock = setInterval(tick, 1000); if (ask) return; var b = id && document.getElementById(id); if (b) { b.focus({ preventScroll: true }); if (sel) try { b.setSelectionRange(sel[0], sel[1]); } catch (e) {} }
  }

  // ---- in the list ----
  function strip(d) {                                     // above the list: start one, or go on with the one that was started
    var may = d.make && mayMake(); if (!d.make) return '';
    return (may ? '<div class="mkbtns"><button type="button" class="bigbtn" id="ctNew">New contract</button></div>' : '') + (M && dirty() ? '<div class="gnote2 mkwarn" id="ctGoOn"><span>You started a contract' + (M.name ? ' for ' + esc(M.name) : '') + '. It is not made yet.</span><button type="button" class="obtn" id="ctOn">Go on</button><button type="button" class="obtn" id="ctThrow">Throw it away</button></div>' : '') +
      ((d.jobs || []).length ? '<div class="ctlist" id="ctJobs">' + d.jobs.map(function (j) { var bad = j.s === 'failed'; return '<div class="ctcard ' + (bad ? 'ct-o' : 'ct-b') + '"><div class="ctwho"><strong>' + esc(j.n || 'No name') + '</strong><span>' + esc([j.j, j.k, j.id].filter(Boolean).join(' · ')) + '</span></div><span class="cttag">' + (bad ? 'Not made' : 'Being made') + '</span><div class="ctsay"><span>' + (bad ? esc(j.m || 'The contract was not made.') : 'Making the contract… This can take a minute.') + '</span></div>' + (bad ? '' : '<p class="bdnot">Not sent. You still have to review and send it.</p>') + (bad && may ? '<div class="mkbtns"><button type="button" class="obtn" data-job="open" data-v="' + esc(j.key) + '">Open the answers</button><button type="button" class="obtn" data-job="drop" data-v="' + esc(j.key) + '">Put away</button></div>' : '') + '</div>'; }).join('') + '</div>' : '');
  }
  function buttons(c, d) { return c.a && c.s === 'draft' && d.make ? '<div class="mkbtns"><button type="button" class="obtn" data-doc="' + esc(c.a) + '" data-n="' + esc(c.n) + '" data-i="' + esc(c.id) + '">Read it</button>' + (mayMake() ? '<button type="button" class="obtn" data-chg="' + esc(c.a) + '">Change</button>' : '') + '</div>' : ''; }
  function tie(h, d) {
    var on = function (id, f) { var e = h.querySelector('#' + id); if (e) e.onclick = f; }, all = function (s, f) { h.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    on('ctNew', function () { if (dirty()) question(function () { M = null; begin(); }); else { M = null; begin(); } }); on('ctOn', begin0); on('ctThrow', function () { question(function () { M = null; draw(); }); });
    all('[data-doc]', function (b) { openDoc(b.getAttribute('data-doc'), b.getAttribute('data-n'), b.getAttribute('data-i')); }); all('[data-chg]', function (b) { change(b.getAttribute('data-chg')); });
    all('[data-job]', function (b) { var k = b.getAttribute('data-v'); if (b.getAttribute('data-job') === 'open') return change(k); b.disabled = true; FxApi.contractDrop(k).then(function (r) { if (r && r.ok) { put({ key: k, s: 'gone' }); draw(); } else { b.disabled = false; alert(r && r.error || 'That did not work.'); } }); });
    (d.jobs || []).forEach(function (j) { if (j.s !== 'failed') watch(j.key, j.s === 'asked' && j.again); });
  }
  function away() { V = null; showing = false; }      // the page before sending takes over (Change 712)
  var showing = false, clock = 0; function begin0() { showing = true; V = null; draw(); top(); }
  return {
    ahead: function () { if (mayMake()) ahead(); }, may: mayMake, remake: remake, copy: copy, change: change, fresh: fromName, away: away, reading: function () { return !!(V && V.doc && !M); },
    host: function (p) { page = p; if (!p) { V = null; showing = !!(M && M.stale); } }, on: function () { return !!V || !!M && showing; }, paint: function (h) { paint(h); }, strip: strip, buttons: buttons, tie: tie, soon: SOON, why: function (c) { var t = why(c); return t && t + fix(c); },
    blocks: blocks, dirty: dirty, guard: guard, running: function () { return !!(M && (M.busy || M.add && M.add.busy)); }, drop: function () { M = null; V = null; W = {}; ask = null; showing = false; var d = document.getElementById('mkAskHost'); if (d) d.remove(); }, _state: function () { return { M: M, V: V, W: W }; }
  };
})();
