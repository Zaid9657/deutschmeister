/*
 * Cookie consent + deferred Google Analytics loader.
 *
 * Shared by BOTH the React SPA (index.html) and the static Astro pages
 * (Layout.astro) — served at /consent.js from the site root. No analytics
 * script is present in the initial HTML; GA4 is injected at runtime ONLY after
 * the visitor clicks "Accept". The choice is stored in localStorage so the
 * banner shows once. Framework-free so it runs identically in both contexts.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'dm_cookie_consent'; // 'accepted' | 'declined'
  var GA_ID = 'G-RXNM5897FC';

  function readChoice() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch { return null; }
  }
  function saveChoice(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value); } catch { /* ignore */ }
  }
  function clearChoice() {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  }

  function setAnalyticsPermission(allowed) {
    // GA honours this flag even after its script has loaded. The consent event
    // lets the SPA stop or restart PostHog in the same browsing session.
    window['ga-disable-' + GA_ID] = !allowed;
    if (window.gtag) {
      window.gtag('consent', 'update', {
        analytics_storage: allowed ? 'granted' : 'denied'
      });
    }
    try {
      window.dispatchEvent(new CustomEvent(allowed ? 'dm-consent-accepted' : 'dm-consent-declined'));
    } catch { /* ignore */ }
  }

  // Inject GA4 exactly once. Also notifies the SPA (dm-consent-accepted) so
  // consent-gated tools like PostHog can start without a page reload.
  function loadAnalytics() {
    setAnalyticsPermission(true);
    if (window.__dmGaLoaded) return;
    window.__dmGaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', GA_ID);
  }

  // Google's own cookies (_ga, _ga_<id>, _gid, _gat*) outlive the disable flag, so a
  // decline or a withdrawal also expires them, on the host and on each parent domain.
  function deleteGaCookies() {
    try {
      var names = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
        .filter(function (n) { return /^_ga/.test(n) || /^_gid$/.test(n); });
      var parts = (window.location.hostname || '').split('.');
      var domains = [''];
      for (var i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
      names.forEach(function (n) {
        domains.forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      });
    } catch { /* ignore */ }
  }

  function declineAnalytics() {
    setAnalyticsPermission(false);
    deleteGaCookies();
  }

  // The banner's height as a CSS variable, so a bottom-fixed control of the page (the lesson's
  // feedback sheet with its Continue key) can sit ABOVE it instead of under it.
  function setBannerHeight(px) {
    document.documentElement.style.setProperty('--dm-consent-h', px + 'px');
  }

  function removeBanner() {
    var el = document.getElementById('dm-cookie-banner');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    setBannerHeight(0);
  }

  function showBanner() {
    if (document.getElementById('dm-cookie-banner')) return;

    var bar = document.createElement('div');
    bar.id = 'dm-cookie-banner';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', 'Cookie consent');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;' +
      'background:#0f172a;color:#e2e8f0;padding:14px 16px;' +
      'box-shadow:0 -4px 16px rgba(0,0,0,.25);' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;' +
      'font-size:14px;line-height:1.5';

    var wrap = document.createElement('div');
    wrap.style.cssText = 'max-width:1024px;margin:0 auto;display:flex;flex-wrap:wrap;' +
      'align-items:center;gap:12px;justify-content:space-between';

    var msg = document.createElement('p');
    msg.style.cssText = 'margin:0;flex:1 1 320px';
    msg.innerHTML = 'We use analytics cookies (Google Analytics, PostHog) to understand how the site ' +
      'is used. They load only if you accept. See our ' +
      '<a href="/privacy" style="color:#fbbf24;text-decoration:underline">Privacy Policy</a>.';

    var btns = document.createElement('div');
    btns.style.cssText = 'display:flex;gap:8px;flex:0 0 auto';

    var decline = document.createElement('button');
    decline.type = 'button';
    decline.textContent = 'Decline';
    decline.style.cssText = 'cursor:pointer;padding:8px 16px;border-radius:8px;' +
      'border:1px solid #475569;background:transparent;color:#e2e8f0;font-weight:600;font-size:14px';

    var accept = document.createElement('button');
    accept.type = 'button';
    accept.textContent = 'Accept';
    accept.style.cssText = 'cursor:pointer;padding:8px 16px;border-radius:8px;border:0;' +
      'background:#0F766E;color:#fff;font-weight:700;font-size:14px';

    accept.addEventListener('click', function () { saveChoice('accepted'); loadAnalytics(); removeBanner(); });
    decline.addEventListener('click', function () {
      saveChoice('declined');
      declineAnalytics();
      removeBanner();
    });

    btns.appendChild(decline);
    btns.appendChild(accept);
    wrap.appendChild(msg);
    wrap.appendChild(btns);
    bar.appendChild(wrap);
    (document.body || document.documentElement).appendChild(bar);
    setBannerHeight(bar.offsetHeight || 0);
    if (window.ResizeObserver) new ResizeObserver(function () { if (bar.parentNode) setBannerHeight(bar.offsetHeight || 0); }).observe(bar);
  }

  function init() {
    var choice = readChoice();
    if (choice === 'accepted') { loadAnalytics(); removeBanner(); return; }
    declineAnalytics();
    if (choice === 'declined') { removeBanner(); return; }
    showBanner();
  }

  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY || event.key === null) init();
  });

  // Small API so a "Manage cookies" / "Withdraw consent" link (e.g. on the
  // Privacy page) can re-open or change the choice later.
  window.dmCookieConsent = {
    accept: function () { saveChoice('accepted'); loadAnalytics(); removeBanner(); },
    decline: function () { saveChoice('declined'); declineAnalytics(); removeBanner(); },
    reset: function () { clearChoice(); declineAnalytics(); showBanner(); },
    manage: function () { clearChoice(); declineAnalytics(); showBanner(); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
