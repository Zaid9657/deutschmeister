// Admin Marketing report: the group key for one profile's first-touch source.
// An on-site door (level-test, save-progress-first, grammar ...) is stored with
// acquisition_medium = 'onsite'; it is not an outside channel, so it is keyed
// 'onsite:<source>' and never merges with an outside source of the same name.
// NULL source stays 'untracked' (before capture existed, or direct).
// The SQL twin is migrations/PROPOSAL-2026-12-11-onsite-source-split.sql.
export function sourceKey(source, medium) {
  const src = source || 'untracked';
  return medium === 'onsite' ? `onsite:${src}` : src;
}
