import { useEffect } from 'react';
import Card from '../ui/Card.jsx';
import CoursePrice from '../CoursePrice.jsx';
import CourseBuyAction from './CourseBuyAction.jsx';
import { curriculumFor } from '../../data/curricula/index.js';
import { freeLektionen } from '../../config/freeTier.js';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE } from '../../data/pricing.js';
import { t } from '../../lib/lesson/strings.js';
import { trackPaywallShown } from '../../lib/funnelTracking.js';
import { canDoLines } from '../../lib/course/canDo.js';

export default function CourseOfferCard({ level, lektion, lang }) {
  const course = courseForLevel(level);
  const curriculum = curriculumFor(level);
  const next = curriculum?.lektionen.find((l) => l.nr > lektion.nr);
  const visible = Boolean(course && next);
  useEffect(() => { if (visible) trackPaywallShown(level, { surface: 'lesson_end' }); }, [level, visible]);
  if (!visible) return null;
  // What the purchase opens, counted from the curriculum (never typed): the same facts the lock states.
  const free = freeLektionen(level);
  const remaining = curriculum.lektionen.filter((l) => l.nr > free).length;
  const checkpoints = curriculum.checkpoints?.length || 0;
  return <Card edge="siegel" className="mt-5 p-5 sm:p-6">
    <h3 className="font-display text-lg text-ink">{t('offer.next', lang, { nr: next.nr })}</h3>
    <p className="mt-2 leading-relaxed text-ink">{t('offer.bridge', lang, { title: next.title })}</p>
    {/* What is in it, in the curriculum's own words, before what it costs: the first three, as on the lock, so the button stays near. */}
    <p className="mt-4 text-sm font-bold text-ink">{t('offer.goals', lang, { nr: next.nr })}</p>
    <ul className="mt-1 list-disc space-y-1 ps-5 text-[0.9375rem] leading-snug text-ink">
      {canDoLines(next, lang).slice(0, 3).map((line) => <li key={line}>{line}</li>)}
    </ul>
    <p className="mt-4 border-t border-rule pt-4 font-bold text-ink"><CoursePrice level={level} language={lang} /></p>
    <p className="mt-1 text-sm text-graphite" data-price-tax-note>{lang === 'de' ? PRICE_TAX_NOTE_DE : PRICE_TAX_NOTE}</p>
    <CourseBuyAction level={level} language={lang} surface="lesson_end" />
    <p className="mt-4 leading-relaxed text-ink">{t(curriculum.testSlug ? 'offer.opensWithTest' : 'offer.opens', lang, { remaining, checkpoints })}</p>
    <p className="mt-2 text-sm leading-relaxed text-graphite">{t('offer.once', lang, { proDays: course.proDays })}</p>
  </Card>;
}
