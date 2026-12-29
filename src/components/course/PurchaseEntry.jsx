import { Navigate, useLocation } from 'react-router-dom';

// A single guided course can open its lesson straight from the receipt.
// Only the course room knows when guest progress has merged and which rows
// are open. Neither a link parameter nor a checkout message selects a lesson.
export default function PurchaseEntry({ level, items, language }) {
  const { pathname, search, hash, state } = useLocation();
  if (state?.openPurchasedLesson !== level || pathname !== '/course/' + level || hash) return null;
  if (search && search !== '?ui=ar') return null;
  const step = items.find(item => item.kind === 'lektion' && item.resume && ['open', 'current'].includes(item.state))
    || items.find(item => item.state === 'current');
  // Checkpoints and final assessments need their introduction in the room.
  const lesson = step?.kind === 'lektion' && step.href;
  const ui = language === 'ar' ? '?ui=ar' : '';
  return <Navigate replace to={lesson ? lesson + ui : pathname + search} />;
}
