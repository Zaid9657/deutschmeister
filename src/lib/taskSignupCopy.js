// What the sign-up page says to a visitor who came for an exam task
// (components/TaskSignupDoor.jsx, components/WritingAccountAsk.jsx). True as the
// routes grant it: the writing tasks open without an account and only their
// assessment needs one; the practice-test overview is part of the trial; a
// single test needs its course (or the exam pack). Figures: marketing.js.
import { TRIAL_DAYS } from '../data/marketing.js';
import { includedAssessments } from './writingCopy.js';
import { guestDraftWaits } from './writingDraft.js';
import { writingPractice } from './writingPractice.js';
import { OFFER_PRODUCTS } from '../data/pricing.js';
import { taskDoor } from './taskReturn.js';
import { sayIn } from './uiLanguage.js';
import { speakingGate } from './speakingGate.js';

export function signupTask(from, lang) {
  const door = taskDoor(from);
  if (!door) return null;
  const say = sayIn(lang);
  if (door.kind === 'speaking') {
    const gate = speakingGate(lang);
    return {
      path: door.path,
      title: say('Create a free account for speaking practice', 'Kostenloses Konto für das Sprechtraining erstellen', 'أنشئ حسابًا مجانيًا للتدرّب على المحادثة'),
      name: gate.trial,
      lead: gate.terms,
    };
  }
  if (door.kind === 'tests') {
    const pack = OFFER_PRODUCTS.a1_exam_pack.name;
    return {
      path: door.path,
      title: say('Create a free account to see the practice tests', 'Erstellen Sie ein kostenloses Konto für die Übungstests', 'أنشئ حسابًا مجانيًا لترى الاختبارات التدريبية'),
      name: null,
      lead: say(
        `The overview is part of the ${TRIAL_DAYS}-day trial. Each test opens with the course of its level, Start Deutsch 1 also with the ${pack}.`,
        `Die Übersicht gehört zur Testzeit von ${TRIAL_DAYS} Tagen. Jeder Test öffnet sich mit dem Kurs seiner Stufe, Start Deutsch 1 auch mit dem ${pack}.`,
        `قائمة الاختبارات جزء من فترة التجربة (${TRIAL_DAYS} أيام). يُفتح كل اختبار مع دورة مستواه، ويُفتح اختبار Start Deutsch 1 أيضًا مع باقة امتحان A1.`,
      ),
    };
  }
  const letter = guestDraftWaits(door.task);
  const included = `${includedAssessments(lang)}.`;
  return {
    path: door.path,
    letter,
    title: letter
      ? say('Create a free account to have your text assessed', 'Kostenloses Konto erstellen und Text bewerten lassen', 'أنشئ حسابًا مجانيًا ليُقيَّم نصّك')
      : say('Create a free account for the AI assessment', 'Erstellen Sie ein kostenloses Konto für die KI-Bewertung', 'أنشئ حسابًا مجانيًا لتقييم الذكاء الاصطناعي'),
    // The exam the letter is written for, which is not always the exam asked for (lib/writingPractice.js).
    name: [door.task?.title, (door.task ? writingPractice(door.track.key).bank : door.track)?.nameDe].filter(Boolean).join(' · ') || null,
    lead: letter
      ? say(
        `Your text is waiting in this browser. Confirm your email here, then your text opens again and you can have it assessed. ${included}`,
        `Ihr Text wartet in diesem Browser. Bestätigen Sie hier Ihre E-Mail, dann öffnet sich Ihr Text wieder und Sie können ihn bewerten lassen. ${included}`,
        `نصّك محفوظ في هذا المتصفح. أكّد بريدك هنا ليُفتح نصّك من جديد وتطلب تقييمه. ${included}`,
      )
      : say(
        `You can write without an account. The assessment needs one. ${included} Confirm your email in this browser and you come back to your task.`,
        `Schreiben können Sie ohne Konto. Für die Bewertung brauchen Sie eines. ${included} Bestätigen Sie Ihre E-Mail in diesem Browser, dann kommen Sie zu Ihrer Aufgabe zurück.`,
        `يمكنك الكتابة دون حساب، أما التقييم فيحتاج إلى حساب. ${included} أكّد بريدك في هذا المتصفح لتعود إلى مهمتك.`,
      ),
  };
}
