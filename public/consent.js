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

  function declineAnalytics() {
    setAnalyticsPermission(false);
  }

  // The banner's height as a CSS variable, so a bottom-fixed control of the page (the lesson's
  // feedback sheet with its Continue key) can sit ABOVE it instead of under it.
  function setBannerHeight(px) {
    document.documentElement.style.setProperty('--dm-consent-h', px + 'px');
  }

  // Compact on a phone (two short lines and one row of keys), in the site's own colours and
  // face. While the bar is open the page keeps its height free at the bottom, so its last line
  // and last button can always be scrolled above it. Hex values: src/data/design-tokens.js
  // (siegel-deep, siegel, siegel-wash, paper), pinned by tests/consent-bar.test.mjs.
  var STYLE = '#dm-cookie-banner{position:fixed;left:0;right:0;bottom:0;z-index:2147483647;' +
    'background:#05453E;color:#EDF8F3;padding:8px 12px calc(8px + env(safe-area-inset-bottom));' +
    "font:400 13px/1.35 'Nunito Sans','Nunito Sans Fallback',system-ui,-apple-system,'Segoe UI',sans-serif}" +
    '#dm-cookie-banner .dm-cookie-row{max-width:1024px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}' +
    '#dm-cookie-banner p{margin:0;flex:1 1 100%;color:inherit;font:inherit}' +
    '#dm-cookie-banner a{color:#FFFFFF;text-decoration:underline;text-underline-offset:2px}' +
    '#dm-cookie-banner .dm-cookie-keys{display:flex;gap:8px;flex:1 1 100%}' +
    '#dm-cookie-banner button{flex:1 1 0;min-width:0;min-height:44px;margin:0;padding:0 20px;cursor:pointer;border-radius:12px;' +
    'border:1.5px solid #EDF8F3;background:#05453E;color:#FFFFFF;font:inherit;font-size:15px;font-weight:700}' +
    '#dm-cookie-banner :focus-visible{outline:3px solid #FFFFFF;outline-offset:2px}' +
    '@media (hover:hover) and (pointer:fine){#dm-cookie-banner button:hover{background:#035E53}}' +
    'html.dm-cookie-open body{padding-bottom:var(--dm-consent-h,0px)}' +
    '@media (min-width:768px){#dm-cookie-banner{padding:12px 16px calc(12px + env(safe-area-inset-bottom));font-size:14px}' +
    '#dm-cookie-banner p{flex:1 1 320px}#dm-cookie-banner .dm-cookie-keys{flex:0 0 auto}#dm-cookie-banner button{flex:0 0 auto;min-width:112px}}' +
    '@media print{#dm-cookie-banner{display:none}html.dm-cookie-open body{padding-bottom:0}}';

  // The same facts in every language: which tools, what for, and only after a yes. Short, so a
  // phone keeps its screen.
  var WORDS = {
    en: {
      text: 'Analytics cookies (Google Analytics, PostHog) show us how the site is used. They load only if you accept.',
      link: 'Privacy Policy', decline: 'Decline', accept: 'Accept'
    },
    de: {
      text: 'Analyse-Cookies (Google Analytics, PostHog) messen die Nutzung. Sie laden nur, wenn Sie zustimmen.',
      link: 'Datenschutz', decline: 'Ablehnen', accept: 'Zustimmen'
    },
    ar: {
      text: 'توضّح لنا ملفات تعريف ارتباط التحليلات (Google Analytics وPostHog) كيفية استخدام الموقع. ولا تُحمَّل إلا إذا وافقت.',
      link: 'سياسة الخصوصية', decline: 'رفض', accept: 'قبول'
    }
  };

  // Known before the page's own scripts run: the Arabic view announces itself, every other page
  // carries its language on <html>.
  function pageLanguage() {
    var lang = window.dmReviewLanguage === 'ar' ? 'ar' : (document.documentElement.lang || '').slice(0, 2);
    return lang === 'ar' || lang === 'de' ? lang : 'en';
  }

  function addStyle() {
    if (document.getElementById('dm-cookie-style')) return;
    var style = document.createElement('style');
    style.id = 'dm-cookie-style';
    style.textContent = STYLE;
    document.head.appendChild(style);
  }

  function reserveSpace(open) {
    var list = document.documentElement.classList;
    if (list) list.toggle('dm-cookie-open', open);
  }

  function removeBanner() {
    var el = document.getElementById('dm-cookie-banner');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    setBannerHeight(0);
    reserveSpace(false);
  }

  function showBanner() {
    if (document.getElementById('dm-cookie-banner')) return;
    addStyle();
    var words = WORDS[pageLanguage()];

    var bar = document.createElement('div');
    bar.id = 'dm-cookie-banner';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', 'Cookie consent');

    var wrap = document.createElement('div');
    wrap.className = 'dm-cookie-row';

    var msg = document.createElement('p');
    msg.innerHTML = words.text + ' <a href="/privacy/">' + words.link + '</a>';

    var btns = document.createElement('div');
    btns.className = 'dm-cookie-keys';

    // One look for both keys: saying no must be exactly as easy as saying yes.
    var decline = document.createElement('button');
    decline.type = 'button';
    decline.textContent = words.decline;

    var accept = document.createElement('button');
    accept.type = 'button';
    accept.textContent = words.accept;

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
    reserveSpace(true);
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
