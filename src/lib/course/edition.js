import { supabase } from '../../utils/supabase.js';

let observing = false;
const opened = new Set();
export function courseFolder(level) {
  if (!level) return '/lesson-files/';
  if (!/^(a2|b[12])\.[12]$/.test(level)) throw new Error('Invalid level');
  return '/lesson-files/' + level.replace('.', '') + '/';
}
function watchSignOut(folder) {
  opened.add(folder);
  if (observing) return;
  observing = true;
  supabase.auth.onAuthStateChange(event => {
    if (event === 'SIGNED_OUT') {
      for (const root of opened) fetch(root + 'session', { method: 'POST', credentials: 'same-origin', keepalive: true,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'close' }) }).catch(() => {});
      opened.clear();
    }
  });
}

export async function editionRequest(userId, op, changes, keepalive = false, level = '') {
  const folder = courseFolder(level);
  if (op === 'open') watchSignOut(folder);
  const { data } = await supabase.auth.getSession();
  const session = data?.session;
  if (!userId || session?.user?.id !== userId || !session.access_token) throw new Error('Sign in again');
  const res = await fetch(folder + 'session', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', keepalive,
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ op, changes }), signal: AbortSignal.timeout(16000)
  });
  if (!res.ok) throw Object.assign(new Error('Course unavailable'), { status: res.status });
  return res.json();
}

// A shared device must never reuse another account's draft. Ordinary course
// progress, personal notes and microphone recordings are not part of this store.
export function editionStore(initial, changed) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      if (String(value) === values.get(key)) return;
      values.set(key, String(value));
      changed(key, String(value));
    },
    removeItem(key) { if (values.delete(key)) changed(key, null); },
    get length() { return values.size; },
    key: i => [...values.keys()][i] ?? null
  };
}

export function bookmark(key, value) {
  if (key === 'recent' && /^\/learn\/[ab][12][12]\/(?:0[1-9]|1[0-2])\/[a-z0-9-]+$/.test(value)) return value;
  if (/^(dm-journey-v1-check-|dm-journey-draw-|pilot-recap-)[a-zA-Z0-9._:-]+$/.test(key))
    return value === null || /^(yes|[0-9]{1,6})$/.test(value) ? value : undefined;
  if (!/^dm_lesson_run:dm-journey-v1-[ab][12]\.[12]:[a-zA-Z0-9._:-]+$/.test(key)) return;
  if (value === null) return null;
  try {
    const run = JSON.parse(value);
    if (!/^[a-zA-Z0-9_-]{1,70}$/.test(run.stageKey)) return;
    const out = { stageKey: run.stageKey, flow: run.flow === 'guided' ? 'guided' : 'legacy' };
    for (const k of ['savedAt', 'stageIndex', 'itemIndex', 'attempt', 'v']) if (Number.isSafeInteger(run[k])) out[k] = run[k];
    if (out.v && out.savedAt) return JSON.stringify(out);
  } catch { /* An incomplete local run cannot replace a server bookmark. */ }
}
