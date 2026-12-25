// The exam letter a visitor writes before they have an account.
//
// /schreiben opens without an account (site check 2026-12-25, exam report,
// change 2): the text stays on this device until the AI has assessed it, the
// writer clears it, or it is DRAFT_DAYS old. Nothing here is sent anywhere.
//
// One record holds every kept text, so each read can drop the old ones. A text
// belongs to its task and to who wrote it: a guest's text moves to the account
// that opens the same task next in this browser (that is how it survives the
// sign-up), and from then on neither a guest nor another account sees it.
import { safeGetJSON, safeRemove, safeSetJSON } from '../utils/safeStorage.js';

export const DRAFTS_KEY = 'dm_letter_drafts';
export const DRAFT_DAYS = 30;
const MAX_AGE_MS = DRAFT_DAYS * 24 * 60 * 60 * 1000;

const idOf = (owner, examKey, taskKey) => [owner || 'guest', examKey, taskKey].join('|');

const isKept = (draft, now) => typeof draft?.text === 'string' && draft.text.trim() !== ''
  && Number(draft.at) > 0 && now - Number(draft.at) < MAX_AGE_MS;

function load(now) {
  const stored = safeGetJSON(DRAFTS_KEY, null);
  if (!stored || typeof stored !== 'object') return {};
  const all = Object.entries(stored);
  const kept = all.filter(([, draft]) => isKept(draft, now));
  const drafts = Object.fromEntries(kept);
  if (kept.length < all.length) store(drafts);
  return drafts;
}

const store = (drafts) => (Object.keys(drafts).length ? safeSetJSON(DRAFTS_KEY, drafts) : safeRemove(DRAFTS_KEY));

/** The kept text for this task, or null. Signed in, a newer guest text becomes this account's. */
export function openDraft({ owner = null, examKey, taskKey }, now = Date.now()) {
  const drafts = load(now);
  const mine = idOf(owner, examKey, taskKey);
  const guest = idOf(null, examKey, taskKey);
  if (owner && drafts[guest] && !(drafts[mine]?.at > drafts[guest].at)) {
    drafts[mine] = drafts[guest];
    delete drafts[guest];
    store(drafts);
  }
  return drafts[mine]?.text ?? null;
}

/** Keep the text as it is now; an empty one is removed. False when this browser stores nothing. */
export function saveDraft({ owner = null, examKey, taskKey }, text, now = Date.now()) {
  const drafts = load(now);
  const id = idOf(owner, examKey, taskKey);
  if (String(text).trim()) drafts[id] = { text, at: now };
  else delete drafts[id];
  return store(drafts);
}

export const removeDraft = (letter, now = Date.now()) => saveDraft(letter, '', now);

/** Does a guest's text wait for this task? For the sign-up page, which says so. */
export const guestDraftWaits = (task, now = Date.now()) => draftWaits(task, null, now);

/** Does a text wait for this task that `owner` would find in the editor: their own, or the one they wrote as a guest? */
export const draftWaits = (task, owner = null, now = Date.now()) => {
  if (!task) return false;
  const drafts = load(now);
  return [owner, null].some((who) => Boolean(drafts[idOf(who, task.examKey, task.taskKey)]));
};
