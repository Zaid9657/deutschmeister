import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, pieces, fits } from '../src/lib/course/anaPractice.js';

test('all eight courses and the office have a bilingual rehearsal with a new transfer task', () => {
  assert.deepEqual(Object.keys(scenes), ['a11','office','a12','a21','a22','b11','b12','b21','b22']);
  for (const scene of Object.values(scenes)) {
    assert.equal(scene.length,11);
    for (const i of [4,6,8]) {
      assert.match(scene[i], /[ء-ي]/);
      assert.match(scene[i+1], /[a-z]/);
    }
    assert.notEqual(scene[2],scene[3]);
    assert.notEqual(scene[2],scene[10]);
  }
});
test('each reply has every token, supports a retry and can be completed exactly once', () => {
  for (const [,,line] of Object.values(scenes)) {
    const tiles = pieces(line);
    const order = line.split(' ').map((_,i)=>i);
    assert.notDeepEqual(tiles,order);
    assert.deepEqual(tiles.sort((a,b)=>a-b),order);
    const picked = [];
    assert.equal(fits(line,picked,1),false);
    for (const i of order) {
      assert.ok(fits(line,picked,i));
      picked.push(i);
      assert.equal(fits(line,picked,i),false);
    }
    assert.equal(fits(line,picked,picked.length),false);
  }
});
