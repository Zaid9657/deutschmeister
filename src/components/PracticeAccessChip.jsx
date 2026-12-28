import { Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { isLevelFree } from '../config/freeTier';
import { courseForLevel, currentPrice, deEur, eur, hasExamPracticeAccess } from '../data/pricing.js';
import useUiText from '../hooks/useUiText.js';
import Chip from './ui/Chip.jsx';

// Display only. The reading and listening routes still decide access in
// LevelSubscriptionGuard. Exam practice does not unlock other course tools (`examPractice={false}`: podcasts).
// One wording on the listening, reading and podcast pages (2026-12-26): a level that is not open says which
// course opens it and what that course costs today, never just „locked“.
export default function PracticeAccessChip({ level, levelAccess, examPractice = true }) {
  const { say } = useUiText();
  const { user, loading: authLoading } = useAuth();
  const { purchases, loading, accountVerified } = useSubscription();
  if (isLevelFree(level)) return <Chip tone="limette">{say('Free', 'Gratis')}</Chip>;
  if (authLoading || loading) return null;
  if (user && (levelAccess || (examPractice && hasExamPracticeAccess(purchases, level)))) {
    return <Chip tone="label">{say('Included', 'Enthalten')}</Chip>;
  }
  if (user && !accountVerified) return null;
  const course = courseForLevel(level);
  if (!course) return <Chip tone="quiet"><Lock size={12} aria-hidden="true" />{say('Locked', 'Gesperrt')}</Chip>;
  const price = globalThis.dmPartner?.quote(level)?.amount ?? currentPrice(level);
  return <Chip tone="quiet"><Lock size={12} aria-hidden="true" />{say(`${course.code} course · ${eur(price)}`, `Kurs ${course.code} · ${deEur(price)}`, `دورة ${course.code} · ${eur(price)}`)}</Chip>;
}
