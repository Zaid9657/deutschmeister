import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULA } from '../src/data/curricula/index.js';
import { courseTestBySlug } from '../src/data/courseTests/index.js';
import { mockForExamKey } from '../src/data/mockExams/index.js';
import { recapCanDo, canDoList } from '../src/lib/course/canDo.js';
import { scoreListeningAnswers, requiresListeningPlayback, listeningAttemptAnswers, mergeListeningResult, attemptVerdict } from '../src/services/examScoring.js';
import { readinessFromAttempts } from '../src/services/readiness.js';
import { checkpointFeedback } from '../src/lib/checkpoint/feedback.js';

test('a lesson without a final check reports practice, never individual ability, on recap and home', () => {
  for (const curriculum of Object.values(CURRICULA)) for (const lesson of curriculum.lektionen) {
    for (const evidence of [null, [], lesson.canDo.map(() => false), lesson.canDo.map(() => true)]) {
      const recap = recapCanDo(lesson, evidence);
      if (!lesson.guided?.check) {
        assert.ok(recap.every((row) => !row.shown), lesson.id);
        const home = canDoList(curriculum, new Set([lesson.id]), {});
        assert.ok(home.filter((row) => row.lektionId === lesson.id).every((row) => row.state === 'practise'), lesson.id);
      } else {
        assert.deepEqual(recap.map((row) => row.shown), lesson.canDo.map((_, i) => evidence?.[i] === true));
      }
    }
  }
  const recap = readFileSync(new URL('../src/components/lesson/RecapStage.jsx', import.meta.url), 'utf8');
  assert.match(recap, /recapCanDo\(lektion, checkShown, lang\)/);
  assert.match(recap, /recap.canDo.practised/);
  assert.match(recap, /recap.canDo.checkpoint/);
  const outcomes = readFileSync(new URL('../src/components/course/CourseOutcomes.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(outcomes, /CheckCircle2|By the end of.*you can/);
});

for (const curriculum of Object.values(CURRICULA)) {
  const mock = courseTestBySlug(curriculum.testSlug).mock;
  const parts = mock.sections.flatMap((s) => s.parts).filter((p) => p.type === 'listening');
  const keys = Object.fromEntries(parts.map((p) => [p.key, [{ id: 'one', correct: 'a' }, { id: 'two', correct: 'b' }]]));
  const right = Object.fromEntries(parts.flatMap((p) => [['listening:' + p.key + ':one', 'a'], ['listening:' + p.key + ':two', 'b']]));
  test(curriculum.code + ': listening requires successful playback, with evidence saved across resume', () => {
    const unheard = listeningAttemptAnswers(mock, right);
    assert.equal(requiresListeningPlayback(mock, unheard), true);
    assert.equal(requiresListeningPlayback(mock, right), false, 'unmarked attempts retain their original rule');
    const noPlay = scoreListeningAnswers(mock, keys, unheard);
    assert.equal(noPlay.score, 0);
    assert.equal(noPlay.max, 0, 'unheard is unassessed, not wrong');
    assert.equal(noPlay.unassessed, parts.length * 2);
    assert.equal(noPlay.complete, true, 'loaded keys and unheard audio are distinct states');
    const unrelatedPlay = { ...unheard, _plays: { unrelated: 1 } };
    assert.equal(scoreListeningAnswers(mock, keys, unrelatedPlay).unassessed, noPlay.unassessed);
    const heard = JSON.parse(JSON.stringify({ ...unheard, _plays: { [parts[0].key]: 1 } }));
    assert.equal(scoreListeningAnswers(mock, keys, heard).score, 2, 'a part play covers its questions after resume');
    const allHeard = { ...heard, _plays: Object.fromEntries(parts.map((p) => [p.key, 1])) };
    const result = scoreListeningAnswers(mock, keys, allHeard);
    assert.equal(result.unassessed, 0);
    assert.equal(result.score, parts.length * 2);
    assert.equal(result.max, result.score);
    assert.equal(scoreListeningAnswers(mock, {}, allHeard).complete, false, 'missing keys still block submission');
    // A new attempt has its own evidence, even if the previous one played everything.
    assert.equal(scoreListeningAnswers(mock, keys, listeningAttemptAnswers(mock, right)).score, 0);
    const merged = mergeListeningResult({ score: 8, maxScore: 8, sectionScores: { lesen: { score: 8, max: 8 } } }, noPlay);
    const attempt = { score: merged.score, max_score: merged.maxScore, section_scores: merged.sectionScores };
    assert.equal(attemptVerdict(attempt, mock), null, 'reading alone cannot earn an overall verdict');
    assert.equal(readinessFromAttempts([{ ...attempt, status: 'completed' }, { ...attempt, status: 'completed' }]).ready, false);
  });
  test(curriculum.code + ': unmarked attempts keep the scoring rule they started with', () => {
    const old = scoreListeningAnswers(mock, keys, right);
    assert.equal(old.score, parts.length * 2);
    assert.equal(old.max, old.score);
    assert.equal(old.unassessed, undefined);
    assert.ok(attemptVerdict({ score: 18, max_score: 18 }, mock));
  });
}

test('paid mocks retain their existing listening scoring, even with an unrelated version marker', () => {
  const mock = mockForExamKey('goethe_a1');
  const part = mock.sections.flatMap((s) => s.parts).find((p) => p.type === 'listening');
  const answers = { ['listening:' + part.key + ':one']: 'a', _listeningEvidenceVersion: 1 };
  assert.equal(scoreListeningAnswers({ ...mock, sections: [{ parts: [part] }] }, { [part.key]: [{ id: 'one', correct: 'a' }] }, answers).score, 1);
  assert.deepEqual(listeningAttemptAnswers(mock, {}), {});
  assert.equal(requiresListeningPlayback(mock, answers), false, 'paid mocks ignore the unrelated marker in UI and scoring');
});

test('a checkpoint does not credit a taught malformed number and explains its repair', () => {
  const item = { mode: 'typed', type: 'fill_blank', section: 'sprachbausteine', answer: 'Das Haus hat einundzwanzig Fenster.', accepted: ['Das Haus hat einundzwanzig Fenster.'], questionDe: 'Schreiben Sie die Zahl in Worten.' };
  const bad = checkpointFeedback(item, 'Das Haus hat einsundzwanzig Fenster.');
  assert.equal(bad.correct, false);
  assert.match(bad.explanationDe, /einund.*ohne s/);
  assert.equal(checkpointFeedback(item, 'Das Hauss hat einundzwanzig Fenster.').correct, true);
});
