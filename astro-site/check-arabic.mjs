// Run after build:arabic. Compare the actual rendered originals with their counterparts.
import { parse } from 'parse5';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { englishNote, englishWords, leftoverEnglish } from './arabic-leftovers.mjs';
import { directionProblems } from './arabic-direction.mjs';
const pages = readdirSync('astro-site/dist',{recursive:true}).filter(f => f.endsWith('.html') && !f.startsWith('ar/'));
const inspect = file => {
  const doc = parse(readFileSync(file,'utf8'));
  const nodes = [];
  const walk = n => {
    if (n.tagName) nodes.push({tag:n.tagName,...Object.fromEntries(n.attrs.map(a=>[a.name,a.value]))});
    for (const c of n.childNodes || []) walk(c);
  };
  walk(doc);
  return nodes;
};
const publish = process.argv.includes('--publish') || process.env.CONTEXT === 'production';
const sitemap = readFileSync('dist/sitemap-0.xml','utf8');
const originals = readFileSync('astro-site/dist/sitemap-0.xml','utf8');
let links = 0;
let disclosures = 0;
for (const file of pages) {
  const en = inspect('astro-site/dist/'+file);
  const ar = inspect('dist/ar/'+file);
  const html = ar.find(n=>n.tag === 'html');
  assert.equal(html.lang,'ar',file);
  assert.equal(html.dir,'rtl',file);
  const path = '/' + file.replace(/index\.html$/,'');
  const site = 'https://deutsch-meister.de';
  const url = site+'/ar'+path;
  const listed = publish && originals.includes('<loc>'+site+path+'</loc>') && !en.some(n=>n.name==='robots'&&n.content.includes('noindex'));
  assert.equal(ar.some(n=>n.name==='robots' && n.content.includes('noindex')), !listed,file);
  if (publish) assert.equal(sitemap.includes('<loc>'+url+'</loc>'), listed, file);
  if (listed) {
    assert.ok(ar.some(n=>n.rel==='canonical'&&n.href===url),file);
    for (const tree of [ar, inspect('dist/'+file)]) {
      assert.ok(tree.some(n=>n.rel==='alternate'&&n.hreflang==='ar'&&n.href===url),file);
      assert.ok(tree.some(n=>n.rel==='alternate'&&n.href===site+path),file);
    }
  }
  for (const tag of ['h1','h2','h3','section','img','form','input','astro-island']) {
    assert.equal(ar.filter(n=>n.tag===tag).length,en.filter(n=>n.tag===tag).length,file+' '+tag);
  }
  for (const key of ['data-grade','data-course-price-display','data-static-exercise','action','src','props']) {
    const values = list => list.map(n=>n[key]).filter(v=>v!==undefined);
    assert.deepEqual(values(ar).filter(v=>v!=='/arabic-static.js' && v!=='/arabic-grammar.js' && v!=='/arabic.js'),values(en),file+' '+key);
  }
  for (const n of ar) {
    if (n.tag === 'details' && n.class === 'dm-translation') {
      assert.equal(n.open,undefined,file);
      disclosures++;
    }
    if (n.tag !== 'a' || !n.href?.startsWith('/ar/')) continue;
    const path = new URL(n.href,'https://deutsch-meister.de').pathname;
    assert.ok(existsSync('dist'+path+(path.endsWith('/') ? 'index.html':'')),file+' '+path);
    links++;
  }
}
assert.ok(disclosures > 0 && links > 0);
console.log({pages:pages.length,links,disclosures});

// Check each delivered grammar prompt and explanation with its own scoped overrides.
const raw = readFileSync('dist/arabic-grammar.js','utf8');
const catalog = JSON.parse(raw.slice(raw.indexOf('=') + 1,-1));
const snapshot = process.env.GRAMMAR_CONTENT_CACHE || (existsSync('.cache/arabic-snapshot.json') ? '.cache/arabic-snapshot.json' : 'grammar-content-cache.json');
const { topics, exercises } = JSON.parse(readFileSync(snapshot,'utf8'));
const paths = new Map(topics.map(t => [t.id, '/grammar/'+t.sub_level.toLowerCase()+'/'+t.slug+'/']));
for (const exercise of exercises) {
  const path = paths.get(exercise.topic_id);
  if (!path) continue;
  for (const field of ['question_en','explanation_en']) {
    const key = exercise[field]?.trim().replace(/\s+/g, ' ');
    if (!key) continue;
    const translated = catalog.scoped[path]?.[key] || catalog.manual[key];
    assert.match(translated || '', /[ء-ي]/, path + ' ' + field + ' ' + key);
  }
}
console.log({grammarTopics:paths.size, exercises:exercises.length});

// No English is left behind: not inside an Arabic sentence, not as a whole line, and not in
// a line that calls itself German. The sentence is read as the visitor reads it, with its
// links and bold words, because that is where a half-translated one shows.
const WHOLE = new Set(['p','li','td','th','h1','h2','h3','h4','h5','summary','button','dt','dd','figcaption','blockquote','label','a','span','div']);
const ENGLISH_ON_PURPOSE = new Set(['yes']); // the example for the sound J, a1.1/alphabet-pronunciation
const at = (n,k) => n.attrs?.find(a => a.name === k)?.value;
const silent = n => ['script','style','template','svg','code'].includes(n.tagName);
const text = n => n.value ?? (silent(n) ? '' : (n.childNodes || []).map(text).join(''));
// A sentence that holds a German phrase is kept together by <bdi>: its words are still the line's own.
const ownWords = c => c.nodeName === '#text' ? c.value.trim() !== '' : c.tagName === 'bdi' && c.childNodes.some(ownWords);
const left = new Set();
let lines = 0;
for (const file of pages) {
  const read = (n, german) => {
    if (silent(n) || at(n,'hreflang')) return; // the language link names the other language
    if (at(n,'lang')) german = at(n,'lang') === 'de';
    if (WHOLE.has(n.tagName) && n.childNodes.some(ownWords)) {
      const line = text(n).replace(/\s+/g,' ').trim();
      const words = german ? englishNote(line) : /[ء-ي]/.test(line) ? leftoverEnglish(line) : englishWords(line);
      if (words.length && !ENGLISH_ON_PURPOSE.has(line)) left.add(file+' ['+words.join(', ')+'] '+line);
      lines++;
    }
    for (const c of n.childNodes || []) read(c, german);
  };
  read(parse(readFileSync('dist/ar/'+file,'utf8')), false);
}
assert.deepEqual([...left],[],'English left on an Arabic page');
console.log({linesRead:lines, englishLeft:left.size});

// Arrows follow the reading direction. The characters are turned in the page, the drawn
// ones by arabic.css, which names their shapes: a new shape has to be named there too.
const css = readFileSync('dist/arabic.css','utf8');
const wrongWay = new Set();
let arrows = 0, drawn = 0;
const drawnArrows = file => {
  const found = [];
  (function read(n) {
    if (n.nodeName === '#text' && /^[←→]$/.test(n.value.trim()) && at(n.parentNode,'aria-hidden') === 'true') found.push(n.value.trim());
    for (const c of n.childNodes || []) read(c);
  })(parse(readFileSync(file,'utf8')));
  return found;
};
for (const file of pages) (function read(n) {
  const d = n.tagName === 'path' ? at(n,'d') : '';
  if (/(^|[ lm])-?7[ -]7[ -]7[ -]7$/.test(d || '')) { arrows++; if (!css.includes('[d="'+d+'"]')) wrongWay.add(file+' '+d); }
  for (const c of n.childNodes || []) read(c);
})(parse(readFileSync('dist/ar/'+file,'utf8')));
// Every arrow character points the opposite way to its original: "next" left and "back" right.
for (const file of pages) {
  const before = drawnArrows('astro-site/dist/'+file), after = drawnArrows('dist/ar/'+file);
  drawn += after.length;
  if (before.map(a => a === '→' ? '←' : '→').join('') !== after.join('')) wrongWay.add(file+' '+before.join('')+' became '+after.join(''));
}
assert.deepEqual([...wrongWay],[],'Arrow pointing the wrong way on an Arabic page');
console.log({arrows, drawn});

// German inside Arabic keeps its own direction, on every page: every word, ending, bracket and
// question mark of it stands in an isolate (arabic-direction.mjs), and no line has one outside.
const scrambled = [];
let isolates = 0;
for (const file of pages) {
  const found = directionProblems(parse(readFileSync('dist/ar/'+file,'utf8')));
  isolates += found.isolates;
  for (const [fault,line] of found.problems) scrambled.push(file+' '+fault+': '+line);
}
assert.deepEqual(scrambled,[],'German inside Arabic that the browser would put in the wrong order');
assert.ok(isolates > pages.length, 'no page sets its German apart');
console.log({isolates});
