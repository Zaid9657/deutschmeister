// SPA keeps its existing URLs and routing. Opt in via the language link.
(() => {
  let active = new URLSearchParams(location.search).get('ui');
  try { active ||= localStorage.getItem('dm_ui'); } catch { /* storage unavailable */ }
  window.dmReviewLanguage = active === 'ar' ? 'ar' : 'original';
  window.dmSelectLanguage = lang => {
    const url = new URL(location.href);
    url.searchParams.set('ui',lang === 'ar' ? 'ar' : 'original');
    url.searchParams.set('lang',lang === 'de' ? 'de' : 'en');
    try {
      localStorage.setItem('dm_ui',lang === 'ar' ? 'ar' : 'original');
      localStorage.setItem('dm_lang',lang === 'de' ? 'de' : 'en');
      localStorage.setItem('dm_lesson_lang',lang === 'de' ? 'de' : 'en');
    } catch { /* blocked storage */ }
    location.assign(url);
  };
  if (active !== 'ar') return;
  try {
    localStorage.setItem('dm_ui','ar');
  } catch { /* use the URL */ }
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/arabic.css';
  document.head.append(css);
  for (const name of ['arabic-data','arabic']) {
    const script = document.createElement('script');
    script.async = false;
    script.src = '/' + name + '.js';
    document.head.append(script);
  }
})();
