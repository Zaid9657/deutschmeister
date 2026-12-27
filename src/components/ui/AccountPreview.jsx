import { stationFor } from '../../data/offers.js';
import { courseGuide } from '../../data/courseGuide.js';
import { ABOUT, COURSE_COUNT } from '../../data/aboutPage.js';
import { COURSE_PRO_DAYS } from '../../data/pricing.js';
import useUiText from '../../hooks/useUiText.js';

/**
 * Beside the sign-up and log-in form on a wide screen: the course the visitor is buying, or what the site
 * offers across all eight courses. Presentation only: no session, purchase-intent or entitlement dependencies.
 */
export default function AccountPreview({ level = null }) {
  const { say } = useUiText(); // What is new here brings its own Arabic; the course's name and sentence are in the catalogue
  const course = courseGuide[level];
  const code = String(level || '').toUpperCase();
  const free = ABOUT.what.items.find((item) => item.key === 'free').body;
  const lines = course ? [
    [say('What you learn', 'Was Sie lernen', 'ماذا تتعلّم'), say(course.copy, course.copyDe)],
    [say('Yours to keep', 'Bleibt für Sie offen'), say(`The course stays open to you, with ${COURSE_PRO_DAYS} days of AI Practice.`, `Der Kurs bleibt für Sie offen, mit ${COURSE_PRO_DAYS} Tagen AI Practice.`, `تبقى الدورة مفتوحة لك، ومعها ${COURSE_PRO_DAYS} يومًا من التدريب بالذكاء الاصطناعي.`)],
    [say('Pay once', 'Einmal bezahlen'), say('One payment for this course. Nothing renews by itself.', 'Eine Zahlung für diesen Kurs. Nichts verlängert sich von selbst.', 'دفعة واحدة لهذه الدورة، ولا تجديد تلقائي.')],
  ] : [
    [say('Try before you pay', 'Erst testen, dann bezahlen', 'جرّب قبل أن تدفع'), say(free.en, free.de)],
    [say('Buy only the course you need', 'Nur den Kurs kaufen, den Sie brauchen', 'اشترِ الدورة التي تحتاج إليها فقط'), say(`One payment per course, with ${COURSE_PRO_DAYS} days of AI Practice.`, `Eine Zahlung pro Kurs, mit ${COURSE_PRO_DAYS} Tagen AI Practice.`, `دفعة واحدة لكل دورة، ومعها ${COURSE_PRO_DAYS} يومًا من التدريب بالذكاء الاصطناعي.`)],
    [say('Go on where you stopped', 'Dort weitermachen, wo Sie aufgehört haben', 'تابع من حيث توقّفت'), say('Your account tracks your lessons. An unfinished exercise may only be saved in this browser.', 'Ihr Konto speichert Ihren Lernfortschritt. Ein laufender Übungsschritt kann nur in diesem Browser gespeichert sein.', 'يحفظ حسابك تقدّم الدروس. قد يبقى موضع التمرين غير المكتمل في هذا المتصفّح فقط.')],
  ];
  if (course && !stationFor(level)) return null;
  return (
    <aside className="hidden w-full max-w-sm self-start rounded-xl border border-nacht-rule bg-nacht p-7 text-nacht-text lg:block" data-ground="nacht" data-account-preview={course ? level : 'all'} aria-label={say('What you get', 'Was Sie bekommen')}>
      <h2 className="font-display text-dm-section">
        {course
          ? <><span dir="ltr">{code}</span><span className="block">{say(course.title, course.titleDe)}</span></>
          : say(`${COURSE_COUNT} courses, from your first word to B2.2`, `${COURSE_COUNT} Kurse, vom ersten Wort bis B2.2`, `${COURSE_COUNT} دورات، من كلمتك الأولى إلى B2.2`)}
      </h2>
      <ul className="mt-6 space-y-5">
        {lines.map(([title, body], i) => (
          <li key={i} className="border-s-2 border-siegel ps-4"><strong className="block">{title}</strong><span className="mt-1 block text-[0.9375rem] leading-relaxed text-nacht-muted">{body}</span></li>
        ))}
      </ul>
      {!course && <a href="/courses/" className="mt-6 inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-4">{say('See all courses', 'Alle Kurse ansehen')}</a>}
    </aside>
  );
}
