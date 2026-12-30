import {
  PLACEMENT_TEST_MINUTES, TRIAL_DAYS, TRIAL_SPEAKING_SESSIONS,
  PRO_INCLUDED_SESSION_MINUTES, PRO_SPEAKING_SESSIONS_PER_MONTH,
} from '../data/marketing.js';
import { COURSE_PRO_DAYS } from '../data/pricing.js';
import { sayIn } from './uiLanguage.js';

// Shared by the first paint, the interactive gate and the email signup page.
export function speakingGate(lang = 'en') {
  const say = sayIn(lang);
  return {
    trial: say(
      `First ${TRIAL_DAYS} days: ${TRIAL_SPEAKING_SESSIONS} free AI speaking sessions, no card`,
      `In den ersten ${TRIAL_DAYS} Tagen bekommen Sie ${TRIAL_SPEAKING_SESSIONS} kostenlose KI-Gespräche ohne Kreditkarte`,
      `خلال أول ${TRIAL_DAYS} أيام، تحصل على ${TRIAL_SPEAKING_SESSIONS === 2 ? 'جلستين مجانيتين' : `${TRIAL_SPEAKING_SESSIONS} جلسات مجانية`} للمحادثة بالذكاء الاصطناعي دون بطاقة دفع`,
    ),
    terms: say(
      `Each session lasts ${PRO_INCLUDED_SESSION_MINUTES} minutes. You need a free account. Longer sessions use wallet credit.`,
      `Jedes Gespräch dauert ${PRO_INCLUDED_SESSION_MINUTES} Minuten. Sie brauchen ein kostenloses Konto. Längere Gespräche kosten Guthaben.`,
      `مدة كل جلسة ${PRO_INCLUDED_SESSION_MINUTES} دقائق. تحتاج إلى حساب مجاني. تُخصم تكلفة الجلسات الأطول من رصيد المحفظة.`,
    ),
    disclosure: say(
      'AI feedback can contain mistakes. No live teacher. A1 recordings use AI voices.',
      'KI-Feedback kann Fehler enthalten. Es gibt keine Live-Lehrkraft. A1-Aufnahmen nutzen KI-Stimmen.',
      'قد يخطئ الذكاء الاصطناعي في ملاحظاته. لا يوجد معلّم مباشر. تستخدم تسجيلات A1 أصواتًا مولّدة بالذكاء الاصطناعي.',
    ),
    course: say(
      `A course purchase includes ${COURSE_PRO_DAYS} days of AI Practice with ${PRO_SPEAKING_SESSIONS_PER_MONTH} sessions of ${PRO_INCLUDED_SESSION_MINUTES} minutes per month, shared across the account.`,
      `Mit einem Kurs erhalten Sie ${COURSE_PRO_DAYS} Tage AI Practice mit ${PRO_SPEAKING_SESSIONS_PER_MONTH} Gesprächen à ${PRO_INCLUDED_SESSION_MINUTES} Minuten pro Monat für das gesamte Konto.`,
      `يشمل شراء دورة ${COURSE_PRO_DAYS} يومًا من AI Practice مع ${PRO_SPEAKING_SESSIONS_PER_MONTH} جلسة شهريًا للحساب كله، مدة كل منها ${PRO_INCLUDED_SESSION_MINUTES} دقائق.`,
    ),
    guest: say(
      'A1.1 lesson 1, the first part of each course from A2.1 to B2.2 and your level test result are free without an account. The speaking section needs an account.',
      'Lektion 1 von A1.1, der erste Teil jedes Kurses von A2.1 bis B2.2 und Ihr Testergebnis sind ohne Konto kostenlos. Der Sprechteil erfordert ein Konto.',
      'يمكنك تجربة الدرس الأول من A1.1 والجزء الأول من كل دورة من A2.1 إلى B2.2 والحصول على نتيجة اختبار المستوى مجانًا دون حساب. يحتاج قسم المحادثة إلى حساب.',
    ),
    lesson: say('Try lesson 1 free — no account', 'Lektion 1 kostenlos ausprobieren — ohne Konto', 'جرّب الدرس الأول مجانًا دون حساب'),
    test: say(`Find your level — ${PLACEMENT_TEST_MINUTES} minutes, free`, `Einstufungstest — ${PLACEMENT_TEST_MINUTES} Minuten, kostenlos`, `حدّد مستواك مجانًا في ${PLACEMENT_TEST_MINUTES} دقيقة`),
    signup: say('Create a free account', 'Kostenloses Konto erstellen', 'أنشئ حسابًا مجانيًا'),
    login: say('Log in', 'Anmelden', 'تسجيل الدخول'),
  };
}
