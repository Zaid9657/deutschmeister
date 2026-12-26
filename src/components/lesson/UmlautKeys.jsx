import { t, useLessonLang } from '../../lib/lesson/strings.js';

const KEYS = ['ä', 'ö', 'ü', 'ß'];

/**
 * Four keys under a German text field, for a keyboard without them (2026-12-26). A key writes at the cursor of the
 * field `forId` and gives the focus back to it; the answer itself is judged exactly as if it had been typed.
 * `hint`: the line that "ue" counts too, only where the lesson's own checker reads the answer (check.js does that).
 */
export default function UmlautKeys({ forId, value = '', onChange, disabled = false, hint = true }) {
  const [lang] = useLessonLang();
  if (disabled) return null;
  const type = (key) => {
    const field = document.getElementById(forId);
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? start;
    onChange(value.slice(0, start) + key + value.slice(end));
    // After React has written the new value: the cursor stands behind the new letter, not at the end.
    requestAnimationFrame(() => { field?.focus(); field?.setSelectionRange?.(start + 1, start + 1); });
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1" data-umlaut-keys={forId}>
      <div role="group" aria-label={t('keys.label', lang)} dir="ltr" className="flex gap-1.5">
        {KEYS.map((key) => (
          <button key={key} type="button" lang="de" translate="no" onClick={() => type(key)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-clay border border-rule bg-white text-[1.0625rem] font-bold text-ink hover:border-siegel hover:text-siegel-deep">{key}</button>
        ))}
      </div>
      {hint && <p className="text-[0.8125rem] leading-snug text-graphite">{t('keys.hint', lang)}</p>}
    </div>
  );
}
