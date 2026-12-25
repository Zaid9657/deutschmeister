import { courseDestination } from '../../../src/lib/courseLibrary.js';

// The unenhanced catalogue is a linked index followed by eight full outlines.
// Enhance in place so copied URLs, keyboard activation and Back retain the level.
const root = document.querySelector('.dm-library.catalogue');
if (root) {
  const links = [...root.querySelectorAll('.choice')];
  const panels = [...root.querySelectorAll('[data-guide]')];
  const show = hash => {
    const active = links.find(a => a.hash === hash) || links[0];
    for (const a of links) a.setAttribute('aria-current', String(a === active));
    for (const panel of panels) panel.hidden = '#' + panel.id !== active.hash;
  };
  root.setAttribute('data-enhanced', '');
  show(location.hash);
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      show(link.hash);
    });
  }
  window.addEventListener('popstate', () => show(location.hash));
  window.addEventListener('hashchange', () => show(location.hash));

  // Account state is used for navigation only. No lesson or purchase is granted here.
  const personalize = async () => {
    if (!Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .some(key => /^sb-.*-auth-token$/.test(key))) return;
    const { loadEntitlementSnapshot, levelOpen } = await import('./levelAccess.js');
    const snapshot = await loadEntitlementSnapshot();
    if (!snapshot?.verified) return;
    for (const panel of panels) {
      const level = panel.dataset.guide;
      const access = levelOpen(snapshot, level);
      if (!access.owned && access.reason !== 'pro') continue;
      const details = panel.querySelector('[data-details]');
      const open = document.createElement('a');
      open.href = courseDestination(level, snapshot.courseSeat);
      open.className = 'button';
      open.textContent = 'Open ' + level.toUpperCase() + ' →';
      details.classList.remove('button');
      details.textContent = 'Course details';
      panel.querySelector('[data-course-door]')?.remove();
      panel.querySelector('[data-free-lesson]')?.remove();
      panel.querySelector('[data-course-cost]')?.remove();
      details.after(open);
    }
  };
  personalize().catch(() => { /* Keep the ordinary public links if signed out or offline. */ });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
}
