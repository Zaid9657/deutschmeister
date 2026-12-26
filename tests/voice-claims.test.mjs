// What the site may say about its own recordings (corrected 2026-12-23).
//
// 18 public pages said that native speakers speak the listening exercises, the
// podcasts and the level test, and one promised them "im normalen Tempo".
// Nothing on record shows a human speaker, and every listening exercise stores a
// computer-voice speed of -20 %. On the comparison pages that sentence stood
// beside three competitors (UWG §5, §6). A line may not say "native speaker" or
// "authentic" about something one listens to here. What a competitor offers, and
// advice about real native speakers, stay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const walk = (path) => (statSync(join(ROOT, path)).isDirectory() ? readdirSync(join(ROOT, path)).flatMap((name) => walk(join(path, name))) : [path]);

const CLAIM = /native[- ]speaker(?!s? would)|(?<!Nicht-)Muttersprachler|authenti(?:c\b|sch)|متحد[ّ]?ثين أصليين|كلغة أم/i;
const HEARD = /audio|dialog|conversation|podcast|episode|recording|listening|Hörübung|Durchsage|Monolog|Aufnahme|Folge\b|حوار|محادث|استماع|تسجيل|حلقة/i;
const COMPETITOR = /^\s*them:|\bthem: |Lingoda|Babbel|Duolingo/;
const COMMENT = /^\s*(?:\/\/|\/?\*|\{\/\*)/;
const claims = (text) => text.split('\n').filter((line) => CLAIM.test(line) && HEARD.test(line) && !COMMENT.test(line) && !COMPETITOR.test(line));

test('the rule finds the sentences that were live, and leaves the true ones alone', () => {
  for (const wrong of [
    'Native speaker audio • Levels A1 to B2',
    "{ value: '48', label: 'Hörübungen mit Muttersprachler-Dialogen' },",
    'Kurze Dialoge und Durchsagen von Muttersprachlern im normalen Tempo',
    'Verbessern Sie Ihr Hörverständnis mit authentischen Dialogen und Übungen.',
    '"x": "48 تمرين استماع بحوارات بين متحدثين أصليين"',
  ]) assert.equal(claims(wrong).length, 1, wrong);
  for (const fine of [
    'an AI conversation partner that tells you what a native speaker would have said instead',
    "us: '✓ Dialoge auf Englisch erklärt — ideal für Nicht-Muttersprachler'",
    'Lingoda bietet Live-Konversation mit Muttersprachlern',
    'Listen to native speakers and notice which particles they use.',
  ]) assert.equal(claims(fine).length, 0, fine);
});

test('no page, search text, feed or translation says native speakers or authentic about our recordings', () => {
  const files = [
    ...['src', 'astro-site/src', 'translations', 'netlify/functions'].flatMap(walk).filter((f) => /\.(?:jsx?|mjs|astro|json|html)$/.test(f)),
    'scripts/build-llms.mjs', 'scripts/prerender-spa-routes.mjs', 'public/llms.txt', 'public/llms-full.txt', 'index.html',
  ];
  assert.ok(files.length > 300, `${files.length} files read`);
  assert.deepEqual(files.flatMap((f) => claims(read(f)).map((line) => `${f}: ${line.trim().slice(0, 160)}`)), []);
});

test('no page promises a normal speaking pace for the exercises, which are stored slowed down', () => {
  const pages = walk('astro-site/src/data').concat('src/data/seoRoutes.js', 'src/data/competitorComparisons.js');
  for (const file of pages) assert.doesNotMatch(read(file), /(?:im|an das) normale[nm]? Tempo/i, file);
});

// A reworded sentence loses its Arabic without any error (translations/*.json hold whole sentences).
test('every sentence of the podcast page and of the silent-exercise notice has an Arabic one', () => {
  const arabic = Object.assign({}, ...readdirSync(join(ROOT, 'translations'))
    .filter((f) => f.endsWith('.json') && !/^(?:choice-labels|graded|reviewed-|a11-|level-)/.test(f)).map((f) => JSON.parse(read(`translations/${f}`))));
  const one = (text) => text.trim().replace(/\s+/g, ' ');
  // What a learner reads where the source has a placeholder: a level by its name, a number by the catalogue's own sign for it.
  const filled = { 'PODCAST_LEVELS[0]': 'A1.1', 'PODCAST_LEVELS.at(-1)': 'B1.1', totalCount: '{n}', 'podcasts.length': '{n}', level: '{level}' };
  const sentences = (file) => {
    const found = new Set(); const source = read(file);
    const visit = (node, shown) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach((n) => visit(n, shown)); return; }
      if (node.type === 'JSXAttribute' && node.name.name !== 'aria-label') return; // structured data, classes, links
      if (node.type === 'JSXText') found.add(one(node.value));
      if (shown && node.type === 'StringLiteral') found.add(one(node.value));
      if (shown && node.type === 'TemplateLiteral') found.add(one(node.quasis.map((q, i) => q.value.cooked + (i < node.expressions.length ? filled[source.slice(node.expressions[i].start, node.expressions[i].end)] ?? '…' : '')).join('')));
      for (const [key, value] of Object.entries(node)) if (!['loc', 'type'].includes(key)) visit(value, shown || node.type === 'JSXExpressionContainer');
    };
    visit(parse(source, { sourceType: 'module', plugins: ['jsx'] }).program, false);
    return [...found].filter((text) => /^(?:[A-Z]|\{n\}).* .*[a-z]/.test(text) && !text.includes('…') && !/\b(?:px|py|text|bg|flex|w|h|items|animate)-/.test(text));
  };
  const all = ['src/pages/PodcastsPage.jsx', 'src/components/level/PodcastsTab.jsx', 'src/pages/Listening/ExercisePlayer.jsx', 'src/pages/Listening/ListeningHome.jsx'].flatMap((file) => sentences(file).map((text) => [file, text]));
  for (const shown of ['Conversations on everyday topics • A1.1 to B1.1', '{n} episodes', 'View all {level} podcasts']) assert.ok(all.some(([, text]) => text === shown), `read as shown: ${shown}`);
  assert.ok(all.length > 25, `${all.length} sentences`);
  assert.deepEqual(all.filter(([, text]) => !Object.hasOwn(arabic, text)).map(([file, text]) => `${file}: ${text}`), []);
});

test('every list of listening exercises leaves out those without a recording', () => {
  const lists = walk('src').filter((f) => /\.jsx?$/.test(f)).filter((f) => /\.from\('listening_exercises'\)/.test(read(f)));
  assert.deepEqual(lists.sort(), ['src/components/LevelTest/LevelTestListening.jsx', 'src/components/lesson/RecapStage.jsx', 'src/contexts/ProgressContext.jsx', 'src/hooks/useListening.js']);
  for (const file of lists) {
    const src = read(file);
    const selects = [...src.matchAll(/\.from\('listening_exercises'\)\s*\.select\('([^']+)'\)([\s\S]*?)(?:;|\),\n)/g)];
    const many = selects.filter(([, , rest]) => !rest.includes('.single()'));
    assert.ok(many.length > 0, file);
    for (const [, columns] of many) assert.match(columns, /\*|status/, `${file} does not read the status`);
    assert.equal((src.match(/\.filter\(hasRecording\)/g) || []).length, many.length, `${file}: one filter for each list`);
  }
  const player = read('src/pages/Listening/ExercisePlayer.jsx');
  assert.match(player, /const silent = exercise && !hasRecording\(exercise\);\n\s*if \(error \|\| !exercise \|\| silent\) \{/, 'an old link to a silent exercise says so');
});
