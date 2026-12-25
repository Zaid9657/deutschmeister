import { useEffect } from 'react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { PRICE_TAX_NOTE, courseForLevel, courseForProduct, levelsForProduct, ownedPurchases } from '../../data/pricing.js';
import { nextCourseAfter } from '../../lib/nextCourse.js';
import CoursePrice from '../CoursePrice.jsx';
import { trackPaywallShown } from '../../lib/funnelTracking';
import { SPEAKING_LINE } from '../../data/marketing.js';

/**
 * A course owner whose included AI days are over: say that, say the course
 * stays, and name the next course. Null when the level is not theirs now (a
 * refund, for example), and then the general sentence is shown.
 */
export function endedWindow({ offer, purchases, hasFullCourse }) {
  if (offer?.reason !== 'owned' || !hasFullCourse(offer.level)) return null;
  const mine = ownedPurchases(purchases).find((p) => levelsForProduct(p.product_key).includes(offer.level));
  const days = mine && courseForProduct(mine.product_key)?.proDays;
  if (!days) return null;
  const next = nextCourseAfter(offer.level, hasFullCourse);
  return { days, code: offer.level.toUpperCase(), next: next && { ...next, days: courseForLevel(next.level).proDays } };
}

export default function SpeakingLimitOffer({ offer, moment = 'sessions_used' }) {
  const kind = offer?.kind;
  const reason = offer?.reason;
  const level = offer?.level;
  useEffect(() => { if (kind) trackPaywallShown('speaking_limit', { offer: kind, reason, level, moment }); }, [kind, reason, level, moment]);
  const { purchases, hasFullCourse } = useSubscription();
  if (!offer) return null;
  const ended = endedWindow({ offer, purchases, hasFullCourse });
  if (ended) return <Card className="mb-4 p-5" data-speaking-offer="ended">
    <h2 className="font-display text-xl">{`Your ${ended.days} days of AI Practice have ended.`}</h2>
    <p className="mt-2">{`Your ${ended.code} course stays open.`}</p>
    {ended.next && <><p>{`The next course includes ${ended.next.days} new days.`}</p>
      <a href={ended.next.href} className="mt-2 inline-flex min-h-11 items-center font-bold text-siegel hover:text-siegel-deep">{`See the ${ended.next.code} course`}</a></>}
  </Card>;
  const course = kind === 'course' ? offer.course : null;
  return <Card className="mb-4 p-5" data-speaking-offer={kind}>
    <h2 className="font-display text-xl">Continue your speaking practice</h2>
    {course ? <><p>{course.name}: <CoursePrice level={offer.level} /></p><p data-price-tax-note>{PRICE_TAX_NOTE}</p><p>{course.proDays} days of AI Practice included, with {SPEAKING_LINE}.</p><Button to={offer.courseHref} className="mt-4">Get the {course.code} course</Button></>
      : <><p>Your current AI allowance is used up. Your purchased courses stay open. New AI Practice subscriptions are off sale.</p><a href="/courses/">See courses</a></>}
  </Card>;
}
