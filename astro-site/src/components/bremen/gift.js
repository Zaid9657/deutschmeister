// A public download, independent of consent, tracking, and account eligibility.
export const guides = {
  en: {
    pdf: '/bremen/guides/phrases-en.pdf',
    inline: 'Download 20 free German phrases (PDF)',
  },
  ar: {
    pdf: '/bremen/guides/phrases-ar.pdf',
    inline: 'نزّل 20 جملة ألمانية مجانًا (PDF)',
  },
};

export function initGift(root) {
  const copy = document.documentElement.lang === 'ar' ? guides.ar : guides.en;
  const inline = root.querySelector('[data-gift-inline]');
  inline.href = copy.pdf;
  inline.querySelector('span').textContent = copy.inline;
}
