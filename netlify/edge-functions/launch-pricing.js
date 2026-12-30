// An old static deploy must also expire on a fresh GET without JavaScript.
// Only the two promotion elements are time-dependent. No cookies or buyer data.
import { eur, isLaunchActive, regularPrice, SELLABLE_LEVELS } from '../../src/data/pricing.js';

export const config = {
  path: ['/pricing', '/pricing/', '/pricing/index.html', '/ar/pricing', '/ar/pricing/', '/ar/pricing/index.html'],
  method: 'GET',
};

export function expireLaunch(html, now) {
  if (isLaunchActive(now)) return html;
  return html.replace(/<dm-deadline\b[^>]*>[\s\S]*?<\/dm-deadline>/g, '')
    .replace(/<dm-launch-price\b([^>]*)>[\s\S]*?<\/dm-launch-price>/g, (_, attrs) => {
      const level = attrs.match(/\bdata-level="([^"]+)"/)?.[1];
      if (!SELLABLE_LEVELS.includes(level)) throw new Error('Invalid public launch level');
      return '<strong data-price-amount dir="ltr">' + eur(regularPrice(level)) + '</strong>';
    });
}

export default async function handle(request, context) {
  const response = await context.next();
  if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-store');
  for (const key of ['etag', 'last-modified', 'content-length', 'content-encoding']) headers.delete(key);
  return new Response(expireLaunch(await response.text(), Date.now()), { headers });
}
