import { useEffect, useRef } from 'react';
import { clearFirstPart } from '../../lib/course/firstPart.js';
import { trackPaywallShown } from '../../lib/funnelTracking.js';
import { firstPartHref } from '../../data/firstParts.js';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE } from '../../data/pricing.js';
import CourseBuyAction from './CourseBuyAction.jsx';
import CoursePrice from '../CoursePrice.jsx';
import Card from '../ui/Card.jsx';

const quiet = 'inline-flex min-h-11 items-center justify-center font-bold text-siegel underline-offset-4 hover:underline';

/** After the last step of the free part: where the course goes on, what it holds and what it costs. */
export default function FirstPartOver({ level, part, lang, say }) {
  const heading = useRef(null);
  const code = level.toUpperCase();
  const course = courseForLevel(level);
  const { chapters, units } = part;
  useEffect(() => {
    trackPaywallShown(level, { surface: 'first_part_end' });
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [level]);
  const again = () => { clearFirstPart(level); window.location.assign(firstPartHref(level)); };
  return <section data-first-part-over={level} className="mx-auto max-w-xl px-4 pb-16 pt-6">
    <Card edge="siegel" className="p-6 sm:p-8">
      <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-semibold leading-tight text-siegel-deep outline-none">
        {say('Well done. That was the first part.', 'Gut gemacht. Das war der erste Teil.', 'أحسنت. كان هذا الجزء الأول.')}
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-ink">
        {say('In the course you go on right here, with part 2 of this unit. You don’t have to repeat anything.',
          'Im Kurs geht es genau hier weiter, mit Teil 2 dieser Einheit. Sie müssen nichts wiederholen.',
          'في الدورة تتابع من هنا مباشرةً، بالجزء الثاني من هذه الوحدة. لن تحتاج إلى إعادة أي شيء.')}
      </p>
      <p className="mt-5 border-t border-rule pt-5 leading-relaxed text-ink">
        {say(`The whole ${code} course: ${chapters} chapters with ${units} units, 4 checkpoints and a final test. With ${course.proDays} days of AI Practice.`,
          `Der ganze Kurs ${code}: ${chapters} Kapitel mit ${units} Einheiten, 4 Checkpoints und ein Abschlusstest. Mit ${course.proDays} Tagen AI Practice.`,
          `دورة ${code} كاملة: ${chapters} فصلًا فيها ${units} وحدة، و4 اختبارات مرحلية واختبار نهائي. مع ${course.proDays} يومًا من أدوات الذكاء الاصطناعي.`)}
      </p>
      <p className="mt-4 text-lg font-bold text-ink"><CoursePrice level={level} language={lang} /></p>
      <p className="mt-1 text-sm leading-relaxed text-graphite" data-price-tax-note>
        {say('You pay once, for this course only.', 'Sie zahlen einmal, nur für diesen Kurs.', 'تدفع مرة واحدة، مقابل هذه الدورة فقط.')}{' '}{say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}
      </p>
      <CourseBuyAction level={level} language={lang} surface="lesson_end" />
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
        <a className={quiet} href={`/courses/${level.replace('.', '-')}/`}>{say('See what is in the course', 'Kurs ansehen', 'اطّلع على محتوى الدورة')}</a>
        <button type="button" className={quiet} onClick={again}>{say('Do this part again', 'Diesen Teil noch einmal machen', 'أعد هذا الجزء')}</button>
      </div>
    </Card>
  </section>;
}
