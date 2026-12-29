// Both domains make their own session decision. Only the receiving site can
// choose to open its own dashboard. A guest remains on a public home page.
const origin = 'https://step1germany.com/';
const labels = {
  ar: 'دليلك لألمانيا', de: 'Deutschland-Guide', en: 'Germany guide',
  tr: 'Almanya rehberi', es: 'Guía de Alemania', ru: 'Гид по Германии',
};

export function guideNav(language) {
  const lang = Object.prototype.hasOwnProperty.call(labels, language) ? language : 'en';
  return { label: labels[lang], name: 'Step1Germany · ' + labels[lang],
    href: origin + lang + '/?utm_source=deutschmeister&utm_medium=header#my-journey' };
}

export function guideHref(lang, slug, surface, quiet) {
  if (!Object.prototype.hasOwnProperty.call(labels, lang) || !/^[a-z0-9-]+$/.test(slug)) return null;
  const url = new URL(lang + '/articles/' + slug + '/', origin);
  if (!quiet) {
    url.searchParams.set('utm_source', 'deutschmeister');
    url.searchParams.set('utm_medium', ['lesson','dashboard'].includes(surface) ? surface : 'dialogue');
  }
  return url.href;
}
