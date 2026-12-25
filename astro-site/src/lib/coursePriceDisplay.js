import { coursePriceLine, courseOffer, LAUNCH_ENDS_AT } from '../data/pricing.js';

// The later price is said in words, never crossed out: it has not been charged yet, and a
// struck-through amount reads as a price the course used to have.
const launchSentence = (line) => {
  const [first = '', ...rest] = line.split(' · ').slice(1);
  if (!first) return '';
  const terms = [first[0].toUpperCase() + first.slice(1), ...rest].join(/[\u0600-\u06ff]/.test(first) ? '، ' : ', ').replace(/\s*\([^()]*\)$/, '');
  return terms + '. ';
};

// Keep the canonical text intact; only its visual grouping changes in a narrow card.
export function renderCoursePrice(node, line) {
  if (node.dataset.priceLayout === 'compact') {
    const until = node.closest('[data-course-cost]').querySelector('[data-price-until]');
    const amount = document.createElement('strong');
    amount.textContent = line.split(' · ')[0].replace(/\.00$/, '');
    node.replaceChildren(amount);
    // The amount and its terms come from one line, so they always describe the same instant.
    until.textContent = launchSentence(line);
    return;
  }
  // The row of a list: only the amount charged now. The full terms stand beside the buy button.
  if (node.dataset.priceLayout === 'amount') {
    node.textContent = line.match(/€[\d.,]*\d|[\d.,]*\d\s€/)[0].replace(/[.,]00(?!\d)/, '');
    return;
  }
  if (node.dataset.priceLayout !== 'stacked') { node.textContent = line; return; }
  const clauses = line.split(' · ');
  // The canonical separator stays in the text and is hidden in the styles: each clause is a line of
  // its own, and no line opens with a dot.
  const separator = () => {
    const dot = document.createElement('span');
    dot.setAttribute('data-price-separator', '');
    dot.append(' · ');
    return dot;
  };
  node.replaceChildren(...clauses.flatMap((clause, index) => {
    const part = document.createElement(index === 0 ? 'strong' : 'span');
    part.setAttribute(index === 0 ? 'data-price-amount' : 'data-price-terms', '');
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
    return index === 0 ? [part] : [separator(), part];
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
