import ExamPlanPage from '../components/programs/ExamPlanPage.jsx';
import { PROGRAM, PROGRAM_KEY } from '../data/programs/goetheA2Kurs.js';
import { WORDS } from '../data/programs/words/goetheA2Kurs.js';

// The 30-day plan for the Goethe-Zertifikat A2: a rehearsal of what A2.1 and A2.2
// taught, with no new grammar. Reached through LevelSubscriptionGuard (src/App.jsx);
// what the page looks like and how ticks are saved is ExamPlanPage's business.
const PLAN = {
  programKey: PROGRAM_KEY,
  program: PROGRAM,
  words: WORDS,
  chip: 'Goethe A2',
  home: '/goethe-a2-kurs',
  level: 'a2.2',
  testHref: '/modelltest/goethe-a2',
};

export default function GoetheA2KursPage() {
  return <ExamPlanPage plan={PLAN} />;
}
