import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onboardingGoalAction, onboardingExitPath, FIRST_LESSON_HREF } from '../src/lib/firstRun.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { writingTasksForExam } from '../src/data/writingTasks.js';
import { freeWritingNote, standInNote } from '../src/lib/writingCopy.js';
import { TRIAL_DAYS } from '../src/data/marketing.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('each chosen exam opens a named writing task, with placement optional', () => {
  for (const track of EXAM_TRACKS) {
    const action = onboardingGoalAction({ examTrack: track.key });
    const own = writingTasksForExam(track.key);
    const task = own[0] || writingTasksForExam('telc_b1')[0];
    const expected = `/schreiben/${track.slug}?task=${encodeURIComponent(task.taskKey)}`;
    assert.equal(action.href, expected);
    assert.equal(onboardingExitPath('exam-task', { examTrack: track.key }), expected);
    // The button names what opens: the exam, or for an exam without letters the letter it really is.
    assert.ok(action.label.includes(own.length ? track.nameDe : 'B1-Brief im telc-Stil'), action.label);
    assert.ok(action.label.endsWith('öffnen'));
  }
  assert.equal(onboardingGoalAction({ examTrack: 'telc_b1' }).href, '/schreiben/telc-b1?task=beschwerde-lieferung', 'telc B1 starts with the complaint, not with the locked test');
});

// Before 2026-12-25 telc B1, Goethe B1 and DTZ led a new account to a practice test it could not open.
test('no first step is locked: an account without any access gets the same task, and its route has no paid guard', () => {
  for (const track of EXAM_TRACKS) {
    const open = onboardingGoalAction({ examTrack: track.key, hasLevelAccess: () => true });
    for (const hasLevelAccess of [undefined, () => false, (level) => level === 'a1.1']) {
      const action = onboardingGoalAction({ examTrack: track.key, hasLevelAccess });
      assert.deepEqual(action, open);
      assert.ok(!('locked' in action));
      assert.doesNotMatch(action.href, /modelltest/);
      assert.equal(onboardingExitPath('exam-task', { examTrack: track.key, hasLevelAccess }), action.href);
      assert.notEqual(action.href, FIRST_LESSON_HREF);
    }
  }
  const route = read('src/App.jsx').match(/path="\/schreiben\/:examSlug"[\s\S]*?<SchreibenPage \/>/)[0];
  assert.doesNotMatch(route, /SubscriptionGuard|PurchaseGuard/);
});

test('the card says what the account includes, and for Goethe B1 and DTZ that the letter is telc style', () => {
  for (const track of EXAM_TRACKS) for (const language of ['de', 'en']) {
    const { notes } = onboardingGoalAction({ examTrack: track.key, language });
    assert.equal(notes.at(-1), freeWritingNote(language));
    assert.deepEqual(notes.slice(0, -1), track.hasWriting ? [] : [standInNote(language)], track.slug);
  }
  assert.deepEqual(EXAM_TRACKS.filter((t) => !t.hasWriting).map((t) => t.key), ['goethe_b1', 'dtz']);
  for (const lang of ['de', 'en']) assert.ok(freeWritingNote(lang).includes(String(TRIAL_DAYS)));
});

test('beginners retain Lektion 1; prior experience never defaults back to it', () => {
  assert.equal(onboardingGoalAction({ examTrack: 'none', currentLevel: 'a1' }), null);
  assert.equal(onboardingExitPath('first-lesson'), FIRST_LESSON_HREF);
  for (const preferences of [{ startingPoint: 'some' }, { currentLevel: 'B1.1' }, { currentLevel: 'A1.2' }]) {
    assert.equal(onboardingGoalAction(preferences).href, '/level-test/');
    assert.equal(onboardingExitPath('exam-task', preferences), '/level-test/');
  }
  assert.equal(onboardingExitPath('exam-task', { examTrack: '//evil.test' }), '/dashboard');
});

test('the local exam choice reaches completion even before the shared profile refresh', () => {
  const source = read('src/components/onboarding/IntroSlides.jsx');
  assert.match(source, /examTrack: examTrack \?\? profile\?\.exam_track/);
  assert.match(source, /finish\('exam-task', goalPreferences\)/);
  assert.match(source, /await completeOnboarding\(exitPath, options\)/);
  assert.match(source, /goalAction\.label/);
  assert.match(source, /goalAction\.notes\.map/);
  assert.match(source, /copy\.placement/);
});
