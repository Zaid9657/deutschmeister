// What a visitor without an account reads in and after the free lesson (site check of 26 December 2026, findings
// 2, 5 to 8 of the first session, 5 and 6 of buying): every sentence about the free account is held against the
// server file that decides it, one way leads there and back, and the return bar, the recommended extra and the two
// prepared switches follow their rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule, oneRenderHooks } from './helpers/renderJsx.mjs';
import { STRINGS, t } from '../src/lib/lesson/strings.js';
import * as doors from '../src/lib/course/saveProgressAsk.js';
import { fittingExtra } from '../src/lib/course/extraPractice.js';
import { HIDE_INTRO_VIDEO, HIDE_MISSPELLED_PODCAST, shownPodcasts } from '../src/config/ownerSwitches.js';
import * as marketing from '../src/data/marketing.js';
import { beyondFreeLektionen, COURSE_WRITING_FREE_LIFETIME } from '../netlify/functions/evaluate-writing.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const flat = (n) => (Array.isArray(n) ? n.map(flat).join(' ') : n && typeof n === 'object' ? flat(n.props?.children) : n === null || n === undefined || typeof n === 'boolean' ? '' : String(n)).replace(/\s+/g, ' ').trim();
const all = (n, type) => (Array.isArray(n) ? n.flatMap((x) => all(x, type)) : n && typeof n === 'object' ? [...(n.type === type ? [n] : []), ...all(n.props?.children, type)] : []);

async function note(props, lang = 'en') {
  const { default: FreeAccountNote } = await loadJsxModule('src/components/lesson/FreeAccountNote.jsx', {
    '../../data/marketing.js': marketing, '../../lib/course/saveProgressAsk.js': doors, '../../lib/lesson/strings.js': { t, useLessonLang: () => [lang] },
  });
  return FreeAccountNote(props);
}

test('each AI step says before the tap that it needs a free account, and has one way there and back', async () => {
  for (const door of Object.keys(doors.LESSON_AI_DOORS)) for (const lang of ['en', 'de']) {
    const tree = await note({ door, lektionId: 'a1.1-l01' }, lang);
    assert.match(flat(tree), lang === 'de' ? /kostenlose[ns] Konto/ : /free account/, `${door} ${lang}`);
    assert.doesNotMatch(flat(tree), /\{\w+\}/, 'every number is filled in');
    const links = all(tree, 'a');
    assert.equal(links.length, 1, 'one way, not two');
    const url = new URL(links[0].props.href, 'https://x.test');
    assert.equal(url.pathname, '/signup');
    assert.equal(url.searchParams.get('ref'), doors.LESSON_AI_DOORS[door]);
    assert.equal(url.searchParams.get('utm_content'), 'a1.1-l1');
  }
  // The return mechanism the site already has: the click stores this Lektion, and the sign-up leads back to it.
  const store = new Map();
  globalThis.window = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) } };
  globalThis.localStorage = globalThis.window.localStorage;
  try {
    all(await note({ door: 'writing', lektionId: 'a1.1-l01' }), 'a')[0].props.onClick();
    assert.match([...store.values()].join(' '), /\/course\/a1\.1\/l\/1/);
  } finally { delete globalThis.window; delete globalThis.localStorage; }
});

test('the four AI steps show the note to a visitor and never ask the server for one', () => {
  assert.match(read('src/components/lesson/ExplainAnswer.jsx'), /if \(visitor\) return <FreeAccountNote door="explain"/);
  assert.match(read('src/components/lesson/GradedWriting.jsx'), /!done && !user && !authLoading && <FreeAccountNote door="writing"/);
  // The writing screen knows its Lektion only through this prop; without it the note had no link.
  assert.match(read('src/components/lesson/WritingStage.jsx'), /lektionId: place = null[\s\S]*place=\{place\}/);
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /<WritingStage stage=\{stage\} lektionId=\{lektion\.id\}/);
  assert.equal((read('src/components/lesson/GradedWriting.jsx').match(/<FreeAccountNote door="writing" lektionId=\{place\}/g) || []).length, 2);
  assert.match(read('src/components/lesson/SpeakingStage.jsx'), /visitor && lines\.length > 0 && <FreeAccountNote door="readaloud"/);
  assert.match(read('src/components/lesson/SpeakingStage.jsx'), /visitor \? <FreeAccountNote door="speaking"/);
});

test('what the notes promise is what the server gives a free account', () => {
  // Explanations and scored lines ask for a signed-in person and nothing else.
  for (const file of ['explain-answer', 'score-readaloud']) {
    const source = read(`netlify/functions/${file}.mjs`);
    assert.match(source, /if \(!user_id\) return unauthorizedResponse\(headers\)/);
    assert.doesNotMatch(source, /subscription_required|getTier\(/, `${file} asks for no subscription`);
  }
  // The text of lesson 1 is marked for a free account; the one of lesson 2 is not. Nothing is said about later lessons.
  assert.equal(beyondFreeLektionen('a11-l01'), false);
  assert.equal(beyondFreeLektionen('a11-l02'), true);
  assert.ok(COURSE_WRITING_FREE_LIFETIME >= 1);
  assert.match(STRINGS.en['free.writing'], /marks this text/);
  assert.match(STRINGS.en['free.writing'], /improve it once/);
  assert.doesNotMatch(STRINGS.en['free.writing'], /every|all texts|unlimited/i);
  // Free conversations: the trial's own number and length.
  const usage = read('netlify/functions/_shared/speakingUsage.mjs');
  assert.equal(Number(/TRIAL_TOTAL_LIMIT\s*=\s*(\d+)/.exec(usage)[1]), marketing.TRIAL_SPEAKING_SESSIONS);
  for (const lang of ['en', 'de']) assert.match(STRINGS[lang]['free.speaking'], /\{sessions\}.*\{minutes\}.*\{days\}/, 'no number is typed');
  // The place in the first part of A2.1 to B2.2 stays on the device until the course is bought: no sentence says otherwise.
  assert.doesNotMatch(read('src/components/course/FirstPartOver.jsx'), /place[^.]{0,40}(kept|saved)[^.]{0,40}account/i);
});

test('a visitor reads what follows the Buy button; somebody with an account goes straight to the payment', async () => {
  const buy = async (user, language = 'en') => {
    const { default: CourseBuyAction } = await loadJsxModule('src/components/course/CourseBuyAction.jsx', {
      'react-router-dom': { useLocation: () => ({ pathname: '/course/a1.1/l/2' }) }, '../../contexts/AuthContext': { useAuth: () => ({ user }) },
      '../../config/lemonsqueezy': { LEMONSQUEEZY_CONFIG: { levelCourses: { course_a1_1: { variantId: 'id' } } } },
      '../../data/pricing.js': await import('../src/data/pricing.js'), '../../data/marketing.js': marketing,
      '../../lib/course/buyDestination.js': { courseBuyDestination: () => ({ to: '/x' }) }, '../../lib/lesson/strings.js': { t }, '../ui/Button.jsx': { default: 'Button' },
    });
    return CourseBuyAction({ level: 'a1.1', language });
  };
  const visitor = await buy(null);
  assert.equal(flat(all(visitor, 'Button')), 'Get the A1.1 course');
  assert.ok(flat(visitor).includes('Next: create a free account, then pay.'));
  assert.ok(flat(await buy(null, 'de')).includes('A1.1-Kurs kaufen') && flat(await buy(null, 'de')).includes('Danach: kostenloses Konto anlegen, dann bezahlen.'));
  assert.ok(!flat(await buy({ id: 'u' })).includes('create a free account'));
  // One name and one sentence with the static pages, as soon as both stand in the shared file.
  if (marketing.BUY_NEXT_EN) {
    assert.equal(STRINGS.en['offer.buyNext'], marketing.BUY_NEXT_EN);
    assert.equal(STRINGS.de['offer.buyNext'], marketing.BUY_NEXT_DE);
  }
});

test('the recommended extra fits the lesson by level and length, or there is none', () => {
  const audio = (seconds, level = 'A1.1') => ({ kind: 'listening', level: 'a1.1', lektionNr: 1, row: { level, exercise_number: 6, title: 'x', total_duration_seconds: seconds } });
  assert.equal(fittingExtra(audio(404)), null, 'the dialogue of almost seven minutes that lesson 1 used to recommend');
  assert.deepEqual(fittingExtra(audio(170)), { href: '/listening/a1.1/6', title: 'x', minutes: 3 });
  assert.equal(fittingExtra(audio(170, 'A2.1')), null, 'another level');
  assert.equal(fittingExtra(audio(null)), null, 'a length nobody knows');
  assert.equal(fittingExtra({ ...audio(170), row: null }), null);
  assert.deepEqual(fittingExtra({ ...audio(404), lektionNr: 9 }).minutes, 7, 'later a longer piece is fine');
  const text = { kind: 'reading', level: 'a1.1', lektionNr: 1, row: { id: 'r1', level: 'a1.1', title_de: 'Ich bin Anna', estimated_reading_time: 2 } };
  assert.deepEqual(fittingExtra(text), { href: '/reading/a1.1/r1', title: 'Ich bin Anna', minutes: 2 });
  assert.equal(fittingExtra({ ...text, row: { ...text.row, estimated_reading_time: 9 } }), null);
});

test('the return bar speaks the reader\'s language, needs an open lesson and never lies on a sign-up or buying page', async () => {
  const bar = async (pathname, lang, ctx) => {
    const { default: CourseReturnBar, returnBarHidden } = await loadJsxModule('src/components/CourseReturnBar.jsx', {
      react: { ...oneRenderHooks().react, useState: (initial) => [initial === null ? ctx : initial, () => {}] },
      'react-router-dom': { Link: 'Link', useLocation: () => ({ pathname }) }, 'lucide-react': { Check: 'Check', ArrowLeft: 'ArrowLeft' },
      '../lib/courseFlow.js': await import('../src/lib/courseFlow.js'), '../lib/chrome.js': await import('../src/lib/chrome.js'),
      '../hooks/useUiText.js': { default: () => ({ lang, say: (en, de, ar) => ({ en, de, ar })[lang] }) },
    });
    return { tree: CourseReturnBar(), returnBarHidden };
  };
  const ctx = { level: 'a1.1', code: 'A1.1', itemId: 'a1.1-l01', title: 'Hallo!', returnTo: '/course/a1.1/l/1' };
  for (const [lang, words] of [['en', 'Back to the lesson'], ['de', 'Zurück zur Lektion'], ['ar', 'العودة إلى الدرس']]) {
    assert.ok(flat((await bar('/speaking', lang, ctx)).tree).includes(words), lang);
  }
  assert.equal((await bar('/speaking', 'en', null)).tree, null, 'no lesson is open');
  for (const path of ['/signup', '/login', '/reset-password', '/subscription', '/subscription/success']) {
    const { tree, returnBarHidden } = await bar(path, 'en', ctx);
    assert.equal(tree, null, path);
    assert.equal(returnBarHidden(path), true, path);
  }
  assert.equal((await bar('/speaking', 'en', ctx)).returnBarHidden('/loginhelp'), false);
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /clearCourseContext\(\)/, 'back in the lesson, the way back is used up');
});

test('the two decisions of the owner are prepared and off', async () => {
  assert.equal(HIDE_INTRO_VIDEO, false);
  assert.equal(HIDE_MISSPELLED_PODCAST, false);
  const rows = [{ sub_level: 'A1.1', title_en: 'Getting Started with German' }, { sub_level: 'A1.1', title_en: 'Numbers' }, { sub_level: 'A2.1', title_en: 'Getting Started with German' }];
  assert.equal(shownPodcasts(rows).length, 3, 'off: nothing is missing');
  assert.deepEqual(shownPodcasts(rows, true), rows.slice(1), 'on: that one episode only');
  for (const page of ['src/pages/PodcastsPage.jsx', 'src/components/level/PodcastsTab.jsx']) assert.match(read(page), /shownPodcasts\(/);
  assert.match(read('src/pages/IntroPage.jsx'), /HIDE_INTRO_VIDEO/);
});

test('a key for ä, ö, ü or ß writes at the cursor and leaves the answer to the checker', async () => {
  const field = { selectionStart: 1, selectionEnd: 1, focus() {}, setSelectionRange() {} };
  const { default: UmlautKeys } = await loadJsxModule('src/components/lesson/UmlautKeys.jsx', {
    '../../lib/lesson/strings.js': { t, useLessonLang: () => ['en'] },
  }, { document: { getElementById: () => field }, requestAnimationFrame: (fn) => fn() });
  let value = 'Tr';
  const keys = all(UmlautKeys({ forId: 'x', value, onChange: (v) => { value = v; } }), 'button');
  assert.deepEqual(keys.map((k) => flat(k)), ['ä', 'ö', 'ü', 'ß']);
  assert.ok(keys.every((k) => k.props.type === 'button'), 'a key never submits the answer');
  keys[2].props.onClick();
  assert.equal(value, 'Tür');
  assert.equal(UmlautKeys({ forId: 'x', value, onChange() {}, disabled: true }), null);
  for (const file of ['lesson/PracticeItem', 'lesson/DictationItem', 'lesson/GradedWriting', 'listening/QuestionCard']) {
    assert.match(read(`src/components/${file}.jsx`), /<UmlautKeys /, `${file} has the keys`);
  }
});
