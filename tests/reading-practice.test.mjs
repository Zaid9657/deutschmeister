import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { pageHooks, elements, words } from './helpers/screenText.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as practice from '../src/lib/readingPractice.js';
import * as tasks from '../src/lib/readingTasks.js';
import { courseDestination } from '../src/lib/courseLibrary.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const texts = ['a1-lessons', 'a2-lessons', 'b1-b21-lessons'].flatMap(file => JSON.parse(read('content/reading/' + file + '.json')));
const lesson = (title, overrides = {}) => {
  const row = texts.find(item => item.title_de === title);
  return { level: row?.level.toLowerCase() || 'a1.1', titleDe: title, contentDe: row?.content_de || '', ...overrides };
};
const as = name => ({ default: name });
const ui = lang => ({ default: () => ({ say: sayIn(lang), lang }) });
const find = (tree, type, label) => elements(tree).find(n => n.type === type && (!label || words(n) === label))?.props;
const links = tree => elements(tree).filter(el => el.type === 'a').map(el => el.props.href);

test('the reading list presents exam parts in order inside their slots, preserving original IDs', async () => {
  const data = ['Welcome', 'A (wie in der Prüfung, Teil 2)', 'B (wie in der Prüfung, Teil 3)',
    'C (wie in der Prüfung, Teil 1)', 'Office'].map((title_de, id) => ({ id, title_de, level: 'a1.1' }));
  const query = { select() { return this; }, eq() { return this; }, order() { return { data }; } };
  const loader = read('src/services/readingService.js').replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const get = runInNewContext(loader + '\ngetReadingLessonsByLevel', { supabase: { from: () => query } });
  assert.deepEqual((await get('a1.1')).map(l => l.id), [0, 3, 1, 2, 4]);
});

test('wrong-answer evidence must exist in the source and still match after checks move', () => {
  const paragraphs = ['Das ist mein Haus.', 'Hallo. Die Wohnung hat zwei Zimmer. Ich heiße Anna.'];
  const check = { statement_de: 'Annas Wohnung hat drei Zimmer.', answer: 'falsch' };
  assert.deepEqual(practice.evidenceFor(paragraphs, check),
    { quote: 'Die Wohnung hat zwei Zimmer.', focus: 'zwei Zimmer', paragraph: 1 });
  assert.equal(practice.evidenceFor(['Die Wohnung ist klein.'], check), null);
  const local = texts.filter(t => t.level === 'A1.1');
  for (const { checks, content_de } of local) {
    const source = content_de.split('\n').filter(p => p.trim());
    for (const q of checks) {
      const match = practice.evidenceFor(source, q, practice.adPair(source, q));
      assert.ok(match, q.statement_de);
      assert.ok(source[match.paragraph].includes(match.quote));
      assert.ok(match.quote.includes(match.focus));
    }
  }
});

test('the complete numbered situation stays with both adverts. The larger matching set never fabricates a match for x', () => {
  for (const text of texts.filter(l => l.title_de.startsWith('Anzeigen '))) {
    const paragraphs = text.content_de.split('\n').filter(p => p.trim());
    for (const q of [...text.checks].reverse()) {
      const pair = practice.adPair(paragraphs, q);
      assert.equal(pair.situation.split(':')[0], q.statement_de.split(':')[0]);
      assert.match(pair.a, /^\(a\)/);
      assert.match(pair.b, /^\(b\)/);
      assert.equal(practice.adPair(paragraphs.slice(0, pair.start + 2), q), null);
    }
  }
  const sheet = texts.find(l => l.title_de.startsWith('Lesen Teil 4'));
  const paragraphs = sheet.content_de.split('\n').filter(p => p.trim());
  for (const q of sheet.checks) {
    const adverts = practice.matchingAds(paragraphs, q);
    assert.equal(adverts.length, 6);
    const match = practice.evidenceFor(paragraphs, q, null, adverts);
    if (q.answer === 'x') assert.equal(match, null);
    else assert.ok(match.quote.startsWith(q.answer + ')'));
  }
});

test('every free reading has a separate decision and a German model. The apple problem requires the actual unit price', () => {
  const titles = ['Ich bin Anna', 'Meine Familie', 'Mein Tag', 'Eine E-Mail lesen (wie in der Prüfung, Teil 1)',
    'Der erste Tag im Büro', ...texts.filter(t => t.level === 'A1.1').map(t => t.title_de)];
  assert.equal(titles.length, 12);
  for (const lang of ['en', 'de', 'ar']) {
    for (const title of titles) {
      const task = tasks.readingTask(lesson(title), sayIn(lang));
      assert.equal(new Set(task.choices).size, 3, title);
      assert.ok(task.choices[task.answer] && task.task && task.model && task.hint);
      if (lang === 'ar') assert.match(task.prompt, /\p{Script=Arabic}/u);
    }
  }
  assert.equal(tasks.readingTask(lesson('Im Supermarkt', { contentDe: 'Äpfel kosten heute mehr.' }), sayIn('en')).choices, undefined);
});

async function view(item, lang, owned = false) {
  const h = pageHooks();
  const first = [];
  const { default: Practice } = await loadJsxModule('src/components/ReadingPractice.jsx', {
    react: h.react, '../hooks/useUiText.js': ui(lang), '../lib/readingTasks.js': tasks,
    '../lib/courseLibrary.js': { courseDestination },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: () => owned }) },
    './ui/Button.jsx': as('action'), './ui/Card.jsx': as('card'),
  });
  const render = () => h.render(Practice, { lesson: item, onFirstChoice: correct => first.push(correct) });
  return { render, first, choose: value => find(render(), 'action', value).onClick() };
}

test('one-kilo hint, more than budget, retry and model are separate from the first transfer result', async () => {
  const { render, first, choose } = await view(lesson('Im Supermarkt'), 'ar');
  assert.equal(find(render(), 'textarea'), undefined);
  assert.deepEqual(links(render()), ['/ar/library/market/']);
  choose('1 kg');
  assert.match(words(render()), /يوروان/);
  assert.equal(words(find(render(), 'mark').children), 'zwei Euro');
  choose('3 kg');
  assert.match(words(render()), /ستة يورو/);
  choose('2 kg');
  assert.ok(find(render(), 'textarea'));
  assert.doesNotMatch(words(render()), /Ich möchte/);
  choose('قارن إجابتك بمثال');
  assert.match(words(render()), /Ich möchte zwei Kilo Äpfel, bitte/);
  assert.deepEqual(first, [false]);
  assert.ok(links(render()).includes('/course/a1.1/l/1'));
  assert.ok(links(render()).includes('/ar/courses/a1-1/'));
  assert.ok(!links(render()).includes('/course/a1.1/l/4'));
});

test('a buyer goes directly to their market lesson and sees no purchase link', async () => {
  const { render, first, choose } = await view(lesson('Im Supermarkt'), 'en', true);
  choose('2 kg');
  assert.deepEqual(first, [true]);
  assert.deepEqual(links(render()), ['/course/a1.1/l/4', '/library/market/']);
});

test('B2.1 requires two arguments, leaves open writing ungraded and shows the right free part', async () => {
  const { render, first, choose } = await view(lesson('Zwischen Homeoffice und Büro: Die neue Arbeitswelt'), 'de');
  assert.match(words(render()), /zwei Argumenten/);
  assert.deepEqual(links(render()), []);
  choose('Mit einem Beispiel vergleichen');
  assert.match(words(render()), /Bürotage/);
  assert.deepEqual(first, []);
  assert.ok(links(render()).includes('/course/first?level=b2.1'));
});

test('checking every answer wrong does not save progress, congratulate or ask for a review', async () => {
  const h = pageHooks();
  const saved = [];
  const item = lesson('Ich bin Anna', { id: 'guest', checks: Array.from({ length: 4 }, () => ({ answer: 'falsch' })) });
  const { default: Page } = await loadJsxModule('src/pages/ReadingLessonPage.jsx', {
    react: h.react, 'react-router-dom': { useParams: () => ({ level: 'a1.1', lessonId: 'guest' }), useNavigate: () => () => {} },
    '../hooks/useUiText.js': ui('ar'), '../utils/readingLabels': { readingWords() {}, readingMinutes() {} },
    'react-i18next': { useTranslation: () => ({ t: key => key, i18n: { language: 'en' } }) },
    'lucide-react': {}, '../contexts/ThemeContext': { useTheme: () => ({ setCurrentLevel() {} }) },
    '../contexts/ProgressContext': { useProgress: () => ({ isItemLearned: () => false, markAsLearned: (...args) => saved.push(args) }) },
    '../contexts/AuthContext': { useAuth: () => ({}) }, '../components/LevelSubscriptionGuard': as('guard'),
    '../data/content': { levels: ['a1.1'] },
    '../services/readingService': { getReadingLessonById: async () => item, getReadingLessonsByLevel: async () => [item] },
    '../services/arabicReading': { arabicReading: row => row },
    '../components/VocabularyList': as('words'), '../components/ReadingChecks': as('checks'),
    '../components/ComprehensionQuestions': as('questions'), '../components/ReadingPractice.jsx': as('practice'),
    '../lib/readingPractice.js': practice, '../components/SEO': as('seo'),
    '../components/ui/Button.jsx': as('action'), '../components/ui/Card.jsx': as('card'),
    '../components/ui/Chip.jsx': as('chip'), '../components/ui/Reveal.jsx': as('reveal'),
  }, { window: { location: { hash: '' } }, AbortController });
  const render = () => h.render(Page);
  render();
  await new Promise(resolve => setImmediate(resolve));
  find(render(), 'checks').onAllAnswered(practice.checkSummary(item.checks, Array(4).fill('richtig')));
  assert.equal(saved.length, 0);
  assert.doesNotMatch(words(render()), /أكملت|تهانينا|Lesson complete|Saved in/);
  assert.match(words(render()), /0 من 4/);
  assert.equal(links(render()).filter(link => link.startsWith('#reading-check-')).length, 4);
  find(render(), 'checks').onAllAnswered(practice.checkSummary(item.checks, Array(4).fill('falsch')));
  assert.deepEqual(saved, [['a1.1', 'readingLessons', 'guest']]);
});

test('reading situations give each source text a distinct task in all three interface languages', () => {
  const sources = [...texts, ...JSON.parse(read('content/reading/b21-lessons-2.json'))];
  for (const language of ['ar', 'en', 'de']) {
    const tasksByTitle = new Map();
    for (const row of sources) {
      const exercise = tasks.readingTask({ titleDe: row.title_de, level: row.level.toLowerCase(), contentDe: row.content_de }, sayIn(language));
      assert.ok(exercise.model.length > 10, row.title_de);
      if (language === 'ar') assert.match(exercise.task, /\p{Script=Arabic}/u);
      tasksByTitle.set(row.title_de, exercise.task);
    }
    assert.equal(new Set(tasksByTitle.values()).size, tasksByTitle.size);
  }
  const task = tasks.readingTask(lesson('Sprache und Denken: Einblicke in die Linguistik', { level:'b2.2' }), sayIn('en'));
  assert.match(task.task, /two different verbs/);
  assert.match(task.model, /verließ.*floh/);
});
