import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { EXAM_TRACKS } from '../data/examTracks.js';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE } from '../data/pricing.js';
import { levelToSlug } from '../data/courseContents.js';
import { courseContentsLine } from '../lib/examDoorCopy.js';
import useUiText from '../hooks/useUiText.js';
import CoursePrice from './CoursePrice.jsx';
import Button from './ui/Button.jsx';
import Card from './ui/Card.jsx';

const LINK = 'inline-flex min-h-11 items-center text-siegel-deep underline underline-offset-2';

/**
 * The telc B1 plan (/telc-b1-kurs) for everybody who has not bought it. The
 * product is retired (pricing.js RETIRED_PRODUCT_KEYS), so the page says that
 * it cannot be booked and names what there is for this exam. Buyers never see
 * it: PurchaseGuard opens the plan for them as before.
 */
export default function RetiredPlanNotice() {
  const { user } = useAuth();
  const location = useLocation();
  const { lang, say } = useUiText();
  const track = EXAM_TRACKS.find((t) => t.key === 'telc_b1');
  const taxNote = say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR);

  return <div className="min-h-screen flex items-center justify-center bg-paper px-4 pb-12 pt-24">
    <Card className="w-full max-w-lg p-6 sm:p-8">
      <h1 className="font-display text-2xl font-semibold leading-tight text-ink">
        {say(`The exam plan for ${track.nameDe} can no longer be booked`, `Der Prüfungsplan für ${track.nameDe} ist nicht mehr buchbar`, `خطة التحضير لامتحان ${track.nameDe} لم تعد متاحة للحجز`)}
      </h1>
      <p className="mt-3 leading-relaxed text-graphite">
        {user
          ? say('This account has not bought the plan. Learners who bought it keep it.', 'Dieses Konto hat den Plan nicht gekauft. Wer ihn gekauft hat, behält ihn.', 'لم يُشترَ البرنامج بهذا الحساب. ومن اشتراه سابقًا يحتفظ به.')
          : say('Learners who bought it keep it: log in to open your plan.', 'Wer ihn gekauft hat, behält ihn: Melden Sie sich an, um Ihren Plan zu öffnen.', 'من اشتراها سابقًا يحتفظ بها: سجّل الدخول لفتح خطتك.')}
      </p>
      {!user && <Button to="/login" state={{ from: location }} variant="secondary" className="mt-4">{say('Log in', 'Anmelden')}</Button>}

      <h2 className="mt-8 font-display text-xl font-semibold text-ink">{say('What you can use for this exam', 'Das gibt es für diese Prüfung', 'ما المتاح لهذا الامتحان')}</h2>
      {track.sublevels.map((level) => {
        const course = courseForLevel(level);
        return <section key={level} className="mt-4 rounded-xl border border-rule bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-ink">{say(`${course.code} course`, `Kurs ${course.code}`, `دورة ${course.code}`)}</h3>
          <p className="mt-1 text-sm font-bold leading-relaxed text-ink"><CoursePrice level={level} language={lang} /></p>
          <p className="mt-1 text-sm leading-relaxed text-graphite">{courseContentsLine(level, null, lang)}</p>
          <Button href={`/courses/${levelToSlug(level)}/`} variant="secondary" className="mt-3">{say('View the course', 'Kurs ansehen')}</Button>
        </section>;
      })}
      <p className="mt-3 text-sm text-graphite" data-price-tax-note>{taxNote}</p>
      <ul className="mt-6 space-y-1 border-t border-rule pt-4 text-sm">
        <li><a href={`/modelltest/${track.slug}`} className={LINK}>{say('telc B1 practice test, opens with the B1.2 course', 'Übungstest telc B1, öffnet sich mit dem Kurs B1.2', 'اختبار تدريبي telc B1، يُفتح مع دورة B1.2')}</a></li>
        <li><a href={`/schreiben/${track.slug}`} className={LINK}>{say('telc B1 writing tasks, assessment with an account', 'Schreibaufgaben telc B1, Bewertung mit einem Konto', 'مهام الكتابة telc B1، والتقييم يحتاج إلى حساب')}</a></li>
        <li><a href={`/leitfaden/${track.guideSlug}/`} className={LINK}>{say('Free guide to the exam', 'Kostenloser Leitfaden zur Prüfung', 'دليل مجاني للامتحان')}</a></li>
        <li><a href={`/pruefung/${track.slug}/`} className={LINK}>{say('Everything about the exam', 'Alles zur Prüfung', 'كل ما يخص الامتحان')}</a></li>
      </ul>
    </Card>
  </div>;
}
