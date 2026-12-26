import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import buildLesson, { isTypedItem } from '../src/lib/lesson/buildLesson.js';
import { CURRICULUM_A11 as c } from '../src/data/curricula/a11.js';
import { CURRICULUM_A12 as c12 } from '../src/data/curricula/a12.js';
import * as curriculumMeta from '../src/data/curricula/meta.js';
import { A11_META, lektionPartEstimate, lektionMinutesEstimate, STEP_SECONDS } from '../src/data/curricula/a11.meta.js';
import { A11_ART } from '../src/data/curricula/a11.art.js';
import * as checker from '../src/lib/lesson/check.js';
import * as feedback from '../src/lib/lesson/guidedFeedback.js';
import { politeCaseItem } from '../src/data/lessonPools/quality.js';
import { guidedFindings } from '../scripts/lib/guided-content.mjs';
import { guidedReadVocabulary, wortfeldInputCoverage } from '../scripts/validate-curriculum.mjs';
import { nameFromIntroduction, sayText } from '../src/lib/lesson/scene.js';
import { readLexicon } from '../src/lib/lesson/guidedRead.js';
import { glossTokens } from '../src/lib/lesson/gloss.js';
import { packRun } from '../src/lib/lesson/runState.js';
import { optionOrder } from '../src/lib/lesson/optionOrder.js';
import { practiceScore } from '../src/lib/lesson/mastery.js';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { hooks, playbackOn } from './helpers/sound.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pool = JSON.parse(read('src/data/lessonPools/a11.json'));
const lesson = c.lektionen[0];
const stages = buildLesson({ curriculum: c, lektion: lesson, pool }).stages;
const stage = (kind) => stages.find((s) => s.kind === kind);
// partEyebrow (the stage's part before its name) is pinned by tests/lesson-screens.test.mjs; here the name alone.
const strings = { useLessonLang: () => ['en'], t: (key, _lang, vars) => `${key}${vars ? JSON.stringify(vars) : ''}`, partEyebrow: (_part, name) => name };
function elements(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap((x) => elements(x, type));
  if (!tree || typeof tree !== 'object') return [];
  return [...(tree.type === type ? [tree] : []), ...elements(tree.props?.children, type)];
}
const textOf = (tree) => typeof tree === 'string' ? tree : Array.isArray(tree) ? tree.map(textOf).join(' ') : tree && typeof tree === 'object' ? textOf(tree.props?.children) : '';
async function mount(name, props, extra = {}) {
  const state = hooks();
  const stubs = {
    './CommandHelp.jsx': { default: 'CommandHelp' }, './ArabicHelp.jsx': { FeedbackArabicHelp: 'FeedbackArabicHelp' },
    react: state.react, 'lucide-react': new Proxy({}, { get: (_, key) => key }),
    '../ui/Button.jsx': { default: 'Button' }, '../ui/Card.jsx': { default: 'Card' },
    './StageShell.jsx': { default: 'StageShell' }, './PlayButton.jsx': { default: 'PlayButton' }, '../../lib/lesson/speech.js': { audioFor: () => 'https://x/recording.m4a' },
    './ReadAloudLine.jsx': { default: 'ReadAloudLine' }, './CheckedChoice.jsx': { default: 'CheckedChoice' },
    './FeedbackSheet.jsx': { default: 'FeedbackSheet' }, './ExplainAnswer.jsx': { default: 'ExplainAnswer' }, './UmlautKeys.jsx': { default: 'UmlautKeys' }, './Filled.jsx': { default: 'Filled' },
    '../../lib/lesson/check.js': checker, '../../lib/lesson/guidedFeedback.js': feedback,
    '../../lib/lesson/strings.js': strings, '../../lib/lesson/scene.js': { sayText }, '../../lib/lesson/optionOrder.js': { optionOrder },
    '../../lib/lesson/buildLesson.js': { isTypedItem }, '../../data/lessonPools/quality.js': { politeCaseItem },
    '../../lib/lesson/usePlayback.js': await playbackOn(state, { stopSound() {}, watchMicrophone() {}, microphoneOpen: () => false }),
    ...extra,
  };
  const { default: Component } = await loadJsxModule(`src/components/lesson/${name}.jsx`, stubs);
  const render = () => state.render(Component, props);
  render();
  return { render, props };
}

test('every A1.1 pool hint is bilingual, answer-free, and avoids unreviewed answer-bearing hints', () => {
  for (const item of pool.items) {
    const hint = feedback.hintFor({ ...item, hint: item.answer });
    for (const lang of ['de', 'en']) {
      assert.ok(hint[lang]); assert.equal(feedback.hintContainsAnswer(hint[lang], item), false, item.id);
    }
    assert.doesNotMatch(hint.de, /\b(du|dein|dich|dir)\b/i);
  }
  assert.equal(feedback.hintContainsAnswer('Prüfen Sie bitte.', { accepted: ['Sie'] }), true);
  assert.equal(feedback.hintContainsAnswer('Check “Guten Tag”.', { accepted: ['Guten Tag!'] }), true);
});

test('sound items come from all original stress items; sound and read choices use the real common checker', () => {
  assert.deepEqual(stage('sound').items.map((i) => i.marked), lesson.phonetik.items);
  assert.deepEqual(stage('sound').items.map((i) => i.text), ['Hallo', 'Danke', 'Ana']);
  for (const item of [...stage('sound').items, ...stage('read').items]) {
    for (const option of item.options) assert.equal(checker.checkAnswer(option, item.accepted, checker.checkOptionsFor(item)).result, option === item.answer ? 'correct' : 'wrong');
  }
});

test('read uses RULE 5 lexis, covers all remaining words as actual tappable glosses, and has two questions', () => {
  assert.deepEqual(guidedReadVocabulary(c), []);
  assert.deepEqual(wortfeldInputCoverage(c), []);
  const glossed = stage('read').text.split('\n').flatMap((line) => glossTokens(line, readLexicon(lesson.wortfeld))).filter((s) => s.type === 'gloss').map((s) => s.entry.de);
  for (const word of stage('read').words) assert.ok(glossed.includes(word.de), word.de);
  assert.equal(stage('read').items.length, 2);
  assert.equal(stages.some((s) => s.key === 'wortfeld-more'), false);
  const mutated = structuredClone(c); mutated.lektionen[0].guided.read.text += ' Quantencomputer.';
  assert.ok(guidedReadVocabulary(mutated).some((s) => s.includes('Quantencomputer')));
  for (const mutate of [
    (l) => { delete l.guided.read; }, (l) => { l.guided.read.text = 'Hallo'; },
    (l) => { l.guided.read.titleEn = ''; }, (l) => { l.guided.read.instructionDe = 'Lies'; },
    (l) => { l.guided.read.questions.pop(); }, (l) => { l.guided.read.questions[0].answer = 'wrong'; },
    (l) => { l.guided.read.questions[0].explanationEn = ''; },
    (l) => { l.phonetik.items[0] = 'HAL-LO'; }, (l) => { l.nextHook = { de: 'Morgen' }; },
  ]) { const l = structuredClone(lesson); mutate(l); assert.ok(guidedFindings({ lektionen: [l] }).length, String(mutate)); }
});

test('guided practice and dictation give one hint repair, reveal answer and reason after either second result, and retain the first score', async () => {
  for (const name of ['PracticeItem', 'DictationItem']) for (const repaired of [true, false]) {
    const outcomes = []; let next = 0;
    const props = { hintFirst: true, index: 0, total: 1, item: { id: 'p', type: 'fill_blank', questionDe: 'Ergänzen Sie.', answer: 'Hallo', accepted: ['Hallo'], hint: 'Hallo' }, line: { index: 0, de: 'Hallo' }, onResult: (item, result) => outcomes.push({ itemId: item.id, stage: 'practice', ...result }), onNext: () => next++ };
    const h = await mount(name, props);
    const submit = (value) => { elements(h.render(), 'input')[0].props.onChange({ target: { value } }); elements(h.render(), 'Button').find((b) => textOf(b) === 'action.check').props.onClick(); };
    submit('falsch');
    let sheet = elements(h.render(), 'FeedbackSheet')[0];
    assert.equal(sheet.props.hintOnly, true); assert.equal(feedback.hintContainsAnswer(sheet.props.hint, props.item), false);
    assert.equal(textOf(h.render()).includes('practice.tip'), false);
    sheet.props.onContinue(); submit(repaired ? 'Hallo' : 'anders');
    sheet = elements(h.render(), 'FeedbackSheet')[0];
    assert.equal(sheet.props.hintOnly, false); assert.equal(sheet.props.showAnswer, true); assert.equal(sheet.props.expected, 'Hallo'); assert.ok(sheet.props.explanation);
    sheet.props.onContinue(); assert.equal(next, 1); assert.equal(outcomes.length, 1); assert.equal(outcomes[0].correct, false);
    assert.equal(practiceScore(outcomes).accuracy, 0);
  }
});

test('TYPO and hint share one retry budget, including a TYPO on the second response', async () => {
  for (const first of ['hallo', 'falsch']) {
    const outcomes = []; let next = 0;
    const h = await mount('PracticeItem', { hintFirst: true, index: 0, total: 1, item: { id: 'p', type: 'fill_blank', answer: 'Hallo', accepted: ['Hallo'] }, onResult: (_, r) => outcomes.push(r), onNext: () => next++ });
    const submit = (value) => { elements(h.render(), 'input')[0].props.onChange({ target: { value } }); elements(h.render(), 'Button')[0].props.onClick(); };
    submit(first); elements(h.render(), 'FeedbackSheet')[0].props.onContinue(); submit(first === 'hallo' ? 'falsch' : 'hallo');
    const sheet = elements(h.render(), 'FeedbackSheet')[0]; assert.ok(!sheet.props.hintOnly); sheet.props.onContinue();
    assert.equal(next, 1); assert.equal(outcomes.length, 1);
  }
});

test('hint feedback hides the answer, reasons and explain control, including screen-reader announcements', async () => {
  const h = await mount('FeedbackSheet', { result: 'wrong', expected: 'SECRET', hint: 'Once more.', hintOnly: true, explanation: 'SECRET reason', otherExplanation: 'SECRET twin', onExplain: () => {}, onContinue: () => {} }, { './NoticeStage.jsx': { inline: (s) => s, OtherLanguage: 'OtherLanguage' } });
  assert.doesNotMatch(textOf(h.render()), /SECRET/);
  assert.equal(elements(h.render(), 'button').length, 0);
});

test('scene choice records the first miss once and reveals only after the second try', async () => {
  const outcomes = []; let next = 0;
  const item = stage('scene').chunks[0].meaning;
  const h = await mount('CheckedChoice', { item, lang: 'en', hintFirst: true, onResult: (_, r) => outcomes.push(r), onNext: () => next++ });
  const choose = (answer) => { elements(h.render(), 'input').find((i) => i.props.value === answer).props.onChange(); elements(h.render(), 'Button')[0].props.onClick(); };
  choose(item.options[1]); assert.doesNotMatch(textOf(elements(h.render(), 'p')), /She greets/);
  elements(h.render(), 'Button')[0].props.onClick(); choose(item.answer);
  assert.ok(textOf(elements(h.render(), 'p')).includes(item.answer));
  elements(h.render(), 'Button')[0].props.onClick(); assert.equal(next, 1); assert.equal(outcomes.length, 1); assert.equal(outcomes[0].correct, false);
});

test('sound requires checked listening before speaking; fluency begins without visible model and retains honest self-confirm', async () => {
  const sound = await mount('SoundStage', { stage: stage('sound'), itemIndex: 0, results: {}, onResult: () => {}, onSayResult: () => {}, onNext: () => {} });
  assert.equal(elements(sound.render(), 'ReadAloudLine').length, 0);
  elements(sound.render(), 'PlayButton')[0].props.onHeard(true, 'recording');
  elements(sound.render(), 'CheckedChoice')[0].props.onNext();
  assert.equal(elements(sound.render(), 'ReadAloudLine').length, 1);
  assert.equal(elements(sound.render(), 'StageShell')[0].props.primaryDisabled, true);
  const props = { stage: stage('fluency'), itemIndex: 0, names: { full: 'Sam Noor' }, results: {}, onSayResult: (i, r) => { props.results[i] = r; }, onNext: () => {} };
  const fluency = await mount('FluencyStage', props);
  let line = elements(fluency.render(), 'ReadAloudLine')[0];
  assert.equal(line.props.hideModel, true); assert.equal(line.props.text, 'Guten Tag. Ich heiße Sam Noor.');
  line.props.onResult({ selfConfirmed: true, usedMic: false });
  assert.equal(elements(fluency.render(), 'StageShell')[0].props.primaryDisabled, false);
  assert.equal(practiceScore([{ stage: 'fluency', itemId: 'f', correct: true }, { stage: 'sound', itemId: 's', correct: true }, { stage: 'read', itemId: 'r', correct: true }]).total, 0);
});

test('intro name is reused only in memory; new speech results save numbers and flags, never names or transcripts', () => {
  const name = nameFromIntroduction('Ich heiße Sam Noor.', lesson.pretest.modelFirst.openings);
  assert.equal(name, 'Sam Noor'); assert.equal(nameFromIntroduction('garbage', lesson.pretest.modelFirst.openings), '');
  const player = read('src/pages/lesson/LessonPlayerPage.jsx');
  assert.match(player, /onName=\{lektion.flow === 'guided'/); assert.match(player, /names=\{names\} onNamesChange=\{setNames\}/);
  assert.doesNotMatch(player.slice(player.indexOf('packRun({'), player.indexOf('}), owner)')), /\bnames\b/);
  const result = { pct: 0.8, usedMic: true, attempts: 1, transcript: name, text: name };
  const snapshot = packRun({ stageKey: 'fluency', names: { full: name }, soundReadAloud: { 0: result }, fluencyReadAloud: { 0: result } });
  assert.doesNotMatch(JSON.stringify(snapshot), /Sam|Noor|transcript|"text"|names/);
  assert.equal(snapshot.soundReadAloud[0].pct, 0.8); assert.equal(snapshot.fluencyReadAloud[0].usedMic, true);
});

test('guided recaps carry their story hooks after can-dos; legacy A1.2 has none', () => {
  assert.equal(stage('recap').nextHook, lesson.nextHook);
  for (const l of c.lektionen) assert.deepEqual(buildLesson({ curriculum: c, lektion: l, pool }).stages.at(-1).nextHook, l.nextHook);
  // Phase B gives the pilot a hook; legacy neighbours still have none.
  assert.ok(c12.lektionen[0].nextHook.de.includes('Wohnungsanzeige'));
  for (const l of c12.lektionen.filter(l => l.flow !== 'guided')) assert.equal(l.nextHook, undefined);
  assert.match(lesson.nextHook.de, /Bürgerbüro.*Formular/); assert.match(c.lektionen[1].dialog.setting, /Bürgerbüro/);
  const recap = read('src/components/lesson/RecapStage.jsx'); assert.ok(recap.indexOf('canDo.map') < recap.indexOf('stage.nextHook')); assert.ok(recap.indexOf('stage.nextHook') < recap.indexOf('<details className'));
});

test('the course guide is separate from the cast, has real pose files, and has no name until the owner approves one', () => {
  assert.equal(A11_META.guide, A11_ART.guide); assert.equal(A11_META.guide.name, null);
  for (const pose of Object.values(A11_ART.guide.poses)) {
    for (const path of [pose.src, pose.srcSmall]) assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), path);
    assert.ok(pose.alt?.trim());
    assert.ok(!Object.values(A11_ART.characters).includes(pose));
  }
  assert.ok(!A11_META.characters.includes(A11_META.guide));
  assert.ok(!Object.hasOwn(A11_ART.characters, A11_META.guide.name));
});

test('the bilingual lesson map appears only for guided lessons and agrees with the engine parts', async () => {
  const extra = {
    'react-router-dom': { Link: 'Link' },
    '../illustrations/CharacterAvatar.jsx': { default: 'CharacterAvatar' },
    '../illustrations/SituationScene.jsx': { default: 'SituationScene' },
    '../illustrations/OtterSays.jsx': { default: 'OtterSays' },
    '../../data/curricula/meta.js': curriculumMeta,
    '../../data/curricula/a11.art.js': { A11_ART },
    '../../lib/courseFlow.js': { courseHome: () => '/course/a1.1' },
  };
  const expected = {
    en: ['Your path through this Lektion', 'Listen, say and read', 'The rule and practice', 'Speak and write'],
    de: ['Ihr Weg durch diese Lektion', 'Hören, sprechen und lesen', 'Die Regel und Übungen', 'Sprechen und schreiben'],
  };
  // A Lektion with a final check names it in part 3 (2026-11-18).
  const withCheck = { en: 'Speak, write and the final check', de: 'Sprechen, schreiben und der Abschlusscheck' };
  for (const lang of ['en', 'de']) {
    const { INTRO_STRINGS } = await loadJsxModule('src/components/lesson/IntroStage.jsx', {
      ...extra, 'lucide-react': new Proxy({}, { get: (_, key) => key }),
      './StageShell.jsx': { default: 'StageShell' }, '../../lib/lesson/strings.js': { useLessonLang: () => [lang] },
    });
    assert.deepEqual(['intro.map', 'intro.part1', 'intro.part2', 'intro.part3'].map((key) => INTRO_STRINGS[lang][key]), expected[lang]);
    for (const flow of ['guided', undefined]) {
      const h = await mount('IntroStage', { curriculum: c, lektion: { ...lesson, flow } }, {
        ...extra, '../../lib/lesson/strings.js': { useLessonLang: () => [lang] },
      });
      const map = elements(h.render(), 'section').filter((s) => s.props['aria-labelledby'] === 'dm-intro-map');
      assert.equal(map.length, flow === 'guided' ? 1 : 0);
      if (map.length) {
        assert.equal(textOf(elements(map, 'h2')[0]), expected[lang][0]);
        const rows = elements(elements(map, 'ol'), 'li');
        assert.equal(rows.length, 3);
        rows.forEach((row, i) => {
          const spans = elements(row, 'span');
          assert.equal(spans[0].props.children[0], i + 1);
          assert.equal(textOf(spans[1]), i === 2 && lesson.guided?.check ? withCheck[lang] : expected[lang][i + 1]);
        });
      }
    }
  }
  for (const l of c.lektionen) {
    const built = buildLesson({ curriculum: c, lektion: l, pool }).stages;
    for (const [part, kinds] of [[1, ['scene', 'read']], [2, ['notice', 'practice']], [3, ['speaking', 'writing']]]) {
      for (const kind of kinds) assert.equal(built.find((s) => s.kind === kind)?.part, part, `${l.id}: ${kind}`);
    }
  }
});

test('intro divides the same count-based estimate among the saved parts; new content affects the estimate', () => {
  const total = lektionMinutesEstimate(lesson), part = lektionPartEstimate(lesson);
  assert.equal(part.parts, 3); assert.ok(part.lo * part.parts <= total.lo); assert.ok(part.hi * part.parts >= total.hi);
  for (const key of ['soundItem', 'readText', 'readQuestion', 'fluencyLine']) assert.ok(STEP_SECONDS[key][1] > 0);
  assert.match(read('src/components/lesson/IntroStage.jsx'), /lektionPartEstimate\(lektion\)/);
});

test('both derived choice and word-order exercises offer one repair and never replace the first miss', async () => {
  for (const name of ['ListenSelectItem', 'WordOrderItem']) {
    const outcomes = []; let next = 0;
    const item = name === 'ListenSelectItem'
      ? { id: 'listen', type: 'listen_select', lineIndex: 0, answer: 'Guten Tag.', accepted: ['Guten Tag.'], options: ['Guten Tag.', 'Gute Nacht.'] }
      : { id: 'order', type: 'word_order', tokens: ['heiße', 'Ich', 'Ana.'], answer: 'Ich heiße Ana.', accepted: ['Ich heiße Ana.'] };
    const h = await mount(name, { item, hintFirst: true, index: 0, total: 1, onResult: (_, r) => outcomes.push(r), onNext: () => next++ });
    if (name === 'ListenSelectItem') {
      elements(h.render(), 'button').find((b) => textOf(b).includes('Gute Nacht.')).props.onClick();
    } else {
      for (let i = 0; i < 3; i++) elements(h.render(), 'button').filter((b) => !b.props['aria-label'])[0].props.onClick();
    }
    elements(h.render(), 'Button')[0].props.onClick();
    let sheet = elements(h.render(), 'FeedbackSheet')[0]; assert.equal(sheet.props.hintOnly, true);
    sheet.props.onContinue();
    if (name === 'ListenSelectItem') {
      elements(h.render(), 'button').find((b) => textOf(b).includes('Guten Tag.')).props.onClick();
    } else {
      // The second try starts with an empty row and every word back in the bank (2026-12-26).
      assert.equal(elements(h.render(), 'button').filter((b) => b.props['aria-label']).length, 0, 'no word of the first try is left in the row');
      assert.equal(elements(h.render(), 'button').filter((b) => !b.props['aria-label']).length, 3, 'all words are in the bank again');
      for (const token of ['Ich', 'heiße', 'Ana.']) elements(h.render(), 'button').find((b) => !b.props['aria-label'] && textOf(b).trim() === token).props.onClick();
    }
    elements(h.render(), 'Button')[0].props.onClick();
    sheet = elements(h.render(), 'FeedbackSheet')[0];
    assert.equal(sheet.props.showAnswer, true); assert.equal(sheet.props.hintOnly, false); assert.ok(sheet.props.explanation);
    sheet.props.onContinue(); assert.equal(next, 1); assert.equal(outcomes.length, 1); assert.equal(outcomes[0].correct, false);
  }
});

test('guided matching retains confused first pair responses and submits one corrected match outcome', async () => {
  const outcomes = []; let next = 0;
  const item = { id: 'match', type: 'match', pairs: [{ de: 'Hallo', en: 'Hello' }, { de: 'Danke', en: 'Thank you' }, { de: 'Tschüss', en: 'Bye' }] };
  const h = await mount('GuidedMatchItem', { item, index: 0, total: 1, onResult: (_, r) => outcomes.push(r), onNext: () => next++ });
  for (let i = 0; i < item.pairs.length; i++) {
    let choice = elements(h.render(), 'CheckedChoice')[0];
    assert.equal(choice.props.hintFirst, true);
    assert.equal(checker.checkAnswer(item.pairs[i].en, choice.props.item.accepted, checker.checkOptionsFor(choice.props.item)).result, 'correct');
    choice.props.onResult(choice.props.item, { correct: i !== 0 });
    choice = elements(h.render(), 'CheckedChoice')[0]; choice.props.onNext();
  }
  assert.equal(outcomes.length, 1); assert.equal(outcomes[0].correct, false); assert.equal(outcomes[0].result, 'corrected');
  assert.equal(outcomes[0].confused.length, 1); assert.equal(outcomes[0].confused[0], item.pairs[0]); assert.equal(next, 1);
});

test('sound has one primary action per phase and its own checked confirmation in both languages', async () => {
  const props = { stage: stage('sound'), itemIndex: 0, results: {}, onResult: () => {}, onSayResult: () => {}, onNext: () => {} };
  const sound = await mount('SoundStage', props);
  assert.equal(elements(sound.render(), 'StageShell')[0].props.onPrimary, undefined);
  // From the start: the question stands there and waits for the sound; the marking, which holds the answer, does not
  // (2026-12-26: the stage looked stuck, and the answer was printed above its own question).
  assert.ok(!textOf(sound.render()).includes(props.stage.items[0].modelEn), 'the marking waits for the answer');
  assert.deepEqual(elements(sound.render(), 'CheckedChoice').map((e) => [e.props.locked, e.props.lockedNote]), [[true, 'sound.first']]);
  elements(sound.render(), 'PlayButton')[0].props.onHeard(true, 'recording');
  assert.equal(elements(sound.render(), 'StageShell')[0].props.onPrimary, undefined);
  assert.deepEqual(elements(sound.render(), 'CheckedChoice').map((e) => e.props.locked), [false], 'heard: the question opens');
  assert.ok(!textOf(sound.render()).includes(props.stage.items[0].modelEn));
  elements(sound.render(), 'CheckedChoice')[0].props.onNext();
  assert.equal(elements(sound.render(), 'CheckedChoice').length, 0);
  assert.ok(textOf(sound.render()).includes(props.stage.items[0].modelEn), 'marking is available once the question is answered');
  assert.equal(elements(sound.render(), 'StageShell')[0].props.onPrimary, props.onNext);
  assert.equal(elements(sound.render(), 'StageShell')[0].props.primaryDisabled, true);
  props.results[0] = { selfConfirmed: true };
  assert.equal(elements(sound.render(), 'StageShell')[0].props.primaryDisabled, false);
  const { t } = await import('../src/lib/lesson/strings.js');
  const { default: Filled } = await loadJsxModule('src/components/lesson/Filled.jsx', { '../../lib/lesson/strings.js': { t } });
  for (const lang of ['de', 'en']) for (const correct of [true, false]) {
    const h = await mount('CheckedChoice', { item: props.stage.items[0], lang, onResult: () => {}, onNext: () => {} }, { '../../lib/lesson/strings.js': { t } });
    const item = props.stage.items[0];
    elements(h.render(), 'input').find((i) => correct ? i.props.value === item.answer : i.props.value !== item.answer).props.onChange();
    elements(h.render(), 'Button')[0].props.onClick();
    const line = elements(elements(h.render(), 'p').find((p) => p.props.role === 'status'), 'Filled')[0];
    const status = textOf(Filled({ ...line.props })).replace(/\s+/g, ' ').trim();
    assert.equal(status, t(correct ? 'sound.correct' : 'sound.correction', lang, { answer: item.answer }));
    assert.doesNotMatch(status, /meaning|Bedeutung/);
  }
});

test('spelling and sentence-building hints fit their task class and remain answer-free', () => {
  for (const item of [
    { type: 'fill_blank', questionDe: 'Lesen Sie die Buchstaben: H-A-L-L-O. Schreiben Sie das Wort: ___', accepted: ['Hallo'] },
    { type: 'fill_blank', questionDe: 'Buchstabieren Sie den Gruß.', accepted: ['H-A-L-L-O'] },
    { type: 'error_correction', accepted: ['T-I-M'] },
  ]) {
    assert.match(feedback.hintFor(item).de, /Buchstaben/);
    assert.match(feedback.hintFor(item).en, /letter/);
    for (const lang of ['de', 'en']) assert.equal(feedback.hintContainsAnswer(feedback.hintFor(item)[lang], item), false);
  }
  assert.match(feedback.hintFor({ type: 'sentence_building', accepted: ['Ich bin hier.'] }).en, /word order.*verb form/);
  const answerCollision = { type: 'fill_blank', questionDe: 'Buchstabieren Sie.', accepted: ['Sie'] };
  assert.equal(feedback.hintContainsAnswer(feedback.hintFor(answerCollision).de, answerCollision), false);
});

test('a choice prompt appears once with an accessible fieldset name in either view, including identical twins', async () => {
  for (const lang of ['en', 'de']) for (const identical of [true, false]) {
    const item = { id: 'prompt', promptDe: identical ? 'Choose a line.' : 'Wählen Sie eine Zeile.', promptEn: 'Choose a line.', options: ['one', 'two'], accepted: ['one'], answer: 'one' };
    const h = await mount('CheckedChoice', { item, lang });
    const heading = elements(h.render(), 'h2')[0];
    assert.equal(textOf(h.render()).split(textOf(heading)).length - 1, 1);
    assert.equal(elements(h.render(), 'fieldset')[0].props['aria-labelledby'], heading.props.id);
    assert.equal(elements(h.render(), 'legend').length, 0);
  }
});

test('audio failure text is present once, in a persistent live region, with a working text fallback', async () => {
  let fallback = 0;
  const h = await mount('PlayButton', { text: 'Hallo', onFallback: () => fallback++ }, {
    '../../lib/lesson/speech.js': { audioFor: () => null, playChecked: async () => ({ ok: false, reason: 'no-german-voice' }) },
    './DialogStage.jsx': { AudioSourceBadge: 'AudioSourceBadge' },
  });
  const initialLive = elements(h.render(), 'p').find((p) => p.props['aria-live'] === 'polite');
  assert.ok(initialLive); assert.equal(textOf(initialLive), '');
  await elements(h.render(), 'button')[0].props.onClick();
  assert.equal(textOf(h.render()).split('audio.failed.no-german-voice').length - 1, 1);
  const live = elements(h.render(), 'p').find((p) => p.props['aria-live'] === 'polite');
  assert.doesNotMatch(live.props.className, /sr-only/);
  elements(h.render(), 'button').find((b) => textOf(b) === 'audio.showText').props.onClick();
  assert.equal(fallback, 1);
});

test('the otter speaks in both languages and a spoken line never shows a percentage', async () => {
  const { STRINGS, speechLine, t, UNCLEAR_BELOW } = await import('../src/lib/lesson/strings.js');
  const keys = ['otter.retry', 'otter.unclear', 'otter.pause.1', 'otter.pause.2', 'otter.end', 'otter.back'];
  for (const lang of ['en', 'de']) {
    for (const key of keys) assert.ok(STRINGS[lang][key], `${lang} ${key}`);
    for (const pct of [0, UNCLEAR_BELOW - 0.01, UNCLEAR_BELOW, 1]) assert.doesNotMatch(speechLine(pct, lang), /%|\d/);
    assert.equal(speechLine(UNCLEAR_BELOW - 0.01, lang), t('otter.unclear', lang));
    assert.equal(speechLine(UNCLEAR_BELOW, lang), t('speaking.said', lang));
    assert.match(t('otter.end', lang, { nr: 1 }), lang === 'de' ? /Lektion 1/ : /lesson 1/);
    assert.ok(c.lektionen[0].guided.opening[lang]);
  }
  // German chrome speaks Sie (course rule): no du-forms in the otter's lines.
  for (const key of keys) assert.doesNotMatch(STRINGS.de[key], /\b(du|dir|dich|dein\w*)\b/i);
  // The scene ends with the question returned and the farewell the can-do names; no name in the last line.
  const lines = c.lektionen[0].dialog.lines.map((l) => l.de);
  assert.match(lines[7], /Und wie geht es Ihnen\?$/);
  assert.equal(lines[9], 'Auf Wiedersehen!');
  for (const file of ['ReadAloudLine', 'SceneStage', 'SpeakingStage']) {
    assert.doesNotMatch(readFileSync(`src/components/lesson/${file}.jsx`, 'utf8'), /speaking\.intelligibility/);
  }
});

test('Lektion 1 explains its rule in Arabic, right to left, with the German kept in Latin letters', () => {
  const ar = c.lektionen[0].notice.bodyAr;
  assert.match(ar, /[\u0600-\u06FF]/, 'the Arabic help is Arabic');
  for (const name of ['Jot', 'Vau', 'We', 'Ypsilon', 'Zett', 'Eszett', 'Wie buchstabiert man das?']) assert.ok(ar.includes(name), name);
  const stage = readFileSync('src/components/lesson/NoticeStage.jsx', 'utf8');
  assert.match(stage, /text=\{notice\.bodyAr\}[^>]*textLang="ar"/);
  assert.match(stage, /dir=\{textLang === 'ar' \? 'rtl' : undefined\}/);
  // Each German run is isolated left-to-right inside the Arabic, so brackets and "?" stay in place.
  assert.match(stage, /textLang === 'ar' \? isolateLatin\(text\)/);
  assert.match(stage, /<bdi key=\{m\.index\} dir="ltr" lang="de"/);
});
