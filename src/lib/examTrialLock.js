// What a signed-out visitor reads on a B-level practice test that a live account trial
// opens (trialOpensMock, src/data/modelltestGate.js). Wording only: who can open what is
// decided by ExamSubscriptionGuard, never here. The trial length comes from TRIAL_DAYS and
// "confirm your email" is the verified-account condition of trialWindowOpen().
import { TRIAL_DAYS } from '../data/marketing.js';

export function examTrialLockCopy(testName, language) {
  if (language === 'de') {
    return {
      title: testName,
      body: `Dieser Übungstest steht Konten mit laufender Testphase zur Verfügung. Legen Sie ein kostenloses Konto an und bestätigen Sie Ihre E-Mail-Adresse: Die ${TRIAL_DAYS}-tägige Testphase umfasst diesen Test.`,
      note: 'Wenn die Testphase endet, ist dieser Test wieder geschlossen.',
      primary: 'Kostenloses Konto erstellen',
      secondary: 'Anmelden',
    };
  }
  return {
    title: testName,
    body: `This practice test is available while your account trial runs. Create a free account and confirm your email: the ${TRIAL_DAYS}-day trial then covers this test.`,
    note: 'When the trial ends, this test closes again.',
    primary: 'Create a free account',
    secondary: 'Log In',
  };
}
