// A synthetic second tab receives the email confirmation and shares the same
// browser storage. The merchant, mailbox and order records never leave memory.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EMAIL, freshBrowser, signupPage } from './helpers/signupPage.mjs';
import { elements } from './helpers/screenText.mjs';
import { postAuthPath, clearBuyIntent } from '../src/lib/buyIntent.js';
import { checkoutAlreadyOpened, openCheckout } from '../src/utils/openCheckout.js';
import { checkoutEntitlementConfirmed } from '../src/lib/checkoutAccess.js';

for (const lang of ['ar', 'en']) {
  for (const purchase of [null, 'course_a1_2']) {
    test(`launch flow ${lang} / ${purchase || 'free'}: confirm, return and recheck access`, async t => {
      freshBrowser();
      t.after(() => {
        delete globalThis.window;
        delete globalThis.localStorage;
        delete globalThis.sessionStorage;
      });
      const page = await signupPage({ lang, purchase });
      const find = (type, kind) => elements(page.render()).find(e => e.type === type && (!kind || e.props.type === kind));
      find('input', 'email').props.onChange({ target: { value: EMAIL } });
      find('input', 'password').props.onChange({ target: { value: 'test-only-secret' } });
      await find('form').props.onSubmit({ preventDefault() {} });
      page.render();
      assert.equal(page.moves.length, 0, 'no checkout while awaiting confirmation');
      page.signIn();
      page.render();
      if (!purchase) {
        assert.equal(postAuthPath(), '/dashboard');
        assert.deepEqual(page.moves.map(([url]) => url), ['/dashboard']);
        return;
      }
      assert.equal(page.moves.length, 0, 'only the confirmation tab may open payment');
      const arrival = new URL(postAuthPath(), 'https://example.test');
      assert.equal(arrival.pathname, '/subscription');
      assert.equal(arrival.searchParams.get('buy'), purchase);
      window.location.search = arrival.search;
      window.history = { state: { idx: 1 }, replaceState(state) { this.state = state; } };
      const opens = [];
      const checkout = 'https://checkout.invalid/test';
      window.LemonSqueezy = { Url: { Open: url => opens.push(url) } };
      const resume = () => {
        if (!checkoutAlreadyOpened(purchase)) openCheckout(checkout);
      };
      resume();
      clearBuyIntent();
      resume(); // Cancel and return to this history entry.
      assert.deepEqual(opens, [checkout]);
      const unlocked = purchases => checkoutEntitlementConfirmed(purchase, { isSubscribed: true, purchases });
      assert.equal(unlocked([]), false, 'cancellation grants no access');
      openCheckout(checkout); // Explicitly try again.
      assert.equal(opens.length, 2);
      const order = { product_key: purchase, status: 'active' };
      assert.equal(unlocked([{ ...order, product_key: 'course_b1_2' }]), false);
      assert.equal(unlocked([order]), true);
      assert.equal(unlocked([{ ...order, status: 'refunded' }]), false);
    });
  }
}
