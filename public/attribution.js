/*
 * Acquisition attribution — which link brought this visitor.
 *
 * Shared by BOTH the React SPA (index.html) and the static Astro pages
 * (Layout.astro), served at /attribution.js from the site root, exactly like
 * consent.js. On every page load it reads the campaign parameters from the URL
 * (utm_source / utm_medium / utm_campaign / utm_content / utm_term, or the
 * short form ?ref=telegram) and, failing those, classifies document.referrer
 * (t.me → telegram, instagram.com → instagram, …). The result is kept in
 * localStorage under dm_attribution as { first, last }: `first` is written
 * once and never overwritten (the link that brought them), `last` is refreshed
 * on every attributed landing. The SPA reads it at signup and sends it as user
 * metadata, where the profiles trigger copies it into profiles.acquisition_*.
 *
 * Privacy posture: first-party, no third-party script, no cookie, no click ids
 * (gclid/fbclid are deliberately NOT stored — only the campaign labels the
 * owner typed into the link). It runs regardless of the analytics consent
 * because nothing leaves the browser until the visitor creates an account.
 *
 * The parser is exposed as window.dmAttribution so tests/attribution.test.mjs
 * can run this exact file under node:vm — there is one classifier, not two.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'dm_attribution';
  var MAX = 100; // characters per field; anything longer is not a campaign label

  // Referrer hosts → canonical source. Suffix-matched on the hostname so
  // l.instagram.com, lm.facebook.com and www.youtube.com all resolve.
  var SOCIAL_HOSTS = [
    ['t.me', 'telegram'], ['telegram.org', 'telegram'], ['telegram.me', 'telegram'],
    ['instagram.com', 'instagram'],
    ['facebook.com', 'facebook'], ['fb.com', 'facebook'], ['messenger.com', 'facebook'],
    ['linkedin.com', 'linkedin'], ['lnkd.in', 'linkedin'],
    ['tiktok.com', 'tiktok'],
    ['youtube.com', 'youtube'], ['youtu.be', 'youtube'],
    ['twitter.com', 'x'], ['x.com', 'x'], ['t.co', 'x'],
    ['whatsapp.com', 'whatsapp'],
    ['reddit.com', 'reddit'],
    ['threads.net', 'threads'],
    ['pinterest.com', 'pinterest'], ['pinterest.de', 'pinterest'],
  ];
  var SEARCH_HOSTS = [
    // Only Google's search hosts (google.*, www., encrypted., images., news.): the other
    // subdomains are accounts, mail, docs, drive ... and are not a search visit.
    [/^(?:(?:www|encrypted|images|news)\.)?google\.(?:[a-z]{2,3}|(?:com|co)\.[a-z]{2})$/, 'google'],
    [/(^|\.)bing\.com$/, 'bing'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
    [/(^|\.)ecosia\.org$/, 'ecosia'],
    [/(^|\.)yahoo\.(?:[a-z]{2,3}|(?:com|co)\.[a-z]{2})$/, 'yahoo'],
    [/(^|\.)yandex\.(?:[a-z]{2,3}|com\.[a-z]{2})$/, 'yandex'],
  ];
  var OWN_HOSTS = ['deutsch-meister.de', 'localhost', '127.0.0.1'];
  // Our own Netlify host and its branch and preview builds (main--<site>, deploy-preview-12--<site>).
  // Any OTHER site on netlify.app is somebody else's page and counts as a referral.
  var OWN_NETLIFY_SITE = 'deutschmeister-zaid.netlify.app';

  // An Android app that opens a link sends the referrer android-app://<package>,
  // and a package is a reversed domain (com.instagram.android, org.telegram.messenger).
  // Reversed (android.instagram.com, messenger.telegram.org) it classifies through
  // the host lists above like any web referrer. Google's own apps all share
  // com.google.android.*, which reverses to google.com and would read as Google
  // search, so inside that namespace the package decides; any other Google app is
  // a referral named by its package. Read as a plain host, every one of them used
  // to land in source "android".
  var GOOGLE_APPS = [
    ['googlequicksearchbox.android.google.com', 'google', 'organic'],
    ['searchlite.apps.android.google.com', 'google', 'organic'],
    ['youtube.android.google.com', 'youtube', 'social'],
    ['gm.android.google.com', 'gmail', 'email'],
  ];

  function clean(v) {
    if (typeof v !== 'string') return null;
    var s = v.trim().toLowerCase().replace(/[^a-z0-9._/ -]+/g, '').slice(0, MAX);
    return s || null;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
  }
  function endsWithHost(host, suffix) {
    return host === suffix || host.slice(-(suffix.length + 1)) === '.' + suffix;
  }
  function isOwn(host) {
    for (var i = 0; i < OWN_HOSTS.length; i++) if (endsWithHost(host, OWN_HOSTS[i])) return true;
    if (host === OWN_NETLIFY_SITE || host.slice(-(OWN_NETLIFY_SITE.length + 2)) === '--' + OWN_NETLIFY_SITE) return true;
    return false;
  }

  /** The package of an android-app:// referrer (lowercase), or null for any other referrer. */
  function androidPackage(referrer) {
    var m = /^android-app:\/\/([a-z0-9_]+(?:\.[a-z0-9_]+)+)/i.exec(referrer || '');
    return m ? m[1].toLowerCase().slice(0, MAX) : null;
  }

  /** Classify a referrer host: { source, medium } or null when it is our own site / empty. */
  function classifyReferrer(referrer) {
    var pkg = androidPackage(referrer);
    var host = pkg ? pkg.split('.').reverse().join('.') : hostOf(referrer || '');
    if (!host || isOwn(host)) return null;
    // A search engine's own account and webmail subdomains are not search visits.
    // accounts.<engine host> (a return from "Continue with Google") is our own sign-in,
    // not a visit from anywhere; mail.<engine host> is webmail, i.e. email, like the Gmail app below.
    var sub = /^(accounts|mail)\./.exec(host);
    if (sub) {
      var rest = host.slice(sub[0].length);
      for (var k = 0; k < SEARCH_HOSTS.length; k++) {
        if (!SEARCH_HOSTS[k][0].test(rest)) continue;
        if (sub[1] === 'accounts') return null;
        return { source: SEARCH_HOSTS[k][1] === 'google' ? 'gmail' : SEARCH_HOSTS[k][1] + '-mail', medium: 'email' };
      }
    }
    if (pkg && endsWithHost(host, 'google.com')) {
      for (var g = 0; g < GOOGLE_APPS.length; g++) {
        if (endsWithHost(host, GOOGLE_APPS[g][0])) return { source: GOOGLE_APPS[g][1], medium: GOOGLE_APPS[g][2] };
      }
      return { source: pkg, medium: 'referral' };
    }
    for (var i = 0; i < SOCIAL_HOSTS.length; i++) {
      if (endsWithHost(host, SOCIAL_HOSTS[i][0])) return { source: SOCIAL_HOSTS[i][1], medium: 'social' };
    }
    for (var j = 0; j < SEARCH_HOSTS.length; j++) {
      if (SEARCH_HOSTS[j][0].test(host)) return { source: SEARCH_HOSTS[j][1], medium: 'organic' };
    }
    return { source: pkg || host.replace(/^www\./, ''), medium: 'referral' };
  }

  /**
   * Parse one landing. Returns the touch { source, medium, campaign, content,
   * term, referrer, landing, at } or null when nothing attributes it (a direct
   * visit, or an internal navigation).
   */
  function parse(search, referrer, path, now) {
    var params;
    try { params = new URLSearchParams(search || ''); } catch { params = new URLSearchParams(); }
    var fromOwnSite = !!referrer && isOwn(hostOf(referrer));
    var source = clean(params.get('utm_source')) || clean(params.get('ref'));
    var touch = null;
    if (source) {
      touch = {
        source: source,
        // No medium given: a link followed on our own site is an on-site door, never "social"
        // (?ref=level-test). From outside or with no referrer a bare ?ref= stays social.
        medium: clean(params.get('utm_medium')) || (params.get('utm_source') ? null : (fromOwnSite ? 'onsite' : 'social')),
        campaign: clean(params.get('utm_campaign')),
        content: clean(params.get('utm_content')),
        term: clean(params.get('utm_term')),
      };
    } else {
      var ref = classifyReferrer(referrer);
      if (!ref) return null;
      touch = { source: ref.source, medium: ref.medium, campaign: null, content: null, term: null };
    }
    var refHost = hostOf(referrer || '');
    touch.referrer = refHost && !isOwn(refHost) ? refHost.slice(0, MAX) : null;
    touch.landing = (path || '/').slice(0, 200);
    touch.at = new Date(now || Date.now()).toISOString();
    return touch;
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var v = raw ? JSON.parse(raw) : null;
      return v && typeof v === 'object' ? v : null;
    } catch { return null; }
  }

  /** Merge a new touch into the stored record: first wins, last refreshes. */
  function merge(stored, touch) {
    if (!touch) return stored;
    var s = stored || {};
    return { first: s.first || touch, last: touch };
  }

  function record() {
    var touch = parse(window.location.search, document.referrer, window.location.pathname);
    if (!touch) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merge(read(), touch))); } catch { /* ignore */ }
  }

  window.dmAttribution = { parse: parse, classifyReferrer: classifyReferrer, merge: merge, read: read, STORAGE_KEY: STORAGE_KEY };

  if (typeof window.location !== 'undefined' && typeof document !== 'undefined' && !window.__dmAttributionRecorded) {
    window.__dmAttributionRecorded = true;
    record();
  }
})();
