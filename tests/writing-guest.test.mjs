// Exam writing without an account (site check 2026-12-25, exam report, changes 2, 3 and 5):
// /schreiben opens for everybody, a guest's text stays on the device and nothing is sent before
// there is an account; after the sign-up the text is back at its task. Signed in, the page works
// as before. The page, the panel, the draft and the addresses run for real here; only React's
// hooks, the browser and the network are stand-ins.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, pageHooks, words } from './helpers/screenText.mjs';
import { freshBrowser, signupPage } from './helpers/signupPage.mjs';
import * as buyIntent from '../src/lib/buyIntent.js';
import * as drafts from '../src/lib/writingDraft.js';
import * as taskReturn from '../src/lib/taskReturn.js';
import * as copy from '../src/lib/writingCopy.js';
import * as practice from '../src/lib/writingPractice.js';
import * as offers from '../src/lib/examFeedbackOffer.js';
import * as tracks from '../src/data/examTracks.js';
import * as bank from '../src/data/writingTasks.js';
import * as pricing from '../src/data/pricing.js';
import { ALLOWED_PROPS, EVENTS, sanitizeProps } from '../src/data/events.js';
import { TRIAL_DAYS, TRIAL_WRITING_EVALUATIONS } from '../src/data/marketing.js';
import { sayIn } from '../src/lib/uiLanguage.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const LETTER = 'Sehr geehrte Damen und Herren, ich habe am Montag eine Lampe bestellt und sie ist leider kaputt.';
const OTHER = 'Liebe Anna, vielen Dank für deine Einladung, aber ich kann am Samstag leider nicht zu dir kommen.';
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => freshBrowser());

const icon = new Proxy({}, { has: () => true, ownKeys: () => ['PenTool', 'Loader2', 'CheckCircle', 'XCircle', 'Sparkles', 'AlertTriangle'], getOwnPropertyDescriptor: (_t, key) => ({ value: key, enumerable: true, configurable: true }), get: (_t, key) => key });
const quietQuery = () => {
  const q = { select: () => q, eq: () => q, order: () => q, limit: () => q, maybeSingle: () => q, then: () => {} };
  return q;
};

/** The writing page as one visitor has it open: type, press, reload (a new call of writingPage). */
async function writingPage({ user = null, slug = 'telc-b1', search = '', lang = 'de', answer = null, auth = null, clipboard = true, profile = null } = {}) {
  const hooks = pageHooks();
  const requests = [];
  const events = [];
  const copied = [];
  const editor = { focused: 0, selected: 0, shown: 0, scrollIntoView() { this.shown += 1; }, focus() { this.focused += 1; }, select() { this.selected += 1; } };
  const track = (name) => (...args) => events.push([name, ...args]);
  const page = { user, search, slug };
  const { default: useLetterDraft } = await loadJsxModule('src/hooks/useLetterDraft.js', { react: hooks.react, '../lib/writingDraft.js': drafts });
  const { default: Page } = await loadJsxModule('src/pages/SchreibenPage.jsx', {
    react: hooks.react,
    'react-router-dom': { useParams: () => ({ examSlug: page.slug }), useSearchParams: () => [new URLSearchParams(page.search)] },
    'lucide-react': icon,
    '../contexts/AuthContext': { useAuth: () => ({ user: page.user }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ profile, purchases: [], hasProduct: () => false, hasActiveSubscription: () => false, loading: false }) },
    '../utils/supabase': { supabase: { from: quietQuery }, getAuthHeaders: auth ?? (async () => ({ Authorization: 'Bearer test' })) },
    '../data/examTracks': tracks, '../data/writingTasks': bank, '../data/pricing.js': pricing,
    '../components/CompletionMoment': { default: 'CompletionMoment' }, '../components/SEO': { default: 'SEO' },
    '../components/ui/Button.jsx': { default: 'Button' }, '../components/ui/Card.jsx': { default: 'Card' }, '../components/ui/Chip.jsx': { default: 'Chip' },
    '../components/ui/SectionHeading.jsx': { default: 'SectionHeading' }, '../components/ui/Reveal.jsx': { default: 'Reveal' }, '../components/ui/Stat.jsx': { default: 'Stat' },
    '../lib/examFeedbackOffer.js': offers, '../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { courses: { telc_b1_komplett: { variantId: '' } } } },
    '../lib/funnelTracking.js': { trackPaywallShown: track('paywall'), trackLetterStarted: track('started'), trackLetterAskShown: track('asked') },
    '../lib/writingPractice.js': practice, '../lib/writingCopy.js': copy, '../hooks/useLetterDraft.js': { default: useLetterDraft },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    '../components/WritingAccountAsk.jsx': { default: 'WritingAccountAsk' },
  }, {
    fetch: async (url, options) => { requests.push([url, JSON.parse(options.body), options.headers]); if (typeof answer === 'function') return answer(); return { ok: answer?.status ? answer.status < 400 : true, json: async () => answer?.body ?? answer }; },
    navigator: { clipboard: { writeText: async (text) => { if (!clipboard) throw new Error('blocked'); copied.push(text); } } },
    URLSearchParams,
  });
  let tree;
  // Twice: the first pass runs the effects, the second shows what they set.
  const draw = () => { tree = hooks.render(Page); const field = one('textarea'); if (field) field.props.ref.current = editor; };
  const show = () => { draw(); draw(); return tree; };
  const all = () => elements(tree);
  const one = (type) => all().find((e) => e.type === type);
  const button = (label) => all().find((e) => ['Button', 'button'].includes(e.type) && words(e).includes(label));
  show();
  return {
    page, requests, events, copied, editor, show, one, button, all,
    text: () => one('textarea')?.props.value,
    screen: () => words(tree),
    type(text) { one('textarea').props.onChange({ target: { value: text } }); show(); },
    async press(label) { const b = button(label); assert.ok(b, `no button "${label}"`); assert.ok(!b.props.disabled, `"${label}" is off`); await b.props.onClick(); show(); },
    choose(title) { all().find((e) => e.props.role === 'radio' && words(e).includes(title)).props.onClick(); show(); show(); },
    pickExam(key) { one('select').props.onChange({ target: { value: key } }); show(); show(); },
    ask: () => one('WritingAccountAsk'),
  };
}

const TASKS = bank.writingTasksForExam('telc_b1');

// ── 1. a guest writes ───────────────────────────────────────────────────────

test('a guest reads the task and writes; "Bewerten lassen" sends nothing and shows the panel', async () => {
  const p = await writingPage();
  assert.ok(p.screen().includes(TASKS[0].task.slice(0, 40)), 'the task is on the page');
  assert.ok(p.screen().includes('Schreiben Sie ohne Konto. Ihr Text bleibt auf diesem Gerät.'));
  p.type(LETTER);
  assert.equal(p.ask(), undefined, 'the panel answers the button, it does not come by itself');
  await p.press('Bewerten lassen');
  assert.deepEqual(p.requests, [], 'a guest reached the assessment');
  const ask = p.ask();
  assert.equal(ask.props.words, LETTER.split(/\s+/).length);
  assert.deepEqual({ ...ask.props.from }, { pathname: '/schreiben/telc-b1', search: `?task=${TASKS[0].taskKey}` });
  // "Ohne Bewertung weiterschreiben" and Escape: back in the text, which is untouched.
  ask.props.onClose(); p.show();
  assert.equal(p.ask(), undefined);
  assert.equal(p.editor.focused, 1);
  assert.equal(p.text(), LETTER);
  // A text that is too short again takes the panel away with the button.
  await p.press('Bewerten lassen');
  p.type('Sehr geehrte');
  assert.equal(p.ask(), undefined);
  assert.equal(p.button('Bewerten lassen').props.disabled, true);
});

test('the only request the page can send stands behind the check for an account', () => {
  const page = read('src/pages/SchreibenPage.jsx');
  assert.equal((page.match(/evaluate-writing'/g) || []).length, 1);
  assert.match(page, /const submit = async \(\) => \{\s*if \(!activeTask \|\| submitting\) return;[\s\S]*?if \(!user\) \{[\s\S]*?return;\s*\}[\s\S]*?fetch\('\/\.netlify\/functions\/evaluate-writing'/);
  // The server's own check is what protects the assessment: identity from the verified session.
  assert.match(read('netlify/functions/evaluate-writing.mjs'), /_shared\/auth\.mjs/);
});

test('the text survives a reload, a second task and the picker; each task keeps its own', async () => {
  const p = await writingPage();
  p.type(LETTER);
  const again = await writingPage();
  assert.equal(again.text(), LETTER);
  again.choose(TASKS[1].title);
  assert.equal(again.text(), '', 'the second task starts empty');
  again.type(OTHER);
  again.choose(TASKS[0].title);
  assert.equal(again.text(), LETTER);
  again.pickExam('goethe_a2');
  assert.equal(again.text(), '');
  assert.equal((await writingPage({ search: `?task=${TASKS[1].taskKey}` })).text(), OTHER);
});

test('the text goes when the writer deletes it, with one way back, and after 30 days', async () => {
  const p = await writingPage();
  p.type(LETTER);
  await p.press('Text löschen');
  assert.equal(p.text(), '');
  assert.equal(localStorage.getItem(drafts.DRAFTS_KEY), null, 'nothing stays on the device');
  assert.equal((await writingPage()).text(), '');
  await p.press('Rückgängig machen');
  assert.equal(p.text(), LETTER);
  assert.equal((await writingPage()).text(), LETTER);

  const task = { examKey: 'telc_b1', taskKey: TASKS[0].taskKey };
  const now = Date.now();
  drafts.saveDraft(task, LETTER, now);
  drafts.saveDraft({ ...task, taskKey: TASKS[1].taskKey }, OTHER, now + DAY);
  assert.equal(drafts.openDraft(task, now + drafts.DRAFT_DAYS * DAY - 1), LETTER);
  assert.equal(drafts.openDraft(task, now + drafts.DRAFT_DAYS * DAY + 1), null);
  assert.ok(!localStorage.getItem(drafts.DRAFTS_KEY).includes('Lampe'), 'an old text is removed, not only hidden');
  assert.ok(localStorage.getItem(drafts.DRAFTS_KEY).includes('Anna'));
});

test('a browser that stores nothing says so, and the text stays in the editor', async () => {
  const p = await writingPage();
  window.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  p.type(LETTER);
  assert.ok(p.screen().includes('Dieser Browser speichert Ihren Text nicht.'));
  assert.ok(!p.screen().includes('Ihr Text bleibt auf diesem Gerät'));
  await p.press('Bewerten lassen');
  assert.equal(p.ask().props.stored, false);
  p.choose(TASKS[1].title);
  assert.equal(p.text(), LETTER, 'the only copy was thrown away');
});

test('copying the text: the clipboard, or the marked text where the browser has none', async () => {
  const p = await writingPage();
  p.type(LETTER);
  await p.press('Bewerten lassen');
  assert.equal(await p.ask().props.onCopy(), true);
  assert.deepEqual(p.copied, [LETTER]);
  const blocked = await writingPage({ clipboard: false });
  await blocked.press('Bewerten lassen');
  assert.equal(await blocked.ask().props.onCopy(), false);
  assert.equal(blocked.editor.selected, 1);
});

// ── 2. the account, and back ────────────────────────────────────────────────

const RESULT = { total_score: 12, scores: {}, tier: 'free_trial', used: 1, limit: 2, saved: true };

test('after the sign-up the text is back at its task, is assessed once and leaves the device', async () => {
  (await writingPage()).type(LETTER);
  const p = await writingPage({ user: { id: 'u1' }, search: `?task=${TASKS[0].taskKey}`, answer: RESULT });
  assert.equal(p.text(), LETTER);
  assert.ok(p.screen().includes('Ihr Text ist noch da.'));
  assert.equal(p.editor.shown, 1, 'the page opens at the letter, once');
  assert.equal((await writingPage({ user: { id: 'u2' } })).editor.shown, 0, 'nobody without a letter is moved');
  assert.deepEqual(p.requests, [], 'an assessment is spent only when the learner asks for it');
  p.type(`${LETTER} Bitte antworten Sie bald.`);
  assert.equal((await writingPage({ user: { id: 'u1' } })).text(), `${LETTER} Bitte antworten Sie bald.`, 'the text goes on being kept until it is assessed');
  await p.press('Bewerten lassen');
  assert.equal(p.requests.length, 1);
  assert.deepEqual({ ...p.requests[0][1] }, { exam_key: 'telc_b1', task_key: TASKS[0].taskKey, text: `${LETTER} Bitte antworten Sie bald.` });
  assert.equal(p.ask(), undefined);
  assert.equal(localStorage.getItem(drafts.DRAFTS_KEY), null);
});

test('during grading the editor, draft and task stay pinned, even on a double tap', async () => {
  (await writingPage()).type(LETTER);
  let finish;
  const p = await writingPage({ user: { id: 'u1' }, answer: () => new Promise((resolve) => { finish = resolve; }) });
  const submit = p.button('Bewerten lassen').props.onClick;
  const first = submit();
  await submit();
  p.show();
  assert.equal(p.requests.length, 1);
  assert.equal(p.one('textarea').props.readOnly, true);
  assert.equal(p.one('select').props.disabled, true);
  assert.ok(p.all().filter((e) => e.props.role === 'radio').every((e) => e.props.disabled));
  assert.equal(p.button('Text löschen').props.disabled, true);
  finish({ ok: true, json: async () => RESULT });
  await first;
  p.show();
  assert.ok(p.one('CompletionMoment'));
});

test('a route change during authentication cancels an unsent assessment', async () => {
  let finish;
  const p = await writingPage({ user: { id: 'u1' }, auth: () => new Promise((resolve) => { finish = resolve; }) });
  p.type(LETTER);
  const pending = p.press('Bewerten lassen');
  p.page.slug = 'start-deutsch-1';
  p.show(); p.show();
  finish({});
  await pending;
  assert.equal(p.one('select').props.value, 'goethe_a1');
  assert.equal(p.one('textarea').props.readOnly, false);
  assert.equal(p.requests.length, 0);
});

test('late successes, refusals and network errors cannot change a revisited editor or clear its draft', async () => {
  for (const outcome of ['success', 'refusal', 'network']) {
    freshBrowser();
    (await writingPage()).type(LETTER);
    const replies = [];
    const p = await writingPage({ user: { id: 'u1' }, answer: () => new Promise((resolve, reject) => replies.push({ resolve, reject })) });
    const first = p.press('Bewerten lassen');
    await new Promise((resolve) => setImmediate(resolve));
    p.page.search = `?task=${TASKS[1].taskKey}`;
    p.show(); p.show();
    p.page.search = `?task=${TASKS[0].taskKey}`;
    p.show(); p.show();
    assert.equal(p.text(), LETTER);
    p.type(OTHER);
    const second = p.press('Bewerten lassen');
    await new Promise((resolve) => setImmediate(resolve));
    if (outcome === 'network') replies[0].reject(new Error('offline'));
    else replies[0].resolve({ ok: outcome === 'success', json: async () => outcome === 'success' ? RESULT : { error: 'limit_reached' } });
    await first;
    assert.equal(p.one('CompletionMoment'), undefined);
    assert.equal(p.all().some((e) => e.props.role === 'alert'), false);
    assert.equal(p.one('textarea').props.readOnly, true, 'new request still active');
    assert.equal((await writingPage({ user: { id: 'u1' } })).text(), OTHER);
    replies[1].resolve({ ok: true, json: async () => RESULT });
    await second;
    assert.ok(p.one('CompletionMoment'));
    assert.equal(localStorage.getItem(drafts.DRAFTS_KEY), null);
  }
});

test('the active German task and word target are visible before grading in both interface languages', async () => {
  for (const lang of ['ar', 'en']) {
    const p = await writingPage({ user: { id: 'u1' }, lang, slug: 'start-deutsch-1', answer: RESULT });
    assert.ok(p.one('details'));
    assert.ok(p.screen().includes(lang === 'ar' ? 'كل حقل في سطر' : 'one field per line'));
    assert.equal(p.one('textarea').props.dir, 'ltr');
    assert.equal(p.one('textarea').props.lang, 'de');
    assert.ok(p.screen().includes(lang === 'ar' ? 'الطول المستهدف' : 'Exam target'));
    assert.ok(p.screen().includes(lang === 'ar' ? 'كل تقييم لنص امتحاني' : 'Each exam assessment'));
    p.type('Name:Keller Vorname:Anna Geburtsdatum:03.05.1991 Adresse:Gartenstraße 5, 50667 Köln Land:Österreich');
    await p.press(lang === 'ar' ? 'طلب التقييم' : 'Assess my text');
    assert.equal(p.requests[0][1].feedback_lang, lang);
    assert.ok(p.one('CompletionMoment'));
  }
});

test('a changed account sees neither the old unsaved letter nor a pending assessment', async () => {
  let finish;
  const p = await writingPage({ user: { id: 'u1' }, answer: () => new Promise((resolve) => { finish = resolve; }) });
  p.type(LETTER);
  const pending = p.press('Bewerten lassen');
  await new Promise((resolve) => setImmediate(resolve));
  p.page.user = { id: 'u2' };
  p.show();
  assert.equal(p.text(), '');
  p.type(OTHER);
  finish({ ok: true, json: async () => RESULT });
  await pending;
  assert.equal(p.text(), OTHER);
  assert.equal(p.one('CompletionMoment'), undefined);
});

test('only real revision advice opens the editor with the original text, without another assessment', async () => {
  const p = await writingPage({ user: { id: 'u1' }, lang: 'en', answer: { ...RESULT, improvements: ['  ', 'Add a deadline.'] } });
  p.type(LETTER);
  await p.press('Assess my text');
  assert.equal(p.one('CompletionMoment').props.nextLabel, 'Next task');
  await p.press('Edit my text');
  assert.equal(p.text(), LETTER);
  assert.ok(p.screen().includes('Add a deadline.'));
  assert.equal(p.requests.length, 1);
  p.choose(TASKS[1].title);
  assert.ok(!p.screen().includes('Add a deadline.'));
  const noTip = await writingPage({ user: { id: 'u1' }, lang: 'en', answer: { ...RESULT, improvements: ['   '] } });
  noTip.type(LETTER);
  await noTip.press('Assess my text');
  assert.equal(noTip.button('Edit my text'), undefined);
});

test('a text that was not assessed, or not saved to the account, stays on the device', async () => {
  for (const answer of [{ status: 429, body: { error: 'limit_reached', used: 2, limit: 2, tier: 'free_trial' } }, { evaluation_failed: true, message: 'Bitte noch einmal.' }, { ...RESULT, saved: false }]) {
    freshBrowser();
    (await writingPage()).type(LETTER);
    const p = await writingPage({ user: { id: 'u1' }, answer });
    await p.press('Bewerten lassen');
    assert.equal((await writingPage({ user: { id: 'u1' } })).text(), LETTER, JSON.stringify(answer));
  }
});

test('on a shared device the text belongs to the account that took it', async () => {
  (await writingPage()).type(LETTER);
  await writingPage({ user: { id: 'u1' } });
  assert.equal((await writingPage()).text(), '', 'a guest after the log-out');
  assert.equal((await writingPage({ user: { id: 'u2' } })).text(), '', 'the next account');
  assert.equal((await writingPage({ user: { id: 'u1' } })).text(), LETTER);
});

test('a signed-in learner sees and stores exactly what they did before', async () => {
  const p = await writingPage({ user: { id: 'u1' }, answer: RESULT });
  p.type(LETTER);
  assert.equal(localStorage.length, 0, 'the text of a signed-in learner is not written to the device');
  assert.ok(!p.all().some((e) => 'data-draft-note' in e.props || 'data-stand-in' in e.props));
  assert.equal(p.one('textarea').props['aria-describedby'], undefined);
  p.choose(TASKS[1].title);
  assert.equal(p.text(), LETTER, 'their text stays in the editor when they change the task');
  await p.press('Bewerten lassen');
  assert.equal(p.ask(), undefined);
  assert.deepEqual({ ...p.requests[0][1] }, { exam_key: 'telc_b1', task_key: TASKS[1].taskKey, text: LETTER });
  assert.deepEqual(p.events, [], 'the events of the open page are a guest\'s');
  assert.deepEqual(p.one('select').props.children.flat().map((o) => o.props.value), tracks.EXAM_TRACKS.filter((t) => t.hasWriting).map((t) => t.key));
});

test('a letter somebody typed while signed in is never replaced by a kept one', async () => {
  drafts.saveDraft({ examKey: 'telc_b1', taskKey: TASKS[1].taskKey }, OTHER);
  const p = await writingPage({ user: { id: 'u1' } });
  p.type(LETTER);
  p.choose(TASKS[1].title);
  assert.equal(p.text(), LETTER);
  assert.equal((await writingPage({ user: { id: 'u1' }, search: `?task=${TASKS[1].taskKey}` })).text(), OTHER, 'the kept one is still there for an empty editor');
});

// ── 3. the panel ────────────────────────────────────────────────────────────

async function panel({ lang = 'de', stored = true, track = tracks.examTrackBySlug('telc-b1'), onCopy = async () => true } = {}) {
  const hooks = pageHooks();
  const focus = [];
  const closed = [];
  const { default: Ask } = await loadJsxModule('src/components/WritingAccountAsk.jsx', {
    react: { ...hooks.react, useRef: () => ({ current: { focus: () => focus.push('heading') } }) },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    '../lib/buyIntent.js': buyIntent, '../lib/taskReturn.js': taskReturn, '../lib/writingCopy.js': copy,
    './ui/Button.jsx': { default: 'Button' }, './ui/Card.jsx': { default: 'Card' },
  });
  const from = { pathname: `/schreiben/${track.slug}`, search: `?task=${TASKS[0].taskKey}` };
  const props = { track, from, words: 96, stored, onCopy, onClose: () => closed.push(1) };
  const show = () => hooks.render(Ask, props);
  return { show, tree: show(), focus, closed, from };
}

test('the panel in three languages: count, reason with the real numbers, three buttons, copy', async () => {
  const say = {
    de: ['Ihr Text ist fertig: 96 Wörter.', 'zwei Bewertungen', 'ohne Zahlungsdaten', 'Kein offizielles Ergebnis.', 'Konto erstellen und Text bewerten lassen', 'Ich habe schon ein Konto', 'Ohne Bewertung weiterschreiben', 'Text kopieren'],
    en: ['Your text is ready: 96 words.', 'two assessments', 'no payment details', 'Not an official result.', 'Create account and assess my text', 'I have an account', 'Keep writing', 'Copy text'],
    ar: ['نصّك جاهز: 96 كلمة.', 'تقييمين', 'دون بيانات دفع', 'ليست نتيجة رسمية.', 'أنشئ حسابًا وقيّم نصّي', 'لديّ حساب', 'أكمل الكتابة', 'انسخ النص'],
  };
  assert.equal(TRIAL_WRITING_EVALUATIONS, 2, 'the words above are written for two');
  for (const [lang, expected] of Object.entries(say)) {
    const { tree } = await panel({ lang });
    for (const piece of expected) assert.ok(words(tree).includes(piece), `${lang}: ${piece}`);
    assert.equal(tree.props.lang, lang);
    assert.equal(tree.props.dir, lang === 'ar' ? 'rtl' : 'ltr');
    if (lang !== 'ar') assert.ok(words(tree).includes(String(TRIAL_DAYS)));
  }
  assert.match(copy.letterReady(12, 'de', 80), /12 Wörter geschrieben\. .*mindestens 80/); assert.doesNotMatch(copy.letterReady(12, 'de', 80), /fertig/);
  assert.match(copy.letterReady(80, 'de', 80), /Ihr Text ist fertig/);
  assert.match(copy.letterReady(12, 'en', 80), /at least 80/); assert.match(copy.letterReady(12, 'ar', 80), /80 كلمة/);
  assert.ok(copy.letterReady(5, 'ar').includes('5 كلمات') && copy.letterReady(110, 'ar').includes('110 كلمات'));
});

test('the learner\'s German text reads from the left on the Arabic page, the sentence under it from the right', async () => {
  for (const lang of ['de', 'en', 'ar']) {
    const p = await writingPage({ lang });
    const field = p.one('textarea').props;
    assert.deepEqual([field.lang, field.dir], ['de', 'ltr'], lang);
    p.type(OTHER);
    const note = p.all().find((e) => e.props['data-draft-note'] !== undefined).props;
    assert.deepEqual([note.lang, note.dir], [lang, lang === 'ar' ? 'rtl' : 'ltr']);
  }
});

test('the panel has a name, takes the focus once, and Escape leads back', async () => {
  const p = await panel();
  const heading = elements(p.tree).find((e) => e.type === 'h2');
  assert.equal(p.tree.props.as, 'section');
  assert.equal(p.tree.props['aria-labelledby'], heading.props.id);
  assert.equal(heading.props.tabIndex, -1);
  assert.deepEqual(p.focus, ['heading']);
  let stopped = 0;
  p.tree.props.onKeyDown({ key: 'a', stopPropagation() {} });
  assert.equal(p.closed.length, 0);
  p.tree.props.onKeyDown({ key: 'Escape', stopPropagation() { stopped += 1; } });
  assert.equal(p.closed.length + stopped, 2);
  // Every control is at least 44 px high (Button.jsx brings min-h-11 itself).
  for (const e of elements(p.tree).filter((x) => x.type === 'button')) assert.match(e.props.className, /min-h-11/);
  assert.match(read('src/components/ui/Button.jsx'), /min-h-11/);
  assert.match(read('src/pages/SchreibenPage.jsx'), /const FIELD = '[^']*\btext-base\b/, 'a field under 16 px makes a phone zoom');
});

test('both ways to the account remember the task, drop an older purchase and carry no text', async () => {
  drafts.saveDraft({ examKey: 'telc_b1', taskKey: TASKS[0].taskKey }, LETTER);
  const { tree, from } = await panel();
  const [create, login] = elements(tree).filter((e) => e.type === 'Button');
  assert.equal(create.props.href, '/signup?ref=save-letter&utm_medium=onsite&utm_content=telc-b1');
  assert.equal(login.props.to, '/login');
  assert.deepEqual(login.props.state.from, from);
  for (const way of [create, login]) {
    taskReturn.clearTaskReturn();
    buyIntent.setBuyIntent('course_a1_2');
    way.props.onClick();
    assert.equal(buyIntent.postAuthPath(), `/schreiben/telc-b1?task=${TASKS[0].taskKey}`);
  }
  for (const value of [create.props.href, localStorage.getItem('dm_task_return')]) assert.ok(!/Lampe|Damen|@/.test(value));
  // The door is an ordinary link: attribution.js reads `ref` on a page load, and the sign-up page drops an older purchase on arrival too.
  buyIntent.setBuyIntent('course_a1_2');
  buyIntent.clearSupersededBuyIntent({ pathname: '/signup', search: create.props.href.slice('/signup'.length) });
  assert.equal(buyIntent.peekBuyIntent(''), null);
});

test('the copy button says what happened; a browser without storage gets the warning instead of a promise', async () => {
  for (const [ok, line] of [[true, 'Kopiert.'], [false, 'Ihr Text ist markiert.']]) {
    const p = await panel({ onCopy: async () => ok });
    await elements(p.tree).find((e) => e.type === 'button').props.onClick();
    assert.ok(words(p.show()).includes(line));
  }
  const blocked = words((await panel({ stored: false })).tree);
  assert.ok(blocked.includes('Kopieren Sie ihn, bevor Sie ein Konto erstellen.'));
  assert.ok(!blocked.includes('dann ist Ihr Text noch da'));
});

// ── 4. the sign-up page behind that door ────────────────────────────────────

test('the sign-up page behind the panel names the letter, though the page load lost the router state', async () => {
  const search = '?ref=save-letter&utm_medium=onsite&utm_content=telc-b1';
  const path = `/schreiben/telc-b1?task=${TASKS[0].taskKey}`;
  drafts.saveDraft({ examKey: 'telc_b1', taskKey: TASKS[0].taskKey }, LETTER);
  taskReturn.enterTaskDoor({ pathname: '/schreiben/telc-b1', search: `?task=${TASKS[0].taskKey}` });
  for (const [lang, line] of [['de', 'Ihr Text wartet in diesem Browser.'], ['en', 'Your text is waiting in this browser.'], ['ar', 'نصّك محفوظ في هذا المتصفح.']]) {
    const tree = (await signupPage({ lang, search })).render();
    assert.ok(words(tree).includes(line), lang);
    assert.ok(words(tree).includes(TASKS[0].title));
    assert.ok(!words(tree).includes('Lampe'));
    const login = elements(tree).find((e) => e.type === 'Link' && String(e.props.to).startsWith('/login'));
    assert.deepEqual({ ...login.props.state.from }, { pathname: '/schreiben/telc-b1', search: `?task=${TASKS[0].taskKey}` });
  }
  assert.equal(buyIntent.postAuthPath(), path);
  // Any other door reads nothing from it.
  assert.equal(taskReturn.letterDoorFrom('?ref=home'), null);
  assert.equal(taskReturn.letterDoorFrom(''), null);
});

// ── 5. who may open the page ────────────────────────────────────────────────

test('the guard lets a guest in, waits for the session, and sends an ended session to the log-in as before', async () => {
  const refs = [];
  let session;
  const { default: WritingRoute } = await loadJsxModule('src/components/WritingRoute.jsx', {
    react: { useRef: (current) => (refs[0] ??= { current }) },
    '../contexts/AuthContext': { useAuth: () => session }, './ProtectedRoute': { default: 'ProtectedRoute' },
  });
  const as = (next) => { session = next; const out = WritingRoute({ children: 'PAGE' }); return out?.type ?? out; };
  assert.equal(as({ user: null, loading: true }), 'ProtectedRoute');
  assert.equal(as({ user: null, loading: false }), 'PAGE');
  assert.equal(as({ user: { id: 1 }, loading: false }), 'ProtectedRoute');
  assert.equal(as({ user: null, loading: false }), 'ProtectedRoute', 'their session ended here: they have an account');

  // Signed in, the e-mail and onboarding gates stand where they stood.
  const app = read('src/App.jsx');
  for (const path of ['/schreiben', '/schreiben/:examSlug']) {
    const route = app.slice(app.indexOf(`path="${path}"\n`));
    assert.match(route, /^path="[^"]+"\s*element=\{\s*<WritingRoute>\s*<EmailVerificationGate>\s*<OnboardingGate>\s*<SchreibenPage \/>\s*<\/OnboardingGate>\s*<\/EmailVerificationGate>\s*<\/WritingRoute>/);
  }
  assert.equal((app.match(/<WritingRoute>/g) || []).length, 2, 'no other page opens this way');
});

test('a new account lands on its letter, not on the intro; everywhere else the intro comes as before', async () => {
  const TASK = { examKey: 'telc_b1', taskKey: TASKS[0].taskKey };
  const letter = { pathname: '/schreiben/telc-b1', search: `?task=${TASKS[0].taskKey}` };
  const gate = async () => {
    const hooks = pageHooks();
    const now = { user: { id: 'u1' }, location: letter, needsOnboarding: true, profileLoaded: true };
    const { default: Gate } = await loadJsxModule('src/components/onboarding/OnboardingGate.jsx', {
      react: { ...hooks.react, lazy: () => 'INTRO', Suspense: 'Suspense' }, 'react-router-dom': { useLocation: () => now.location }, 'lucide-react': icon,
      '../../lib/authContinuityFlag.js': { AUTH_CONTINUITY_ENABLED: false }, '../../lib/returnPath.js': { peekReturnPath: () => null, clearReturnPath: () => {} },
      '../../lib/taskReturn.js': taskReturn, '../../lib/writingDraft.js': drafts,
      '../../contexts/AuthContext': { useAuth: () => ({ user: now.user }) }, '../../hooks/useOnboarding': { useOnboarding: () => ({ ...now, completeOnboarding() {} }) },
    });
    return (change = {}) => { Object.assign(now, change); const out = hooks.render(Gate, { children: 'PAGE' }); return out === 'PAGE' ? 'PAGE' : elements(out).some((e) => e.type === 'INTRO') ? 'INTRO' : 'WAIT'; };
  };
  // No letter on this device: exactly as before, and the task stays remembered for the intro.
  taskReturn.enterTaskDoor(letter);
  let at = await gate();
  assert.equal(at(), 'INTRO');
  assert.ok(taskReturn.peekTaskReturn());
  assert.equal(at({ needsOnboarding: false }), 'PAGE');
  // A letter waits: the page opens, and stays open when the assessment has taken the text off the device.
  drafts.saveDraft(TASK, LETTER);
  taskReturn.enterTaskDoor(letter);
  at = await gate();
  assert.equal(at({ profileLoaded: false }), 'WAIT');
  assert.equal(at({ profileLoaded: true }), 'PAGE');
  assert.equal(taskReturn.peekTaskReturn(), null, 'the task is done once it opened');
  drafts.openDraft({ ...TASK, owner: 'u1' });
  assert.equal(at(), 'PAGE');
  assert.equal((await gate())(), 'PAGE', 'a reload with the text in the account\'s name');
  assert.equal((await gate())({ user: { id: 'u2' } }), 'INTRO', 'somebody else\'s letter opens nothing');
  drafts.removeDraft({ ...TASK, owner: 'u1' });
  assert.equal(at(), 'PAGE');
  assert.equal(at({ location: { pathname: '/dashboard', search: '' } }), 'INTRO');
  assert.equal(at({ location: { pathname: '/schreiben/telc-b1', search: `?task=${TASKS[1].taskKey}` } }), 'INTRO');
});

// ── 6. Goethe B1 and DTZ ────────────────────────────────────────────────────

test('Goethe B1 and DTZ are no blank page: an honest note and the telc B1 letters, assessed as telc B1', async () => {
  for (const track of tracks.EXAM_TRACKS.filter((t) => !t.hasWriting)) {
    for (const lang of ['de', 'en', 'ar']) {
      const p = await writingPage({ slug: track.slug, lang });
      assert.ok(p.screen().includes(copy.standInNote(lang)), `${track.slug} ${lang}`);
      assert.ok(p.screen().includes(track.nameDe));
      assert.ok(p.screen().includes(TASKS[0].task.slice(0, 40)));
      assert.equal(p.one('select').props.value, 'telc_b1', 'the picker says which exam the letter belongs to');
    }
    const guest = await writingPage({ slug: track.slug });
    guest.type(LETTER);
    await guest.press('Bewerten lassen');
    assert.equal(guest.ask().props.from.pathname, `/schreiben/${track.slug}`, 'they come back to their exam');
    const p = await writingPage({ slug: track.slug, user: { id: 'u1' }, answer: RESULT });
    assert.equal(p.text(), LETTER);
    await p.press('Bewerten lassen');
    assert.equal(p.requests[0][1].exam_key, 'telc_b1');
    freshBrowser();
  }
  // The bare address reads the exam from the profile and says the same.
  assert.ok((await writingPage({ slug: null, user: { id: 'u1' }, profile: { exam_track: 'dtz' } })).screen().includes(copy.standInNote('de')));
  // Choosing another exam takes the note away; an exam with its own tasks never shows it.
  const p = await writingPage({ slug: 'dtz' });
  p.pickExam('telc_b2');
  assert.ok(!p.screen().includes(copy.standInNote('de')));
  assert.ok(!(await writingPage()).screen().includes(copy.standInNote('de')));
});

test('every exam practises with a real bank, and a borrowed one is a B1 letter in telc style', () => {
  for (const track of tracks.EXAM_TRACKS) {
    const p = practice.writingPractice(track.key);
    assert.ok(p.tasks.length, track.slug);
    assert.equal(p.standIn, !track.hasWriting, 'an exam with its own tasks must use them');
    if (p.standIn) assert.equal(p.bank.key, 'telc_b1', 'the note says telc B1');
    for (const task of p.tasks) assert.equal(task.examKey, p.bank.key);
  }
  assert.equal(practice.writingPractice('none'), null);
  assert.equal(practice.writingPractice('__proto__'), null);
});

// ── 7. what is counted ──────────────────────────────────────────────────────

test('text started, panel shown, account from this door: fixed labels, never a word of the text', async () => {
  const p = await writingPage();
  p.type('S');
  p.type(LETTER);
  await p.press('Bewerten lassen');
  await p.press('Bewerten lassen');
  p.choose(TASKS[1].title);
  p.type(OTHER);
  assert.deepEqual(p.events, [['started', TASKS[0].taskKey], ['asked', TASKS[0].taskKey], ['started', TASKS[1].taskKey]]);
  // A text that was already there is not started again.
  const back = await writingPage();
  back.type(`${LETTER} Und`);
  assert.deepEqual(back.events, []);

  const sent = [];
  const last = { source: 'save-letter', medium: 'onsite', content: 'telc-b1' };
  let attribution = { first: { source: 'google' }, last };
  const { trackSignupCompleted, trackLetterStarted, trackLetterAskShown } = await loadJsxModule('src/lib/funnelTracking.js', {
    './analytics': { track: (name, props) => sent.push([name, { ...props }]) }, './attribution': { getAttribution: () => attribution },
    '../utils/safeStorage': { safeGetJSON: () => null, safeSetJSON: () => {}, safeRemove: () => {} }, './checkoutAccess.js': { checkoutPrice: () => null, checkoutProductKey: () => null },
    '../data/pricing.js': pricing, './taskReturn.js': taskReturn,
  });
  trackLetterStarted(TASKS[0].taskKey);
  trackLetterAskShown(TASKS[0].taskKey);
  trackSignupCompleted();
  attribution = { first: last, last: { source: 'google', medium: 'organic' } };
  trackSignupCompleted();
  attribution = null;
  trackSignupCompleted();
  assert.deepEqual(sent, [
    ['letter_started', { surface: 'save-letter', topic: TASKS[0].taskKey, signed_in: false }],
    ['letter_ask_shown', { surface: 'save-letter', topic: TASKS[0].taskKey, signed_in: false }],
    ['signup_completed', { surface: 'save-letter' }], ['signup_completed', {}], ['signup_completed', {}],
  ]);
  for (const [name, props] of sent) {
    assert.ok(EVENTS[name], `${name} is registered`);
    assert.deepEqual(sanitizeProps(props), props, 'every label passes the filter');
  }
  assert.ok(!ALLOWED_PROPS.includes('text') && !ALLOWED_PROPS.includes('email'));
});

test('no address on this way carries the text or an e-mail', () => {
  for (const track of tracks.EXAM_TRACKS) assert.match(taskReturn.letterSignupHref(track), /^\/signup\?ref=save-letter&utm_medium=onsite&utm_content=[a-z0-9-]+$/);
  for (const file of ['src/pages/SchreibenPage.jsx', 'src/components/WritingAccountAsk.jsx', 'src/lib/taskReturn.js', 'src/hooks/useLetterDraft.js', 'src/lib/writingDraft.js']) {
    assert.doesNotMatch(read(file), /encodeURIComponent\((?:text|value|draft)|[?&](?:text|email)=/, file);
    if (file !== 'src/pages/SchreibenPage.jsx') assert.doesNotMatch(read(file), /\bfetch\(|supabase/, `${file} sends nothing`);
  }
});
