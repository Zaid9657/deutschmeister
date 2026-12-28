// Drop provider identifiers before consent-gated analytics can read this URL.
// Only the current page can consume the pending sharing code. No storage,
// navigation, ad SDK or network request is performed here.
(function () {
  'use strict';
  var query = new URLSearchParams(window.location.search);
  if (!query.has('aff') && !query.has('aff_ref')) return;
  var values = query.getAll('aff');
  var candidate = values.length === 1 && !query.has('aff_ref') ? values[0] : null;
  try {
    var url = new URL(window.location.href);
    // Keep every unrelated parameter, its original encoding, and the hash.
    url.search = url.search.slice(1).split('&').filter(function (field) {
      var part = new URLSearchParams(field);
      return !part.has('aff') && !part.has('aff_ref');
    }).join('&');
    window.history.replaceState(window.history.state, '', url.href);
    if (candidate && /^[a-zA-Z0-9_-]{1,64}$/.test(candidate)) {
      Object.defineProperty(window, 'dmPartnerEntry', { value: candidate, configurable: true });
    }
  } catch { /* No attribution when the landing address could not be cleaned. */ }
})();
