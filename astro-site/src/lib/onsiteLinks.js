// On-site attribution for the signup doors on the static pages (2026-09-27).
//
// public/attribution.js records a `?ref=` only on a page LOAD, and a visitor
// who came straight in (no referrer, no tag) has no touch at all. So a signup
// that started on a grammar lesson or a Leitfaden reached
// profiles.acquisition_* as NULL ("untracked"), and the page that converted it
// was invisible: since tracking began on 2026-09-20, 20 of 35 signups carry no
// source and none can be traced to a grammar page or a guide.
//
// These links carry the page with them, in the shape the X-Ray offer already
// uses (src/lib/xray.js):
//   ref=<surface>       the on-site surface (grammar, leitfaden)
//   utm_medium=onsite   keeps it out of the `social` default a bare ?ref= gets
//   utm_content=<slug>  which lesson or guide (or `nav`, `index`)
// First touch is never overwritten, so a visitor from Google keeps `google` as
// acquisition_source and gets the surface as acquisition_last_source. A direct
// visitor's first touch becomes the surface — read it as "untracked arrival,
// converted on this page", never as a channel (docs/tracking-links.md).
//
// Render these as plain <a href>: attribution.js runs on a page load, so a
// client-side router navigation would drop the tag.

import { FREE_LEVEL_LABEL } from '../data/marketing.js';

export const ONSITE_MEDIUM = 'onsite';

// The surfaces this module may name. `xray` lives in the SPA (src/lib/xray.js).
// `telc-pilot` is the telc B1 sales page's free-account door while the pilot
// is off sale (docs/telc-pilot/README.md): the people who wanted the exam
// package and got an account instead are the pilot's first invite list.
export const ONSITE_SOURCES = Object.freeze(['grammar', 'leitfaden', 'telc-pilot', 'home', 'ar-home']);

// Destinations, spelled per the three trailing-slash cases in CLAUDE.md:
// /signup and /course/<level> are rewrite-served SPA routes (no slash),
// /level-test/ is a prerendered SPA route (slash), /pricing/ is an Astro page
// (slash). A wrong spelling 301-hops, and the redirect drops nothing but costs
// a round trip on the one click that matters.
export const DOORS = Object.freeze({
  signup: '/signup',
  freeCourse: `/course/${FREE_LEVEL_LABEL.toLowerCase()}`,
  levelTest: '/level-test/',
  pricing: '/pricing/',
  // The telc B1 sales page (an Astro page, slash). Off sale it is the pilot's
  // invitation door (docs/telc-pilot/README.md); exam long-tail guides send
  // their readers here with a campaign label (d2, 2026-10-26).
  telcOffer: '/telc-b1-komplettvorbereitung/',
  // Where the same guides send their readers while that package cannot be bought.
  telcExam: '/pruefung/telc-b1/',
  // The telc B1 letters (SPA route, no slash). A guide about one letter names it: letterHref().
  letter: '/schreiben/telc-b1',
});

/**
 * An attributed on-site link.
 * @param {keyof DOORS} door
 * @param {'grammar'|'leitfaden'|'telc-pilot'|'home'|'ar-home'} source
 * @param {string} [content]  the lesson/guide slug, or a placement label
 * @param {string} [campaign] optional utm_campaign label, e.g. `dtz-waitlist`:
 *   counts the people a door collects for one offer without a new source
 */
export function onsiteHref(door, source, content, campaign) {
  const path = DOORS[door];
  if (!path) throw new Error(`onsiteHref: unknown door "${door}"`);
  if (!ONSITE_SOURCES.includes(source)) throw new Error(`onsiteHref: unknown source "${source}"`);
  const params = new URLSearchParams({ ref: source, utm_medium: ONSITE_MEDIUM });
  if (campaign) params.set('utm_campaign', String(campaign).toLowerCase());
  if (content) params.set('utm_content', String(content).toLowerCase());
  return `${path}?${params}`;
}

/**
 * From a letter guide to the letter it explains (guide.letterTask, a key of
 * src/data/writingTasks.js). Opens without an account.
 */
export const letterHref = (taskKey, slug) => `${onsiteHref('letter', 'leitfaden', slug)}&task=${encodeURIComponent(taskKey)}`;

/** The surface a page belongs to, from its path — null outside the registered surfaces. */
export function surfaceForPath(pathname = '') {
  if (pathname === '/') return 'home';
  if (pathname === '/ar/') return 'ar-home';
  if (/^\/grammar(\/|$)/.test(pathname)) return 'grammar';
  if (/^\/leitfaden(\/|$)/.test(pathname)) return 'leitfaden';
  return null;
}
