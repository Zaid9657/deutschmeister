// The reminder mail's link must not cost a learner the password chosen at sign-up.
// Supabase Auth clears the password when a magic link opens an account that is still unconfirmed
// (supabase/auth, internal/api/verify.go, recoverVerify → ClearUnconfirmedPassword), so
// confirm-continue confirms the address before it mints the link. The fake below behaves like that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import vm from 'node:vm';

const source = readFileSync(new URL('../netlify/functions/confirm-continue.mjs', import.meta.url), 'utf8');

function world({ confirmFails = false } = {}) {
  const user = { email: 'late@example.com', email_confirmed_at: null, password: 'chosen at sign-up' };
  const calls = [];
  const admin = {
    getUserById: async (id) => ({ data: { user: id === 'u1' ? user : null } }),
    updateUserById: async (id, change) => {
      calls.push(['confirm', id, { ...change }]);
      if (confirmFails) return { error: { message: 'down' } };
      user.email_confirmed_at = 'now';
      return { error: null };
    },
    generateLink: async ({ type }) => {
      calls.push(['link', type]);
      return { data: { properties: { action_link: 'https://auth.example/verify?token=x' } } };
    },
  };
  // What the sign-in service does when the visitor follows the link.
  const openLink = () => { if (!user.email_confirmed_at) { user.password = null; user.email_confirmed_at = 'now'; } };
  const mod = vm.runInNewContext(
    `${source.replace(/^import .*;\n/gm, '').replace(/^export /gm, '')}\n({ handler, continueToken });`,
    {
      createClient: () => ({ auth: { admin } }), createHmac, timingSafeEqual, Buffer, Date, Number,
      process: { env: { UNSUB_SECRET: 'test-secret', SUPABASE_SERVICE_ROLE_KEY: 'service-key' } }, console: { error() {} },
    },
  );
  const click = (over = {}) => {
    const exp = String(Math.floor(Date.now() / 1000) + 3600);
    return mod.handler({ queryStringParameters: { uid: 'u1', exp, token: mod.continueToken('test-secret', 'u1', Number(exp)), ...over } });
  };
  return { user, calls, openLink, click };
}

test('the address is confirmed before the link is minted, and the password survives', async () => {
  const w = world();
  const res = await w.click();
  assert.equal(res.headers.Location, 'https://auth.example/verify?token=x');
  assert.deepEqual(w.calls, [['confirm', 'u1', { email_confirm: true }], ['link', 'magiclink']]);
  w.openLink();
  assert.equal(w.user.password, 'chosen at sign-up');
});

test('a forged or expired link confirms nothing and mints nothing', async () => {
  for (const over of [{ token: 'ab'.repeat(32) }, { exp: '1' }, { uid: 'u2' }]) {
    const w = world();
    assert.match((await w.click(over)).headers.Location, /\/login$/);
    assert.deepEqual(w.calls, []);
  }
});

test('if confirming fails, the learner is still let in', async () => {
  const w = world({ confirmFails: true });
  assert.equal((await w.click()).headers.Location, 'https://auth.example/verify?token=x');
});
