import { coursePriceLine, courseOffer, regularPrice, eur, LAUNCH_ENDS_AT } from '../data/pricing.js';

const launchDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', day: 'numeric', month: 'short', year: 'numeric',
}).format(Date.parse(LAUNCH_ENDS_AT));

// Keep the canonical text intact; only its visual grouping changes in a narrow card.
export function renderCoursePrice(node, line) {
  if (node.dataset.priceLayout === 'compact') {
    const until = node.closest('[data-course-cost]').querySelector('[data-price-until]');
    const amount = document.createElement('strong');
    amount.textContent = line.split(' · ')[0].replace(/\.00$/, '');
    node.replaceChildren(amount);
    until.textContent = '';
    // The full line and the compact display must use the same price instant.
    if (line.includes(' · ')) {
      const was = document.createElement('s');
      was.textContent = eur(regularPrice(node.dataset.coursePriceDisplay)).replace(/\.00$/, '');
      was.setAttribute('aria-label', 'Regular price ' + was.textContent);
      node.append(was);
      until.textContent = 'Until ' + launchDate + ' · ';
    }
    return;
  }
  if (node.dataset.priceLayout !== 'stacked') { node.textContent = line; return; }
  const clauses = line.split(' · ');
  node.replaceChildren(...clauses.map((clause, index) => {
    const part = document.createElement(index === 0 ? 'strong' : 'span');
    part.setAttribute(index === 0 ? 'data-price-amount' : 'data-price-terms', '');
    if (index > 0) part.append(' · ');
    // A date remains one readable unit without changing spaces in the price text.
    clause.split(/(\d+ \p{L}+ \d{4})/u).forEach((text, token) => {
      if (token % 2 === 0) part.append(text);
      else {
        const date = document.createElement('span');
        date.setAttribute('data-price-date', '');
        date.textContent = text;
        part.append(date);
      }
    });
    return part;
  }));
}

let initialized = false;
export function enhanceCoursePrices() {
  if (initialized) return;
  initialized = true;
  const refresh = () => {
    document.querySelectorAll('[data-course-price-display]').forEach((node) => {
      const line = coursePriceLine(node.dataset.coursePriceDisplay, Date.now(), node.dataset.priceLanguage);
      // The Arabic review build also localizes the full discount and effective date.
      const full = node.dataset.priceLanguage === 'ar' && globalThis.dmArabic?.manual?.[line];
      renderCoursePrice(node, full || line);
    });
    document.querySelectorAll('[data-course-schema]').forEach((node) => {
      const schema = JSON.parse(node.textContent);
      schema.offers = courseOffer(node.dataset.courseSchema, Date.now());
      node.textContent = JSON.stringify(schema);
    });
  };
  refresh();
  // A page left open across the deadline must change, too.
  const schedule = () => {
    const until = Date.parse(LAUNCH_ENDS_AT) + 1000 - Date.now();
    if (until > 0) setTimeout(() => { refresh(); schedule(); }, Math.min(until, 2147483647));
  };
  schedule();
  window.addEventListener('pageshow', refresh, { once: true });
  document.addEventListener('visibilitychange', refresh);
}
