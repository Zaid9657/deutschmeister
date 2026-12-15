// AN-004: the admin Marketing report must not list an on-site door as an
// outside source. Behaviour cases for the grouping key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceKey } from '../netlify/functions/_shared/acquisitionKey.mjs';

test('an on-site door is keyed onsite:<source>, never as a bare outside source', () => {
  assert.equal(sourceKey('level-test', 'onsite'), 'onsite:level-test');
  assert.equal(sourceKey('save-progress-first', 'onsite'), 'onsite:save-progress-first');
  assert.notEqual(sourceKey('grammar', 'onsite'), sourceKey('grammar', 'social'));
});

test('an outside medium keeps the plain source', () => {
  assert.equal(sourceKey('instagram', 'social'), 'instagram');
  assert.equal(sourceKey('newsletter', 'email'), 'newsletter');
});

test('NULL source is untracked; NULL medium never marks a row onsite', () => {
  assert.equal(sourceKey(null, null), 'untracked');
  assert.equal(sourceKey(undefined, undefined), 'untracked');
  assert.equal(sourceKey('level-test', null), 'level-test');
  assert.equal(sourceKey(null, 'social'), 'untracked');
});

test('on-site row with a missing source still lands in an onsite group', () => {
  assert.equal(sourceKey(null, 'onsite'), 'onsite:untracked');
});
