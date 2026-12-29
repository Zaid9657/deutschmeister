// The room only links to existing activities. No saved URL or plan can grant access,
// change a bookmark, complete an activity or award an assessment.
export const tabs = ['lessons', 'calendar', 'map', 'about'];
export const roomTab = value => tabs.includes(value) ? value : 'lessons';
export const pad = n => String(n).padStart(2, '0');
export const dateKey = d => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export function localDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const day = new Date(y, m - 1, d, 12);
  return dateKey(day) === value ? day : null;
}
// A month can display days on either side of the year boundary. Leave
// room for those adjacent dates even when the URL is edited by hand.
export const studyDay = key => !!localDay(key) && key >= '1001-01-01' && key <= '9998-12-31';
export function moveDay(value, days, months = 0) {
  const d = localDay(value);
  if (months) {
    const last = new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate();
    d.setMonth(d.getMonth() + months, Math.min(last, d.getDate()));
  }
  d.setDate(d.getDate() + days);
  return dateKey(d);
}
export function monthGrid(value) {
  const start = value.slice(0, 8) + '01';
  const skip = (localDay(start).getDay() + 6) % 7;
  const days = localDay(moveDay(moveDay(start, 0, 1), -1)).getDate();
  return Array.from({ length: Math.ceil((skip + days) / 7) * 7 }, (_, i) => moveDay(start, i - skip));
}
export function validPlans(plans, items) {
  const ids = new Set(items.map(item => item.id));
  return Object.fromEntries(Object.entries(plans || {}).filter(([date, id]) => studyDay(date) && ids.has(id)));
}

// Read the first actual day on or after today, including the profile exam.
// A day can carry both. The calendar continues to show both entries.
export function nextStudyDate(plans, exam, today) {
  return [...Object.keys(plans), exam].filter(key => studyDay(key) && key >= today).sort()[0] || null;
}

// A player gets a tab and optional date/step, never an arbitrary return URL.
export function roomHref(level, mode, tab = 'lessons', lang, params = new URLSearchParams()) {
  const query = new URLSearchParams();
  if (mode !== 'guided') query.set(mode === 'combined' ? 'focus' : 'level', level);
  query.set('tab', roomTab(tab));
  if (lang === 'ar') query.set('ui', 'ar');
  const day = params.get('day'), stop = params.get('stop');
  if (tab === 'calendar' && studyDay(day)) query.set('day', day);
  if (tab === 'map' && /^[a-z0-9.-]{1,48}$/i.test(stop || '')) query.set('stop', stop);
  return (mode === 'guided' ? '/course/' + level : '/course/edition') + '?' + query;
}

export function activityHref(href, tab, day, id) {
  if (tab !== 'calendar' && tab !== 'map') return href;
  const [path, hash] = href.split('#');
  const query = new URLSearchParams({ via: tab });
  if (tab === 'calendar' && studyDay(day)) query.set('day', day);
  if (tab === 'map') query.set('stop', id);
  return path + (path.includes('?') ? '&' : '?') + query + (hash ? '#' + hash : '');
}

// A1 uses the guided curriculum for ordinary learners. The combined edition
// has one unit per A1 chapter. For the other editions these are structural
// counts only, in chapter order, checked against the released unit inventory.
const unitCounts = {
  'a1.1': '111111111111', 'a1.2': '111111111111',
  'a2.1': '221212222222', 'a2.2': '232232232223',
  'b1.1': '233233232322', 'b1.2': '334323333433',
  'b2.1': '334343333343', 'b2.2': '334333343334',
};
export function editionItems(level, titles, saved, base) {
  const slug = level.replace('.', '');
  const items = titles.flatMap((title, index) => {
    const chapter = pad(index + 1);
    return Array.from({ length: Number(unitCounts[level][index]) }, (_, i) => {
      const unit = 'abcd'[i];
      const id = chapter + unit.toUpperCase();
      const path = '/learn/' + slug + '/' + chapter + '/' + unit;
      const done = saved['pilot-recap-' + slug + '-' + chapter + (i ? unit : '')] === '1';
      return { id, chapter, title, kind: 'unit', nr: id, done, href: base + '#' + path, resume: saved.recent === path };
    });
  });
  const next = items.find(item => item.resume && !item.done) || items.find(item => !item.done);
  return items.map(item => ({ ...item, state: item.done ? 'done' : item === next ? 'current' : 'open' }));
}

export function roomNavigation(search, setSearch) {
  const tab = roomTab(search.get('tab'));
  const change = (patch, replace = false) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(patch)) next.set(key, value);
    setSearch(next, { replace, preventScrollReset: true });
  };
  return { tab, day: search.get('day'), stop: search.get('stop'), change };
}
