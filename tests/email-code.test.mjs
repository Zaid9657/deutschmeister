// The one-time code from the confirmation e-mail (src/config/emailCode.js). OFF until the owner has
// put the code into the e-mail text: until then no page may show or mention it.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, pageHooks, words } from './helpers/screenText.mjs';
import { EMAIL, freshBrowser, signupPage } from './helpers/signupPage.mjs';
import { EMAIL_CODE_ENABLED } from '../src/config/emailCode.js';
import { cleanEmailCode, isEmailCode, verifyEmailCode } from '../src/lib/emailCode.js';
import { sayIn } from '../src/lib/uiLanguage.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
beforeEach(() => freshBrowser());

const clientThat = (answer) => {
  const calls = [];
  return { calls, auth: { verifyOtp: async (request) => { calls.push(request); if (answer instanceof Error) throw answer; return answer; } } };
};
const OK = { data: { session: { user: { email: EMAIL } } }, error: null };

test('the switch is off, and the file tells the owner what must be changed first', () => {
  assert.equal(EMAIL_CODE_ENABLED, false);
  const config = read('src/config/emailCode.js');
  assert.match(config, /\{\{ \.Token \}\}/);
  assert.match(config, /Confirm sign up/);
});

test('off: nothing is shown and nothing is asked, whatever a page passes in', async () => {
  const client = clientThat(OK);
  assert.equal(await verifyEmailCode({ client, email: EMAIL, code: '123456' }), 'off');
  assert.equal(client.calls.length, 0);
  assert.equal((await form({ enabled: 'as configured' })).render(), null);
  // Outside the field itself, no page text speaks of a code.
  for (const page of ['src/pages/SignupPage.jsx', 'src/pages/LoginPage.jsx']) {
    const text = read(page).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.doesNotMatch(text, /\bthe code\b|\bCode aus\b|الرمز/, page);
  }
  assert.match(read('src/pages/LoginPage.jsx'), /\{EMAIL_CODE_ENABLED && \([\s\S]{0,200}?<EmailCodeForm/);
});

test('6 to 10 digits, typed or pasted in any usual way', () => {
  for (const good of ['123456', '1234567890', ' 123 456 ', '123-456', '١٢٣٤٥٦', '\u200e12345678']) assert.ok(isEmailCode(good), good);
  for (const bad of ['', '12345', '12345678901', '12345a', null, undefined]) assert.ok(!isEmailCode(bad), String(bad));
  assert.equal(cleanEmailCode('١٢٣ ٤٥٦'), '123456');
});

test('on: the code is checked as an e-mail code, and every answer has its own outcome', async () => {
  const ask = (answer, code = '123 456') => { const client = clientThat(answer); return verifyEmailCode({ client, email: ` ${EMAIL} `, code, enabled: true }).then((result) => ({ result, calls: client.calls })); };
  const good = await ask(OK);
  assert.equal(good.result, 'confirmed');
  assert.deepEqual(good.calls, [{ email: EMAIL, token: '123456', type: 'email' }]);
  assert.equal((await ask({ data: {}, error: { status: 403, code: 'otp_expired' } })).result, 'refused');
  assert.equal((await ask({ data: {}, error: { status: 429 } })).result, 'wait');
  assert.equal((await ask({ data: { session: null }, error: null })).result, 'refused');
  assert.equal((await ask(new Error('offline'))).result, 'failed');
  const short = await ask(OK, '123');
  assert.equal(short.result, 'incomplete');
  assert.equal(short.calls.length, 0, 'an incomplete code must not use up a try');
});

async function form({ enabled = true, client = clientThat(OK), lang = 'en', email = EMAIL } = {}) {
  const log = [];
  const hooks = pageHooks();
  const { default: EmailCodeForm } = await loadJsxModule('src/components/EmailCodeForm.jsx', {
    react: hooks.react, 'react-router-dom': { Link: 'Link' }, 'lucide-react': { Loader2: 'Loader2' },
    '../utils/supabase': { supabase: client }, '../config/emailCode.js': { EMAIL_CODE_ENABLED }, '../lib/emailCode.js': { verifyEmailCode },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) }, './ui/Button.jsx': { default: 'Button' },
  });
  const props = { email, ...(enabled === 'as configured' ? {} : { enabled }), onStart: () => log.push('start'), onConfirmed: () => log.push('confirmed'), onRefused: () => log.push('refused'), loginTo: '/login', loginState: { from: 'task' } };
  const render = () => hooks.render(EmailCodeForm, props);
  const type = async (code) => {
    elements(render()).find((e) => e.type === 'input').props.onChange({ target: { value: code } });
    await elements(render()).find((e) => e.type === 'form').props.onSubmit({ preventDefault() {} });
    return render();
  };
  return { render, type, log };
}

test('on: one ordinary field that a phone can fill in by itself', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const all = elements((await form({ lang })).render());
    const input = all.find((e) => e.type === 'input').props;
    assert.equal(input.autoComplete, 'one-time-code');
    assert.equal(input.inputMode, 'numeric');
    assert.equal(input.dir, 'ltr');
    assert.match(input.className, /\btext-base\b/, '16 px, or Safari zooms');
    assert.equal(input.maxLength, undefined, 'the length is a dashboard setting');
    assert.ok(all.some((e) => e.type === 'label' && e.props.htmlFor === input.id));
  }
  assert.equal((await form({ email: '' })).render(), null, 'without an address there is nothing to check');
});

test('on: a wrong code says so and shows the way to log in; a right one hands over once', async () => {
  const wrong = await form({ client: clientThat({ data: {}, error: { status: 403 } }) });
  const tree = await wrong.type('123456');
  assert.match(words(tree), /Already confirmed\? Try logging in\./);
  const link = elements(tree).find((e) => e.type === 'Link').props;
  assert.deepEqual([link.to, link.state], ['/login', { from: 'task' }]);
  assert.ok(elements(tree).some((e) => e.props.role === 'alert'));
  assert.deepEqual(wrong.log, ['start', 'refused']);
  const right = await form();
  await right.type('123456');
  assert.deepEqual(right.log, ['start', 'confirmed']);
});

// The whole page with the code entered: Supabase announces the sign-in while the code is being checked.
const typeAccount = async (page) => {
  const input = (type) => elements(page.render()).find((e) => e.type === 'input' && e.props.type === type).props;
  input('email').onChange({ target: { value: EMAIL } });
  input('password').onChange({ target: { value: 'test-only-secret' } });
  await elements(page.render()).find((e) => e.type === 'form').props.onSubmit({ preventDefault() {} });
};
const enterCode = (page) => {
  const code = elements(page.render()).find((e) => e.type === 'EmailCodeForm').props;
  code.onStart();
  page.render();
  page.signIn();
  page.render();
  code.onConfirmed();
  page.render();
};

test('a buyer who enters the code pays in this tab, and the checkout is opened exactly once', async () => {
  const page = await signupPage({ purchase: 'course_a1_2' });
  await typeAccount(page);
  enterCode(page);
  page.signIn(); // a token refresh, or the same news from another tab
  page.render();
  assert.deepEqual(page.moves.map(([to]) => to), ['/subscription?buy=course_a1_2']);
});

test('without the code nothing changes: the link\'s own tab opens the checkout, this one waits', async () => {
  const page = await signupPage({ purchase: 'course_a1_2' });
  await typeAccount(page);
  page.render();
  page.signIn();
  assert.deepEqual(page.moves, []);
  assert.match(words(page.render()), /Continue checkout in the tab where you opened your email link/);
});

test('a refused code gives the checkout back to the link', async () => {
  const page = await signupPage({ purchase: 'course_a1_2' });
  await typeAccount(page);
  const code = elements(page.render()).find((e) => e.type === 'EmailCodeForm').props;
  code.onStart(); page.render(); code.onRefused(); page.render();
  page.signIn();
  assert.deepEqual(page.moves, []);
});

test('somebody who came for a task goes to the task, once', async () => {
  const { enterTaskDoor } = await import('../src/lib/taskReturn.js');
  const from = { pathname: '/schreiben/telc-b1', search: '' };
  enterTaskDoor(from);
  const page = await signupPage({ from });
  await typeAccount(page);
  enterCode(page);
  assert.deepEqual(page.moves.map(([to]) => to), ['/schreiben/telc-b1']);
});
