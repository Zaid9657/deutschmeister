// Which app chrome a route gets. Pure, so tests/course-front-door.test.mjs can
// pin it without React.
//
//   'full'   — site Navbar + marketing Footer + BottomNav (every ordinary route).
//   'course' — the course home (/course/:level): Navbar and BottomNav stay (it
//              is the learner's home screen), the marketing Footer goes — the
//              page renders its own one-line footer.
//   'player' — one lesson stage, a checkpoint or the review deck: NO site
//              navbar, NO footer, NO bottom tabs. The only exit is the page's
//              own "← A1.1" link. Before this the player rendered the full
//              marketing footer (grammar hub, exam guides, pricing) under a
//              mostly empty stage screen, and on a phone the fixed navbar plus
//              the bottom tabs took a third of the viewport off a single
//              practice item.
//
// The regexes are the /course/* URL shapes App.jsx routes; /course/:level/:itemId
// (the legacy per-item lesson page) and complete/certificate keep the full
// chrome on purpose — they are reading pages, not a stage.
const PLAYER_ROUTE = /^\/course\/[^/]+\/(l\/[^/]+|checkpoint\/[^/]+|review)\/?$/;
const COURSE_HOME_ROUTE = /^\/course\/[^/]+\/?$/;

// The learner dashboard owns its next action, trial details and help entry.
// Keep the rest of the shell, but leave that action clear of floating prompts.
export const isDashboard = (pathname) => /^\/dashboard\/?$/i.test(pathname);

// Only new dashboard journeys start at the top. Preserve hash targets and Back.
export const resetDashboardScroll = (from, to, hash, navigationType) =>
  from !== to && !hash && navigationType !== 'POP' && (isDashboard(from) || isDashboard(to));

export const chromeFor = (pathname) => {
  const p = String(pathname || '');
  if (PLAYER_ROUTE.test(p)) return 'player';
  if (COURSE_HOME_ROUTE.test(p)) return 'course';
  return 'full';
};

// A pushed navigation to a different screen moves focus to <main> so keyboard
// and screen-reader users land on the new screen instead of a dropped link.
// Not on hash links, Back/Forward (POP), the first render (from === to), or
// screens that manage their own focus (lesson player, speaking).
export const focusMainOnRouteChange = (from, to, hash, navigationType) =>
  from !== to && !hash && navigationType !== 'POP' &&
  chromeFor(to) !== 'player' && !/^\/speaking(\/|$)/.test(String(to || ''));

// Which GROUND the top of a route stands on ("Die Linie", docs/redesign-2026-10/
// art-direction.md). The Astro Layout takes `tone="nacht"` on pages whose first
// screen is a night ground, so the bar and the hero read as one surface; this is
// the SPA's half of that rule. Add a route here in the same commit that gives
// its first screen `bg-nacht`, or a paper bar sits on a night page.
//
//   'nacht' — Navbar renders on night, and the Footer drops its top margin so
//             no paper band separates the page from the (always night) footer.
//   'paper' — every other route.
const NACHT_ROUTES = new Set(['/subscription/success']);

export const groundFor = (pathname) => {
  const p = String(pathname || '').replace(/\/+$/, '') || '/';
  return NACHT_ROUTES.has(p) ? 'nacht' : 'paper';
};

// react-helmet-async never resets the tab title when a page unmounts: a screen that renders no
// <SEO> (the welcome cards, a gate, a spinner) keeps the previous page's title, so a learner on
// /dashboard after sign-up read "Verify Your Email" (CMP-006). On every real navigation the
// shell sets this neutral title first; the page's own <SEO> / useScreenTitle then replaces it.
// Same text as the SEO component's fallback.
export const DEFAULT_TAB_TITLE = 'DeutschMeister - Learn German';
export const tabTitleAfterNavigation = (from, to) => (from === to ? null : DEFAULT_TAB_TITLE);
