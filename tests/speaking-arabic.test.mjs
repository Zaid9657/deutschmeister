// The app's Arabic is a list of whole sentences (translations/*.json, put into the page by
// astro-site/arabic.js). A sentence that is reworded on a page loses its Arabic without any
// error, so the speaking screens are read here and every sentence is looked up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from '@babel/parser';
import { startFailure } from '../src/lib/speakingRequest.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const SCREENS = ['src/pages/SpeakingPage.jsx', 'src/components/speaking/SpeakingSession.jsx', 'src/components/speaking/MicrophoneCheck.jsx', 'src/components/LevelTest/LevelTestSpeaking.jsx'];
const one = (text) => text.trim().replace(/\s+/g, ' ');
const NAMES = /^(Chrome|Edge|Safari)$/; // written the same in every language

/** The catalogs the app loads (build-arabic.mjs: `client`). */
const arabic = Object.assign(Object.create(null), ...readdirSync(new URL('../translations/', import.meta.url))
  .filter((f) => f.endsWith('.json') && !/^(choice-labels|graded)\.json$|^(reviewed-(?!curriculum|exercises)|a11-|level-)/.test(f)).map((f) => JSON.parse(read(`translations/${f}`))));
const patterns = Object.keys(arabic).filter((k) => /\{\w+\}/.test(k)).map((k) => new RegExp(`^${k.split(/\{\w+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.{1,120}?')}$`));
const known = (text) => Object.hasOwn(arabic, text) || patterns.some((p) => p.test(text));

/** Every sentence a screen can show: its text and its strings, without what is marked as German. `…` = something filled in. */
function sentences(source) {
  const found = new Set();
  const visit = (node, german) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach((n) => visit(n, german)); return; }
    if (node.type === 'ImportDeclaration' || (node.type === 'CallExpression' && /^(console|track)$/.test(node.callee.object?.name || node.callee.name || ''))) return;
    if (node.type === 'JSXAttribute' && /^(className|style|d|to|state|href)$/.test(node.name.name)) return;
    const here = german || (node.type === 'JSXElement' && node.openingElement.attributes.some((a) => a.name?.name === 'lang' && a.value?.value === 'de'));
    if (!here) {
      if (node.type === 'JSXText' && /[a-z]{2}/i.test(node.value) && !NAMES.test(one(node.value))) found.add(one(node.value));
      const text = node.type === 'StringLiteral' ? node.value : node.type === 'TemplateLiteral' ? node.quasis.map((q) => q.value.cooked).join('…') : '';
      if (/^[A-Z0-9“].* .*[a-z]/.test(one(text)) && !/\b(px|py|text|bg|flex|w|h|items)-/.test(text)) found.add(one(text));
    }
    for (const [key, value] of Object.entries(node)) if (!['loc', 'type'].includes(key)) visit(value, here);
  };
  visit(parse(source, { sourceType: 'module', plugins: ['jsx'] }).program, false);
  return [...found];
}

test('every sentence of the speaking screens has an Arabic one', () => {
  const missing = [];
  for (const file of SCREENS) {
    const all = sentences(read(file));
    assert.ok(all.length > 15, `${file}: the sentences are found`);
    missing.push(...all.filter((text) => !known(text)).map((text) => `${file}: ${text}`));
  }
  const reasons = [[401], [502, { stage: 'tts', refunded: true }], [502, { stage: 'tts', refunded: false }], [502, { stage: 'llm' }], [409], [500]].map(([status, data]) => startFailure(status, data));
  missing.push(...reasons.filter((text) => !known(text)));
  // Filled in by the page, so not one sentence in the source: each value the page can fill in.
  const filled = [5, 10, 15].flatMap((m) => [`${m} min · not available right now`, `${m} min — €${m / 5}`])
    .concat(['AI teacher', 'Frau Schmidt'].map((who) => `${who} is speaking — tap to reply`))
    .concat([' You can take it again from 23 December 2026 at 10:00.', ' You can take it again later.'].map((when) => `You have already taken the speaking test recently. It is free, so it can be taken a limited number of times.${when} Skip this part to see your results now.`));
  assert.deepEqual(filled.filter((text) => !known(text)), []);
  assert.deepEqual(missing.filter((line) => !/: (…( min · not available right now| min — …| is speaking — tap to reply)|You can take it again from ….|You have already taken the speaking test recently\..*…Skip.*|You have already taken the speaking test recently\..*… Skip.*)$/.test(line)), []);
});

test('German stays German on the Arabic page: what is said, the helper words and the scene', () => {
  const session = read(SCREENS[1]);
  assert.match(session, /<span lang="de">\{msg\.content\}<\/span>/);
  assert.match(session, /<span lang=\{!isPlacement && mission\?\.title_de \? 'de' : undefined\}[^>]*>\{title\}<\/span>/, 'the German title above the conversation');
  const page = read(SCREENS[0]);
  for (const source of [session, page]) {
    const chips = [...source.matchAll(/<Chip key=\{i\}([^>]*)>\{w\}<\/Chip>/g)];
    assert.equal(chips.length, [...source.matchAll(/hint_?words\.map\(/gi)].length, 'every list of helper words is found');
    for (const [chip, props] of chips) assert.match(props, / lang="de"/, chip);
  }
  assert.match(page, /<p lang="de"[^>]*>\{activeMission\.scenario_de\}<\/p>/);
  assert.match(read('astro-site/arabic.js'), /const skip = '[^']*\[lang=de\]/, 'and the Arabic layer leaves it alone');
});

test('the Arabic page names the exam missions in Arabic and the next test date without English', () => {
  // The missions' English titles come from the database; these four are on record here.
  const titles = [...read('migrations/2026-09-05-sd1-sprechen-missions.sql').matchAll(/^\s+'(Speaking Part \d: [^']+)',$/gm)].map((m) => m[1]);
  assert.equal(titles.length, 4);
  assert.deepEqual(titles.filter((title) => !known(title)), []);
  const source = read(SCREENS[3]);
  const message = new Function('window', `${source.slice(source.indexOf('function placementLimitMessage'), source.indexOf('const LevelTestSpeaking'))}; return placementLimitMessage;`);
  const at = { retry_after: '2027-01-08T13:05:00Z' };
  assert.match(message({ dmReviewLanguage: 'ar' })(at), / from 08\/01\/2027, \d\d:05\. Skip/, 'in figures: a sentence with Arabic letters in it is not translated any more');
  assert.match(message({})(at), / from 8 January 2027 at \d\d:05\. Skip/);
});
