// Run after build:arabic. Compare the actual rendered originals with their counterparts.
import { parse } from 'parse5';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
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
