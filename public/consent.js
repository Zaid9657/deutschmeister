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
  var REFERRAL_KEY = 'dm_partner_consent_v1';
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

  function setReferral(value) {
    try {
      if (value) window.localStorage.setItem(REFERRAL_KEY, value);
      else window.localStorage.removeItem(REFERRAL_KEY);
      if (value !== 'accepted') window.localStorage.removeItem('dm_ls_a11_partner_v1');
    } catch { /* The checkout requires a readable, explicit choice. */ }
    window.dispatchEvent(new CustomEvent('dm-referral-choice'));
    refreshReferral();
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
    '#dm-cookie-banner button{flex:1 1 0;min-width:0;min-height:44px;margin:0;padding:0 12px;cursor:pointer;border-radius:12px;' +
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
      referral: 'Allow partner referrals? We’ll save the partner code on this device for up to 30 days and share it with Lemon Squeezy at A1.1 checkout for any eligible discount and partner commission.',
      referralLabel: 'Partner referrals', analyticsLabel: 'Analytics cookies',
      link: 'Privacy Policy', decline: 'Decline', accept: 'Accept'
    },
    de: {
      text: 'Analyse-Cookies (Google Analytics, PostHog) messen die Nutzung. Sie laden nur, wenn Sie zustimmen.',
      referral: 'Partnerempfehlungen erlauben? Wir speichern den Partnercode bis zu 30 Tage auf diesem Gerät und senden ihn beim A1.1-Kauf an Lemon Squeezy für einen möglichen Rabatt und eine Partnerprovision.',
      referralLabel: 'Partnerempfehlungen', analyticsLabel: 'Analyse-Cookies',
      link: 'Datenschutz', decline: 'Ablehnen', accept: 'Zustimmen'
    },
    ar: {
      text: 'توضّح لنا ملفات تعريف ارتباط التحليلات (Google Analytics وPostHog) كيفية استخدام الموقع. ولا تُحمَّل إلا إذا وافقت.',
      referral: 'بتوافق نحفظ كود الشريك على هالجهاز لمدة تصل لـ30 يوم؟ عند دفع ثمن دورة A1.1، بنشارك الكود مع Lemon Squeezy لتطبيق الخصم واحتساب عمولة الشريك إذا انطبقت الشروط.',
      referralLabel: 'إحالات الشركاء', analyticsLabel: 'ملفات تعريف ارتباط التحليلات',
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
    purpose = '';
    var el = document.getElementById('dm-cookie-banner');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    setBannerHeight(0);
    reserveSpace(false);
  }

  var purpose = '';
  function showBanner(referral) {
    var next = referral ? 'referral' : 'analytics';
    var existing = document.getElementById('dm-cookie-banner');
    if (existing && purpose === next) return;
    if (existing) removeBanner();
    purpose = next;
    addStyle();
    var language = pageLanguage();
    var words = WORDS[language];

    var bar = document.createElement('div');
    bar.id = 'dm-cookie-banner';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-label', referral ? words.referralLabel : words.analyticsLabel);
    bar.setAttribute('aria-describedby', 'dm-cookie-description');
    bar.setAttribute('data-purpose', next);
    bar.setAttribute('lang', language);
    bar.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');

    var wrap = document.createElement('div');
    wrap.className = 'dm-cookie-row';

    var msg = document.createElement('p');
    msg.id = 'dm-cookie-description';
    msg.innerHTML = referral
      ? words.referral + ' <a href="' + (language === 'ar' ? '/ar' : '') + '/privacy/#partner-referrals" target="_blank" rel="noopener">' + words.link + '</a>'
      : words.text + ' <a href="/privacy/">' + words.link + '</a>';

    var btns = document.createElement('div');
    btns.className = 'dm-cookie-keys';

    // One look for both keys: saying no must be exactly as easy as saying yes.
    var decline = document.createElement('button');
    decline.type = 'button';
    decline.textContent = words.decline;

    var accept = document.createElement('button');
    accept.type = 'button';
    accept.textContent = words.accept;

    accept.addEventListener('click', function () {
      if (referral) setReferral('accepted');
      else acceptAnalytics();
    });
    decline.addEventListener('click', function () {
      if (referral) setReferral('declined');
      else rejectAnalytics();
    });

    btns.appendChild(decline);
    btns.appendChild(accept);
    wrap.appendChild(msg);
    wrap.appendChild(btns);
    bar.appendChild(wrap);
    (document.body || document.documentElement).appendChild(bar);
    if (referral && existing) decline.focus?.({ preventScroll: true });
    setBannerHeight(bar.offsetHeight || 0);
    reserveSpace(true);
    if (window.ResizeObserver) new ResizeObserver(function () { if (bar.parentNode) setBannerHeight(bar.offsetHeight || 0); }).observe(bar);
  }

  // Show this short second choice only for a recognised partner link.
  // Either script may finish loading first.
  function refreshReferral() {
    if (readChoice() === 'accepted' && window.dmPartner?.needsConsent?.()) showBanner(true);
    else if (purpose === 'referral') removeBanner();
  }
  function applyAnalytics() {
    loadAnalytics();
    refreshReferral();
    if (purpose !== 'referral') removeBanner();
  }
  function acceptAnalytics() {
    saveChoice('accepted');
    applyAnalytics();
  }
  function rejectAnalytics() {
    saveChoice('declined');
    setReferral(null);
    declineAnalytics();
    removeBanner();
  }
  function resetChoices() {
    clearChoice();
    setReferral(null);
    declineAnalytics();
    showBanner();
  }

  function init() {
    var choice = readChoice();
    if (choice === 'accepted') { applyAnalytics(); return; }
    declineAnalytics();
    if (choice === 'declined') { removeBanner(); return; }
    showBanner();
  }

  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY || event.key === null) init();
    if (event.key === REFERRAL_KEY) refreshReferral();
  });

  // Small API so a "Manage cookies" / "Withdraw consent" link (e.g. on the
  // Privacy page) can re-open or change the choice later.
  window.dmCookieConsent = {
    accept: acceptAnalytics,
    decline: rejectAnalytics,
    reset: resetChoices,
    manage: function () { resetChoices(); },
    refreshReferral: refreshReferral,
    withdrawReferral: function () { setReferral('declined'); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
