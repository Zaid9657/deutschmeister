import { useEffect, useRef, useState } from 'react';
import { openDraft, removeDraft, saveDraft } from '../lib/writingDraft.js';

/**
 * Keeps the text of an exam letter on this device (lib/writingDraft.js) and
 * puts it back into the editor.
 *
 * Without an account every task has its own text: changing the task puts one
 * away and brings back the other. Signed in, only a text that was started
 * before the account goes on being kept, until it is assessed or cleared; for
 * everybody else the editor works as it always did and nothing is stored.
 *
 * `text`/`setText` are the page's editor, `textRef` its latest text.
 */
export default function useLetterDraft({ userId = null, examKey, taskKey, setText, textRef }) {
  const [held, setHeld] = useState(false); // the editor holds a text that is kept on this device
  const [stored, setStored] = useState(true); // false: this browser stores nothing
  const now = useRef({ held: false, stored: true, userId });
  const hold = (next) => { now.current.held = next; setHeld(next); };

  useEffect(() => {
    if (!taskKey) return;
    const letter = { owner: userId, examKey, taskKey };
    // A change of account on the same mounted page must not carry the
    // previous writer's unsaved text into the next person's editor.
    const leftAccount = now.current.userId && now.current.userId !== userId;
    now.current.userId = userId;
    const putAway = leftAccount || ((!userId || now.current.held) && now.current.stored);
    // Typed and not kept anywhere: never replaced.
    if (!putAway && textRef.current.trim()) { hold(!userId); return; }
    const draft = openDraft(letter);
    if (draft || putAway) setText(draft || '');
    hold(!userId || Boolean(draft));
  }, [userId, examKey, taskKey, setText, textRef]);

  const write = (value) => {
    setText(value);
    if (!now.current.held) return;
    now.current.stored = saveDraft({ owner: userId, examKey, taskKey }, value);
    setStored(now.current.stored);
  };

  /** Off this device: after the assessment, or because the writer says so. */
  const forget = () => {
    if (!now.current.held) return;
    removeDraft({ owner: userId, examKey, taskKey });
    hold(!userId);
  };

  return { held, stored, write, forget };
}
