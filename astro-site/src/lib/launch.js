import { LAUNCH_ENDS_AT, SELLABLE_LEVELS, eur, launchPrice, regularPrice } from '../data/pricing.js';

const end = Date.parse(LAUNCH_ENDS_AT);
const midnight = end + 1000;
const zone = 'Europe/Berlin';

export function launchDates(ar = false) {
  const locale = ar ? 'ar-u-ca-gregory-nu-latn' : 'en-GB';
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: zone });
  const hour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone });
  return {
    until: date.format(end) + (ar ? '، ' : ', ') + hour.format(end) + (ar ? ' بتوقيت برلين' : ' CET'),
    from: date.format(midnight),
  };
}

export function remaining(now) {
  const seconds = Math.max(0, Math.ceil((midnight - now) / 1000));
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
  return { seconds, days: Math.floor(seconds / 86400), clock };
}

function range(price) {
  const amounts = SELLABLE_LEVELS.map(price);
  const short = n => eur(n).replace(/\.00$/, '');
  return short(Math.min(...amounts)) + '–' + short(Math.max(...amounts));
}

export const launchRange = range(launchPrice);
export const regularRange = range(regularPrice);
export const saving = level => Math.round(100 * (regularPrice(level) - launchPrice(level)) / regularPrice(level));
