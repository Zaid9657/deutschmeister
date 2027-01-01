import { track } from '../../lib/track.js';

// The recording loads only on a user gesture. A second press stops it and
// advancing never leaves another speaker playing over the next question.
function installAudio(root) {
  const status = root.querySelector('[data-audio-status]');
  let current;
  function stop() {
    if (current) {
      current.button.setAttribute('aria-pressed', 'false');
      current.audio.pause();
      current = null;
    }
    status.hidden = true;
  }
  for (const button of root.querySelectorAll('[data-say]')) {
    button.disabled = false;
    button.addEventListener('click', async () => {
      const wasPlaying = current?.button === button;
      stop();
      if (wasPlaying) return;
      const audio = new Audio(button.dataset.say);
      current = { audio, button };
      const failed = () => {
        if (current?.audio !== audio) return;
        stop();
        status.textContent = document.documentElement.lang === 'ar'
          ? 'تعذّر تشغيل الصوت. اضغط للاستماع مرة أخرى.'
          : 'Audio could not play. Tap the speaker to try again.';
        status.hidden = false;
      };
      audio.onended = () => { if (current?.audio === audio) stop(); };
      audio.onerror = failed;
      try {
        await audio.play();
        if (current?.audio === audio) button.setAttribute('aria-pressed', 'true');
      } catch {
        failed();
      }
    });
  }
  window.addEventListener('pagehide', stop);
  return stop;
}

// A fixed consent bar can cover perfectly "in viewport" content. Reveal just
// the missing part, leaving the choice open and the editable words in reach.
function reveal(element, first = element) {
  const bar = document.getElementById('dm-cookie-banner');
  const viewport = window.visualViewport;
  const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
  const limit = bar ? Math.min(bottom, bar.getBoundingClientRect().top) : bottom;
  const overflow = element.getBoundingClientRect().bottom + 12 - limit;
  const header = document.querySelector?.('.c4-site-nav')?.getBoundingClientRect();
  const top = Math.max(viewport?.offsetTop || 0, header?.bottom || 0);
  const clipped = first.getBoundingClientRect().top - top;
  if (overflow > 0) window.scrollBy({ top: Math.ceil(overflow), behavior: 'instant' });
  else if (clipped < 0) window.scrollBy({ top: Math.floor(clipped - 8), behavior: 'instant' });
}

export function initConversation(root) {
  const arabic = document.documentElement.lang === 'ar';
  const questions = root.querySelectorAll('[data-question]');
  const steps = [...root.querySelectorAll('[data-turn]')];
  const stop = installAudio(root);
  let allRight = true;
  let started = false;

  function show(index) {
    stop();
    steps.forEach((step, i) => {
      step.hidden = i !== index;
      questions[i].hidden = i !== index;
    });
    steps[index].querySelector('h2').focus({ preventScroll: true });
    reveal(steps[index].querySelector('[data-check]'), steps[index].querySelector('h2'));
  }

  const reset = steps.map((step, index) => {
    const puzzle = step.querySelector('[data-puzzle]');
    const success = step.querySelector('[data-success]');
    const tiles = [...step.querySelectorAll('[data-word]')];
    const slots = step.querySelectorAll('[data-answer]');
    const check = step.querySelector('[data-check]');
    const message = step.querySelector('[data-feedback]');
    const help = step.querySelector('[data-help]');
    const answer = step.querySelector('[data-model]').textContent.trim();
    const words = answer.replace(/\.$/, '').split(' ');
    const picked = [];
    let checking = false;
    let coaching = false;
    let target;

    // Tiles can only be appended. Removing the first mismatch preserves every
    // word that can stay in the answer, including a prefix after the mismatch.
    // Offer one edit at a time, never moving words or submitting for the learner.
    function coach() {
      if (target) {
        target.removeAttribute('data-coach');
        target.removeAttribute('aria-describedby');
      }
      target = null;
      if (!coaching) {
        message.textContent = '';
        return;
      }
      const current = picked.map(tile => tile.textContent);
      const index = current.findIndex((word, i) => word !== words[i]);
      const quote = word => arabic ? `«\u2066${word}\u2069»` : `“${word}”`;
      let action;
      if (index >= 0) {
        target = slots[index];
        action = 'remove';
        const remove = quote(current[index] + ' ×');
        const kept = current.filter((_, i) => i !== index);
        const moveLast = kept.length === words.length - 1 && kept.every((word, i) => word === words[i]);
        if (moveLast) {
          message.textContent = arabic
            ? `اضغط ${remove} في السطر السفلي. أبقِ ${quote(kept.join(' '))} ثم أعد الكلمة في النهاية.`
            : `Tap ${remove} in the lower row. Keep ${quote(kept.join(' '))}, then add the word at the end.`;
        } else {
          message.textContent = arabic
            ? `اضغط ${remove} في السطر السفلي لإزالتها. مكانها هنا كلمة ${quote(words[index])}.`
            : `Tap ${remove} in the lower row to remove it. ${quote(words[index])} belongs here.`;
        }
      } else if (current.length < words.length) {
        const next = words[current.length];
        target = tiles.find(tile => tile.textContent === next);
        action = 'add';
        message.textContent = arabic
          ? `اختر ${quote(next)} من السطر العلوي لإضافتها إلى إجابتك.`
          : `Choose ${quote(next)} from the top row to add it to your answer.`;
      } else {
        target = check;
        action = 'check';
        message.textContent = arabic ? 'اضغط «تحقّق» لمراجعة إجابتك.' : 'Press Check to review your answer.';
      }
      target.setAttribute('data-coach', action);
      target.setAttribute('aria-describedby', message.id);
    }

    function redraw() {
      tiles.forEach(tile => { tile.disabled = picked.includes(tile); });
      slots.forEach((slot, i) => {
        const word = picked[i]?.textContent;
        slot.textContent = word || '';
        slot.disabled = !word;
        if (word) {
          slot.removeAttribute('aria-hidden');
          slot.setAttribute('aria-label', (arabic ? 'أزل ' : 'Remove ') + word);
        } else {
          slot.setAttribute('aria-hidden', 'true');
          slot.removeAttribute('aria-label');
        }
      });
      check.disabled = picked.length !== slots.length;
      coach();
    }

    tiles.forEach(tile => tile.addEventListener('click', event => {
      if (checking) return;
      picked.push(tile);
      redraw();
      if (target) reveal(message, target);
      else if (!check.disabled) reveal(check);
      if (!event.detail) (target || tiles.find(t => !t.disabled) || check).focus({ preventScroll: true });
    }));
    slots.forEach((slot, i) => slot.addEventListener('click', event => {
      if (checking) return;
      const [removed] = picked.splice(i, 1);
      redraw();
      if (target) reveal(message, target);
      if (!event.detail) (target || removed).focus({ preventScroll: true });
    }));

    help.addEventListener('toggle', () => {
      if (help.open) reveal(help, slots[0]);
    });

    check.addEventListener('click', async () => {
      if (checking || check.disabled) return;
      if (!started) {
        track('demo_started', { surface: 'first_stop' });
        started = true;
      }
      checking = true;
      check.disabled = true;
      let verdict;
      try {
        const { checkAnswer, checkOptionsFor } = await import('../../../../src/lib/lesson/check.js');
        const typed = picked.map(tile => tile.textContent).join(' ') + '.';
        verdict = checkAnswer(typed, [answer], checkOptionsFor({ type: 'word_order', answer }));
      } catch {
        message.textContent = arabic
          ? 'تعذّر تحميل أداة التصحيح. اضغط على «تحقّق» للمحاولة مجددًا.'
          : 'The checker could not load. Press Check to try again.';
        help.hidden = false;
        reveal(help, slots[0]);
        return;
      } finally {
        checking = false;
        check.disabled = false;
      }
      if (verdict.result !== 'correct') {
        allRight = false;
        coaching = true;
        coach();
        help.hidden = false;
        target.focus({ preventScroll: true });
        reveal(help, slots[0]);
        return;
      }
      stop();
      coaching = false;
      coach();
      puzzle.hidden = true;
      success.hidden = false;
      success.querySelector('p').focus({ preventScroll: true });
      reveal(success);
      if (index + 1 === steps.length) {
        track('demo_completed', { surface: 'first_stop', result: allRight ? 'correct' : 'wrong' });
      }
    });

    step.querySelector('[data-next]')?.addEventListener('click', () => show(index + 1));
    step.querySelector('[data-restart]').addEventListener('click', () => {
      reset.forEach(clear => clear());
      show(0);
    });

    step.hidden = index !== 0;
    help.hidden = true;
    return () => {
      picked.length = 0;
      coaching = false;
      help.open = false;
      help.hidden = true;
      puzzle.hidden = false;
      success.hidden = true;
      redraw();
    };
  });
  root.dataset.ready = '';
}
