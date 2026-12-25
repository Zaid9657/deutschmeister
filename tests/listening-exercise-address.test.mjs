// Which sound file a listening exercise plays. Six exercises of A1.1 (numbers 7–12) get their own .m4a files; every other exercise keeps
// the address it has always had, whatever stands in its row.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { exerciseAudioUrl, getAudioUrl } from '../src/utils/listeningHelpers.js';

const own = 'https://omqyueddktqeyrrqvnyq.supabase.co/storage/v1/object/public/audio/listening/A1.1/exercise7-0123456789.m4a';

test('an exercise with its own newer file plays that file', () => {
  assert.equal(exerciseAudioUrl({ audio_url: own }, 'a1.1', '7'), own);
});

test('every other exercise keeps the address of the pattern', () => {
  for (const row of [undefined, null, {}, { audio_url: null }, { audio_url: '' }, { audio_url: 'listening/A1.1/exercise1.mp3' }, { audio_url: 'https://elsewhere.example/other.mp3' }, { audio_url: 'exercise7.m4a' }]) {
    assert.equal(exerciseAudioUrl(row, 'a1.1', '1'), getAudioUrl('a1.1', '1'));
  }
  assert.match(getAudioUrl('b2.2', 6), /\/audio\/listening\/B2\.2\/exercise6\.mp3$/);
});

test('the exercise page asks this one function', () => {
  const page = fs.readFileSync(new URL('../src/pages/Listening/ExercisePlayer.jsx', import.meta.url), 'utf8');
  assert.match(page, /const audioUrl = exerciseAudioUrl\(exercise, level, exerciseNumber\);/);
  assert.doesNotMatch(page, /\bgetAudioUrl\b/);
});
