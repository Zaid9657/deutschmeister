// A1.1 finish rules: contextual input, complete speaking handoffs, language
// preference, one typo retry, honest completion and no premature certificate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULUM_A11 as curriculum } from '../src/data/curricula/a11.js';
import { curriculumPath } from '../src/data/curricula/index.js';
import { buildLesson, isTypedItem, planPractice } from '../src/lib/lesson/buildLesson.js';
import * as checker from '../src/lib/lesson/check.js';
import { politeCaseItem } from '../src/data/lessonPools/quality.js';
import {
  wortfeldInputCoverage, wortfeldCoverage, noticeFormCoverage, missionlessLektionen,
  producedBeforeTaught, itemLexis, loadPoolItems, taughtUpTo, levelSpec, untaughtTokens,
} from '../scripts/validate-curriculum.mjs';
import { lessonDateFormat } from '../src/lib/lesson/strings.js';
import { loadJsxModule } from './helpers/renderJsx.mjs';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pool = { items: loadPoolItems() };

function elements(tree, predicate) {
  if (Array.isArray(tree)) return tree.flatMap((node) => elements(node, predicate));
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...elements(tree.props?.children, predicate)];
}
const node = (tree, type) => elements(tree, (el) => el.type === type)[0];
const words = (tree) => {
  if (Array.isArray(tree)) return tree.map(words).join(' ');
  if (typeof tree === 'string' || typeof tree === 'number') return String(tree);
  return tree?.props ? words(tree.props.children) : '';
};
// Stateful hooks replay the actual component callbacks, including effects when
// their dependencies change. No source-extracted replacement of the submit logic.
function hooks() {
  const slots = []; let cursor = 0; let effects = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  return {
    react: {
      useState(initial) {
        const i = cursor++;
        if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
        return [slots[i], (v) => { slots[i] = typeof v === 'function' ? v(slots[i]) : v; }];
      },
      useRef(initial) { const i = cursor++; return slots[i] ||= { current: initial }; },
      useMemo(fn) { return fn(); },
      useEffect(fn, deps) { const i = cursor++; if (!same(slots[i], deps)) { slots[i] = deps; effects.push(fn); } },
    },
    render(Component, props) { cursor = 0; const tree = Component(props); const pending = effects; effects = []; pending.forEach((fn) => fn()); return tree; },
  };
}
const icons = new Proxy({}, { get: (_, name) => name });
const strings = (lang) => ({ useLessonLang: () => [lang], t: (key) => key, partEyebrow: (_part, name) => name });

async function exercise(name, lang = 'de') {
  const state = hooks(); const results = []; let continued = 0;
  const stubs = {
    './CommandHelp.jsx': { default: 'CommandHelp' },
    // The retry tests isolate exercise controls; the new closed Arabic feedback has its own coverage.
    './ArabicHelp.jsx': { FeedbackArabicHelp: () => null },
    '../../lib/lesson/guidedFeedback.js': await import('../src/lib/lesson/guidedFeedback.js'),
    react: state.react, 'lucide-react': icons,
    '../ui/Button.jsx': { default: 'Button' }, '../ui/Card.jsx': { default: 'Card' },
    './FeedbackSheet.jsx': { default: 'FeedbackSheet' }, './ExplainAnswer.jsx': { default: 'ExplainAnswer' }, './UmlautKeys.jsx': { default: 'UmlautKeys' }, './Filled.jsx': { default: 'Filled' },
    './PlayButton.jsx': { default: 'PlayButton' },
    '../../lib/lesson/strings.js': strings(lang), '../../lib/lesson/check.js': checker,
    '../../lib/lesson/buildLesson.js': { isTypedItem }, '../../data/lessonPools/quality.js': { politeCaseItem },
  };
  const { default: Component } = await loadJsxModule(`src/components/lesson/${name}.jsx`, stubs);
  const props = { index: 0, total: 1, onResult: (...args) => results.push(args), onNext: () => continued++,
    item: { id: 'sample', type: 'fill_blank', questionDe: 'Ergänzen Sie: ___', questionEn: 'ENGLISH PROMPT', answer: 'Hallo', accepted: ['Hallo'] },
    line: { index: 0, de: 'Hallo.', en: 'ENGLISH TRANSLATION' },
  };
  const render = () => state.render(Component, props);
  render();
  const typeAndCheck = (text) => {
    let tree = render();
    (node(tree, 'input') || node(tree, 'textarea')).props.onChange({ target: { value: text } });
    tree = render();
    elements(tree, (el) => el.type === 'Button' && words(el) === 'action.check')[0].props.onClick();
    return render();
  };
  return { render, typeAndCheck, props, results, continued: () => continued };
}

test('every word reaches contextual input; bare lemmas and writing answers cannot satisfy coverage', () => {
  assert.deepEqual(wortfeldInputCoverage(curriculum), []);
  assert.deepEqual(wortfeldCoverage(curriculum), []);
  const miniature = { level: 'a1.1', lektionen: [{ nr: 1, wortfeld: [{ de: 'der Rucksack', word: 'Rucksack', article: 'der' }], schreiben: { sample: 'Der Rucksack ist blau.' } }] };
  assert.equal(wortfeldInputCoverage(miniature).length, 1);
  miniature.lektionen[0].wortfeld[0].exampleDe = 'Der Rucksack ist blau.';
  assert.deepEqual(wortfeldInputCoverage(miniature), []);
  const surface = read('src/components/lesson/WortfeldStage.jsx');
  assert.match(surface, /line=\{w\.exampleDe \|\| lineFor/);
  for (const l of curriculum.lektionen) {
    const words = buildLesson({ curriculum, lektion: l, pool }).stages.filter((s) => ['wortfeld', 'read'].includes(s.kind)).flatMap((s) => s.words);
    for (const w of l.wortfeld.filter((w) => w.exampleDe)) assert.equal(words.find((x) => x.wordId === w.wordId).exampleDe, w.exampleDe);
  }
});

test('every bold grammar form is exemplified before assessment, and production never reaches ahead', () => {
  assert.deepEqual(noticeFormCoverage(curriculum), []);
  assert.deepEqual(producedBeforeTaught(curriculum), []);
  const changed = structuredClone(curriculum);
  changed.lektionen[0].notice.bodyDe += ' **Zukunftsform**';
  assert.ok(noticeFormCoverage(changed).some((r) => r.form === 'Zukunftsform'));
  assert.match(read('src/components/lesson/NoticeStage.jsx'), /notice\.formExamples\.map/);
});

test('new contextual input introduces no unexplained vocabulary', () => {
  const spec = levelSpec('a1.1');
  const known = taughtUpTo(curriculum, spec);
  for (const l of curriculum.lektionen) {
    const examples = [...l.wortfeld.map((w) => w.exampleDe).filter(Boolean), ...(l.notice.formExamples || [])];
    for (const text of examples) assert.deepEqual(untaughtTokens({ questionDe: text }, known.get(l.nr), spec), [], `L${l.nr}: ${text}`);
  }
});

test('every speaking task reaches either a real mission or a complete course handoff', () => {
  assert.deepEqual(missionlessLektionen(curriculum), []);
  const task = { missionOrder: null, promptDe: 'Fragen Sie nach dem Zug.', teil: 'Sprechen Teil 2', hintWords: ['Zug'], anrede: 'Sie' };
  const c = (open) => ({ lektionen: [{ nr: 1, sprechen: { open } }] });
  assert.deepEqual(missionlessLektionen(c(task)), []);
  for (const bad of [{ promptDe: ' ' }, { teil: '' }, { hintWords: [] }, { anrede: 'du' }]) assert.deepEqual(missionlessLektionen(c({ ...task, ...bad })), [1]);
  assert.deepEqual(missionlessLektionen(c({ missionOrder: 1 })), []);
});

test('the remaining whole-pool lexis notices are deferred or unreachable; every repeated practice draw respects teaching', () => {
  const byId = new Map(pool.items.map((it) => [it.id, it]));
  for (const row of itemLexis(curriculum)) {
    const earliest = byId.get(row.id)?.minLektion;
    assert.ok(earliest === null || earliest > row.nr, `${row.id}: warning reaches the learner in L${row.nr}`);
  }
  const spec = levelSpec('a1.1'); const taught = taughtUpTo(curriculum, spec);
  for (let attempt = 1; attempt <= 12; attempt++) {
    for (const [nr, items] of planPractice(curriculum, pool, attempt)) {
      for (const item of items) assert.deepEqual(untaughtTokens(item, taught.get(nr), spec), [], `L${nr}, run ${attempt}, ${item.id}`);
    }
  }
});

test('spelled names accept punctuation, typographic dashes and whitespace without changing their letters', () => {
  for (const separator of ['-', '–', '—', ' ', ', ', '.', '/', ' · ', ': ']) {
    const spelled = [...'CHAKIRI'].join(separator);
    assert.equal(checker.spellingApplies(spelled), true);
    assert.equal(checker.checkAnswer(spelled, 'C-H-A-K-I-R-I.').result, checker.RESULT.CORRECT, separator);
    assert.equal(checker.checkAnswer('CHAKIRI', spelled).result, checker.RESULT.CORRECT, separator);
    assert.equal(checker.checkAnswer('CHAKRI', spelled).result, checker.RESULT.WRONG, separator);
  }
  assert.equal(checker.checkAnswer('hallo', 'Hallo').result, checker.RESULT.TYPO);
  assert.equal(checker.checkAnswer('ihr', 'Ihr', { caseSensitive: true }).result, checker.RESULT.WRONG);
});

for (const name of ['PracticeItem', 'DictationItem']) {
  test(`${name}: a case-only miss offers exactly one retry and records only the first response`, async () => {
    const e = await exercise(name);
    const first = e.typeAndCheck('hallo');
    assert.equal(e.results.length, 1);
    assert.equal(e.results[0][1].result, checker.RESULT.TYPO);
    let feedback = node(first, 'FeedbackSheet');
    assert.equal(feedback.props.primaryLabel, 'action.again');
    feedback.props.onExplain?.();
    e.render();
    feedback.props.onContinue();
    assert.equal(node(e.render(), 'ExplainAnswer'), undefined, 'retry closes the explanation before editing');
    assert.ok(!(node(e.render(), 'input') || node(e.render(), 'textarea')).props.disabled);
    feedback = node(e.typeAndCheck('hallo'), 'FeedbackSheet');
    assert.equal(feedback.props.primaryLabel, undefined, 'no second retry');
    feedback.props.onContinue();
    assert.equal(e.continued(), 1);
    assert.equal(e.results.length, 1, 'retry cannot inflate first-response accuracy');
    // A new item gets its own retry and response, even when React reuses the component.
    if (name === 'PracticeItem') e.props.item = { ...e.props.item, id: 'next' };
    else e.props.line = { ...e.props.line, index: 1 };
    e.render();
    assert.equal(node(e.typeAndCheck('Hallo'), 'FeedbackSheet').props.result, checker.RESULT.CORRECT);
    assert.equal(e.results.length, 2);
  });
  test(`${name}: Deutsch mode does not show an unsolicited English prompt or feedback`, async () => {
    const e = await exercise(name);
    assert.doesNotMatch(words(e.render()), /ENGLISH/);
    assert.equal(node(e.typeAndCheck('Hallo'), 'FeedbackSheet').props.explanation, null);
  });
}

test('pretest and speaking translations respect Deutsch mode and dialogue translations start closed there', () => {
  assert.equal((read('src/components/lesson/PretestStage.jsx').match(/lead=\{lang === 'de' \? null : pretest\.promptEn\}/g) || []).length, 2);
  assert.match(read('src/components/lesson/SpeakingStage.jsx'), /lang !== 'de' && open\.promptEn/);
  assert.match(read('src/components/lesson/DialogStage.jsx'), /glossByLang\[lang\]/);
});

test('switching to Deutsch closes automatic glosses but still allows explicit translations', async () => {
  const state = hooks(); let lang = 'en';
  const Component = (await loadJsxModule('src/components/lesson/DialogStage.jsx', {
    react: state.react, 'lucide-react': icons,
    '../ui/Card.jsx': { default: 'Card' }, './StageShell.jsx': { default: 'StageShell' },
    '../illustrations/CharacterAvatar.jsx': { default: 'Avatar' },
    '../../lib/lesson/speech.js': { audioFor: () => null, speechAvailable: () => false, playChecked() {} },
    './PlayButton.jsx': { AudioFailureNotice: 'AudioFailureNotice' },
    '../../lib/lesson/strings.js': { useLessonLang: () => [lang], t: (key) => key },
    '../../lib/lesson/gloss.js': { buildLexicon: () => [], glossTokens: () => [], parseLektionId: () => null },
  })).default;
  const render = () => state.render(Component, { stage: { glossOpen: true, dialog: { lines: [{ speaker: 'Ana', de: 'Hallo.', en: 'ENGLISH GLOSS' }] } } });
  assert.match(words(render()), /ENGLISH GLOSS/);
  lang = 'de';
  assert.doesNotMatch(words(render()), /ENGLISH GLOSS/);
  node(render(), 'StageShell').props.secondary.props.onClick();
  assert.match(words(render()), /ENGLISH GLOSS/, 'an explicit translation request still works in German');
});

test('completion reports actual milestones, preserves the live next course and offers review', () => {
  const src = read('src/pages/CourseCompletePage.jsx');
  assert.doesNotMatch(src, /XP earned|prove it|real pass threshold|half exam length|variant="celebrate"/);
  assert.match(src, /localDoneIds\(level\)/, 'guest progress is visible instead of a permanent loading screen');
  assert.match(src, /useLessonLang\(/);
  assert.match(src, /<LangToggle/);
  assert.match(src, /\/course\/\$\{level\}\/review/);
  assert.match(src, /<CoursePrice level=\{step\.station\.level\}/, 'the next live course shows its current price even without a checkout id');
  const price = read('src/components/CoursePrice.jsx');
  assert.match(price, /coursePriceLine\(level, now, language\)/, 'launch wording comes from pricing.js');
  assert.match(src, /kein Goethe-\/telc-Ergebnis/);
  assert.equal(curriculumPath(curriculum).filter((n) => n.kind === 'lektion').length, 12);
  // Live-next-course and existing checkout/access branches also run in course-certificate.test.
});

const certificate = async (state, { user = null, loading = false, lang = 'de', done = new Set(), completedAt = null } = {}) => (
  (await loadJsxModule('src/pages/CourseCertificatePage.jsx', {
    react: state.react,
    'react-router-dom': { useParams: () => ({ level: 'a1.1' }), Link: 'Link', Navigate: 'Navigate' },
    '../contexts/AuthContext': { useAuth: () => ({ user, loading }) },
    '../lib/lesson/strings.js': { useLessonLang: () => [lang], lessonDateFormat }, '../hooks/useScreenTitle.js': { useScreenTitle: () => {} },
    '../data/courses/index.js': { courseFor: () => ({}) },
    '../data/courseTests/index.js': { courseTestDescription: () => 'Adaptierter Kurstest.' },
    '../data/curricula/index.js': { curriculumFor: () => curriculum, curriculumPath },
    '../services/lessonService.js': { programKeyFor: () => 'a11_course' },
    '../services/programProgress': { getProgramProgress: async () => done, getProgramCompletedAt: async () => completedAt },
    '../lib/courseFlow.js': { flattenCourse: () => [], isComplete: () => false, courseCertificate: () => '/course/a1.1/certificate', courseComplete: () => '/complete', courseHome: () => '/course/a1.1' },
    '../components/ui/Button.jsx': { default: 'Button' }, '../components/FullPageRedirect.jsx': { default: 'Redirect' },
  })).default
);

test('a certificate cannot render its completion claim or print action while progress is pending', async () => {
  for (const who of [{ user: { id: 'u1' } }, { loading: true }]) {
    const state = hooks();
    const tree = state.render(await certificate(state, who), {});
    assert.match(words(tree), /Kursfortschritt wird geprüft/);
    assert.doesNotMatch(words(tree), /abgeschlossen hat|Drucken/);
    assert.equal(node(tree, 'Link').props.to, '/course/a1.1');
  }
});

// MAJOR 5 (2026-11-25): a guest read „wird geprüft …" for ever, in German under English chrome, and the
// certificate carried the day it was opened.
test('a guest on the certificate page is told why and gets a way on, in the chrome language', async () => {
  for (const [lang, said, other] of [['de', /Melden Sie sich an/, /Sign in|Log in/], ['en', /Log in to open it/, /Melden|Anmelden|Kursfortschritt|Sign in/]]) {
    const state = hooks();
    const tree = state.render(await certificate(state, { lang }), {});
    assert.match(words(tree), said);
    assert.doesNotMatch(words(tree), other, lang);
    const door = node(tree, 'Button');
    assert.equal(door.props.to, '/login');
    assert.equal(door.props.state.from.pathname, '/course/a1.1/certificate', 'sign-in comes back here');
    assert.equal(node(tree, 'Link').props.to, '/course/a1.1');
  }
});

test('the certificate shows the day the last step was completed, in German, with the chrome around it in its own language', async () => {
  const done = new Set(curriculumPath(curriculum).map((n) => n.id));
  for (const lang of ['de', 'en']) {
    const state = hooks();
    const Component = await certificate(state, { user: { id: 'u1', email: 'a@example.test' }, lang, done, completedAt: '2026-10-03T12:00:00+00:00' });
    state.render(Component, {});
    await new Promise((resolve) => setTimeout(resolve, 5));
    const text = words(state.render(Component, {}));
    assert.match(text, /abgeschlossen hat/);
    assert.match(text, /3\. Oktober 2026/, 'never today\'s date when the data has one');
    assert.match(text, lang === 'de' ? /Drucken/ : /Print \/ save as PDF/);
  }
});
