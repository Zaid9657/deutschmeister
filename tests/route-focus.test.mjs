import { test } from 'node:test';
import assert from 'node:assert/strict';
import { focusMainOnRouteChange as f } from '../src/lib/chrome.js';

test('focus moves to main only on a pushed/replaced change to another ordinary screen', () => {
  const rows = [
    ['/login', '/signup', '', 'PUSH', true],
    ['/dashboard', '/profile', '', 'REPLACE', true],
    ['/login', '/login', '', 'PUSH', false], // same path / first render
    ['/login', '/signup', '#x', 'PUSH', false], // hash link
    ['/signup', '/login', '', 'POP', false], // Back/Forward
    ['/dashboard', '/course/a1.1/l/3', '', 'PUSH', false], // player
    ['/course/a1.1/l/3', '/course/a1.1', '', 'PUSH', true],
    ['/dashboard', '/speaking', '', 'PUSH', false], // own focus
    ['/dashboard', '/speaking/', '', 'PUSH', false],
    ['/dashboard', '/speaking-tips', '', 'PUSH', true],
  ];
  for (const [from, to, hash, nav, want] of rows) {
    assert.equal(f(from, to, hash, nav), want, `${from} -> ${to} ${hash} ${nav}`);
  }
});
