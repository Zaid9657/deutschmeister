import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writingFailureIsOurs } from '../src/lib/aiFailure.js';

test('writing: the support link is offered only when the failure is ours (D2-1)', () => {
  const no = [
    ['429 limit_reached, free_trial', { status: 429, data: { error: 'limit_reached', tier: 'free_trial' } }],
    ['429 limit_reached, paid tier', { status: 429, data: { error: 'limit_reached', tier: 'ai_practice' } }],
    ['400 text too short', { status: 400, data: { error: 'text too short' } }],
    ['401', { status: 401, data: { error: 'Unauthorized' } }],
  ];
  for (const [label, args] of no) assert.equal(writingFailureIsOurs(args), false, label);
  const yes = [
    ['503', { status: 503, data: { error: 'Usage could not be reserved' } }],
    ['500', { status: 500, data: {} }],
    ['200 evaluation_failed', { status: 200, data: { evaluation_failed: true, message: 'x' } }],
    ['thrown', { thrown: true }],
  ];
  for (const [label, args] of yes) assert.equal(writingFailureIsOurs(args), true, label);
});
