// Pure built-output checks, shared by check-built-html and node:test fixtures.
export const LEGAL_PAGE_PATHS = [
  'impressum/index.html', 'privacy/index.html',
  'widerruf/index.html', 'verkaufsbedingungen/index.html',
];

export function checkLegalHtml(path, html, released) {
  const fail = [];
  const legalPage = LEGAL_PAGE_PATHS.includes(path);
  const noindex = /<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*noindex)[^>]*>/i.test(html);
  const unavailable = /\bdata-legal-unavailable(?:[\s=>])/i.test(html);
  const content = /\bdata-legal-content(?:[\s=>])/i.test(html);
  if (legalPage) {
    const canonical = `https://deutsch-meister.de/${path.replace('index.html', '')}`;
    if (!html.includes(`href="${canonical}"`)) fail.push('legal canonical must use its own trailing-slash URL');
    if (!released) {
      if (!noindex) fail.push('unreleased legal page must be noindex');
      if (!unavailable) fail.push('unreleased legal page must show the honest unavailable notice');
      if (content) fail.push('unreleased legal draft leaked into the public HTML');
    } else {
      if (noindex || unavailable || !content) fail.push('released legal page must contain its approved text');
    }
    if (/Entwurf\s*—\s*nicht freigegeben|Draft\s*—\s*not legally approved|\[(?:Vollständiger Name|Straße und Hausnummer|full legal name|street, postal)/i.test(html)) {
      fail.push('public legal HTML contains unfinished draft copy or operator placeholders');
    }
  }
  if (!released && /<a\b[^>]*\bhref\s*=\s*["'](?:https:\/\/deutsch-meister\.de)?\/(?:widerruf|verkaufsbedingungen)\/?(?:[?#][^"']*)?["']/i.test(html)) {
    fail.push('sale legal links must stay hidden until owner release');
  }
  return fail;
}