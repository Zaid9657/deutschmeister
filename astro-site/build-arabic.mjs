import { addLessonEntry } from './arabic-lesson-entry.mjs';
// Generate Arabic counterparts after merging. Only the production context opts into indexing.
import { launchDates, saving } from './src/lib/launch.js';
import { guideNav } from '../src/lib/stepGuide.js';
import { parse, serialize, parseFragment } from 'parse5';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { coursePriceLine, coursePriceFallback, SELLABLE_LEVELS } from '../src/data/pricing.js';
import { stampSitemap } from '../scripts/sitemap-lastmod.mjs';
import { arabicJsonLd, readJsonLd, scriptJson } from './arabic-jsonld.mjs';
import { arabicHref } from './arabic-links.mjs';
import { itemsOf, itemProblems, arabicItemProblems } from '../scripts/structured-data-guard.mjs';
import { fold } from './arabic-leftovers.mjs';
import { isolateGerman } from './arabic-direction.mjs';

const read = file => readFileSync(file, 'utf8');
const save = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};
const files = readdirSync('astro-site/dist', { recursive: true })
  .filter(f => f.endsWith('.html') && !f.startsWith('ar/')).sort();
const route = f => '/' + f.replace(/index\.html$/, '');
const routes = new Set(files.map(route));
const publish = process.argv.includes('--publish') || process.env.CONTEXT === 'production';
const sitemap = read('astro-site/dist/sitemap-0.xml');
const listed = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]));
const arabicUrls = new Set();
const catalogs = readdirSync('translations').filter(f => f.endsWith('.json')).sort();
// The memory tricks stood behind a brain emoji when they were translated. The page sets them without
// it (RuleContent.astro), so every such sentence is found under its plain words as well.
const plainTrick = s => s.replace(/^🧠\s*/u, '');
const load = f => {
  const catalog = JSON.parse(read('translations/' + f));
  for (const [key, value] of Object.entries(catalog)) if (/^🧠/u.test(key)) catalog[plainTrick(key)] ??= plainTrick(value);
  return catalog;
};
const manual = Object.assign(Object.create(null), ...catalogs.filter(f => !['choice-labels.json','graded.json','feedback.json'].includes(f) && !f.startsWith('reviewed-') && !f.startsWith('a11-') && !f.startsWith('level-')).map(load));
// Localize date fragments without duplicating the launch date in a dictionary.
const enDates = launchDates(), arDates = launchDates(true);
manual[enDates.until] = arDates.until;
for (const level of SELLABLE_LEVELS) manual['Save ' + saving(level) + '%'] = 'وفّر ' + saving(level) + '%';
manual['from ' + enDates.from] = 'ابتداءً من ' + arDates.from;
manual['From ' + enDates.from + ' ·'] = 'ابتداءً من ' + arDates.from + ' ·';
const tableTerms = load('snapshot/tables.json');
// Whole sentences for paragraphs that RichText.astro prints with bold words inside, and
// the English notes that stand in elements marked as German (arabic-leftovers.mjs says why).
const byFold = catalog => new Map(Object.entries(catalog).map(([key, value]) => [fold(key), value]));
const sentences = byFold(load('snapshot/sentences.json'));
const germanMarked = byFold(load('snapshot/german-marked.json'));
const textOf = n => n.value ?? (n.childNodes || []).map(textOf).join('');
// A column headed "English" is Arabic on these pages. It keeps its name only where it shows
// the English articles themselves ("a / an", "the (one word)") beside the German ones.
function showsEnglishArticles(th) {
  const headings = th.parentNode.childNodes.filter(c => c.tagName === 'th');
  let table = th.parentNode;
  while (table && table.tagName !== 'table') table = table.parentNode;
  const rows = [];
  (function collect(n) { if (n?.tagName === 'tr') rows.push(n); else (n?.childNodes || []).forEach(collect); })(table);
  return rows.some(tr => /^(the|a ?\/ ?an)( \(|$)/.test(normalize(textOf(tr.childNodes.filter(c => c.tagName === 'td')[headings.indexOf(th)] || {}))));
}
const choices = load('choice-labels.json');
const course = load('courses.json');
const prices = {};
const builtAt = Date.now();
const scoped = {};
for (const [name, topics] of Object.entries({
  nouns: ['nouns-gender','alphabet-pronunciation'], articles: ['definite-articles','indefinite-articles'],
  verbs: ['verb-haben','verb-sein'], time: ['time-and-dates','yes-no-questions'],
  pronouns: ['personal-pronouns','possessive-articles'], present: ['present-tense-regular','separable-verbs-intro']
})) {
  const terms = load('a11-'+name+'.json');
  for (const topic of topics) scoped['/grammar/a1.1/'+topic+'/'] = terms;
}
const guideTerms = {
  'Bei':'في', 'Im':'في', 'an.':'.', 'Auch der':'كما يمكن لمن يقدّم', 'eigene Vorschläge':'اقتراحات خاصة',
};
const guideExamples = {
  '/leitfaden/goethe-b1-writing-examples/': {dir:'dir','Hast du':'Hast du',und:'und',Schreiben:'Schreiben'},
  '/leitfaden/goethe-b1-speaking-presentation/': {Sprechen:'Sprechen'},
  '/leitfaden/telc-b1-brief-beschwerde/': {nicht:'غير'},
  '/leitfaden/goethe-a2/': {erreichen:'إجمالًا'}
};
const levels = Object.fromEntries(catalogs.filter(f => f.startsWith('level-')).map(f => [f.slice(6,-5),load(f)]));
function disclose(n) {
  const details = parseFragment('<details class="dm-translation"><summary>عرض الترجمة</summary></details>').childNodes[0];
  details.parentNode = n.parentNode;
  n.parentNode = details;
  details.childNodes.push(n);
  return details;
}
const secondaryCatalog = Object.assign(Object.create(null), ...catalogs.filter(f => f.startsWith('reviewed-')).map(load));
const stats = [];
const normalize = s => s.trim().replace(/\s+/g, ' ');
const attr = (n, k) => n.attrs?.find(a => a.name === k)?.value;
function set(n, k, v) {
  n.attrs = n.attrs.filter(a => a.name !== k);
  n.attrs.push({ name:k, value:v });
}
const origin = 'https://deutsch-meister.de';
function page(file) {
  const path = route(file);
  const doc = parse(read('astro-site/dist/' + file));
  const row = { path, manual:0, reviewed:0, remaining:[], german:0 };
  const lang = attr(doc.childNodes.find(n => n.tagName === 'html'), 'lang');
  const useReviewed = /^\/(grammar|leitfaden|pruefung|vergleich)\//.test(path);
  function translate(s, german=false) {
    const k = normalize(s);
    if (!k) return s;
    const local = path.startsWith('/leitfaden/') ? {...guideTerms,...guideExamples[path]} : scoped[path] || levels[path.split('/')[2]];
    const special = local && Object.hasOwn(local,k) && local[k];
    const grammar = path.startsWith('/grammar/');
    const term = german ? (k === '(blank)' ? manual[k] : grammar ? germanMarked.get(fold(k)) : path.startsWith('/courses/') && Object.hasOwn(course,k) && course[k])
      : grammar && sentences.get(fold(k)) || special || manual[k];
    const reviewed = !german && useReviewed && !scoped[path] && secondaryCatalog[k];
    if (term || reviewed) {
      row[term ? 'manual':'reviewed']++;
      return s.replace(/\S[\s\S]*\S|\S/u, () => term || reviewed);
    }
    if (german) row.german++;
    else if (/[a-zA-Z]{3}/.test(k)) row.remaining.push(k);
    return s;
  }
  // The catalogue alone, without counting: structured data asks for strings the
  // page may not show as one text node, and a miss there is not a missing translation.
  function lookup(s) {
    const k = normalize(s);
    if (!k) return null;
    const local = path.startsWith('/leitfaden/') ? {...guideTerms,...guideExamples[path]} : scoped[path] || levels[path.split('/')[2]];
    const special = local && Object.hasOwn(local,k) && local[k];
    return special || manual[k] || (useReviewed && !scoped[path] && secondaryCatalog[k]) || null;
  }
  function walk(n, german=false) {
    const tag = n.tagName;
    if (n.nodeName === '#text') {
      const cell = n.parentNode;
      const text = normalize(n.value);
      if (path.startsWith('/grammar/') && ['td','th'].includes(cell.tagName) && !german) {
        // The cells below it are Arabic on this page, no longer English.
        if (cell.tagName === 'th' && /^Englis(h|ch)$/.test(text) && !showsEnglishArticles(cell)) { n.value = 'العربية'; row.manual++; return; }
        // "you" is one word in English; the row says whether one person or several are meant.
        if (text === 'you/you/to you' && textOf(cell.parentNode).trim().startsWith('ihr')) { n.value = 'أنتم، إيّاكم، لكم'; row.manual++; return; }
        const gloss = (attr(cell,'class') || '').includes('italic');
        const terms = gloss ? tableTerms.meaning : tableTerms.label;
        if (Object.hasOwn(terms,text)) { n.value = terms[text]; row.manual++; return; }
        if (!gloss && /^(von|man|am|und|oder|in)$/.test(text) && !(scoped[path] && Object.hasOwn(scoped[path],text))) return;
        if (!gloss && /^(maskulin|feminin): /.test(text)) {
          n.value = text.replace(/^(maskulin|feminin)/, word => terms[word]);
          return;
        }
      }
      const before = n.value;
      n.value = translate(before,german);
      if (n.value !== before && !german) {
        // German opens with a comma or a dash where Arabic opens with a word, and the other
        // way round: the space beside a link or bold word follows the Arabic sentence.
        const at = cell.childNodes.indexOf(n);
        const left = cell.childNodes[at-1], right = cell.childNodes[at+1];
        const inline = x => ['a','strong','em','b'].includes(x?.tagName);
        if (inline(left)) {
          if (/^\s+[،؛؟.]/.test(n.value)) n.value = n.value.trimStart();
          else if (/^[ء-ي]/.test(n.value)) n.value = ' ' + n.value;
        }
        if (inline(right) && /[،؛؟.:]$/.test(n.value)) n.value += ' ';
      }
      return;
    }
    if (['style','script','svg','code','template','textarea'].includes(tag)) return;
    // The translated fallback differs from the server's English React tree.
    // Mount the original player on visibility, keeping its props and access checks.
    if (tag === 'astro-island' && attr(n,'component-url')?.includes('/ExercisePlayer.')) {
      const renderer = attr(n,'renderer-url');
      const adapter = renderer.replace(/\.js$/, '-ar.js');
      save('dist'+adapter, `import render from ${JSON.stringify(renderer)};
export default el => (component, props, slots, options) =>
  render(el)(component, props, slots, {...options, client:'only'});
`);
      set(n,'renderer-url',adapter);
    }
    if ((attr(n,'translate') === 'no' || (tag === 'li' && attr(n.parentNode?.parentNode,'data-static-exercise') !== undefined)) && n.childNodes?.length === 1 && n.childNodes[0].value) {
      const choice = n.childNodes[0].value;
      if (Object.hasOwn(choices,choice)) {
        n.childNodes[0].value = choices[choice];
        set(n,'lang','ar'); set(n,'dir','rtl');
      }
      return;
    }
    if (tag === 'a' && attr(n,'data-guide-nav') !== undefined) {
      const guide = guideNav('ar');
      set(n, 'lang', 'ar'); set(n, 'dir', 'rtl'); set(n, 'href', guide.href);
      set(n, 'aria-label', guide.name); set(n, 'title', guide.name);
      n.childNodes.find(node => node.tagName === 'span').childNodes[0].value = guide.label;
      return;
    }
    if (tag === 'html') { set(n,'lang','ar'); set(n,'dir','rtl'); }
    // The site's own words, in German on a German page: translated like the rest, not taught.
    else if (attr(n,'data-ui-text') !== undefined) { set(n,'lang','ar'); set(n,'dir','rtl'); }
    else if (attr(n,'lang') === 'de' || (tag === 'div' && n.parentNode?.tagName === 'figure' && path.startsWith('/leitfaden/'))) {
      german = true;
      set(n,'lang','de'); set(n,'dir','ltr');
    } else if (attr(n,'lang') === 'en') { set(n,'lang','ar'); set(n,'dir','rtl'); }
    if (tag === 'a' && attr(n,'hreflang') === 'ar') {
      set(n,'href',path); set(n,'lang',lang); set(n,'hreflang',lang); set(n,'dir','ltr');
      n.childNodes[0].value = lang === 'de' ? 'Deutsch' : 'English';
      return;
    }
    if (tag === 'a' && attr(n,'href')) set(n,'href',arabicHref(attr(n,'href'),routes));
    if (tag === 'option' && attr(n,'value') === undefined) set(n,'value', normalize(n.childNodes[0]?.value || ''));
    if (tag === 'link' && attr(n,'rel') === 'canonical') set(n,'href',origin + '/ar' + path);
    if (tag === 'meta') {
      const key = attr(n,'property') || attr(n,'name');
      if (key === 'og:url') set(n,'content',origin + '/ar' + path);
      if (key === 'og:locale') set(n,'content','ar_AR');
      if (/^(?:(?:og|twitter):)?(?:title|description|image:alt)$/.test(key)) set(n,'content',translate(attr(n,'content') || ''));
    }
    // A drawn arrow after a link or between two boxes points the way the page reads: left.
    // "Back" is drawn as ← and turns too. The page's script would turn it again, so it is told not to.
    const drawn = attr(n,'aria-hidden') === 'true' && n.childNodes?.length === 1 && n.childNodes[0].value?.trim();
    if (drawn === '→') n.childNodes[0].value = '←';
    if (drawn === '←') { n.childNodes[0].value = '→'; set(n,'translate','no'); }
    for (const a of n.attrs || []) {
      if (['aria-label','alt','placeholder','title'].includes(a.name)) a.value = translate(a.value);
      if (a.name === 'data-price-language') a.value = 'ar';
      if (a.name === 'data-track-surface' && a.value === 'hero' && path === '/') a.value = 'ar-hero';
    }
    const level = attr(n,'data-course-price-display');
    if (level && attr(n,'data-pricing-card') === undefined) {
      const ar = coursePriceLine(level,builtAt,'ar');
      // Every amount after the first is one left-to-right unit too, so its euro sign stays put.
      const full = course[coursePriceLine(level,builtAt,'en')]?.replace(/(?<!^|\u2066)€[\d.,]*\d/g, m => '\u2066'+m+'\u2069');
      if (full) prices[ar] = full;
      const fallback = n.childNodes.find(c => attr(c,'data-price-fallback') !== undefined);
      const tpl = n.childNodes.find(c => c.tagName === 'template');
      if (fallback) fallback.childNodes = parseFragment(coursePriceFallback(level,'ar')).childNodes;
      if (tpl) tpl.content = parseFragment(full || ar);
      return;
    }
    if (n.childNodes) n.childNodes = n.childNodes.filter(child => attr(child,'aria-label') !== 'Language information');
    // One sentence, one translation: a bold word inside it must not cut it into pieces.
    if (path.startsWith('/grammar/') && n.childNodes?.some(c => c.tagName === 'strong') &&
        n.childNodes.every(c => c.nodeName === '#text' || (c.tagName === 'strong' && attr(c,'class') === 'font-semibold'))) {
      const whole = (german ? germanMarked : sentences).get(fold(textOf(n)));
      if (whole) {
        row.manual++;
        n.childNodes = [{ nodeName:'#text', value:whole, parentNode:n }];
        if (german) { set(n,'lang','ar'); set(n,'dir','rtl'); }
        return;
      }
    }
    for (const child of n.childNodes || []) walk(child,german);
    if (n.childNodes && tag !== 'astro-island') {
      const elements = n.childNodes.filter(c => c.tagName);
      const example = elements.find(c => c.tagName === 'p' && attr(c,'lang') === 'de');
      const gloss = elements[elements.indexOf(example)+1];
      if (example && gloss?.tagName === 'p' && attr(gloss,'lang') !== 'de' &&
          (attr(n,'data-fs-item') !== undefined || /italic|c4-small/.test(attr(gloss,'class') || ''))) {
        n.childNodes[n.childNodes.indexOf(gloss)] = disclose(gloss);
      }
      if (attr(n,'data-static-exercise') !== undefined && elements[1]?.tagName === 'p') {
        // The live graded player discloses the gloss only after submission.
        n.childNodes = n.childNodes.filter(c => c !== elements[1]);
      }
      if (german && n.childNodes.some(c => c.value && /[ء-ي]/.test(c.value))) {
        set(n,'lang','ar'); set(n,'dir','rtl');
      }
    }
    if (attr(n,'data-search-text')) {
      const collect = c => c.value ?? c.childNodes?.map(collect).join(' ') ?? '';
      set(n,'data-search-text', attr(n,'data-search-text') + ' ' + normalize(collect(n)).replace(/[\u064B-\u065F]/g,''));
    }
  }
  walk(doc);
  if (path === '/') addLessonEntry(doc);
  // German words, endings and brackets inside the Arabic sentences keep their own direction.
  row.isolated = isolateGerman(doc).count;
  const original = read('astro-site/dist/' + file);
  const indexable = publish && listed.has(origin+path) && !/<meta name="robots"[^>]*noindex/i.test(original);
  const counterpart = origin + '/ar' + path;
  if (indexable) arabicUrls.add(counterpart);
  const alternates = indexable && path !== '/' ? `<link rel="alternate" hreflang="${lang}" href="${origin+path}"><link rel="alternate" hreflang="ar" href="${counterpart}"><link rel="alternate" hreflang="x-default" href="${origin+path}">` : '';
  const robots = indexable ? '' : '<meta name="robots" content="noindex,follow">';
  let html = serialize(doc).replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g,'');
  // Structured data in Arabic, from the same catalogue as the page (arabic-jsonld.mjs says why).
  const plain = s => (s || '').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
  // A block the guard would reject is left out, never published: this script runs in
  // the deploy itself, where a thrown error would take the whole website down with it.
  const sound = block => itemsOf(block).every(item => !itemProblems(item).length && !arabicItemProblems(item, p => routes.has(p)).length);
  const converted = arabicJsonLd(readJsonLd(original), {
    origin, routes, lookup,
    title: plain(html.match(/<title>([^<]*)<\/title>/)?.[1]),
    description: plain(html.match(/<meta name="description" content="([^"]*)"/)?.[1]),
  });
  row.jsonLdDropped = converted.filter(block => !sound(block)).length;
  const jsonLd = converted.filter(sound).map(block => '<script type="application/ld+json">' + scriptJson(block) + '</script>').join('');
  row.jsonLd = jsonLd ? 1 : 0;
  html = html.replace(/<meta name="robots"[^>]*>/g,'').replace('</head>', robots + alternates + jsonLd + '<link rel="stylesheet" href="/arabic.css"><script defer src="/arabic-static.js"></script><script defer src="/arabic.js"></script></head>');
  if (path.startsWith('/grammar/')) html = html.replace('src="/arabic-static.js"', 'src="/arabic-grammar.js"');
  save('dist/ar/' + file, html);
  save('dist/' + file,original.replace('</head>',alternates+'</head>').replace('href="/ar/" lang="ar" hreflang="ar"', 'href="/ar'+path+'" lang="ar" hreflang="ar"'));
  stats.push(row);
}
if (!read('dist/app.html').includes('<html')) throw Error('Merge the SPA first');
files.forEach(page);
if (publish) {
  const extra = [...arabicUrls].filter(url=>!listed.has(url)).map(url=>`<url><loc>${url}</loc></url>`).join('');
  save('dist/sitemap-0.xml',sitemap.replace('</urlset>',extra+'</urlset>'));
  console.log('Indexable Arabic pages',arabicUrls.size);
}
// Astro lists the Arabic home even on previews, where all Arabic pages are noindex.
if (!publish) {
  const preview = sitemap.replace(/<url><loc>https:\/\/deutsch-meister\.de\/ar\/[^<]*<\/loc>[^]*?<\/url>/g, '');
  save('dist/sitemap-0.xml', preview);
}
// Last writer of the sitemap: date every URL whose page states a dateModified.
const dated = stampSitemap('dist');
console.log('Sitemap lastmod:', dated.stamped, 'of', dated.total, 'URLs carry their page\'s own dateModified');
const client = Object.assign(Object.create(null), ...catalogs.filter(f => /^reviewed-(curriculum|exercises)/.test(f)).map(load), manual, load('feedback.json'));
const common = Object.assign(Object.create(null), ...['home','courses','legal','start'].map(n => load(n+'.json')));
const grammar = Object.assign(Object.create(null), common, load('grammar-ui.json'), load('grammar.json'), load('grammar-application.json'), load('reviewed-exercises.json'), load('feedback.json'), load('published.json'), load('graded.json'));
function writeClient(name, dict, glossaries = {}) {
  // Questions of the live exercises whose text is English although the player marks it German.
  const german = name === 'grammar' ? { german:load('snapshot/german-marked.json') } : {};
  save('dist/arabic-'+name+'.js','window.dmArabic=' + JSON.stringify({ routes:[...routes], choices:name==='grammar' ? load('choice-labels.json') : {}, manual:{...dict,...prices}, scoped:glossaries, ...german }) + ';');
}
writeClient('data',client);
writeClient('static',common);
writeClient('grammar',grammar,scoped);
for (const file of ['arabic.css','arabic.js']) copyFileSync('astro-site/'+file,'dist/'+file);
for (const f of readdirSync('dist',{recursive:true}).filter(f => f.endsWith('.html') && !f.startsWith('ar/') && !files.includes(f))) {
  const html = read('dist/'+f);
  if (!html.includes('/arabic-entry.js')) save('dist/'+f,html.replace('</head>','<script src="/arabic-entry.js"></script></head>'));
}
copyFileSync('astro-site/arabic-entry.js','dist/arabic-entry.js');
save('.cache/arabic-review.json',JSON.stringify(stats,null,2));
console.log('Arabic review pages:',stats.length,'| See .cache/arabic-review.json for unmatched strings');
console.log('German phrases set apart from the Arabic direction:', stats.reduce((n,row) => n + row.isolated, 0), 'on', stats.filter(row => row.isolated).length, 'pages');
const droppedBlocks = stats.reduce((n,row) => n + (row.jsonLdDropped || 0), 0);
console.log('Arabic structured data:', stats.filter(row => row.jsonLd).length, 'of', stats.length, 'pages carry it;', droppedBlocks, 'block(s) left out by the guard');
