import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Headphones, GraduationCap, BookMarked, User, Route } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { fetchDeckCounts } from '../services/srsService';
import { courseHomeFor } from '../lib/courseEntry.js';
import { chromeFor, isDashboard } from '../lib/chrome.js';
import { readDashboardLevel } from '../lib/dashboardSelection.js';
import { dashboardTabTarget } from '../lib/dashboardTab.js';
import { canEnterAccount } from '../lib/accountAccess.js';
import { SELLABLE_LEVELS as COURSE_LEVELS } from '../data/pricing.js';

const watchCourseChoice = (refresh) => {
  window.addEventListener('dm-dashboard-level', refresh);
  window.addEventListener('storage', refresh);
  return () => {
    window.removeEventListener('dm-dashboard-level', refresh);
    window.removeEventListener('storage', refresh);
  };
};

const englishLabels = { home: 'Home', course: 'Course', practice: 'Practice', exams: 'Exams', words: 'Words', profile: 'Profile' };

// Mobile bottom navigation (renovation Phase 4b) — the app previously offered
// phones only a hamburger accordion of 12+ links. Thumb-reach tabs for
// signed-in users; hidden on desktop and for anonymous visitors (they get the
// marketing nav). Prüfung is Astro-served, hence the full-load <a>.
//
// Wave 0 (the free A1.1 front door): the Home tab pointed at /dashboard for
// everyone, and /dashboard sits behind SubscriptionGuard — so a free learner's
// Home tab was a paywall, and no tab reached the guided course at all. Now:
//   * Kurs → the learner's course home (src/lib/courseEntry.js: their placement
//     level when it has a course they may open, else the free /course/a1.1);
//   * Home → /dashboard only when the subscription/trial opens it; a free
//     learner's Home IS the course, so for them the two tabs collapse into one
//     (five tabs), and a AI Practice/trial learner gets six.
//
// v3 "Die Linie": the bar stands on the night ground, like the footer it sits
// under and the Astro menu sheet. The current tab is the lit stop: a türkis bar
// along its top edge and the label in the deeper türkis (small text needs AA on
// the tint: siegel-deep 5.7:1, where linie itself is 4.2:1). The in-flow spacer takes the footer's ground on routes
// that render the footer, so no paper band shows under it on a phone.
const buildTabs = ({ hasAccess, courseHome }) => {
  const course = { key: 'course', label: 'Kurs', href: courseHome, Icon: Route };
  const home = { key: 'home', label: 'Home', href: '/dashboard', Icon: LayoutDashboard };
  return [
    ...(hasAccess ? [home, course] : [course]),
    { key: 'practice', label: 'Üben', href: '/listening/', Icon: Headphones },
    { key: 'exams', label: 'Prüfung', href: '/pruefung/', Icon: GraduationCap, fullLoad: true },
    { key: 'words', label: 'Wörter', href: '/vocabulary', Icon: BookMarked },
    { key: 'profile', label: 'Profil', href: '/profile', Icon: User },
  ];
};

const BottomNav = () => {
  const { user } = useAuth();
  const { hasAccess, hasLevelAccess, profile, purchases, courseSeat } = useSubscription();
  const { pathname, hash } = useLocation();
  const { i18n } = useTranslation();
  const dashboard = isDashboard(pathname);
  const selected = useSyncExternalStore(watchCourseChoice, () =>
    dashboard && user ? readDashboardLevel(user.id) : null);
  const [dueCount, setDueCount] = useState(0);
  const navRef = useRef(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => document.documentElement.style.setProperty('--dm-bottom-nav-h', `${nav.getBoundingClientRect().height}px`);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(nav);
    return () => {
      observer?.disconnect();
      document.documentElement.style.removeProperty('--dm-bottom-nav-h');
    };
  }, [user]);

  // Due-card badge on the Wörter tab — the in-app reason to come back today.
  // Keyed on the user's id: the user object is replaced at every tab focus and
  // token refresh, and each replacement refetched the deck counts.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchDeckCounts(userId).then(({ due }) => { if (alive) setDueCount(due); });
    return () => { alive = false; };
  }, [userId, pathname]);

  if (!user) return null;

  const dashboardHome = COURSE_LEVELS.includes(selected) && hasLevelAccess(selected)
    ? courseHomeFor({ level: selected, hasLevelAccess })
    : dashboard && dashboardTabTarget({ purchases, profile, hasLevelAccess });
  const courseHome = dashboardHome || courseHomeFor({ level: profile?.current_level, hasLevelAccess, purchases });
  const tabs = buildTabs({
    hasAccess: canEnterAccount({ hasAccess, purchases }) || courseSeat,
    courseHome: courseSeat ? (selected ? '/course/edition?focus=' + selected : '/course/edition') : courseHome,
  });

  // chromeFor 'full' is exactly the routes App.jsx gives the (night) Footer.
  const spacer = chromeFor(pathname) === 'full' ? 'bg-footer' : '';

  return (
    <>
    {/* In-flow spacer so the fixed bar never covers page-end content */}
    <div className={`h-[calc(4rem+env(safe-area-inset-bottom))] print:hidden lg:hidden ${spacer}`} aria-hidden="true" />
    <nav
      ref={navRef}
      className="print:hidden lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-rule bg-white/95 pb-[env(safe-area-inset-bottom)] text-graphite backdrop-blur-md"
      data-ground="paper"
      aria-label="App navigation"
    >
      <div className={tabs.length === 6 ? 'grid grid-cols-6' : 'grid grid-cols-5'}>
        {tabs.map((tab) => {
          const anchor = dashboard && tab.key === 'practice' ? '#practice'
            : dashboard && tab.key === 'home' ? '#main'
            : tab.href === '#learning-path' ? tab.href : null;
          const active = anchor ? (hash || '#main') === anchor
            : pathname === tab.href || pathname.startsWith(`${tab.href.replace(/\/$/, '')}/`);
          const cls = `relative flex flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] font-semibold transition-colors ${
            active ? 'text-siegel-deep' : 'hover:text-nacht-text'
          }`;
          const inner = (
            <>
              {active && <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-pill bg-linie" aria-hidden="true" />}
              <span className="relative">
                <tab.Icon size={20} strokeWidth={active ? 2.4 : 2} />
                {tab.key === 'words' && dueCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-linie text-linie-ink text-[0.625rem] font-bold flex items-center justify-center">
                    {dueCount > 99 ? '99+' : dueCount}
                  </span>
                )}
              </span>
              {tab.href === '#learning-path' ? 'Plan' : i18n.language !== 'de' ? englishLabels[tab.key] : tab.label}
            </>
          );
          if (anchor) {
            return <a key={tab.key} href={anchor} className={cls} aria-current={active ? 'location' : undefined}>{inner}</a>;
          }
          return tab.fullLoad ? (
            <a key={tab.key} href={tab.href} className={cls} aria-current={active ? 'page' : undefined}>{inner}</a>
          ) : (
            <Link key={tab.key} to={tab.href} className={cls} aria-current={active ? 'page' : undefined}>{inner}</Link>
          );
        })}
      </div>
    </nav>
    </>
  );
};

export default BottomNav;
