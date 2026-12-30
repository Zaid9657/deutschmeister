// Guard suite for the course-home orientation layer (Wave 1, 2026-09-19):
// the chapter banners, the welcome screen, the first-run tour anchors, the
// endowed-progress rule, the Lektion intro screen and the placement hook.
//
// Source-level pins, deliberately: these are wiring facts (the page imports
// the meta module, the anchors exist, the player mounts the intro) that a
// render test would need a DOM and Supabase mocks to reach, and that a lint
// pass cannot see. Every pin names the file and the line it expects, so a
// refactor that drops one fails with the reason, not with a blank screen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { A11_META } from '../src/data/curricula/a11.meta.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { LEVEL_ORDER } from '../src/config/levels.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

const HOME = 'src/pages/CurriculumHomePage.jsx';
const PLAYER = 'src/pages/lesson/LessonPlayerPage.jsx';
const INTRO = 'src/components/lesson/IntroStage.jsx';
const RESULTS = 'src/components/LevelTest/LevelTestResults.jsx';

// ---------------------------------------------------------------------------
// 1. The course home reads the meta module and mounts the orientation pieces
// ---------------------------------------------------------------------------

// Phase B: a level registry supplies orientation. Welcome copy remains a
// separately authored surface, so registering A1.2 never borrows A1.1's offer copy.
test('CurriculumHomePage reads per-curriculum metadata and authored welcome copy', () => {
  const src = read(HOME);
  assert.match(src, /import \{ courseMetaFor(, [A-Za-z]+)* \} from '\.\.\/data\/curricula\/meta\.js'/);
  assert.match(src, /const meta = courseMetaFor\(level\)/);
  assert.match(src, /const welcomeMeta = meta\?\.aboutEn \? meta : null/);
  assert.match(src, /import CourseWelcome from '\.\.\/components\/course\/CourseWelcome\.jsx'/);
  assert.match(src, /<CourseWelcome curriculum=\{curriculum\} meta=\{welcomeMeta\}/);
});

test('the explanations are one closed box for everybody, between the next step and the lessons, with their text in the page', () => {
  // 2026-12-25: open for a visitor, the welcome put twelve phone screens between the start and the lessons.
  const src = read(HOME);
  assert.match(src, /const fresh = loaded && doneCount === 0;/, 'fresh = nothing finished (after load, so a signed-in user never sees a flash)');
  const box = src.match(/\{welcomeMeta && \(\s*<details id="dm-course-welcome-panel"([^>]*)>([\s\S]*?)<\/details>\s*\)\}/);
  assert.ok(box, 'one native details element (it announces its own state), whatever the learner has finished');
  assert.doesNotMatch(box[1], /\bopen\b(?!:)/, 'closed at first');
  assert.match(box[2], /<summary[\s\S]*'So funktioniert der Kurs' : 'How this course works'[\s\S]*<\/summary>\s*<CourseWelcome curriculum=/, 'its name, then the whole text without a condition: a search engine reads it closed too');
  assert.equal(src.split('<CourseWelcome').length - 1, 1, 'said once');
  const order = ['as="h1"', 'data-review-due', 'hrefFor(level, current)', 'data-lektion-gate', 'id="dm-course-welcome-panel"', 'chapters.map('].map((part) => src.indexOf(part));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'title, review, next step, price, the box, the lessons');
  assert.doesNotMatch(read('src/components/course/CourseWelcome.jsx'), /<Button|no account needed|ohne Konto/, 'explanations only: the start stands at the top, and a learner with an account is never told about having none');
});

test('chapter banners render the chapter titleEn, the German title as a small line, and the story', () => {
  const src = read(HOME);
  assert.match(src, /meta\.chapters\[ci\]/, 'chapters are looked up by index in A11_META.chapters');
  assert.match(src, /chapterMeta\?\.titleEn/, 'the banner heading is the English chapter title');
  assert.match(src, /chapterMeta\.titleDe/, 'the German chapter title is kept as a small line');
  assert.match(src, /chapterMeta\.storyEn/, 'the one-line story is rendered');
  // The old heading is only the fallback for a level without a meta module.
  assert.match(src, /\?\? `\$\{de \? 'Lektion' : 'Lessons'\} \$\{lektionen\[0\]\?\.nr\}–/, 'the "Lessons 1–3" label survives only as the fallback, in the reader\'s language');
});

test('no tour opens by itself: the welcome is the one orientation (Wave 1, 2026-10-14)', () => {
  // The three-step FirstRunTour opened over the welcome that already says the same — a dialog
  // between a first-time learner and the Start button. The welcome is always one tap away,
  // in the box "How this course works" (test above).
  const src = read(HOME);
  assert.doesNotMatch(src, /import FirstRunTour|<FirstRunTour|data-tour=/);
  assert.ok(!existsSync(join(ROOT, 'src/components/course/FirstRunTour.jsx')), 'the tour component is gone, not just unmounted');
  assert.doesNotMatch(src, /showWelcome|<details[^>]*\bopen=/, 'and nothing on the page opens the box but the learner');
});

// ---------------------------------------------------------------------------
// 2. Endowed progress
// ---------------------------------------------------------------------------

test('the unlock rule carries an endowed clause, and endowed never marks a node done', () => {
  const src = read(HOME);
  assert.match(
    src,
    /const unlocked = \(!user \|\| loaded\) && \(endowed \|\| node\.index === 0 \|\| done\.has\(path\[node\.index - 1\]\.id\)\);/,
    'unlocked must be: loaded && (endowed || first || previous done)',
  );
  assert.match(src, /placedAbove\(profile\?\.current_level, level\)/, 'endowed reads the placement from the profile');
  assert.match(src, /searchParams\.get\('from'\) === 'placement'/, 'and from the results page hand-off');
  // `done` is only ever set from the ledger / local store — never widened by the endowed flag.
  const setDoneCalls = [...src.matchAll(/setDone\(([^)]*)\)/g)].map((m) => m[1]);
  assert.ok(setDoneCalls.length >= 2, 'setDone call sites not found');
  for (const arg of setDoneCalls) assert.doesNotMatch(arg, /endowed|path/, `setDone must not be driven by endowed: setDone(${arg})`);
});

test('placedAbove compares on the level ladder in either case and never promises a level', async () => {
  const { placedAbove } = await import('../src/pages/CurriculumHomePage.jsx').catch(() => ({}));
  if (placedAbove) {
    assert.equal(placedAbove('A2.1', 'a1.1'), true);
    assert.equal(placedAbove('a1.2', 'a1.1'), true);
    assert.equal(placedAbove('A1.1', 'a1.1'), false);
    assert.equal(placedAbove(null, 'a1.1'), false);
    assert.equal(placedAbove('nonsense', 'a1.1'), false);
  }
  // Whether or not the JSX module can load under node, the rule text is pinned.
  const src = read(HOME);
  assert.match(src, /LEVEL_ORDER\.indexOf\(String\(placed \|\| ''\)\.toUpperCase\(\)\)/, 'DB level is UPPERCASE; normalise before comparing');
  assert.ok(LEVEL_ORDER[0] === 'A1.1', 'the ladder starts at A1.1');
  assert.match(src, /Your test suggests a level above/, 'the endowed label says "your test suggests"');
  // The sentence leads on to the course the test pointed at, not only to the A1.1 purchase below it (2026-12-26).
  assert.match(src, /const placedStation = placedAbove\(profile\?\.current_level, level\) \? stationFor\(profile\.current_level\) : null;/);
  assert.match(src, /\{endowed && payNotice && \([\s\S]{0,120}href=\{placedStation\?\.coursePage \|\| '\/courses\/'\} data-placed-course/);
  assert.doesNotMatch(src, /you will pass|guaranteed|you are (now )?[AB][12]\.[12]/i, 'no pass or level promise');
});

test('the footer tells a signed-out visitor where their progress lives', () => {
  const src = read(HOME);
  assert.match(src, /Your progress saves on this device until you sign in\./);
  assert.match(src, /user \? ' Unfinished exercises may only be saved in this browser\.' : ' Your progress saves on this device until you sign in\.'/, 'the sentence is conditional on `user`');
});

// ---------------------------------------------------------------------------
// 3. The Lektion intro screen
// ---------------------------------------------------------------------------

test('IntroStage exists, the player imports it, and it is player state that preview skips', () => {
  const intro = read(INTRO);
  assert.match(intro, /export default function IntroStage/);
  assert.match(intro, /meta\.characters\.filter\(\(c\) => c\.appearsIn\.includes\(lektion\.nr\)\)/, 'the cast is filtered by appearsIn');
  assert.match(intro, /data-avatar-slot=\{c\.name\}/, 'initial circles carry the avatar slot for Wave 2 art');
  assert.match(intro, /intro\.canDoEn/, 'the "by the end you can" list comes from lektionIntro.canDoEn');
  assert.match(intro, /intro\.situationEn/, 'the situation line comes from lektionIntro.situationEn');
  assert.match(intro, /lektionMinutesEstimate\(lektion\)/, 'the time is derived from the Lektion (an estimate), never typed');
  assert.match(intro, /useLessonLang\(\)/, 'the intro follows the chrome-language toggle');

  const player = read(PLAYER);
  assert.match(player, /import IntroStage from '\.\.\/\.\.\/components\/lesson\/IntroStage\.jsx'/);
  // A resumed run (tests/lesson-run-resume.test.mjs) is the one other case that skips it.
  assert.match(player, /const \[introDone, setIntroDone\] = useState\(preview \|\| !!resumed\);/, 'introDone is player state, default false, true in preview and in a resumed run');
  assert.match(player, /if \(!introDone\) \{\s*return <IntroStage/, 'the intro renders before stage 0');
  assert.doesNotMatch(read('src/lib/lesson/buildLesson.js'), /kind: 'intro'/, 'the intro must NOT be a buildLesson stage');
});

test('Start fires lesson_started and the recap write fires lesson_completed', () => {
  const player = read(PLAYER);
  assert.match(player, /import \{ trackLessonCompleted, [^}]*trackLessonStarted[^}]* \} from '\.\.\/\.\.\/lib\/funnelTracking\.js'/);
  // One run id (runState.js) joins start and completion, so time-to-complete is measurable. Start is
  // a no-op until the run's inputs are in (tests/lesson-late-load.test.mjs), and freezes them.
  assert.match(player, /const start = \(\) => \{\s*if \(!ready \|\| started.current\) return;\s*started\.current = true;\s*if \(!preview && user\) startWrite.current = startLesson\(user.id, curriculum.level, lektion.id\).catch\(\(\) => false\);\s*trackLessonStarted\(curriculum\.level, lektion\.id, runId\);\s*setIntroDone\(true\);\s*\};/);
  assert.match(player, /return <IntroStage curriculum=\{curriculum\} lektion=\{lektion\} ready=\{ready\} freeDays=\{freeDays\} onStart=\{start\} \/>;/);
  assert.match(player, /setSaved\(true\);\s*trackLessonCompleted\(curriculum\.level, lektion\.id, runId, skillProps\(skillLines\(\{ score, attempts, skills \}\)\)\);/, 'completed is tracked exactly where the lesson is persisted, with what the run measured');
  const funnel = read('src/lib/funnelTracking.js');
  assert.match(funnel, /export const trackLessonStarted = \(level, topic, runId\) => \{\s*track\('lesson_started', \{ level, topic, run_id: runId \}\)/);
  assert.match(funnel, /export const trackLessonCompleted = \(level, topic, runId, skills = \{\}\) => track\('lesson_completed', \{ level, topic, run_id: runId, \.\.\.skills \}\)/);
});

test('the intro string table is complete in both languages and the German is Sie', () => {
  const src = read(INTRO);
  const en = [...src.matchAll(/'(intro\.[a-zA-Z]+)':/g)].map((m) => m[1]);
  const keys = [...new Set(en)];
  assert.ok(keys.length >= 6, 'the intro table is suspiciously small');
  for (const k of keys) assert.equal(en.filter((x) => x === k).length, 2, `${k} must appear in both the en and de tables`);
  assert.doesNotMatch(src, /\b(du|dich|dir|dein|deine[mnrs]?|kannst|hast)\b/, 'German chrome must be Sie');
});

test('every A1.1 Lektion has a cast, a chapter and an intro to render', () => {
  for (const l of CURRICULUM_A11.lektionen) {
    assert.ok(A11_META.characters.some((c) => c.appearsIn.includes(l.nr)), `Lektion ${l.nr} has nobody in its cast strip`);
    assert.equal(A11_META.chapters.filter((c) => c.lektionen.includes(l.nr)).length, 1, `Lektion ${l.nr} must sit in exactly one chapter`);
    assert.ok(A11_META.lektionIntro[l.id], `Lektion ${l.nr} has no intro`);
  }
});

// ---------------------------------------------------------------------------
// 4. The placement hook
// ---------------------------------------------------------------------------

test('LevelTestResults links the free first lesson of A1.1 from every result, never the A1.1 course home', () => {
  const src = read(RESULTS);
  assert.match(src, /const placedAtStart = finalSublevel === 'A1\.1';/);
  // An A1.1 result: the course card with its price, and lesson 1 as its free try.
  assert.match(src, /<Button to=\{FIRST_LESSON_HREF\}>\{startCourse\.owned \? say\('Start lesson 1', 'Lektion 1 beginnen'\) : say\('Try lesson 1 free', 'Lektion 1 kostenlos testen'\)\}/);
  assert.match(src, /priceLine: globalThis\.dmPartner\?\.priceLine\('a1\.1', priceNow, lang\) \|\| coursePriceLine\('a1\.1', priceNow, lang\)/, 'the partner price and fallback are both derived for the same level, date and language');
  // A higher result: the same lesson as the way back, and nothing that opens A1.1's home. That home said
  // "above A1.1" and offered only A1.1 for sale (first-session finding 9, 2026-12-26).
  assert.match(src, /\{!placedAtStart && \(\s*<Card interactive as=\{Link\} to=\{FIRST_LESSON_HREF\}/);
  assert.doesNotMatch(src, /from=placement|'\/course\/a1\.1'/, 'no door to the A1.1 course home');
  assert.match(src, /import \{[^}]*\bFIRST_LESSON_HREF\b[^}]*\} from '\.\.\/\.\.\/lib\/firstRun\.js'/, 'the same Lektion 1 URL as the primary CTA');
  assert.doesNotMatch(src, /all Lektionen unlocked|every Lektion is open/, 'a placement opens no Lektion past the gate');
  assert.doesNotMatch(src, /\/course\/a1\.1\//, 'SPA course routes carry no trailing slash');
  assert.doesNotMatch(src, /you will pass|guaranteed to/i, 'no pass promise');
});

// ---------------------------------------------------------------------------
// 5. Wave 2: LessonRing, MilestoneCard, FloatingIntroButton hidden
// ---------------------------------------------------------------------------

test('the course home wraps every path node in a LessonRing keyed on the same state', () => {
  const src = read(HOME);
  assert.match(src, /import LessonRing from '\.\.\/components\/course\/LessonRing\.jsx'/);
  assert.match(src, /import MilestoneCard from '\.\.\/components\/course\/MilestoneCard\.jsx'/);
  assert.match(
    src,
    /<LessonRing state=\{state\}[^>]*>\s*<Node/,
    'LessonRing must wrap Node and read the same `state` the label/icon logic already computes',
  );
  assert.match(src, /<MilestoneCard streak=\{streak\}\s*\/>/, 'MilestoneCard is mounted with the forgiving streak');
});

test('LessonRing is a two-state ring (done vs not) because per-node status is not available cheaply', () => {
  const src = read('src/components/course/LessonRing.jsx');
  assert.match(src, /const done = state === 'done';/);
  assert.match(src, /strokeDashoffset=\{done \? 0 : c\}/);
  assert.match(src, /getProgramProgress/i, 'the file must explain why it only has done/not-done, not a partial ring');
  assert.match(src, /prefers-reduced-motion|motion-reduce:/, 'reduced motion must be respected somewhere in the file');
});

test('FloatingIntroButton is hidden on the course home, not just the player', () => {
  const src = read('src/App.jsx');
  assert.match(
    src,
    /\{!focused && chrome !== 'course' && <OutsideAdmin><FloatingIntroButton \/><\/OutsideAdmin>\}/,
    'the course chrome must be excluded alongside the focused/player chrome',
  );
});

test('RecapStage mounts WordsLearnedCards from the recap stage\'s own wortfeld', () => {
  const src = read('src/components/lesson/RecapStage.jsx');
  assert.match(src, /import WordsLearnedCards from '\.\/WordsLearnedCards\.jsx'/);
  assert.match(src, /stage\.wortfeld && stage\.wortfeld\.length > 0/);
  assert.match(src, /<WordsLearnedCards words=\{stage\.wortfeld\} \/>/);
  // SaveProgressCard for signed-out learners must still be there (P4 requirement kept).
  assert.match(src, /!user && level \? <SaveProgressCard level=\{level\} \/> : null/);
});

test('buildLesson attaches the Lektion\'s own wortfeld to the recap stage', () => {
  const src = read('src/lib/lesson/buildLesson.js');
  assert.match(src, /kind: 'recap'/);
  assert.match(src, /wortfeld: lektion\.wortfeld \|\| \[\],/);
});

test('WordsLearnedCards flips per card via a real control (button + aria-pressed), never colour alone', () => {
  const src = read('src/components/lesson/WordsLearnedCards.jsx');
  assert.match(src, /type="button"/, 'the flip control must be a real button, keyboard-reachable by default');
  assert.match(src, /aria-pressed=\{flipped\}/);
  assert.match(src, /aria-label=\{/, 'flip state must be announced in text, not colour alone');
});
