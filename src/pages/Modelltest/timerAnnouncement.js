// What a screen reader should hear from the section clock (NAV-006). The visible clock ticks every
// second and stays silent; only these marks are spoken. `prev`/`now` are seconds left (prev may be
// null on the first tick). A mark is announced when the clock crosses it, so a throttled background
// tab that skips a second does not lose it; marks at or above the section length are skipped.
export function timerAnnouncement(prev, now, total) {
  if (now == null) return null;
  if (now === 0) return prev === 0 ? null : 'up';
  if (prev == null) return null;
  for (const [mark, kind] of [[60, 'one'], [300, 'five']]) {
    if (mark < total && prev > mark && now <= mark) return kind;
  }
  return null;
}
