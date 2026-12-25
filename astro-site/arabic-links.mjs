// Where a link of an original page leads on its Arabic counterpart (build-arabic.mjs).
import { STEP1_ORIGIN } from './src/data/step1germany.js';

const ORIGIN = 'https://deutsch-meister.de';

/** routes: the Set of the static pages' paths, each of which has an Arabic counterpart. */
export function arabicHref(href, routes) {
  // The sister site has the same guides in Arabic under the same names.
  if (href?.startsWith(STEP1_ORIGIN + '/en/')) return href.replace('/en/', '/ar/');
  // Our own pages, also when an original spells the address in full: the "Home" of the grammar
  // breadcrumb and the prices of the comparison pages do, and led out of the Arabic pages.
  if (href === ORIGIN) href = '/';
  else if (href?.startsWith(ORIGIN + '/')) href = href.slice(ORIGIN.length);
  if (!href?.startsWith('/') || href.startsWith('//') || href.startsWith('/ar/')) return href;
  const url = new URL(href, ORIGIN);
  if (routes.has(url.pathname)) return '/ar' + href;
  if (!/\.|^\/api\//.test(url.pathname.replace(/[ab][12]\.[12]/g,''))) url.searchParams.set('ui','ar');
  return url.pathname + url.search + url.hash;
}
