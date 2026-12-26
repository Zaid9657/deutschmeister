import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LEMONSQUEEZY_CONFIG } from '../../config/lemonsqueezy';
import { courseForLevel } from '../../data/pricing.js';
import { COURSE_PAYMENT_REASSURANCE, COURSE_PAYMENT_REASSURANCE_DE } from '../../data/marketing.js';
import { courseBuyDestination } from '../../lib/course/buyDestination.js';
import { t } from '../../lib/lesson/strings.js';
import Button from '../ui/Button.jsx';

/** `second`: the course stands below another offer on the same lock, which carries the one primary key. */
export default function CourseBuyAction({ level, language = 'en', surface = 'lock', second = false }) {
  const { user } = useAuth();
  const location = useLocation();
  const course = courseForLevel(level);
  if (!course) return null;
  const variantId = LEMONSQUEEZY_CONFIG.levelCourses[course.key]?.variantId;
  const buyable = Boolean(variantId && !course.comingSoon);
  const destination = courseBuyDestination({ course, level, variantId, user, location, surface });
  return <div className="mt-4">
    <Button {...destination} variant={buyable && !second ? 'primary' : 'secondary'}>
      {t(buyable ? 'offer.buy' : 'offer.coursePage', language, { code: course.code })}
    </Button>
    {/* What the tap opens for a visitor; a learner with an account goes straight to the payment. */}
    {buyable && !user && <p className="mt-2 text-sm leading-relaxed text-graphite" data-buy-next>{t('offer.buyNext', language)}</p>}
    {/* The payment line belongs to a real Buy button, never to the course-page fallback. It stands below it: above, it
        pushed the button off the first screen of a phone. */}
    {buyable && <p className="mt-2 text-sm leading-relaxed text-graphite">{language === 'de' ? COURSE_PAYMENT_REASSURANCE_DE : COURSE_PAYMENT_REASSURANCE}</p>}
  </div>;
}
