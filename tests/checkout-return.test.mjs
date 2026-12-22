import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openCheckout, checkoutAlreadyOpened } from '../src/utils/openCheckout.js';

test('Back after same-tab payment keeps the course visible without another automatic checkout', (t) => {
  const router = { idx: 3, key: 'entry', usr: { from: '/pricing/' } };
  const history = {
    state: router,
    replaceState(state, ...args) {
      assert.equal(args.length, 1, 'must leave the selected course URL alone');
      this.state = state;
    },
  };
  const key = 'course_a1_2';
  const attempts = [];
  globalThis.window = {
    history,
    location: {
      search: '?buy=' + key,
      set href(url) {
        attempts.push(url);
        assert.equal(checkoutAlreadyOpened(key), true, 'mark before leaving the page');
      },
    },
  };
  t.after(() => { delete globalThis.window; });
  const page = readFileSync(new URL('../src/pages/SubscriptionPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /const autoBuyRef = useRef\(checkoutAlreadyOpened\(searchParams.get\('buy'\)\)\)/);
  const resume = () => { if (!checkoutAlreadyOpened(key)) openCheckout('https://checkout.invalid/'); };
  resume();
  resume(); // remount after pressing Back
  assert.equal(attempts.length, 1);
  assert.deepEqual(history.state, { ...router, dmCheckoutOpened: key });
  assert.equal(checkoutAlreadyOpened('course_a2_1'), false);
  openCheckout('https://checkout.invalid/'); // explicit retry still works
  assert.equal(attempts.length, 2);
  history.state = { ...router, key: 'new-entry' };
  resume();
  assert.equal(attempts.length, 3, 'a new Buy navigation can open the same course');
});

test('a returning buyer can recheck access without starting another checkout', () => {
  const source = readFileSync(new URL('../src/pages/SubscriptionPage.jsx', import.meta.url), 'utf8');
  const notice = source.split('data-checkout-return>')[1].split('</div>')[0];
  assert.match(notice, /role="status"/);
  assert.match(notice, /If you cancelled/);
  assert.match(notice, /onClick=\{reloadBilling\}/);
  assert.doesNotMatch(notice, /startPurchase|openCheckout/);
  assert.match(source, /disabled=\{subLoading \|\| verifying \|\| !billingVerified \|\| reloading\}/);
});
