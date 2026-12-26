import { t } from '../../lib/lesson/strings.js';

/**
 * A line of the string table with one blank, its content in an element of its own: „Tip: {hint}". On the Arabic page
 * the line comes from the table and the content (a hint, a meaning) is turned by the page's own replacer, which knows
 * it only as a whole text. Filled into one string, the content stayed English in an Arabic sentence (2026-12-26).
 */
export default function Filled({ line, blank, lang, children }) {
  const text = t(line, lang);
  const [before, after] = String(text).split(`{${blank}}`);
  return after === undefined ? text : <>{before}<span>{children}</span>{after}</>;
}
