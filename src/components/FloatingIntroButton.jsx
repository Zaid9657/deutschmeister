import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X } from 'lucide-react';
import { blockedLevelFrom } from '../lib/checkoutAccess.js';
import { isLevelFree } from '../config/freeTier.js';
import { HIDE_INTRO_VIDEO } from '../config/ownerSwitches.js';

const DISMISS_KEY = 'dm_intro_dismissed';
const DISMISS_DAYS = 7;
const SUPPRESSED_ROUTES = [
  '/faq',
  '/ueber-uns',
  '/intro',
  '/dashboard',
  '/telc-b1-kurs',
  '/signup',
  '/login',
  '/reset-password',
  '/update-password',
  '/verify-email',
  '/level-test',
  '/analyze',
  '/speaking',
  // The practice pages (2026-12-26): the pill lay over the text and over the answer buttons.
  '/listening',
  '/reading',
  '/podcasts',
  '/vocabulary',
  '/grammar',
  '/level',
  '/schreiben',
  '/modelltest',
  // The course pages: on a phone the pill covered the button of the completion page and the certificate.
  '/course',
  // Paying: on a phone the pill lay over the pay button, and stayed there after the payment
  // (/subscription/success is covered by the same entry).
  '/subscription',
  // Paid course areas whose first screen can be the lock with its buy button.
  '/start-deutsch-1-kurs',
  '/goethe-a2-kurs',
  '/a1-2-phase',
  '/a2-1-phase',
  '/a2-2-phase',
];

/** True where the pill must not appear: the routes above, and every level page that can be locked. */
export const introPillHidden = (pathname, noVideo = HIDE_INTRO_VIDEO) => {
  if (noVideo) return true;
  const level = blockedLevelFrom(pathname);
  return SUPPRESSED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
    || Boolean(level && !isLevelFree(level));
};

const FloatingIntroButton = () => {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const isSuppressedRoute = introPillHidden(location.pathname);

  // Check dismissal state on mount
  useEffect(() => {
    try {
      const dismissedAt = localStorage.getItem(DISMISS_KEY);
      if (dismissedAt) {
        const elapsed = Date.now() - parseInt(dismissedAt, 10);
        if (elapsed < DISMISS_DAYS * 24 * 60 * 60 * 1000) {
          setDismissed(true);
          return;
        }
      }
      setDismissed(false);
    } catch {
      setDismissed(false);
    }
  }, []);

  // Delay entrance animation
  useEffect(() => {
    if (dismissed || isSuppressedRoute) return;
    const timer = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(timer);
  }, [dismissed, isSuppressedRoute]);

  const handleDismiss = (e) => {
    e.stopPropagation();
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, Date.now().toString());
    } catch { /* ignore */ }
    setDismissed(true);
  };

  const handleClick = () => {
    navigate('/intro');
  };

  // Keep the prompt away from forms and focused assessment experiences.
  if (dismissed || isSuppressedRoute) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="fixed bottom-24 left-4 z-50 print:hidden sm:bottom-6 sm:left-6"
        >
          <div className="relative">
            <button
              onClick={handleClick}
              className="flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-pill bg-siegel text-white font-bold hover:bg-siegel-lift transition-transform duration-feedback ease-out-strong active:translate-y-1 active:shadow-none"
            >
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Play size={16} className="ml-0.5" fill="white" />
              </div>
              <span className="text-sm">Watch Intro</span>
            </button>

            {/* Dismiss button */}
            <button
              onClick={handleDismiss}
              className="absolute -top-5 -right-5 min-w-11 min-h-11 rounded-pill text-paper flex items-center justify-center"
              aria-label="Dismiss intro video prompt"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-ink transition-colors hover:bg-graphite">
                <X size={12} aria-hidden="true" />
              </span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FloatingIntroButton;
