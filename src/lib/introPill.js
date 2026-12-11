// Where the floating "Watch Intro" pill may appear: an explicit list of PUBLIC SPA pages that
// introduce the product, matched exactly. Everything else (a signed-in page, a purchase or
// account step, a lesson, an exam, a form, any route added later) shows no pill by default.
// It used to be the other way round (a growing list of routes where it was suppressed), and
// /subscription/success at phone width put the pill on top of the buyer's only button (CMP-004).
// tests/intro-pill.test.mjs checks every route in src/App.jsx against this list.
export const INTRO_PILL_ROUTES = ['/podcasts', '/reading', '/listening', '/vocabulary', '/video-library'];

// The pill is an introduction for visitors: a signed-in learner never sees it, on any route.
export const showsIntroPill = (pathname, signedIn = false) =>
  !signedIn && INTRO_PILL_ROUTES.includes(String(pathname).replace(/\/+$/, '') || '/');
