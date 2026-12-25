// The sentences around exam writing without an account, in the three languages
// of the app. How many assessments the first days include comes from
// marketing.js (tests/claims.test.mjs compares it with the server's own limit).
import { TRIAL_DAYS, TRIAL_WRITING_EVALUATIONS } from '../data/marketing.js';
import { sayIn } from './uiLanguage.js';

const WORDS = { de: { 1: 'eine', 2: 'zwei', 3: 'drei' }, en: { 1: 'one', 2: 'two', 3: 'three' } };
const n = TRIAL_WRITING_EVALUATIONS;
const inWords = (lang) => WORDS[lang][n] || String(n);

const INCLUDED = {
  en: `Your first ${TRIAL_DAYS} days include ${inWords('en')} assessment${n === 1 ? '' : 's'}`,
  de: `In den ersten ${TRIAL_DAYS} Tagen ${n === 1 ? 'ist' : 'sind'} ${inWords('de')} Bewertung${n === 1 ? '' : 'en'} enthalten`,
  ar: `تشمل ${TRIAL_DAYS === 7 ? 'الأيام السبعة الأولى' : `أول ${TRIAL_DAYS} أيام`} ${n === 2 ? 'تقييمين' : `${n} تقييمات`}`,
};

/** "Your first 7 days include two assessments" without the full stop. */
export const includedAssessments = (lang) => sayIn(lang)(INCLUDED.en, INCLUDED.de, INCLUDED.ar);

/** Under the first step after sign-up: what the account opens. */
export const freeWritingNote = (lang) => sayIn(lang)(
  `Free with your account: write the text and the AI assesses it. ${INCLUDED.en}.`,
  `Mit Ihrem Konto frei: Schreiben Sie den Text, die KI bewertet ihn. ${INCLUDED.de}.`,
  `مجاني مع حسابك: اكتب النص ويقيّمه الذكاء الاصطناعي. ${INCLUDED.ar}.`,
);

/** For an exam that practises with the letters of another one (lib/writingPractice.js). */
export const standInNote = (lang) => sayIn(lang)(
  'We have no writing tasks for this exam yet. You can practise with a B1 letter in telc style. Your exam format differs.',
  'Für diese Prüfung haben wir noch keine eigenen Schreibaufgaben. Üben können Sie mit einem B1-Brief im telc-Stil. Ihr Prüfungsformat ist anders.',
  'لا توجد لدينا بعد مهام كتابة لهذا الامتحان. يمكنك التدرّب على رسالة B1 بأسلوب telc، وصيغة امتحانك مختلفة.',
);

const arabicWords = (count) => {
  const rest = count % 100;
  return `${count} ${rest >= 3 && rest <= 10 ? 'كلمات' : 'كلمة'}`;
};

/** `asked` = the task's own minimum: a letter below it is not called finished. */
export const letterReady = (words, lang, asked = 0) => words < asked ? sayIn(lang)(
  `You have written ${words} words. The task asks for at least ${asked}.`,
  `Sie haben ${words} Wörter geschrieben. Die Aufgabe verlangt mindestens ${asked}.`,
  `كتبتَ ${arabicWords(words)}. تطلب المهمة ${arabicWords(asked)} على الأقل.`,
) : sayIn(lang)(
  `Your text is ready: ${words} words.`,
  `Ihr Text ist fertig: ${words} Wörter.`,
  `نصّك جاهز: ${arabicWords(words)}.`,
);

export const whyAccount = (lang) => sayIn(lang)(
  `For the assessment you need a free account. The AI checks four criteria and shows what to improve. ${INCLUDED.en}, no payment details. Not an official result.`,
  `Für die Bewertung brauchen Sie ein kostenloses Konto. Die KI prüft vier Kriterien und zeigt, was Sie verbessern können. ${INCLUDED.de}, ohne Zahlungsdaten. Kein offizielles Ergebnis.`,
  `للتقييم تحتاج إلى حساب مجاني. يفحص الذكاء الاصطناعي أربعة معايير ويبيّن ما يمكنك تحسينه. ${INCLUDED.ar} دون بيانات دفع. ليست نتيجة رسمية.`,
);

/** Attributes for a text in one language inside a page in another one: which language, and which way it reads. */
export const writtenIn = (lang) => ({ lang, dir: lang === 'ar' ? 'rtl' : 'ltr' });
