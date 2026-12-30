import test from 'node:test';
import assert from 'node:assert/strict';
import { READING_LESSON_COUNTS_BY_LEVEL, READING_LESSON_COUNT, LISTENING_DIALOGUE_COUNT, LISTENING_EXERCISE_COUNT } from '../src/data/marketing.js';
import { COURSE_CONTENTS } from '../src/data/courseContents.js';
import { libraryCues } from '../src/data/libraryListenCues.js';
import { timings, build } from '../scripts/build-library-cues.mjs';
import { checkPrice, checkQuestion } from '../astro-site/src/lib/marketPractice.js';
import { installResourceSignals } from '../src/lib/resourceSignals.js';

test('the published reading totals match eight course outlines', () => {
  for (const [level,count] of Object.entries(READING_LESSON_COUNTS_BY_LEVEL)) {
    assert.equal(new Set(COURSE_CONTENTS[level].reading).size, count, level);
  }
  assert.equal(READING_LESSON_COUNT, 76);
  assert.equal(READING_LESSON_COUNTS_BY_LEVEL['a1.1'], 12);
});

test('recording cues follow the dialogue and turn order in the December library', () => {
  let total = 0, dialogues = 0, files = 0;
  for (const level of Object.keys(READING_LESSON_COUNTS_BY_LEVEL)) {
    for (let i=1; i<=6; i++) {
      let last = 0;
      files++;
      for (let n=1; n<=10; n++) {
        const {start,end,lines} = libraryCues(level.toUpperCase(),i,n);
        assert.equal(start,lines[0].start);
        assert.equal(end,lines.at(-1).end);
        dialogues++;
        for (const row of lines) {
          assert.ok(row.start >= last && row.end > row.start);
          total++;
          last = row.end;
        }
      }
      assert.equal(libraryCues(level,i,11), null);
    }
  }
  assert.equal(files, LISTENING_EXERCISE_COUNT);
  assert.equal(dialogues, LISTENING_DIALOGUE_COUNT);
  assert.equal(total,4092);
  assert.throws(() => build([], () => {}), /Incomplete/);
  assert.throws(() => timings([[1,.5],[4,2],[8,2]], [1,1]), /boundary/);
  assert.throws(() => timings([[1,.5],[4,2],[8,2]], [3]), /count/);
});

test('market task distinguishes wrong decimal values, article, agreement and capitalization', () => {
  for (const s of ['٢٫٥٠','۲٫۵۰','2,50 €','2.50','2,5 EUR']) assert.equal(checkPrice(s), 'right');
  assert.equal(checkPrice('2,15'), 'contrast');
  for (const s of ['٢٥٠','2:50','250','2.500','2 50','']) assert.notEqual(checkPrice(s), 'right');
  assert.equal(checkQuestion('Wie viel kostet die Milch?'), 'right');
  assert.equal(checkQuestion('Was kostet die Milch, bitte?'), 'right');
  assert.equal(checkQuestion('Was kostet der Milch?'), 'article');
  assert.equal(checkQuestion('Was kosten die Milch?'), 'singular');
  assert.equal(checkQuestion('Was kostet die milch?'), 'noun');
  assert.equal(checkQuestion('Wie die Milch kostet?'), 'order');
});

test('consent is checked when a signal fires and neither answers nor arbitrary attributes reach analytics', () => {
  const events = [], callbacks = {};
  let consent = 'declined';
  const page = { localStorage:{ getItem:() => consent }, addEventListener:(name,f) => { assert.ok(!callbacks[name]); callbacks[name] = f; } };
  const emit = (...args) => events.push(args);
  installResourceSignals(page,emit);
  installResourceSignals(page,emit);
  const event = { detail: {skill:'market', level:'A1.1', action:'transfer', helped:true, correct:false, text:'secret'} };
  callbacks['dm:resource'](event);
  consent = 'accepted';
  callbacks['dm:resource'](event);
  callbacks['dm:resource']({detail:{skill:'reading',action:'other'}});
  const click = pathname => callbacks.click({target:{closest:()=>({dataset:{resourceCourse:'reading'},pathname})}});
  click('/ar/courses/a1-1/');
  click('/library/');
  consent = 'declined';
  click('/course/a1.1/l/1');
  assert.deepEqual(events, [
    ['resource_transfer',{surface:'market',level:'a1.1',variant:'assisted',result:'wrong'}],
    ['resource_course_click',{surface:'reading',choice:'outline'}],
  ]);
});
