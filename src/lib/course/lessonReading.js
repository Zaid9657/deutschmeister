// Use only translations delivered to this learner in the current activity.
// No answer values, recordings, account information or network requests.
export function lessonReading(root) {
  if (!root.querySelectorAll) return () => {};
  const panels = new Set();
  const feedback = new Set();
  const tried = new WeakSet();
  const paired = new Map();
  // Only the label next to a supplied translation. Never edit an input,
  // its key, the checked state or a German prompt.
  function pairOptions(restore = false) {
    for (const [text, original] of paired) {
      if (restore || !root.contains(text) || !ar.test(text.parentElement.querySelector(':scope > span[lang=ar]')?.textContent || '')) {
        if (text.data === ' ') text.data = original;
        paired.delete(text);
      }
    }
    if (restore) return;
    for (const hint of root.querySelectorAll('label span.flex-1 > span[lang=ar]')) {
      const label = hint.parentElement;
      if (!ar.test(hint.textContent) || !label.closest('label').querySelector('input[type=radio]') ||
          label.closest('[lang=de]') || label.children.length !== 1) continue;
      const text = label.firstChild;
      if (text?.nodeType !== 3 || !/[A-Za-z]/.test(text.data)) continue;
      paired.set(text,text.data);
      text.data = ' ';
    }
  }
  const ar = /[\u0621-\u064a]/;
  // Fold secondary instructions only when the activity already has an Arabic cue.
  // Respect a manual re-open. Do not collapse rule, error or answer panels.
  const seenHelp = new WeakSet();
  function sync() {
    for (const help of root.querySelectorAll('details[data-ar-help]')) {
      if (seenHelp.has(help) || help.hasAttribute('data-local-feedback')) continue;
      const label = help.querySelector(':scope > summary')?.textContent?.trim();
      if (label !== 'تعليمات النشاط بالعربية') continue;
      const group = help.parentElement?.parentElement;
      const hasCue = Array.from(group?.querySelectorAll('p,h1,h2') || []).some(el =>
        !el.closest('details') && !el.hidden && ar.test(el.textContent) &&
        el.textContent.trim().length > 14 && !el.matches('[data-ana-hint]'));
      if (hasCue && help.open) {
        help.open = false;
        seenHelp.add(help);
      }
    }
    pairOptions();
    for (const control of panels) if (!root.contains(control)) panels.delete(control);
    for (const detail of feedback) if (!root.contains(detail)) feedback.delete(detail);
    // Each rule has its own disclosure. Ask only for the local Arabic explanation,
    // never trigger a task, recording, paid assistance, or a submit button.
    for (const rule of root.querySelectorAll('p[lang="en"].whitespace-pre-line')) {
      const box = rule.parentElement;
      const drawer = Array.from(box.children).find(el =>
        el.matches('div') && el.querySelector(':scope > button[data-rule-language]'));
      const toggle = drawer?.querySelector(':scope > button[data-rule-language]');
      let explanation = drawer?.querySelector('p[lang=ar]');
      if (toggle && !explanation && !tried.has(toggle) && !toggle.disabled &&
          !toggle.form && toggle.getAttribute('aria-expanded') !== 'true') {
        tried.add(toggle);
        toggle.click();
        panels.add(toggle);
        explanation = drawer.querySelector('p[lang=ar]');
      }
      const ready = !!explanation && !explanation.hidden && ar.test(explanation.textContent);
      rule.toggleAttribute('data-rule-source', ready);
      drawer?.toggleAttribute('data-rule-primary', ready);
    }
    // The retry message and its native disclosure live in the same feedback box.
    for (const detail of root.querySelectorAll('p + details[lang=ar]')) {
      const message = detail.previousElementSibling;
      const translated = detail.querySelector('p');
      if (!translated || !ar.test(translated.textContent) || !message.matches('p.mt-2')) continue;
      if (detail.hasAttribute('data-local-feedback')) continue;
      if (!detail.open) { detail.open = true; feedback.add(detail); }
      detail.setAttribute('data-local-feedback','');
      if (message.classList.contains('font-bold') && !message.querySelector('input,button,a') &&
          !ar.test(message.textContent) && /[A-Za-z]/.test(message.textContent)) {
        message.setAttribute('data-feedback-source','');
      }
    }
  }
  const observer = new MutationObserver(records => {
    // Ignore the audio clock and progress bar.
    if (records.some(r => r.type === 'childList' && !r.target.closest?.('.j-clock,.j-wave,.j-progress'))) sync();
    else if (records.some(r => r.target.parentElement?.closest('label span.flex-1'))) pairOptions();
  });
  observer.observe(root,{subtree:true,childList:true,characterData:true});
  sync();
  return () => {
    observer.disconnect();
    pairOptions(true);
    for (const detail of feedback) if (root.contains(detail)) detail.open = false;
    for (const control of panels) {
      if (root.contains(control) && control.parentElement.querySelector('p[lang=ar]')) control.click();
    }
    for (const name of ['data-local-feedback','data-rule-primary','data-rule-source','data-feedback-source','data-rule-language']) {
      for (const el of root.querySelectorAll('[' + name + ']')) el.removeAttribute(name);
    }
  };
}
