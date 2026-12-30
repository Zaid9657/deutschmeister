// Both apps call the same narrow adapter. The ordinary trackers check consent
// again, filter properties and never receive learner text, media or answers.
const skills = new Set(['reading', 'grammar', 'listening', 'market']);
const actions = new Set(['start', 'transfer', 'complete']);
const mounted = new WeakSet();

export function installResourceSignals(target, send) {
  if (mounted.has(target)) return;
  mounted.add(target);
  const emit = (event, settings) => {
    try {
      if (target.localStorage.getItem('dm_cookie_consent') === 'accepted') send(event, settings);
    } catch { /* Storage or optional analytics may be unavailable. */ }
  };
  target.addEventListener('dm:resource', ({ detail }) => {
    if (!skills.has(detail?.skill) || !actions.has(detail.action)) return;
    const props = { surface: detail.skill };
    if (typeof detail.level === 'string' && /^[ab][12]\.[12]$/i.test(detail.level)) {
      props.level = detail.level.toLowerCase();
    }
    if (detail.skill === 'listening' && ['practice', 'test'].includes(detail.mode)) props.feature = detail.mode;
    if (detail.action === 'transfer') {
      if (typeof detail.correct === 'boolean') props.result = detail.correct ? 'correct' : 'wrong';
      if (typeof detail.helped === 'boolean') props.variant = detail.helped ? 'assisted' : 'independent';
    }
    emit('resource_' + detail.action, props);
  });
  target.addEventListener('click', event => {
    const link = event.target?.closest?.('a[data-resource-course], [data-free-part] a[data-track-surface="grammar"]');
    const surface = link?.dataset.resourceCourse || link?.dataset.trackSurface;
    if (!skills.has(surface)) return;
    const path = link.pathname.replace(/^\/ar\//, '/');
    if (!/^\/courses?\//.test(path)) return;
    emit('resource_course_click', { surface, choice: path.startsWith('/courses/') ? 'outline' : 'entry' });
  }, true);
}
