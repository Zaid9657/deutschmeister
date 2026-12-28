import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, MessageCircle } from 'lucide-react';
import { bremen } from '../data/design-tokens.js';
import { courseGuide } from '../data/courseGuide.js';
import { firstPartHref, firstPartOf } from '../data/firstParts.js';
import {
  FREE_LEVEL_LABEL, PRO_DAILY_LIMIT, PRO_INCLUDED_SESSION_MINUTES,
  PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_WRITING_EVALUATIONS_PER_MONTH,
} from '../data/marketing.js';
import { SUPPORT_LINK } from '../data/navigation.js';
import {
  COURSE_PRO_DAYS, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE,
  coursePriceLine, currentPrice, deEur, eur, isProductOnSale, productKeyForLevel,
} from '../data/pricing.js';
import useUiText from '../hooks/useUiText.js';
import { FIRST_LESSON_HREF } from '../lib/firstRun.js';
import {
  SAVED_COURSE_DAYS, SAVED_COURSE_KEY, SAVED_COURSE_TTL,
  forgetSavedCourse, readSavedCourse, saveCourse,
} from '../lib/savedCourse.js';
import { courseSignal } from '../lib/shopSignals.js';
import Card from './ui/Card.jsx';

const QUIET = 'inline-flex min-h-11 items-center justify-center gap-2 text-sm font-bold text-siegel-deep underline underline-offset-4 hover:text-siegel';

// Only mounted on the course checkout and chooser, never the player or
// ordinary free sign-up. Use the same two locally hosted faces as the offer.
export function CourseReviewStyle() {
  return <style>{`
    @font-face { font-family: 'DM Sans'; src: url('${bremen.preload[0]}') format('woff2'); font-weight: 100 1000; font-display: swap }
    @font-face { font-family: 'Alexandria'; src: url('${bremen.preload[1]}') format('woff2'); font-weight: 100 900; font-display: swap }
    #main:has([data-course-review]), #main [data-course-review] { background-color: ${bremen.cream} }
    [data-course-review], [data-course-review] :is(.font-display,.font-body,h1,h2,h3,p,a,span,strong,em,bdi,li,label,button,summary,input,select),
    body:has([data-course-review]) .c4-site-nav :is(a,span,button,summary) {
      font-family: ${bremen.font}; letter-spacing: normal;
    }
    [data-course-review] :is(h1,h2,h3) { line-height: 1.35; color: ${bremen.deep}; font-weight: 720; }
    [data-course-review] .text-ink { color: ${bremen.text} }
    [data-course-review] .text-graphite { color: ${bremen.muted} }
    [data-course-review] [data-purchase-summary] p { line-height: 1.55 }
    [data-course-review] [data-purchase-summary] ol { column-gap: .75rem }
  `}</style>;
}

// One selection for the whole page, including all the cards in the chooser.
// A bookmark is independent of the checkout in progress and its recovery path.
export function useCourseChoice(enabled = true) {
  const [saved, setSaved] = useState(null);
  const [restored, setRestored] = useState(false);
  const [failed, setFailed] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setSaved(readSavedCourse());
    const fromAnotherTab = (event) => {
      if (event.key === SAVED_COURSE_KEY || event.key === null) update();
    };
    update();
    setRestored(true);
    window.addEventListener('storage', fromAnotherTab);
    window.addEventListener('focus', update);
    return () => {
      window.removeEventListener('storage', fromAnotherTab);
      window.removeEventListener('focus', update);
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !saved) return;
    const delay = Math.max(0, saved.savedAt + SAVED_COURSE_TTL - Date.now());
    const timer = setTimeout(() => setSaved(readSavedCourse()), delay);
    return () => clearTimeout(timer);
  }, [enabled, saved]);

  const toggle = (level) => {
    const removing = saved?.level === level;
    const ok = removing ? forgetSavedCourse() : saveCourse(level);
    setFailed(ok ? null : level);
    if (ok) {
      void courseSignal(removing ? 'cancelled' : 'saved', level);
      setRestored(false); // Avoid shifting the chooser when a course is saved.
      setSaved(readSavedCourse());
    }
  };
  return { saved, restored, failed, toggle };
}

function CoursePicture({ level }) {
  const reception = level === FREE_LEVEL_LABEL.toLowerCase();
  const src = reception ? '/bremen/art/reception-640.webp' : `/art/scenes/${courseGuide[level].scene}-800.webp`;
  return <img alt="" src={src} width="96" height="80" className={`me-3 mb-2 h-16 w-20 shrink-0 rounded-xl object-cover sm:h-20 sm:w-24 ${reception ? 'object-[31%_center]' : ''}`} />;
}

// Keep the original localized price line (including both sides of the launch
// date) and steps. The prominent amount is always recomputed, never restored.
export function CourseSummaryFrame({ purchase, now, boxed = false, hasCoupon = false, coupon, children }) {
  const { lang, say } = useUiText();
  const level = purchase?.levels?.[0];
  if (!courseGuide[level] || purchase.key !== productKeyForLevel(level) || !isProductOnSale(purchase.key)) return children;
  const amount = (lang === 'de' ? deEur : eur)(globalThis.dmPartner?.quote(level, now, coupon)?.amount ?? currentPrice(level, now));
  const summary = (
    <div className="flow-root text-start" data-choice-summary={level}>
      <div className={boxed ? 'float-start mt-3' : 'float-start'}><CoursePicture level={level} /></div>
      {children}
      <div className="clear-both mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3">
        <strong className="text-sm text-ink">
          {hasCoupon
            ? say('Before your coupon', 'Vor Gutscheinabzug', 'قبل تطبيق القسيمة')
            : say('One payment · no renewal', 'Einmalig · keine Verlängerung', 'دفعة واحدة دون تجديد تلقائي')}
        </strong>
        <bdi dir="ltr" className="text-2xl font-extrabold text-siegel-deep">{amount}</bdi>
      </div>
      {hasCoupon && <p className="mt-1 text-sm text-graphite">
        {say('Check the final amount on the payment page.', 'Bitte prüfen Sie den Endbetrag auf der Bezahlseite.', 'راجع المبلغ النهائي في صفحة الدفع.')}
      </p>}
    </div>
  );
  return boxed ? <Card className="mt-4 px-4 pb-3 pt-1 sm:px-5">{summary}</Card> : summary;
}

export function SaveCourseButton({ level, choice, compact = false }) {
  const { say } = useUiText();
  const key = productKeyForLevel(level);
  if (!isProductOnSale(key)) return null;
  const active = choice.saved?.level === level;
  const Icon = active ? BookmarkCheck : Bookmark;
  const label = active
    ? say('Remove saved course', 'Vormerkung entfernen', 'إزالة من المحفوظات')
    : choice.saved
      ? say('Save this instead', 'Stattdessen vormerken', 'احفظ هذه بدلًا منها')
      : say('Save for later', 'Für später merken', 'احفظ اختياري لبعدين');
  return (
    <div className="text-center" data-bookmark-level={level}>
      <button type="button" className={QUIET} onClick={() => choice.toggle(level)}>
        <Icon size={17} className="shrink-0" aria-hidden="true" />
        <span>{label}<span className="sr-only"> {level.toUpperCase()}</span></span>
      </button>
      <p role="status" className="text-xs leading-relaxed text-graphite">
        {choice.failed === level
          ? say('Could not update this browser. You can still continue.', 'Speichern oder Entfernen fehlgeschlagen. Sie können fortfahren.', 'تعذّر تحديث المحفوظات في المتصفّح. بإمكانك المتابعة.')
          : active
            ? say('Saved here. The price may change.', 'Hier gespeichert. Der Preis kann sich ändern.', 'محفوظ هنا. قد يتغيّر السعر.')
            : !compact && say(`Only in this browser for ${SAVED_COURSE_DAYS} days. No emails.`, `Nur in diesem Browser für ${SAVED_COURSE_DAYS} Tage. Keine E-Mails.`, `في هذا المتصفّح فقط لمدة ${SAVED_COURSE_DAYS} أيام، دون رسائل بريدية.`)}
      </p>
    </div>
  );
}

// Show only an eligible, configured card. An in-page link lets the learner
// inspect the live offer, without a ?buy URL that would open a checkout.
export function SavedCourseOffer({ choice, courses, now }) {
  const { lang, say } = useUiText();
  const level = choice.restored && choice.saved?.level;
  const course = level && courses.find((item) => item.key === productKeyForLevel(level));
  if (!course?.variantId || course.comingSoon || !isProductOnSale(course.key)) return null;
  return (
    <Card as="aside" className="mt-6 p-4 sm:p-5" data-saved-course={level}>
      <div className="flex items-start">
        <CoursePicture level={level} />
        <div>
          <h3 className="font-bold text-ink">
            {say('Your saved course', 'Ihr vorgemerkter Kurs', 'الدورة اللي حفظتها')} <bdi dir="ltr">{course.code}</bdi>
          </h3>
          <p className="mt-1 text-sm text-ink">{globalThis.dmPartner?.priceLine(level, now, lang) || coursePriceLine(level, now, lang)}</p>
          <p className="mt-1 text-xs text-graphite">{say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 border-t border-rule pt-2">
        <a href={`#review-${course.key}`} className={QUIET}>{say('Review this course', 'Kurs ansehen', 'راجع اختياري')}</a>
        <SaveCourseButton level={level} choice={choice} compact />
      </div>
    </Card>
  );
}

export function CourseQuestions({ level }) {
  const { say } = useUiText();
  const part = firstPartOf(level);
  const code = part ? level.toUpperCase() : FREE_LEVEL_LABEL;
  const questions = [
    [
      say('Which level suits me?', 'Welche Stufe passt zu mir?', 'أي مستوى بناسبني؟'),
      say(`Start with ${FREE_LEVEL_LABEL} if you are new to German. Already know some German? Try the free placement test.`,
        `Ohne Vorkenntnisse beginnen Sie mit ${FREE_LEVEL_LABEL}. Sonst hilft der kostenlose Einstufungstest.`,
        `إذا كنت مبتدئًا، ابدأ بمستوى ${FREE_LEVEL_LABEL}. وإذا تعلّمت الألمانية من قبل، جرّب اختبار تحديد المستوى المجاني.`),
      '/level-test/', say('Take the test', 'Zum Einstufungstest', 'جرّب اختبار تحديد المستوى'),
    ],
    [
      say('What can I try for free?', 'Was kann ich kostenlos testen?', 'شو بقدر أجرّب مجانًا؟'),
      part
        ? say(`Try the first part of ${code} without an account.`, `Testen Sie den ersten Teil von ${code} ohne Konto.`, `جرّب الجزء الأول من ${code} دون حساب.`)
        : say(`Try lesson one of ${code} without an account.`, `Testen Sie Lektion 1 von ${code} ohne Konto.`, `جرّب الدرس الأول من ${code} دون حساب.`),
      part ? firstPartHref(level) : FIRST_LESSON_HREF, say('Try it free', 'Kostenlos testen', 'جرّب مجانًا'),
    ],
    [
      say('Is there a monthly fee?', 'Gibt es eine monatliche Gebühr?', 'في اشتراك شهري؟'),
      say('You pay once for one course. It stays open and nothing renews automatically.',
        'Eine Zahlung für einen Kurs. Er bleibt offen und es gibt keine automatische Verlängerung.',
        'تدفع مرة واحدة للدورة اللي اخترتها. تبقى مفتوحة لك دون تجديد تلقائي.'),
    ],
    [
      say(`What happens after ${COURSE_PRO_DAYS} days?`, `Was passiert nach ${COURSE_PRO_DAYS} Tagen?`, `شو بصير بعد ${COURSE_PRO_DAYS} يوم؟`),
      say(
        `You keep the course. During the included AI Practice period you get up to ${PRO_SPEAKING_SESSIONS_PER_MONTH} speaking sessions of ${PRO_INCLUDED_SESSION_MINUTES} minutes and ${PRO_WRITING_EVALUATIONS_PER_MONTH} writing reviews per month, plus ${PRO_DAILY_LIMIT} sentence analyses per day. Afterwards the free limits apply unless you have other access.`,
        `Der Kurs bleibt Ihnen. AI Practice umfasst monatlich bis zu ${PRO_SPEAKING_SESSIONS_PER_MONTH} Gespräche à ${PRO_INCLUDED_SESSION_MINUTES} Minuten und ${PRO_WRITING_EVALUATIONS_PER_MONTH} Textkorrekturen sowie täglich ${PRO_DAILY_LIMIT} Satzanalysen. Danach gelten die kostenlosen Limits, wenn Sie keinen weiteren Zugang haben.`,
        `الدورة بتضلّ إلك. خلال فترة التدريب بالذكاء الاصطناعي، تحصل شهريًا على ما يصل إلى ${PRO_SPEAKING_SESSIONS_PER_MONTH} محادثة مدة كل منها ${PRO_INCLUDED_SESSION_MINUTES} دقائق و${PRO_WRITING_EVALUATIONS_PER_MONTH} تصحيحًا كتابيًا، و${PRO_DAILY_LIMIT} تحليل جملة يوميًا. بعدها ترجع الحدود المجانية ما لم يكن لديك وصول آخر.`),
    ],
    [
      say('Is the certificate official?', 'Ist das Zertifikat amtlich anerkannt?', 'الشهادة رسمية؟'),
      say('The course certificate records completion. It does not replace an official language exam.',
        'Das Kurszertifikat bestätigt den Abschluss. Es ersetzt keine offizielle Sprachprüfung.',
        'شهادة إتمام الدورة توثّق إنجازك ولا تحلّ محل امتحان لغة رسمي.'),
    ],
  ];
  return (
    <details className="mt-2 text-start text-sm" data-course-questions>
      <summary className={`${QUIET} w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        <MessageCircle aria-hidden="true" size={17} />
        {say('Questions before buying?', 'Fragen vor dem Kauf?', 'عندي سؤال عن الطلب')}
      </summary>
      <div className="mt-1 rounded-xl border border-rule bg-siegel-wash px-4 py-1">
        {questions.map(([question, answer, href, link]) => (
          <details key={question} className="border-b border-rule py-1">
            <summary className="cursor-pointer py-3 font-bold text-ink">{question}</summary>
            <p className="pb-2 leading-relaxed text-graphite">{answer}</p>
            {href && <a className={QUIET} href={href} target="_blank" rel="noopener noreferrer">{link}</a>}
          </details>
        ))}
        <a className={QUIET} href={`${SUPPORT_LINK.href}?topic=payment`} target="_blank" rel="noopener noreferrer">
          {say('Ask support in a new tab', 'Support in neuem Tab öffnen', 'تواصل مع الدعم في تبويب جديد')}
        </a>
      </div>
    </details>
  );
}
