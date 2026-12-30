import { useEffect, useRef } from 'react';
import { clearFirstPart } from '../../lib/course/firstPart.js';
import { trackPaywallShown } from '../../lib/funnelTracking.js';
import { firstPartHref } from '../../data/firstParts.js';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE } from '../../data/pricing.js';
import CourseBuyAction from './CourseBuyAction.jsx';
import CoursePrice from '../CoursePrice.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const quiet = 'inline-flex min-h-11 items-center justify-center font-bold text-siegel underline-offset-4 hover:underline';

// What the learner has just done, by the steps of the part (`did` in firstParts.js): never more than the steps were.
const DID = {
  listen: ['You listened to a whole conversation and checked what you understood.', 'Sie haben ein ganzes Gespräch gehört und Ihr Verständnis geprüft.', 'استمعت إلى محادثة كاملة وتحقّقت من فهمك لها.'],
  scene: ['You worked through it line by line: listen, understand, say it.', 'Sie haben es Satz für Satz bearbeitet: hören, verstehen, sprechen.', 'عملت عليها جملةً جملة: استماع، ثم فهم، ثم نطق.'],
  words: ['You learned the first words of this unit.', 'Sie haben die ersten Wörter dieser Einheit gelernt.', 'تعلّمت الكلمات الأولى في هذه الوحدة.'],
  sound: ['You practised its pronunciation.', 'Sie haben die Aussprache dazu geübt.', 'تدرّبت على نطقها.'],
  rule: ['You found a grammar rule in the examples and used it.', 'Sie haben in Beispielen eine Grammatikregel gefunden und angewendet.', 'اكتشفت قاعدة نحوية من الأمثلة واستعملتها.'],
  read: ['You read a short text and passed on what it says.', 'Sie haben einen kurzen Text gelesen und weitergegeben, was darin steht.', 'قرأت نصًّا قصيرًا ونقلت ما فيه.']
};

/** After the last step of the free part: what was done, where the course goes on, what it holds and what it costs. */
export default function FirstPartOver({ level, part, lang, say, siteLang = lang }) {
  const prefix = siteLang === 'ar' ? '/ar' : '';
  const heading = useRef(null);
  const code = level.toUpperCase();
  const course = courseForLevel(level);
  const { chapters, units, did = [] } = part;
  useEffect(() => {
    trackPaywallShown(level, { surface: 'first_part_end' });
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [level]);
  const again = () => { clearFirstPart(level); window.location.assign(firstPartHref(level) + (prefix ? '&ui=ar' : '')); };
  return <section data-first-part-over={level} className="mx-auto max-w-xl px-4 pb-16 pt-4">
    <Card edge="siegel" className="p-4 sm:p-8">
      <h1 ref={heading} tabIndex={-1} className="font-display text-2xl font-semibold leading-tight text-siegel-deep outline-none sm:text-3xl">
        {say('Well done. That was the first part.', 'Gut gemacht. Das war der erste Teil.', 'أحسنت. كان هذا الجزء الأول.')}
      </h1>
      {did.length > 0 && <ul className="mt-3 space-y-1.5" data-first-part-did="">
        {did.map((step) => <li key={step} className="flex gap-2 text-[0.9375rem] leading-snug text-ink sm:text-base"><span aria-hidden="true" className="font-bold text-siegel">✓</span><span>{say(...DID[step])}</span></li>)}
      </ul>}
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink sm:text-base">
        {say('In the course you go on right here, with part 2 of this unit. You don’t have to repeat anything.',
          'Im Kurs geht es genau hier weiter, mit Teil 2 dieser Einheit. Sie müssen nichts wiederholen.',
          'في الدورة تتابع من هنا مباشرةً، بالجزء الثاني من هذه الوحدة. لن تحتاج إلى إعادة أي شيء.')}
      </p>
      <p className="mt-4 border-t border-rule pt-4 font-bold text-ink sm:text-lg"><CoursePrice level={level} language={lang} /></p>
      <CourseBuyAction level={level} language={lang} surface="lesson_end" />
      <p className="mt-1 text-sm leading-relaxed text-graphite" data-price-tax-note>
        {say('You pay once, for this course only.', 'Sie zahlen einmal, nur für diesen Kurs.', 'تدفع مرة واحدة، مقابل هذه الدورة فقط.')}{' '}{say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}
      </p>
      <p className="mt-4 leading-relaxed text-ink">
        {say(`The whole ${code} course: ${chapters} chapters with ${units} units, 4 checkpoints and a final test. With ${course.proDays} days of AI Practice.`,
          `Der ganze Kurs ${code}: ${chapters} Kapitel mit ${units} Einheiten, 4 Checkpoints und ein Abschlusstest. Mit ${course.proDays} Tagen AI Practice.`,
          `دورة ${code} كاملة: ${chapters} فصلًا فيها ${units} وحدة، و4 اختبارات مرحلية واختبار نهائي. مع ${course.proDays} يومًا من أدوات الذكاء الاصطناعي.`)}
      </p>
      {/* The free step beside the purchase: the level test needs no account and no payment. */}
      <Button className="mt-3" variant="secondary" href={prefix + '/level-test/'} data-first-part-free="">{say('Check your level with the free test', 'Niveau mit dem kostenlosen Test prüfen', 'تحقّق من مستواك بالاختبار المجاني')}</Button>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
        <a className={quiet} href={`${prefix}/courses/${level.replace('.', '-')}/`}>{say('See what is in the course', 'Kurs ansehen', 'اطّلع على محتوى الدورة')}</a>
        <button type="button" className={quiet} onClick={again}>{say('Do this part again', 'Diesen Teil noch einmal machen', 'أعد هذا الجزء')}</button>
      </div>
    </Card>
  </section>;
}
