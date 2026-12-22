// The ONLY file that talks to the back end. POST text/plain = no CORS preflight.
var FxApi = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwoLmxKjMK6-ifKpAFiQcSsVk5b9L0Mm57lc7w4dID-h3IOpaANfHmjwNlDPqq0Y3Ff/exec';
  var KEY = 'fx_token';
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} }
  var OFFLINE = 'No connection. Check your internet and try again.';
  var DOWN = "The Fixer isn't answering. Try again in a minute. If it keeps happening, tell the Studio.";
  // One helper for every call: offline -> OFFLINE; any other failure (network error, HTML page, bad JSON) -> DOWN.
  function fail() {
    var off = false; try { off = typeof navigator !== 'undefined' && navigator.onLine === false; } catch (e) {}
    return { ok: false, error: off ? OFFLINE : DOWN };
  }
  function call(action, data) {
    var body = Object.assign({ action: action, token: token() }, data || {});
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (r) { return (r && typeof r === 'object') ? r : fail(); }, fail)
      .then(function (r) { if (r && r.signedOut) setToken(''); return r; });
  }
  return {
    hasToken: function () { return !!token(); },
    requestCode: function (email) { return call('requestCode', { email: email }); },
    verifyCode: function (email, code) {
      return call('verifyCode', { email: email, code: code }).then(function (r) { if (r.ok) setToken(r.token); return r; });
    },
    me: function () { return call('me'); },
    markStep: function (step) { return call('markStep', { step: step }); },
    globalsGet: function () { return call('globalsGet'); },
    saveGlobals: function (changes, base, newLlc) { return call('saveGlobals', { changes: changes, base: base, newLlc: !!newLlc }); },
    llcSearch: function (q) { return call('llcSearch', { q: q }); },
    llcPick: function (name) { return call('llcPick', { name: name }); },
    signOut: function () { return call('signOut').then(function (r) { setToken(''); return r; }); }
  };
})();
