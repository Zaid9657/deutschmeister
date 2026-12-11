// The tab-title rule of useScreenTitle, pure so a test can drive it with a fake document.
export const screenTitleOf = (title) => `${title} | DeutschMeister`;

/**
 * Hands the tab title back to what it was before a screen set its own: only when the
 * title is still exactly the one this screen set. If anything else has written it since
 * (the shell's neutral reset after a route change, another page's <SEO>), that newer
 * title stays: restoring `before` would put a stale one back (CMP-006).
 * Returns true when it restored.
 */
export function restoreScreenTitle(doc, setTitle, before) {
  if (doc.title !== setTitle) return false;
  doc.title = before;
  return true;
}
