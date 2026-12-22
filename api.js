// The ONLY file that talks to the back end. POST text/plain = no CORS preflight.
var FxApi = (function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwoLmxKjMK6-ifKpAFiQcSsVk5b9L0Mm57lc7w4dID-h3IOpaANfHmjwNlDPqq0Y3Ff/exec';
  var KEY = 'fx_token';
  function token() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} }
  function call(action, data) {
    var body = Object.assign({ action: action, token: token() }, data || {});
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'No connection. Check your internet and try again.' }; })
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
    signOut: function () { return call('signOut').then(function (r) { setToken(''); return r; }); }
  };
})();
