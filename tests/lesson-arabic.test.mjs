// The free lesson in Arabic (first-session finding 10, 26 December 2026). „otter.check.notYet" stood in English on the
// result of the final check, and practice questions, hints and part names stayed English inside Arabic sentences. A
// lesson string has its Arabic in the string table, or the page's own replacer turns it; nothing is left to chance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arabicTranslator } from './helpers/arabicUi.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { STRINGS } from '../src/lib/lesson/strings.js';
import * as strings from '../src/lib/lesson/strings.js';
import { FEEDBACK_AR } from '../src/lib/lesson/arabicHelp.js';
import { PART_AR } from '../src/lib/lesson/partNames.js';
import buildLesson from '../src/lib/lesson/buildLesson.js';
import { hintFor } from '../src/lib/lesson/guidedFeedback.js';
import { CURRICULA } from '../src/data/curricula/index.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const translate = arabicTranslator('/course/a1.1/l/1');
const arabic = (text) => /[؀-ۿ]/.test(text);
const inArabic = (fn) => { globalThis.window = { dmReviewLanguage: 'ar' }; try { return fn(); } finally { delete globalThis.window; } };
const c = CURRICULA['a1.1'];
const pool = JSON.parse(read('src/data/lessonPools/a11.json'));

test('every string of the lesson has its Arabic', () => {
  // The label of a word card that is read out before it is turned: on the Arabic page the open card names itself.
  // The mark „EN" beside a meaning says „the meaning" there, for the meaning is Arabic.
  const NOT_SHOWN = ['wortfeld.flipHint', 'wortfeld.en'];
  assert.match(read('src/components/lesson/WortfeldStage.jsx'), /uiLanguage\(lang\) === 'ar' \? 'المعنى' : t\('wortfeld\.en', lang\)/);
  const missing = inArabic(() => Object.keys(STRINGS.en).filter((key) => {
    if (NOT_SHOWN.includes(key) || !/[a-z]{2}/i.test(STRINGS.en[key].replace(/\{\w+\}/g, ''))) return false;
    const vars = Object.fromEntries([...STRINGS.en[key].matchAll(/\{(\w+)\}/g)].map(([, name]) => [name, '3']));
    const text = strings.t(key, 'en', vars);
    return !arabic(text) && !arabic(translate(text)) && !FEEDBACK_AR[key];
  }));
  assert.deepEqual(missing, []);
  assert.ok(arabic(inArabic(() => strings.t('otter.check.notYet', 'en'))), 'the line the finding names');
});

test('a sentence with a blank is whole in Arabic: the hint, the meaning, the part of the lesson', async () => {
  for (const key of ['practice.tip', 'scene.correction', 'sound.correction', 'read.correction']) {
    assert.ok(arabic(inArabic(() => strings.t(key, 'en'))), `${key} is Arabic before its blank is filled`);
  }
  // The content stands in an element of its own, so the page's replacer finds it as the whole text it knows.
  const { default: Filled } = await loadJsxModule('src/components/lesson/Filled.jsx', { '../../lib/lesson/strings.js': { t: () => 'Tip: {hint}' } });
  const tree = Filled({ line: 'practice.tip', blank: 'hint', lang: 'en', children: '5 letters.' });
  assert.deepEqual(tree.props.children.map((n) => (typeof n === 'string' ? n : [n.type, ...n.props.children])), ['Tip: ', ['span', '5 letters.'], '']);
  assert.equal(inArabic(() => strings.partEyebrow(1, 'المشهد 1 من 4', 'en')), 'الجزء 1 من 3 · المشهد 1 من 4');
  assert.equal(strings.partEyebrow(1, 'Scene 1 of 4', 'en'), 'Part 1 of 3 · Scene 1 of 4');
});

test('every question and hint of lesson 1 can be read in Arabic', () => {
  const left = new Set();
  for (let attempt = 0; attempt < 40; attempt += 1) {
    for (const stage of buildLesson({ curriculum: c, lektion: c.lektionen[0], pool, attempt }).stages) {
      if (!['pretest', 'scene', 'sound', 'read', 'practice', 'requeue'].includes(stage.kind)) continue;
      for (const item of stage.items || []) {
        for (const text of [item.questionEn, item.promptEn, stage.kind === 'practice' ? hintFor(item).en : null]) {
          if (text && /[a-z]{3,}/i.test(text) && !arabic(translate(text))) left.add(`${stage.kind}: ${text}`);
        }
      }
    }
  }
  assert.deepEqual([...left], []);
});

test('the meaning of a question is open in Arabic, as it is in English', () => {
  const source = read('src/components/lesson/CheckedChoice.jsx');
  assert.match(source, /arabic && item\.promptDe && item\.promptEn && <p [^>]*data-question-meaning>\{item\.promptEn\}<\/p>/);
  assert.doesNotMatch(source, /<details[^>]*><summary>عرض (معنى|ترجمة) السؤال/, 'not behind a tap');
});

test('what the final check sends a learner back to has an Arabic name in every lesson of A1', () => {
  let named = 0;
  const visit = (node, where) => {
    if (!node || typeof node !== 'object') return;
    for (const part of [node.repeat].flat(3)) {
      if (!part?.en) continue;
      named += 1;
      assert.ok(arabic(part.ar || PART_AR[part.en] || ''), `${where}: ${part.en}`);
    }
    for (const value of Object.values(node)) visit(value, where);
  };
  for (const level of ['a1.1', 'a1.2']) for (const lektion of CURRICULA[level]?.lektionen || []) visit(lektion, `${level} ${lektion.nr}`);
  assert.ok(named >= 50, `the reader found the parts (${named})`);
});
