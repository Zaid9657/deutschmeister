import { eur, regularPrice, isLaunchActive, coursePriceLine, courseOffer, LAUNCH_ENDS_AT } from '../data/pricing.js';

// Compact tiles carry the effective date in prose outside the amount.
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
  const publicRates = new WeakMap();
  const refresh = () => {
    document.querySelectorAll('[data-course-price-display]').forEach((node) => {
      const line = coursePriceLine(node.dataset.coursePriceDisplay, Date.now(), node.dataset.priceLanguage);
      // The Arabic review build also localizes the full discount and effective date.
      const full = node.dataset.priceLanguage === 'ar' && globalThis.dmArabic?.manual?.[line];
      const level = node.dataset.coursePriceDisplay;
      const lang = node.dataset.priceLanguage;
      const offer = globalThis.dmPartner?.quote(level);
      // The launch price and dates remain canonical. A private discount is
      // never written into the public structured-data offer below.
      const personal = offer?.source === 'partner'
        ? globalThis.dmPartner.priceLine(level, Date.now(), lang) : '';
      // Keep the server markup in place. Restore it after a private partner quote
      // disappears, but never restore an expired launch offer.
      if (node.dataset.pricingCard !== undefined) {
        if (!personal && !isLaunchActive()) {
          publicRates.delete(node);
          const amount = eur(regularPrice(level));
          if (node.textContent.trim() !== amount) renderCoursePrice(node, amount);
          return;
        }
        if (!personal) {
          if (publicRates.has(node)) {
            node.replaceChildren(...publicRates.get(node));
            publicRates.delete(node);
          }
          return;
        }
        if (!publicRates.has(node)) publicRates.set(node, [...node.childNodes]);
      }
      const stacked = node.dataset.priceLayout === 'stacked' && node.closest('.course-page');
      const compact = node.dataset.priceLayout === 'compact';
      const shown = personal && (stacked || compact) ? personal.split(' · ')[0] : personal;
      renderCoursePrice(node, shown || full || line);
      if (offer && compact) {
        const until = node.closest('[data-course-cost]').querySelector('[data-price-until]');
        until.textContent += globalThis.dmPartner.hint(level, Date.now(), lang);
      }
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
  window.addEventListener('dm-partner-change', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
}
