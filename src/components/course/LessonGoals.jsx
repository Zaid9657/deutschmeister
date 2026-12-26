import { lazy, Suspense } from 'react';

// The English can-dos live in the course's meta file, which brings the course tests with it, and the lock card is part
// of the app's first download: the list therefore comes on its own, when a lock or the course home shows it
// (tests/entry-chunk-mocks.test.mjs). If it cannot be fetched, the card stands without it.
const LessonGoalsList = lazy(() => import('./LessonGoalsList.jsx').catch(() => ({ default: () => null })));

/** What a Lektion behind the purchase is about; the lock and the course home show it. */
export default function LessonGoals(props) {
  return <Suspense fallback={<div className={`min-h-40 ${props.className || ''}`} aria-hidden="true" />}><LessonGoalsList {...props} /></Suspense>;
}
