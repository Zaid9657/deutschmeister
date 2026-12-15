// What a signed-out (or any locked) visitor reads on a practice test / final test card.
// Wording and the choice of card only: who can open what is decided by
// ExamSubscriptionGuard (canOpen), never here. The trial length comes from TRIAL_DAYS and
// "confirm your email" is the verified-account condition of trialWindowOpen().
import { TRIAL_DAYS } from '../data/marketing.js';
import { courseForLevel } from '../data/pricing.js';
import { resolveModelltestGate, trialOpensMock } from '../data/modelltestGate.js';

/**
 * Which card a locked visitor sees (CMP-001, as a rule for every test):
 *   'trial'       a live account trial opens this test (B-level exam tracks)
 *   'not-on-sale' the course the test belongs to cannot be bought yet: no price, no buy button
 *   'offer'       the course is on sale: price and buy action as always
 * `slug` is a /modelltest/:slug; `level` is the gate course level (taken from the slug's gate
 * when only a slug is given).
 */
export function lockCardKind({ slug, level } = {}) {
  if (slug && trialOpensMock(slug, true)) return 'trial';
  const gateLevel = level || (slug ? resolveModelltestGate(slug)?.gateLevel : null);
  const course = courseForLevel(gateLevel);
  return course?.comingSoon ? 'not-on-sale' : 'offer';
}

export function examTrialLockCopy(testName, language) {
  if (language === 'de') {
    return {
      title: testName,
      body: `Dieser Übungstest ist in der ${TRIAL_DAYS}-tägigen Testphase eines kostenlosen Kontos enthalten. Legen Sie ein kostenloses Konto an und bestätigen Sie Ihre E-Mail-Adresse, um ihn zu öffnen.`,
      note: 'Wenn die Testphase endet, ist dieser Test wieder geschlossen. Sie haben bereits Zugang durch einen Kauf? Melden Sie sich an.',
      primary: 'Kostenloses Konto erstellen',
      secondary: 'Anmelden',
    };
  }
  return {
    title: testName,
    body: `This practice test is included in the ${TRIAL_DAYS}-day trial of a free account. Create a free account and confirm your email to open it.`,
    note: 'When the trial ends, this test closes again. Already have access through a purchase? Log in.',
    primary: 'Create a free account',
    secondary: 'Log In',
  };
}

/**
 * The card for a course that is not on sale yet. `subject` 'test' is a practice test or final
 * test (the owner-requested wording); 'course' is the same card on a course page itself.
 */
export function notOnSaleCopy(courseCode, language, subject = 'test') {
  const isTest = subject === 'test';
  if (language === 'de') {
    return {
      title: `${courseCode} Kurs`,
      body: isTest
        ? 'Dieser Kurs ist noch nicht im Verkauf. Dieser Test lässt sich deshalb heute nicht durch einen neuen Kauf öffnen.'
        : 'Dieser Kurs ist noch nicht im Verkauf. Er lässt sich deshalb heute nicht durch einen neuen Kauf öffnen.',
      note: 'Sie haben bereits Zugang? Melden Sie sich an.',
      free: 'Die kostenlose erste Lektion öffnen',
    };
  }
  return {
    title: `${courseCode} course`,
    body: isTest
      ? 'This course is not on sale yet, so this test cannot be opened with a new purchase today.'
      : 'This course is not on sale yet, so it cannot be opened with a new purchase today.',
    note: 'Already have access? Log in.',
    free: 'Open the free first lesson',
  };
}
