// Use only translations delivered to this learner in the current activity.
// No answer values, recordings, account information or network requests.
export function lessonReading(root) {
  if (!root.querySelectorAll) return () => {};
  const panels = new Set();
  const feedback = new Set();
  const tried = new WeakSet();
  const ar = /[\u0621-\u064a]/;
  function sync() {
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
  sync();
  const observer = new MutationObserver(records => {
    // Ignore the audio clock and progress bar.
    if (records.some(r => r.type === 'childList' && !r.target.closest?.('.j-clock,.j-wave,.j-progress'))) sync();
  });
  observer.observe(root,{subtree:true,childList:true});
  return () => {
    observer.disconnect();
    for (const detail of feedback) if (root.contains(detail)) detail.open = false;
    for (const control of panels) {
      if (root.contains(control) && control.parentElement.querySelector('p[lang=ar]')) control.click();
    }
    for (const name of ['data-local-feedback','data-rule-primary','data-rule-source','data-feedback-source','data-rule-language']) {
      for (const el of root.querySelectorAll('[' + name + ']')) el.removeAttribute(name);
    }
  };
}
