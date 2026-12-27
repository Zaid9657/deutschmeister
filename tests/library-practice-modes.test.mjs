// Interact with the actual components, using synthetic public-style records.
// There is no database, browser storage, account or recording here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { pageHooks, words, elements } from './helpers/screenText.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as helpers from '../src/utils/listeningHelpers.js';
import * as groups from '../src/components/listening/questionGroups.js';

const questions = [
  { id: 'one', question_number: 1, dialogue_number: 2, question_type: 'multiple_choice',
    question_text: 'Wie viel?', options: ['a) eins', 'b) zwei'], correct_answer: 'b', explanation: 'Zwei Stück.' },
  { id: 'two', question_number: 2, dialogue_number: 3, question_type: 'dictation',
    question_text: 'Was?', correct_answer: 'Brot' },
];
const dialogues = [
  { dialogue_number: 1, transcript: [{ text: 'Ein Apfel.' }] },
  { dialogue_number: 2, transcript: [{ text: 'Zwei Stück, bitte.' }] },
];
const ui = lang => ({ default: () => ({ lang, say: sayIn(lang) }) });
const as = name => ({ default: name });
const find = (tree, type, label) => elements(tree).find(node => node.type === type && (!label || words(node) === label))?.props;

for (const lang of ['en', 'ar']) {
  test(`${lang}: practice handles each question independently, checks a dictation only on request and never writes grades`, async () => {
    const hooks = pageHooks();
    const { default: Practice } = await loadJsxModule('src/components/listening/ListeningPractice.jsx', {
      react: hooks.react, '../../hooks/useUiText.js': ui(lang), '../ui/Button.jsx': as('action'),
      './DialogueTranscript.jsx': as('transcript'), './QuestionCard.jsx': as('question'),
    });
    const render = () => hooks.render(Practice, { questions, dialogues });
    const question = () => find(render(), 'question');
    const next = () => find(render(), 'action', lang === 'ar' ? 'السؤال التالي' : 'Next question');
    assert.equal(next().disabled, true);
    question().onAnswer('one', 'a) eins');
    assert.equal(question().showResult, true);
    assert.equal(question().selectedAnswer, 'a) eins');
    question().onAnswer('one', 'b) zwei');
    assert.equal(question().selectedAnswer, 'a) eins', 'an incorrect answer stays visible');
    assert.equal(find(render(), 'transcript'), undefined, 'full text is not revealed at question one');
    next().onClick();
    question().onAnswer('two', 'Brot');
    assert.equal(question().showResult, false);
    find(render(), 'action', lang === 'ar' ? 'السابق' : 'Previous').onClick();
    next().onClick();
    assert.equal(question().selectedAnswer, 'Brot', 'an unfinished dictation survives moving back');
    find(render(), 'action', lang === 'ar' ? 'تحقّق من إجابتي' : 'Check my answer').onClick();
    assert.equal(question().showResult, true);
    assert.equal(find(render(), 'transcript').dialogues, dialogues);
    assert.match(words(render()), lang === 'ar' ? /لم تُسجّل/ : /No grade was saved/);
  });
}

test('only a unique quotation within the dialogue is repeated verbatim as evidence', async () => {
  const { quotedLine } = await loadJsxModule('src/components/listening/DialogueTranscript.jsx', {
    react: pageHooks().react, 'lucide-react': {}, '../../hooks/useUiText.js': ui('ar'), '../ui/Card.jsx': as('card'),
  });
  assert.equal(quotedLine(dialogues, 'Sie sagt „zwei Stück“.'), 'Zwei Stück, bitte.');
  assert.equal(quotedLine(dialogues, 'Sie sagt "ein Apfel".'), 'Ein Apfel.');
  assert.equal(quotedLine(dialogues.concat(dialogues), 'Sie sagt "ein Apfel".'), null);
  assert.equal(quotedLine(dialogues, 'Er kauft drei Stück.'), null);
  assert.equal(quotedLine(dialogues, 'Er sagt "drei Stück".'), null);
  assert.equal(quotedLine(dialogues, 'Er sagt "ei Stück".'), null);
});

test('before checking, reveal neither answers nor transcripts. Afterwards use the original dialogue number, never position.', async () => {
  const hooks = pageHooks();
  const { default: Question } = await loadJsxModule('src/components/listening/QuestionCard.jsx', {
    react: hooks.react, '../../hooks/useUiText.js': ui('en'), '../ui/Card.jsx': as('card'),
    './DialogueTranscript.jsx': { ...as('transcript'), quotedLine: () => null }, '../ui/Reveal.jsx': as('reveal'),
    '../lesson/UmlautKeys.jsx': as('keys'), '../../utils/listeningHelpers': helpers, 'lucide-react': {},
  });
  const props = { question: questions[0], index: 0, selectedAnswer: 'a) eins', dialogues };
  assert.equal(find(hooks.render(Question, props), 'transcript'), undefined);
  assert.doesNotMatch(words(hooks.render(Question, props)), /Zwei Stück/);
  const checked = hooks.render(Question, { ...props, showResult: true });
  assert.match(words(checked), /Not quite Zwei Stück/);
  assert.deepEqual(find(checked, 'transcript').dialogues, [dialogues[1]]);
  assert.equal(find(hooks.render(Question, { ...props, showResult: true, dialogues: [] }), 'transcript'), undefined);
});

test('switching modes cannot transfer answers, reset plays, or write a score before an explicit complete test', async () => {
  const h = pageHooks();
  const saves = [];
  const { default: Player } = await loadJsxModule('src/pages/Listening/ExercisePlayer.jsx', {
    react: h.react, 'react-router-dom': { useParams: () => ({ level: 'a1.1', exerciseNumber: '1' }), useNavigate: () => () => {} },
    'lucide-react': {}, '../../hooks/useUiText.js': ui('en'), '../../components/listening/questionGroups.js': groups,
    '../../hooks/useListening': {
      useExerciseDetails: () => ({ exercise: { id: 'demo' }, questions, dialogues }),
      useSaveProgress: () => ({ saveProgress: (...args) => saves.push(args) }),
    },
    '../../lib/listeningRecording.js': { hasRecording: () => true }, '../../utils/listeningHelpers': helpers,
    '../../components/listening/ListeningPractice.jsx': as('practice'), '../../components/listening/AudioPlayer': as('audio'),
    '../../components/listening/QuestionCard': as('question'), '../../components/listening/ResultsView': as('results'),
    '../../components/SEO': as('seo'), '../../components/ui/Button.jsx': as('action'), '../../components/ui/Chip.jsx': as('chip'),
    '../../components/ui/Card.jsx': as('card'), '../../components/ui/SectionHeading.jsx': as('heading'),
  });
  const render = () => elements(h.render(Player));
  const action = (type, label) => render().find(node => node.type === type && (!label || words(node) === label))?.props;
  const submit = () => action('action', 'Submit Answers');
  action('audio').onPlayCountChange(2);
  action('button', 'Practice one by one').onClick();
  assert.ok(action('practice'));
  assert.equal(submit(), undefined);
  assert.equal(saves.length, 0);
  action('button', 'Test · submit together').onClick();
  assert.equal(action('question').selectedAnswer, undefined);
  action('question').onAnswer('one', 'b) zwei');
  assert.equal(action('button', 'Practice one by one').disabled, true);
  assert.equal(submit().disabled, true);
  await submit().onClick();
  assert.equal(saves.length, 0);
  action('question').onAnswer('two', 'Brot');
  await submit().onClick();
  assert.equal(saves.length, 1);
  assert.equal(saves[0][1], 100);
  assert.equal(saves[0][3], 2);
  assert.equal(action('results').score, 100);
});

test('reading feedback shows the right choice, cites the supplied explanation and completes only once', async () => {
  const h = pageHooks();
  let completions = 0;
  const { default: Checks } = await loadJsxModule('src/components/ReadingChecks.jsx', {
    react: h.react, '../hooks/useUiText.js': ui('ar'), 'react-i18next': { useTranslation: () => ({ i18n: { language: 'en' } }) },
    'lucide-react': {}, './ui/Card.jsx': as('card'), './ui/Chip.jsx': as('chip'),
  }, { window: { dmReviewLanguage: 'ar' } });
  const render = () => h.render(Checks, { checks: [{ type: 'rf', answer: 'falsch', statement_de: 'Er kauft Brot.', explanation_de: 'Er kauft Obst.' }], onAllAnswered: () => completions++ });
  const choose = find(render(), 'chip', 'صح');
  assert.doesNotMatch(words(render()), /Er kauft Obst/);
  choose.onClick();
  assert.match(words(render()), /الإجابة الصحيحة · خطأ Er kauft Obst/);
  assert.equal(find(render(), 'a').href, '#reading-text');
  assert.equal(find(render(), 'chip', 'خطأ').onClick, undefined);
  assert.equal(completions, 1);
});

test('reading pairs aligned paragraphs only, keeps every translated line otherwise, and opens the selected section', async () => {
  const h = pageHooks();
  let lessonId;
  const { default: Page } = await loadJsxModule('src/pages/ReadingLessonPage.jsx', {
    react: h.react, 'react-router-dom': { useParams: () => ({ level: 'a1.1', lessonId }), useNavigate: () => () => {} },
    '../hooks/useUiText.js': ui('en'), '../utils/readingLabels': { readingWords() {}, readingMinutes() {} },
    'react-i18next': { useTranslation: () => ({ t: key => key, i18n: { language: 'en' } }) },
    'lucide-react': {}, '../contexts/ThemeContext': { useTheme: () => ({ setCurrentLevel() {} }) },
    '../contexts/ProgressContext': { useProgress: () => ({ isItemLearned: () => false }) },
    '../contexts/AuthContext': { useAuth: () => ({}) }, '../components/LevelSubscriptionGuard': as('guard'),
    '../data/content': { levels: ['a1.1'] },
    '../services/readingService': {
      getReadingLessonById: async id => ({
        id, titleEn: 'Breakfast', level: 'a1.1', contentDe: 'Hallo.\n\nGuten Tag!',
        contentEn: id === 'paired' ? 'Hello.\nGood day!' : 'Hello.\nGood day!\nExtra line.',
        keyVocabulary: [{ de: 'Tag', en: 'Day' }], checks: [], questions: [{}],
      }),
      getReadingLessonsByLevel: async () => [],
    },
    '../services/arabicReading': { arabicReading: row => row },
    '../components/VocabularyList': as('words'), '../components/ReadingChecks': as('checks'),
    '../components/ComprehensionQuestions': as('questions'), '../components/CompletionMoment': as('done'),
    '../components/SEO': as('seo'), '../components/ui/Button.jsx': as('action'), '../components/ui/Card.jsx': as('card'),
    '../components/ui/Chip.jsx': as('chip'), '../components/ui/Reveal.jsx': as('reveal'),
  }, { window: { location: { hash: '' } }, AbortController });
  const render = () => h.render(Page);
  for (lessonId of ['paired', 'unpaired']) {
    render();
    await new Promise(resolve => setImmediate(resolve));
    assert.doesNotMatch(words(render()), /Hello\./);
    assert.equal(find(render(), 'a', 'Check'), undefined);
    assert.equal(find(render(), 'questions').isOpen, false);
    find(render(), 'a', 'Questions').onClick();
    assert.equal(find(render(), 'questions').isOpen, true);
    find(render(), 'action', 'Show translation').onClick();
    assert.match(words(render()), lessonId === 'paired'
      ? /Hallo\. Hello\. Guten Tag! Good day!/
      : /Hallo\. Guten Tag! Hello\. Good day! Extra line\./);
  }
});
