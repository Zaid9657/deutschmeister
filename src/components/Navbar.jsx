import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X, User, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { NAV_GROUPS, SUPPORT_LINK, DOCTORS_LINK } from '../data/navigation';
import { STATIONS } from '../data/offers.js';
import { courseNames } from '../data/courseNames.js';
import { courseHomeFor } from '../lib/courseEntry.js';
import { isDashboard } from '../lib/chrome.js';
import { isAdminEmail } from '../config/admins';
import Logo from './Logo';
import { GuideLink } from './GuideLink.jsx';
import { uiLanguage } from '../lib/uiLanguage.js';
import LanguageMenu from './LanguageMenu.jsx';

const NavItem = ({ item, children, ...props }) => item.kind === 'static'
  ? <a href={item.href} {...props}>{children}</a>
  : <Link to={item.href} {...props}>{children}</Link>;
// The same doors as the static pages (Layout.astro).
const PROMOTED = ['pricing', 'pruefung'];

export default function Navbar() {
  const { i18n } = useTranslation();
  const { user, signOut } = useAuth();
  const { isInFreeTrial, getTrialDaysRemaining, hasActiveSubscription, hasLevelAccess, profile, purchases } = useSubscription();
  const location = useLocation();
  const dashboard = isDashboard(location.pathname);
  const practiceActive = location.hash === '#practice';
  const isGerman = i18n.language === 'de';
  const [isOpen, setIsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const libraryRef = useRef(null);
  const mobileRef = useRef(null);
  const continueHref = courseHomeFor({ level: profile?.current_level, hasLevelAccess, purchases });
  const isSubscribed = user && hasActiveSubscription();
  const inTrial = user && isInFreeTrial();
  const isAdmin = Boolean(profile?.role) || isAdminEmail(user?.email);
  const label = (item) => isGerman ? item.labelDe : item.labelEn;
  const visible = NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.auth === 'any' || (user ? i.auth === 'authed' : i.auth === 'anon'));
  const promoted = PROMOTED.map((key) => visible.find((i) => i.key === key)).filter(Boolean);
  const others = visible.filter((i) => !PROMOTED.includes(i.key) && i.key !== 'courses' && i.key !== 'ai-practice');
  const plan = visible.find(i => i.key === 'ai-practice');
  const handleSignOut = async () => {
    setUserMenuOpen(false);
    setIsOpen(false);
    await signOut();
    window.location.assign('/');
  };
  useEffect(() => {
    const close = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false); };
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      setUserMenuOpen(false);
      const toggle = mobileRef.current?.querySelector('[aria-expanded="true"].c4-menu-toggle');
      if (toggle) {
        toggle.focus();
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, []);
  useEffect(() => {
    setIsOpen(false);
    setUserMenuOpen(false);
    if (libraryRef.current) libraryRef.current.open = false;
  }, [location.key]);
  useEffect(() => {
    const close = (event) => {
      if (event.type !== 'keydown' && !mobileRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
      const menu = libraryRef.current;
      if (!menu?.open) return;
      if (event.type === 'keydown') {
        if (event.key !== 'Escape') return;
        menu.querySelector('summary').focus();
      } else if (menu.contains(event.target)) return;
      menu.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  const doctorsLink = <NavItem item={DOCTORS_LINK} className="c4-doctors-link" onClick={() => setIsOpen(false)}>{label(DOCTORS_LINK)}</NavItem>;
  const dashboardLinks = dashboard && <>
    <a href="#main" aria-current={!practiceActive ? 'location' : undefined} className={!practiceActive ? 'underline underline-offset-4' : undefined} onClick={() => setIsOpen(false)}>{isGerman ? 'Heute' : 'Today'}</a>
    <a href="#practice" aria-current={practiceActive ? 'location' : undefined} className={practiceActive ? 'underline underline-offset-4' : undefined} onClick={() => setIsOpen(false)}>{isGerman ? 'Üben' : 'Practice'}</a>
    <a href="/library/">{isGerman ? 'Gratis-Mediathek' : 'Free library'}</a>
    {doctorsLink}
    <Link to="/intro" onClick={() => setIsOpen(false)}>{isGerman ? 'Einführung ansehen' : 'Watch intro'}</Link>
    <details className="c4-nav-dropdown" ref={libraryRef}>
      <summary>{isGerman ? 'Mehr' : 'More'} <span aria-hidden="true">⌄</span></summary>
      <div className="c4-dropdown-panel !right-0 !left-auto !w-72 max-h-[calc(100dvh-6rem)] overflow-y-auto !gap-0">
        {visible.filter((item) => item.key !== 'dashboard').map((item) => (
          <NavItem key={item.key} item={item} className="!min-h-11">{label(item)}</NavItem>
        ))}
      </div>
    </details>
  </>;
  const supportLink = <Link to={SUPPORT_LINK.href}>{label(SUPPORT_LINK)}</Link>;
  const account = <>
    {user ? <div ref={userMenuRef} className="c4-account-menu"><button type="button" className="c4-language-button" aria-label={isGerman ? 'Konto' : 'Account'} aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen(!userMenuOpen)}><User size={20} /></button>{userMenuOpen && <div className="c4-account-panel"><Link to="/profile">{isGerman ? 'Profil' : 'Profile'}</Link>{plan && <NavItem item={plan}>{label(plan)}</NavItem>}<a href="/pricing/">{isSubscribed ? 'AI Practice' : inTrial ? `${getTrialDaysRemaining()}d trial` : isGerman ? 'Preise' : 'Pricing'}</a>{supportLink}{isAdmin && <Link to="/admin"><ShieldCheck size={16} /> Admin</Link>}<button type="button" onClick={handleSignOut}><LogOut size={16} /> {isGerman ? 'Abmelden' : 'Log out'}</button></div>}</div>
      : <Link to="/login" state={{ from: location }}>{isGerman ? 'Anmelden' : 'Log in'}</Link>}
    {!dashboard && (user ? <Link to={continueHref} className="c4-button">{isGerman ? 'Weiterlernen' : 'Continue learning'}</Link> : <Link to="/course/a1.1/l/1" className="c4-button">{isGerman ? 'Lektion 1 kostenlos testen' : 'Try lesson 1 free'}</Link>)}
  </>;
  return <nav className="c4-site-nav print:hidden" data-ground="paper" aria-label={isGerman ? 'Hauptmenü' : 'Main'}><div className="c4-wrap c4-nav-inner">
    <Logo face="chrome" size={38} wordmarkClassName="c4-nav-wordmark" />
    <div className="c4-desktop-nav">{dashboard ? dashboardLinks : <><details className="c4-nav-dropdown" ref={libraryRef}><summary>{isGerman ? 'Kurse' : 'Courses'} <span aria-hidden="true">⌄</span></summary><div className="c4-dropdown-panel course-picker">
      <a href="/courses/">{isGerman ? 'Alle Kurse' : 'All courses →'}</a>
      {STATIONS.map(st => <a key={st.level} href={st.coursePage}><bdi dir="ltr">{st.code}</bdi><span>{isGerman ? courseNames[st.level].nameDe : courseNames[st.level].name}</span></a>)}
    </div></details>{promoted.map((item) => <NavItem key={item.key} item={item} className="whitespace-nowrap">{label(item)}</NavItem>)}<a className="c4-library-link c4-library-wide whitespace-nowrap" href="/library/">{isGerman ? 'Gratis-Mediathek' : 'Free library'}</a>{doctorsLink}</>}</div>
    <GuideLink lang={location.pathname === '/germany-practice'
      ? /^#(ar|en|de|es|ru|tr)\//.exec(location.hash)?.[1] || uiLanguage(i18n.language)
      : uiLanguage(i18n.language)} />
    <LanguageMenu />
    <div className="c4-nav-account">{account}</div>
    <div className="c4-mobile-menu" ref={mobileRef}><button type="button" className="c4-menu-toggle" onClick={() => setIsOpen(!isOpen)} aria-expanded={isOpen} aria-controls="app-mobile-menu" aria-label={isGerman ? (isOpen ? 'Menü schließen' : 'Menü öffnen') : isOpen ? 'Close menu' : 'Open menu'}>{isOpen ? <X size={26} /> : <Menu size={26} />}</button>{isOpen && <div id="app-mobile-menu" className={`c4-mobile-panel !right-0 ${user ? 'c4-mobile-panel-authed' : ''}`}>
      {doctorsLink}
      {dashboard ? <>
        <a href="#practice" aria-current={practiceActive ? 'location' : undefined} className={practiceActive ? 'underline underline-offset-4' : undefined} onClick={() => setIsOpen(false)}>{isGerman ? 'Üben' : 'Practice'}</a>
        <a href="/library/" className="c4-library-item">{isGerman ? 'Gratis-Mediathek' : 'Free library'}</a>
        <Link to="/intro">{isGerman ? 'Einführung ansehen' : 'Watch intro'}</Link>
        {supportLink}
        <Link to="/profile">{isGerman ? 'Profil' : 'Profile'}</Link>
        <details>
          <summary>{isGerman ? 'Weitere Angebote' : 'More resources'}</summary>
          {visible.filter((item) => item.key !== 'dashboard').map((item) => <NavItem key={item.key} item={item}>{label(item)}</NavItem>)}
        </details>
        {isAdmin && <Link to="/admin">Admin</Link>}
        <div className="flex items-center border-t border-rule pt-3">
          <button type="button" className="min-h-11 font-bold" onClick={handleSignOut}>{isGerman ? 'Abmelden' : 'Log out'}</button>
        </div>
      </> : <>
      <div className="c4-shortcuts">
        <a href="/library/" className="c4-library-item" onClick={() => setIsOpen(false)}>{isGerman ? 'Gratis-Mediathek' : 'Free library'}</a>
        {!user && <Link to="/login" onClick={() => setIsOpen(false)} state={{ from: location }}>{isGerman ? 'Anmelden' : 'Log in'}</Link>}
      </div>
      <a href="/courses/" className="c4-menu-heading">{isGerman ? 'Kurse' : 'Courses'}</a><ol className="c4-mobile-levels" aria-label={isGerman ? 'Kurse nach Niveau' : 'Courses by level'}>{STATIONS.map((st) => <li key={st.level}><a href={st.coursePage}><strong>{st.code}</strong><span>{st.status === 'building' ? isGerman ? 'Als Nächstes' : 'Coming next' : st.level === 'a1.1' ? isGerman ? 'Lektion 1 gratis' : 'Lesson 1 free' : isGerman ? courseNames[st.level].nameDe : courseNames[st.level].name}</span></a></li>)}</ol>
      {promoted.map((item) => <NavItem key={item.key} item={item} onClick={() => setIsOpen(false)}>{label(item)}</NavItem>)}<details><summary>{isGerman ? 'Mehr zum Lernen' : 'More ways to learn'}</summary>{others.map((item) => <NavItem key={item.key} item={item} onClick={() => setIsOpen(false)}>{label(item)}</NavItem>)}</details>
      {user ? <Link to={continueHref} className="c4-button" onClick={() => setIsOpen(false)}>{isGerman ? 'Weiterlernen' : 'Continue learning'}</Link> : <Link to="/course/a1.1/l/1" className="c4-button" onClick={() => setIsOpen(false)}>{isGerman ? 'Lektion 1 kostenlos testen' : 'Try lesson 1 free'}</Link>}
      {!user && <a href="/signup?entry=free">{isGerman ? 'Kostenloses Konto erstellen' : 'Create a free account'}</a>}
      {user ? <>
        <Link to="/profile">{isGerman ? 'Profil' : 'Profile'}</Link>
        {plan && <NavItem item={plan}>{label(plan)}</NavItem>}
        {supportLink}
        {isAdmin && <Link to="/admin">Admin</Link>}
        <button className="min-h-11 font-bold" type="button" onClick={handleSignOut}>{isGerman ? 'Abmelden' : 'Log out'}</button>
      </> : null}
      </>}
    </div>}</div>
  </div></nav>;
}
