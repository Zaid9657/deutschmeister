// A public download, independent of consent, tracking, and account eligibility.
export const guides = {
  en: {
    pdf: '/bremen/guides/phrases-en.pdf',
    inline: 'Download 20 free German phrases (PDF)',
    kicker: 'A gift after your first conversation',
    title: '20 German phrases for everyday life',
    description: 'From checking in to ordering coffee. Two pages of German with English translations.',
    download: 'Get the free PDF',
    example: 'A coffee, please.',
    close: 'Close',
    back: 'Back to the conversation',
    status: 'Your PDF download was requested.',
    practice: 'Try another conversation',
    alt: 'Ana orders coffee at a café in Bremen.',
  },
  ar: {
    pdf: '/bremen/guides/phrases-ar.pdf',
    inline: 'نزّل 20 جملة ألمانية مجانًا (PDF)',
    kicker: 'هدية بعد أول محادثة',
    title: '20 جملة ألمانية للحياة اليومية',
    description: 'من الاستقبال للمقهى، جُمل ألمانية مع ترجمتها للعربية بصفحتين.',
    download: 'نزّل الملف مجانًا',
    example: 'قهوة، لو سمحت.',
    close: 'إغلاق',
    back: 'ارجع للمحادثة',
    status: 'طلبنا تنزيل الملف على جهازك.',
    practice: 'جرّب محادثة ثانية',
    alt: 'آنا تطلب القهوة في مقهى في بريمن.',
  },
};

// Existing Astro account state is enough to protect owners. Avoid querying
// account data for a free resource. Unknown state gets only the inline link.
function guest(root) {
  if (root.querySelector('[data-auth-only]')?.style.display !== 'none') return false;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      if (/^sb-.*-auth-token$/.test(window.localStorage.key(i) || '')) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function initGift(root, dialog, claimPrompt) {
  const copy = document.documentElement.lang === 'ar' ? guides.ar : guides.en;
  const inline = root.querySelector('[data-gift-inline]');
  inline.href = copy.pdf;
  inline.querySelector('span').textContent = copy.inline;
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const download = dialog.querySelector('[data-gift-download]');
  const practice = dialog.querySelector('[data-gift-practice]');
  const close = dialog.querySelector('[data-gift-close]');
  for (const label of dialog.querySelectorAll('[data-gift-label]')) {
    label.textContent = copy[label.dataset.giftLabel];
  }
  dialog.querySelector('img').alt = copy.alt;
  close.setAttribute('aria-label', copy.close);
  close.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-gift-return]').addEventListener('click', () => dialog.close());
  practice.addEventListener('click', () => dialog.close());
  download.href = copy.pdf;
  download.addEventListener('click', () => {
    dialog.querySelector('[data-gift-status]').textContent = copy.status;
    practice.hidden = false;
  });

  // Give learners time to read the third confirmation. Any new interaction,
  // including listening, restarting or taking the inline PDF, cancels the offer.
  let finished = false;
  return success => {
    if (finished || !guest(root)) return;
    finished = true;
    const listeners = new AbortController();
    const cancel = () => {
      clearTimeout(timer);
      listeners.abort();
    };
    const timer = setTimeout(() => {
      listeners.abort();
      if (document.hidden || document.activeElement !== success.querySelector('p') ||
          success.closest('[hidden]') || document.querySelector('dialog[open], #dm-cookie-banner') ||
          root.querySelector('[data-say][aria-pressed="true"]') || !guest(root)) return;
      const bounds = success.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight || !bounds.height) return;
      if (!claimPrompt('gift')) return;
      dialog.showModal();
      dialog.querySelector('#gift-title').focus({ preventScroll: true });
    }, 1050);
    for (const type of ['pointerdown', 'keydown', 'click', 'wheel', 'visibilitychange', 'pagehide', 'blur']) {
      window.addEventListener(type, cancel, { signal: listeners.signal, passive: true, capture: true });
    }
  };
}
