// What the start page of the level test says before anybody starts: the page
// (src/components/LevelTest/LevelTestLanding.jsx), its structured data (src/pages/LevelTest.jsx) and the static
// copy (scripts/prerender-spa-routes.mjs) read these words, so none of them can promise more than the test gives.
//
// The rule (2026-12-26): a visitor is told what a visitor gets. Signed out, the test has the written questions and
// one recording; the speaking part and the recordings above A1.1 need an account (LevelTestSpeaking.jsx skips
// itself, LevelTestListening.jsx asks the database for the free level only). tests/app-truthful-copy.test.mjs.
import { PLACEMENT_BANDS, QUESTIONS_PER_BAND, PLACEMENT_LISTENING_MAX } from '../components/LevelTest/drawQuestions.js';
import { PLACEMENT_TEST_MINUTES } from './marketing.js';

export const WRITTEN_QUESTIONS = PLACEMENT_BANDS.length * QUESTIONS_PER_BAND;
/** One recording for a visitor; with an account one for each band. */
export const RECORDINGS = { visitor: 1, account: PLACEMENT_BANDS.length };

export const LEVEL_TEST_TITLE = 'Discover your German level';
export const LEVEL_TEST_EYEBROW = 'Free level test';
export const LEVEL_TEST_LEAD = `${WRITTEN_QUESTIONS} questions and one recording, about ${PLACEMENT_TEST_MINUTES} minutes. You need no account, and you see your result at once.`;
export const LEVEL_TEST_LEAD_ACCOUNT = `${WRITTEN_QUESTIONS} questions, ${RECORDINGS.account} recordings and a short conversation. You can skip any part, and you see your result at once.`;

export const levelTestFacts = (signedIn = false) => [
  // The longer test of an account (four recordings and a conversation) has not been timed, so it names its questions.
  signedIn ? { key: 'questions', value: String(WRITTEN_QUESTIONS), label: 'Written questions' } : { key: 'minutes', value: `About ${PLACEMENT_TEST_MINUTES}`, label: 'Minutes' },
  { key: 'sections', value: signedIn ? '3' : '2', label: 'Sections' },
  { key: 'levels', value: 'A1–B2', label: 'Levels' },
];

export const levelTestSteps = (signedIn = false) => [
  {
    key: 'written',
    title: 'Written questions',
    body: `${WRITTEN_QUESTIONS} multiple-choice questions on grammar, vocabulary and reading, from easy to difficult. You can skip any of them.`,
    time: '~12 min',
  },
  {
    key: 'listening',
    title: 'Listening',
    body: signedIn
      ? `${RECORDINGS.account} recordings, one for each level from A1 to B2, with questions about them. You can skip this part.`
      : `One recording for beginners with up to ${PLACEMENT_LISTENING_MAX} questions. You can skip this part.`,
    time: '~5 min',
  },
  {
    key: 'speaking',
    title: 'Speaking',
    body: signedIn
      ? 'A short conversation with an AI. You can skip this part.'
      : 'A short conversation with an AI. This part needs a free account, so without one the test ends after the listening part.',
    time: signedIn ? '~3 min' : 'With an account',
  },
];

export const LEVEL_TEST_RESULT = [
  { key: 'level', title: 'Your level', body: 'A suggested starting point from A1.1 to B2.2' },
  { key: 'course', title: 'The course that fits', body: 'With its price and what you can try free' },
  { key: 'topics', title: 'What to repeat', body: 'The topics where you missed most' },
];

export const LEVEL_TEST_TIP = 'Skip a question when you do not know the answer. Guessing can put you in a course that is too difficult.';

export const LEVEL_TEST_FAQS = [
  {
    q: 'How long does the German level test take?',
    a: `About ${PLACEMENT_TEST_MINUTES} minutes for the written questions and the listening part.`,
  },
  {
    q: 'Is the German level test free?',
    a: 'Yes. The written questions, one recording and the result are free without an account.',
  },
  {
    q: 'What does the German level test include?',
    a: `${WRITTEN_QUESTIONS} written questions on grammar, vocabulary and reading, and a listening part. With a free account you also get more recordings and a short speaking test with an AI.`,
  },
  {
    q: 'What CEFR levels does the test cover?',
    a: 'From complete beginner (A1) to upper intermediate (B2). The result is a suggested starting point, not a certificate.',
  },
];

/** The Quiz node of the structured data; the static page adds its own provider reference. */
export const LEVEL_TEST_QUIZ_DESCRIPTION = 'Free online German level test with written questions and a listening part, from A1 to B2. The result suggests the course to start with.';
