import ExamPlanPage from '../components/programs/ExamPlanPage.jsx';
import { PROGRAM, PROGRAM_KEY } from '../data/programs/startDeutsch1.js';
import { WORDS } from '../data/programs/words/startDeutsch1.js';

// The 30-day plan for Start Deutsch 1: part of the A1 Exam Pack and of the A1.2
// course. Reached through LevelSubscriptionGuard (src/App.jsx); what the page looks
// like and how ticks are saved is ExamPlanPage's business.
const PLAN = {
  programKey: PROGRAM_KEY,
  program: PROGRAM,
  words: WORDS,
  chip: 'Start Deutsch 1',
  home: '/start-deutsch-1-kurs',
  level: 'a1.2',
  testHref: '/modelltest/start-deutsch-1',
};

export default function StartDeutsch1KursPage() {
  return <ExamPlanPage plan={PLAN} />;
}
