import { courseDestination } from '../../../src/lib/courseLibrary.js';

// Both the tram and the goal links always lead directly to the public guide.
// A verified learner gets an additional route into their course in place of the trial.
const root = document.querySelector('.directory .goal-picker');
if (root) {
  const panels = root.querySelectorAll('[data-guide]');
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
      const open = document.createElement('a');
      const ar = document.documentElement.lang === 'ar';
      const url = new URL(courseDestination(level, snapshot.courseSeat), location.origin);
      if (ar) url.searchParams.set('ui', 'ar');
      open.href = url.href;
      open.dataset.openCourse = '';
      open.textContent = (ar ? 'افتح دورة ' : 'Open ') + level.toUpperCase() + (ar ? ' ←' : ' →');
      panel.querySelector('[data-free-lesson]')?.remove();
      panel.append(open);
    }
  };
  personalize().catch(() => { /* Keep the ordinary public links if signed out or offline. */ });
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
}
