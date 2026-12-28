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

export function initConversation(root, offerGift) {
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
    const picked = [];
    let checking = false;

    function redraw() {
      message.textContent = '';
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
    }

    tiles.forEach(tile => tile.addEventListener('click', event => {
      if (checking) return;
      picked.push(tile);
      redraw();
      if (!event.detail) (tiles.find(t => !t.disabled) || check).focus({ preventScroll: true });
    }));
    slots.forEach((slot, i) => slot.addEventListener('click', event => {
      if (checking) return;
      const [removed] = picked.splice(i, 1);
      redraw();
      if (!event.detail) removed.focus({ preventScroll: true });
    }));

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
        return;
      } finally {
        checking = false;
        check.disabled = false;
      }
      if (verdict.result !== 'correct') {
        allRight = false;
        message.textContent = arabic
          ? 'ابدأ بكلمة Ich ثم اختر الفعل. اضغط على أي كلمة في إجابتك لإزالتها.'
          : 'Start with Ich, then the verb. Tap a word in your answer to remove it.';
        help.hidden = false;
        slots[0].focus({ preventScroll: true });
        return;
      }
      stop();
      puzzle.hidden = true;
      success.hidden = false;
      success.querySelector('p').focus({ preventScroll: true });
      if (index + 1 === steps.length) {
        track('demo_completed', { surface: 'first_stop', result: allRight ? 'correct' : 'wrong' });
        offerGift?.(success);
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
      help.open = false;
      help.hidden = true;
      puzzle.hidden = false;
      success.hidden = true;
      redraw();
    };
  });
  root.dataset.ready = '';
}
