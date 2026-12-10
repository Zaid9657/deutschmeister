// The plain-text alternative of an HTML mail, derived from that same HTML so the
// two can never say different things (MAIL-014). Resend takes it as `text`.
//
// Deliberately small and dependency-free: the mails are our own table layouts
// with inline styles, not arbitrary HTML. Links become "label (url)" so the
// unsubscribe link, the button and the footer survive as readable addresses.

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', rarr: '→', euro: '€', hellip: '…', middot: '·', rsquo: '’', lsquo: '‘',
  ldquo: '“', rdquo: '”', bdquo: '„', sbquo: '‚', laquo: '«', raquo: '»', copy: '©', reg: '®', times: '×',
  auml: 'ä', ouml: 'ö', uuml: 'ü', szlig: 'ß', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü',
  eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', ccedil: 'ç', ntilde: 'ñ',
};

const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name] ?? ENTITIES[name.toLowerCase()] ?? m);

const stripTags = (s) => s.replace(/<[^>]*>/g, '');

/** Plain text for one HTML mail. */
export function htmlToText(html) {
  let s = String(html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(head|style|script)\b[\s\S]*?<\/\1>/gi, '');

  // Links first: keep the address next to its label (once, if they are the same).
  s = s.replace(/<a\b[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi, (_, dq, sq, inner) => {
    const url = decode(dq ?? sq);
    const label = decode(stripTags(inner)).replace(/\s+/g, ' ').trim();
    if (!label || label === url) return url;
    return `${label} (${url})`;
  });

  s = s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<\/?(p|div|tr|table|h[1-6]|ul|ol)\b[^>]*>|<\/li>/gi, '\n');
  s = decode(stripTags(s));

  return s
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
