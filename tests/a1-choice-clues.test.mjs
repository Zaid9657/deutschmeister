// A first wrong choice in the practice of A1.1 and A1.2 (24 December 2026): every multiple-choice exercise answers with a clue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { choiceClues } from '../src/lib/lesson/a1ChoiceClues.js';
import { guidedFeedback, hintContainsAnswer, ownClue } from '../src/lib/lesson/guidedFeedback.js';
import { checkAnswer, checkOptionsFor, RESULT } from '../src/lib/lesson/check.js';

const exercises = ['a11', 'a12'].flatMap((level) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${level}.json`, import.meta.url), 'utf8')).items.map((x) => ({ ...x, level })))
  .filter((x) => x.options?.length && !x.assessment && x.minLektion != null && !x.exchange);

test('every wrong choice gets a clue in three languages that does not hold the answer', () => {
  let wrong = 0;
  assert.ok(exercises.length >= 84, String(exercises.length));
  for (const x of exercises) for (const choice of x.options) {
    const checked = checkAnswer(choice, x.accepted, checkOptionsFor(x));
    if (checked.result !== RESULT.WRONG) continue;
    wrong += 1;
    const hint = ownClue(x);
    for (const l of ['de', 'en', 'ar']) {
      const line = hint?.[l] || (l === 'ar' ? guidedFeedback(x, checked, false, 'de', choice).hintAr : guidedFeedback(x, checked, false, l, choice).hint);
      assert.ok(line, `${x.id} „${choice}“ ${l}: no clue`);
      assert.equal(hintContainsAnswer(line, x), false, `${x.id} ${l}: ${line}`);
    }
  }
  assert.ok(wrong > 200, String(wrong));
});

test('no clue belongs to an old exercise, and A1.1 does without the terms that only A1.2 teaches', () => {
  for (const [id, clue] of Object.entries(choiceClues)) {
    const x = exercises.find((one) => one.id.startsWith(id)); assert.ok(x, id);
    if (x.level === 'a11') assert.doesNotMatch(clue.de, /Akkusativ|Dativ|Partizip|Subjekt|Präteritum|Infinitiv/u, id);
    assert.ok(clue.de.length <= 130, `${id}: ${clue.de.length}`);
  }
});
