import { useLocation } from 'react-router-dom';
import { levelLockSignupHref } from '../lib/lockDoor.js';
import { setReturnPath } from '../lib/returnPath.js';
import Button from './ui/Button';

// The signup door of the trial card on a practice test. A plain href tagged ref=level-lock /
// utm_medium=onsite (a router link would drop the tag, tests/lock-signup-door.test.mjs), and the
// click remembers the test page so the confirmation link brings the learner back to it. Kept out
// of LockedContentOverlay, whose purchase surfaces must not carry door or return-path logic.
export default function ExamTrialSignup({ level, children }) {
  const location = useLocation();
  return <Button href={levelLockSignupHref(level)} onClick={() => setReturnPath(location.pathname)} className="mt-5">{children}</Button>;
}
