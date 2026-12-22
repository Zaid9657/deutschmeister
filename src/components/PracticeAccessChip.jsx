import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { isLevelFree } from '../config/freeTier';
import { hasExamPracticeAccess } from '../data/pricing.js';
import Chip from './ui/Chip.jsx';

// Display only. The reading and listening routes still decide access in
// LevelSubscriptionGuard. Exam practice does not unlock other course tools.
export default function PracticeAccessChip({ level, levelAccess }) {
  const { i18n } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const { purchases, loading, accountVerified } = useSubscription();
  const de = i18n.language === 'de';
  if (isLevelFree(level)) return <Chip tone="limette">{de ? 'Gratis' : 'Free'}</Chip>;
  if (authLoading || loading) return null;
  if (user && (levelAccess || hasExamPracticeAccess(purchases, level))) {
    return <Chip tone="label">{de ? 'Enthalten' : 'Included'}</Chip>;
  }
  if (user && !accountVerified) return null;
  return <Chip tone="quiet"><Lock size={12} aria-hidden="true" />{de ? 'Gesperrt' : 'Locked'}</Chip>;
}
