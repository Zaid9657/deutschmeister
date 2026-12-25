// The Arabic a learner sees, produced by the site's own replacer
// (astro-site/arabic.js) from the catalogs its build merges
// (astro-site/build-arabic.mjs). Nothing is re-implemented here: both pieces of
// code are cut out of those two files and run.
//
// Not a suite itself: `npm test` runs only tests/*.test.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const cut = (source, from, to) => {
  const start = source.indexOf(from); const end = source.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error(`not found: ${from}`);
  return source.slice(start, end);
};

export function arabicTranslator(pathname = '/dashboard') {
  const catalogs = readdirSync(new URL('../../translations/', import.meta.url)).filter((f) => f.endsWith('.json')).sort();
  const context = vm.createContext({
    catalogs, load: (f) => JSON.parse(read(`translations/${f}`)), location: { pathname }, window: { dmArabic: { choices: {} } }, staticPage: false,
  });
  const merge = cut(read('astro-site/build-arabic.mjs'), 'const manual = Object.assign(', '\n');
  const replace = cut(read('astro-site/arabic.js'), '  const patterns = [];', '  const skip = ');
  vm.runInContext(`${merge}\n${replace}\nglobalThis.translate = translate;`, context);
  return context.translate;
}

/** Text a learner reads: one entry per text node, as React writes them, without the parts that stay German. */
export function textNodes(tree) {
  const out = [];
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (typeof node === 'string' || typeof node === 'number') { if (String(node).trim()) out.push(String(node).trim()); return; }
    if (!node || typeof node !== 'object' || node.props?.lang === 'de' || node.props?.translate === 'no') return;
    for (const key of ['aria-label', 'title', 'placeholder', 'alt']) if (typeof node.props?.[key] === 'string') out.push(node.props[key]);
    walk(node.props?.children);
  };
  walk(tree);
  return out;
}

/** The text nodes that would stay in English or German on the Arabic page. Names of products and exams are not words. */
const NAMES = /AI Practice|Sentence X-Ray|Lemon Squeezy|DeutschMeister|Goethe-Zertifikat|telc|Deutsch|Goethe/g;
export const leftInLatin = (tree, translate) => textNodes(tree).filter((text) => /[a-zäöü]{3,}/i.test(translate(text).replace(NAMES, '')));
