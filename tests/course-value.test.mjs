// Wave 1 of the A1.1 value plan (approved 2026-10-09; Codex learner-value review, research in
// the plan file): every session should end with something the learner can now do themselves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A11, LEARNER_CAST } from '../src/data/curricula/a11.js';

test('every scored read-aloud line is the learner\'s own role, never the staff they talk to', () => {
  // L1 scored „Guten Tag und willkommen!" and „Gut. Wie geht es Ihnen?" — the receptionist's lines —
  // so a beginner finished the first Lektion without saying their own part (Codex review). L2, L4,
  // L9 and L10 did the same with the clerk, the seller, the waiter and the station staff.
  assert.deepEqual(LEARNER_CAST, ['Ana', 'Tim', 'Lena']);
  for (const l of CURRICULUM_A11.lektionen) {
    for (const i of l.sprechen.readAloud) {
      const line = l.dialog.lines[i];
      assert.ok(LEARNER_CAST.includes(line.speaker), `L${l.nr} read-aloud line ${i} is ${line.speaker}'s: „${line.de}"`);
    }
  }
});

test('L1 starts model-first: the learner sees and hears „Ich heiße Ana.", writes it with their own name, then again unaided', async () => {
  // Codex review: L1 asked an A0 beginner to answer before anything was taught. On the very first
  // encounter there is nothing to retrieve, so the model comes first; later Lektionen keep the
  // retrieval-first pretest.
  const l1 = CURRICULUM_A11.lektionen[0];
  assert.ok(l1.pretest.modelFirst, 'L1 is model-first');
  assert.ok(CURRICULUM_A11.lektionen.slice(1).every((l) => !l.pretest.modelFirst), 'only the first encounter');
  const { introductionHit } = await import('../src/lib/lesson/pretest.js');
  const openings = l1.pretest.modelFirst.openings;
  for (const ok of ['Ich heiße Sam.', 'ich heisse Maria', 'Guten Tag, ich heiße Ömer Yılmaz!', 'Ich bin Li.', 'Mein Name ist Ana.']) {
    assert.equal(introductionHit(ok, openings), true, ok);
  }
  for (const no of ['', 'Hallo', 'Ich heiße', 'Guten Tag', 'Sam']) assert.equal(introductionHit(no, openings), false, no);
  const { readFileSync } = await import('node:fs');
  const stage = readFileSync(new URL('../src/components/lesson/PretestStage.jsx', import.meta.url), 'utf8');
  assert.match(stage, /if \(pretest\.modelFirst\) return <ModelFirstPretest/);
  assert.match(stage, /trackFirstSentence\(/, 'the unaided attempt is the signal');
});

test('review never asks to type a sentence from a rule paragraph, picks the mode from the card\'s own history, and never ends a batch on „done" with cards still due', async () => {
  // Codex review: a pattern card's typed face showed the German rule text and accepted only the
  // notice's example sentences, so „Ich bin Lehrer." was wrong on the `sein` card; the mode came
  // from the card's position in today's batch; and 25 seeded cards ended at 12 with „Done for today".
  const { readFileSync } = await import('node:fs');
  const cardSrc = readFileSync(new URL('../src/components/lesson/ReviewCard.jsx', import.meta.url), 'utf8');
  const patternModes = cardSrc.match(/^\s*pattern: \[([^\]]*)\]/m)[1];
  assert.doesNotMatch(patternModes, /typed/, 'a pattern card is never typed until it has an authored prompt');
  assert.match(cardSrc, /^\s*word: \['flashcard', 'listening', 'typed'\]/m, 'word cards keep their three faces');
  const page = readFileSync(new URL('../src/pages/lesson/ReviewPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /modeForCard\(card\.kind, card\.step \?\? index\)/, 'the mode follows the card, not the batch');
  assert.match(page, /t\('review\.moreDue', lang, \{ n: stillDue \}\)/, 'the batch end says how many are still due');
  // The lesson warm-up follows the card's ladder step too (2026-10-25 cross-check, LSN-07). It mapped
  // the due rows without their `step`, so its mode fell back to the card's seat in today's batch: a
  // word card due for typed recall was a self-graded flashcard in seat 0 or 3. Run here as the
  // player's own expression over the rows the warm-up gets, with ReviewCard's own mode table.
  const player = readFileSync(new URL('../src/pages/lesson/LessonPlayerPage.jsx', import.meta.url), 'utf8');
  const { default: vm } = await import('node:vm');
  const { warmupCards, buildCardIndex } = await import('../src/services/reviewService.js');
  const table = cardSrc.slice(cardSrc.indexOf('export const MODES_BY_KIND'), cardSrc.indexOf('/**', cardSrc.indexOf('export const modeForCard')));
  const { modeForCard, MODES_BY_KIND } = vm.runInNewContext(`${table.replaceAll('export const', 'const')}\n({ modeForCard, MODES_BY_KIND })`);
  const expr = player.match(/const warmupMode = warmupCard \? (modeForCard\(warmupCard\.kind, warmupCard\.step \?\? itemIndex\)) : null;/);
  assert.ok(expr, 'the warm-up picks its mode from the card');
  const warmupMode = new Function('modeForCard', 'warmupCard', 'itemIndex', `return ${expr[1]};`);
  assert.match(player, /setDueCards\(warmupCards\(rows, index\)\);/, 'the warm-up maps its rows with warmupCards');
  const index = buildCardIndex(CURRICULUM_A11);
  const words = [...index.keys()].filter((k) => index.get(k).kind === 'word').slice(0, 4);
  const rows = [{ card_key: words[0], step: 2 }, { card_key: 'word:gone', step: 1 }, { card_key: words[1], step: 0 }, { card_key: words[2], step: 1 }, { card_key: words[3], step: 2 }];
  const cards = warmupCards(rows, index);
  assert.deepEqual(cards.map((c) => [c.cardKey, c.step]), [[words[0], 2], [words[1], 0], [words[2], 1], [words[3], 2]], 'each card keeps its row\'s step; a key that no longer resolves is skipped');
  assert.equal(cards[0].front, index.get(words[0]).front, 'the face still comes from the curriculum');
  const byStep = cards.map((card, seat) => warmupMode(modeForCard, card, seat));
  assert.deepEqual(byStep, [2, 0, 1, 2].map((step) => MODES_BY_KIND.word[step]), 'the mode follows the ladder step');
  assert.equal(byStep[0], 'typed', 'a step-2 word card in seat 0 is typed recall…');
  assert.notEqual(byStep[0], warmupMode(modeForCard, { ...cards[0], step: undefined }, 0), '…not the flashcard its seat would give');
  assert.equal(warmupMode(modeForCard, { kind: 'word' }, 1), MODES_BY_KIND.word[1], 'a card from an older snapshot (no step) still gets its seat');
  const home = readFileSync(new URL('../src/pages/CurriculumHomePage.jsx', import.meta.url), 'utf8');
  assert.match(home, /fetchReviewCounts\(user\.id, level\)/, 'the home knows what is due');
  assert.match(home, /reviewDue > 0 &&/, 'and leads with it');
});

test('a Lektion runs in three short parts — meet it, use it, say and write it — with a saved place to stop between them', async () => {
  // Codex review: one Lektion was a single 20–40-minute sitting whose own output came last. Learners
  // return more often for short sessions (frequency beats minutes — research in the plan file).
  const { sessionOf, sessionCompleted, SESSION_COUNT } = await import('../src/lib/lesson/sessions.js');
  const { buildLesson } = await import('../src/lib/lesson/buildLesson.js');
  const { readFileSync } = await import('node:fs');
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  assert.equal(SESSION_COUNT, 3);
  for (const lektion of CURRICULUM_A11.lektionen) {
    const { stages } = buildLesson({ curriculum: CURRICULUM_A11, lektion, pool });
    const parts = stages.map(sessionOf);
    assert.ok(parts.every((p) => p >= 1 && p <= 3), `L${lektion.nr}: every stage belongs to a part (${stages.map((s) => s.kind)})`);
    assert.deepEqual([...new Set(parts)], [1, 2, 3], `L${lektion.nr}: three parts, in order`);
    const breaks = stages.slice(1).map((s, i) => sessionCompleted(stages[i], s)).filter(Boolean);
    assert.deepEqual(breaks, [1, 2], `L${lektion.nr}: one pause after part 1 and one after part 2`);
  }
  const player = readFileSync(new URL('../src/pages/lesson/LessonPlayerPage.jsx', import.meta.url), 'utf8');
  assert.match(player, /sessionCompleted\(stage, stages\[landing\]\)/, 'advance() pauses at a part boundary');
  assert.match(player, /<SessionBreak /);
});

test('help an A0 learner can read: L1 translations start open, every sound focus has English, writing feedback can be explained in English', async () => {
  // Codex review: L1 dialogue translations started hidden; the phonetics focus was German only; the
  // grader always answered in German, even to a learner using the English interface.
  const { buildLesson } = await import('../src/lib/lesson/buildLesson.js');
  const { readFileSync } = await import('node:fs');
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  const dialogOf = (nr) => buildLesson({ curriculum: CURRICULUM_A11, lektion: CURRICULUM_A11.lektionen[nr - 1], pool }).stages.find((s) => s.kind === 'dialog' || s.kind === 'scene');
  assert.equal(dialogOf(1).glossOpen, true, 'L1 opens with translations shown');
  assert.equal(dialogOf(2).glossOpen, true, 'guided scenes keep the bilingual first-encounter model');
  const legacyL2 = buildLesson({ curriculum: CURRICULUM_A11, lektion: { ...CURRICULUM_A11.lektionen[1], flow: undefined }, pool });
  assert.equal(legacyL2.stages.find((s) => s.kind === 'dialog').glossOpen, false, 'a synthetic later legacy Lektion still starts with German only; the toggle stays');
  const { CURRICULUM_A12 } = await import('../src/data/curricula/a12.js');
  const a12Pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a12.json', import.meta.url), 'utf8'));
  const guidedL2 = CURRICULUM_A12.lektionen.find((l) => l.id === 'a1.2-l02');
  const a12 = buildLesson({ curriculum: CURRICULUM_A12, lektion: guidedL2, pool: a12Pool });
  assert.equal(a12.stages.find((s) => s.kind === 'scene').glossOpen, true, 'rebuilt A1.2 L2 opens its guided scene with translations');
  const legacy = CURRICULUM_A12.lektionen.find((l) => l.flow !== 'guided' && l.dialog?.lines?.length);
  assert.ok(legacy, 'a real A1.2 legacy dialogue still exercises the closed default');
  const a12Legacy = buildLesson({ curriculum: CURRICULUM_A12, lektion: legacy, pool: a12Pool });
  assert.equal(a12Legacy.stages.find((s) => s.kind === 'dialog').glossOpen, false, 'a real later A1.2 Lektion keeps the same legacy translation default');
  const stage = readFileSync(new URL('../src/components/lesson/DialogStage.jsx', import.meta.url), 'utf8');
  assert.match(stage, /useState\(\(\) => \(\{ en: stage\.glossOpen === true, de: false \}\)\)/);
  for (const l of CURRICULUM_A11.lektionen) assert.ok(l.phonetik.focusEn && l.phonetik.focusEn.length > 8, `L${l.nr} has an English sound focus`);
  const { buildWritingPrompt } = await import('../netlify/functions/evaluate-writing.mjs');
  const { writingTaskByKey } = await import('../src/data/writingTasks.js');
  const task = writingTaskByKey('goethe_a1', 'a11-l02');
  assert.match(buildWritingPrompt(task, 'Text', 'en'), /in short, simple English/);
  assert.match(buildWritingPrompt(task, 'Text'), /in kurzem, einfachem Deutsch/, 'German stays the default');
  assert.match(buildWritingPrompt(task, 'Text', 'fr'), /in kurzem, einfachem Deutsch/, 'only allow-listed languages');
  const gw = readFileSync(new URL('../src/components/lesson/GradedWriting.jsx', import.meta.url), 'utf8');
  assert.match(gw, /feedback_lang: lang/);
});

test('writing is a learning loop: taught starters for the first messages, and one improved version after feedback that costs no other task its assessment', async () => {
  // Codex review: L2 dropped a 25–45-word formal message on a blank editor, and feedback was a dead
  // end — submitting locked the text. Starters come from the Lektion's own model text (held to
  // taught words by RULE 20); a revision is lesson practice, never offered in a checkpoint.
  const withStarters = CURRICULUM_A11.lektionen.filter((l) => l.schreiben.starters);
  assert.deepEqual(withStarters.map((l) => l.nr), [2, 4], 'the first two free-text messages');
  for (const l of withStarters) {
    assert.equal(l.schreiben.kind, 'mitteilung');
    for (const starter of l.schreiben.starters) {
      for (const part of starter.split('…').map((p) => p.trim()).filter(Boolean)) {
        assert.ok(l.schreiben.sample.includes(part), `L${l.nr} starter „${starter}": „${part}" is in the model text`);
      }
    }
  }
  const { courseSubmissionAllowed } = await import('../netlify/functions/evaluate-writing.mjs');
  assert.deepEqual(courseSubmissionAllowed([], 'a11-l02', 16), { allowed: true, used: 0, revision: false });
  assert.deepEqual(courseSubmissionAllowed(['a11-l02'], 'a11-l02', 16), { allowed: true, used: 1, revision: true }, 'one improved version');
  assert.equal(courseSubmissionAllowed(['a11-l02', 'a11-l02'], 'a11-l02', 16).allowed, false, 'not a third');
  const full = Array.from({ length: 16 }, (_, i) => `a11-l${String(i + 1).padStart(2, '0')}`);
  assert.equal(courseSubmissionAllowed(full, 'a11-cp1', 16).allowed, false, 'a new task past the allowance');
  assert.equal(courseSubmissionAllowed(full, 'a11-l05', 16).allowed, true, 'but its revision is still free');
  const { readFileSync } = await import('node:fs');
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('src/components/lesson/WritingStage.jsx'), /allowRevision\s*\n?\s*starters=\{schreiben\.starters\}|starters: schreiben\.starters/);
  assert.match(read('src/components/lesson/WritingStage.jsx'), /allowRevision/);
  assert.doesNotMatch(read('src/pages/lesson/CheckpointPage.jsx'), /allowRevision/, 'an assessment is one attempt');
  const gw = read('src/components/lesson/GradedWriting.jsx');
  assert.match(gw, /t\('writing\.improve', lang\)/);
  assert.match(gw, /task\?\.starters/);
  assert.match(read('netlify/functions/evaluate-writing.mjs'), /courseSubmissionAllowed\(/);
});

test('progress shows ability, not activity: the home leads with the can-dos, the recap with what the learner can do now', async () => {
  // Codex review: the home led with XP (minutes of finished nodes) and the recap with a score sheet;
  // neither said what the learner can now DO. Both now read the course's own can-do lines.
  const { canDoList, canDoId, checkpointFor, canDoLines } = await import('../src/lib/course/canDo.js');
  const { A11_META } = await import('../src/data/curricula/a11.meta.js');
  const all = canDoList(CURRICULUM_A11, new Set());
  assert.equal(all.length, CURRICULUM_A11.lektionen.reduce((s, l) => s + l.canDo.length, 0), 'every can-do of the level, once');
  assert.equal(new Set(all.map((c) => c.id)).size, all.length, 'ids are unique');
  assert.equal(all[0].id, canDoId('a1.1-l01', 0));
  assert.equal(all[0].id, 'a1.1-l01#1');
  assert.ok(all.every((c) => c.state === 'open' && c.en && c.de.startsWith('Ich kann')), 'English for every A1.1 line, nothing shown yet');
  // Completion and a chapter pass alone prove no individual can-do.
  const done = new Set(['a1.1-l01', 'a1.1-l02', 'a1.1-l03', 'a1.1-cp1', 'a1.1-l04']);
  const states = canDoList(CURRICULUM_A11, done);
  const stateOf = (nr) => [...new Set(states.filter((c) => c.nr === nr).map((c) => c.state))];
  assert.deepEqual([1, 2, 3, 4, 5].map(stateOf), [['practise'], ['practise'], ['practise'], ['practise'], ['open']]);
  assert.deepEqual([1, 3, 4, 12].map((nr) => checkpointFor(CURRICULUM_A11, nr)?.id), ['a1.1-cp1', 'a1.1-cp1', 'a1.1-cp2', 'a1.1-cp4']);
  const l1 = CURRICULUM_A11.lektionen[0];
  assert.deepEqual(canDoLines(l1, 'en'), A11_META.lektionIntro['a1.1-l01'].canDoEn);
  assert.deepEqual(canDoLines(l1, 'de'), l1.canDo, 'Deutsch-Modus shows the German lines');

  const { readFileSync } = await import('node:fs');
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  const home = read('src/pages/CurriculumHomePage.jsx');
  assert.doesNotMatch(home, /label="XP"|\bconst xp\b/, 'no XP on the course home');
  assert.match(home, /<KannIch\s+items=\{canDoList\(curriculum, done, checksShown\(\)\)\}/);
  // A can-do the final check did not show is never ticked (Claude score of fd8f8dba, MAJOR 5).
  const checked = canDoList(CURRICULUM_A11, new Set(['a1.1-l01']), { 'a1.1-l01': [true, false, true, true] });
  assert.deepEqual(checked.filter((c) => c.nr === 1).map((c) => c.state), ['shown', 'practise', 'shown', 'shown']);
  assert.ok(canDoList(CURRICULUM_A11, done, { 'a1.1-l01': [false, false, false, false] }).filter((c) => c.nr === 1).every((c) => c.state === 'practise'), 'a chapter pass never overrides missing individual evidence');
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /rememberCheck\(lektion\.id, shown\)/);
  assert.match(read('src/components/course/KannIch.jsx'), /c\.state !== 'open' && c\.state !== 'practise'/);
  assert.match(home, /loaded && curriculum\.lektionen\.some\(\(l\) => done\.has\(l\.id\)\) && \(/, 'only once a Lektion is finished: a newcomer sees Start, not a row of zeros');
  const recap = read('src/components/lesson/RecapStage.jsx');
  const canDoAt = recap.indexOf("t('recap.canDo.title', lang)");
  const detailsAt = recap.indexOf('<details className');
  assert.ok(canDoAt > 0 && canDoAt < detailsAt, 'the can-dos come first');
  for (const measured of ["t('recap.skills.title', lang)", "t('recap.firstTry', lang, { pct })", '<WordsLearnedCards']) {
    assert.ok(recap.indexOf(measured) > detailsAt, `${measured} sits in the closed details`);
  }
  assert.doesNotMatch(recap, /enqueueWords|vocabBridge/, 'one review destination: the course review, not a second deck');
  const { STRINGS } = await import('../src/lib/lesson/strings.js');
  for (const key of ['recap.canDo.title', 'recap.canDo.next', 'recap.details']) assert.ok(STRINGS.en[key] && STRINGS.de[key], key);
  assert.doesNotMatch(STRINGS.de['recap.canDo.next'], /\b(du|dich|dir|dein\w*)\b/i, 'Sie');
});

test('Codex review of Wave 1 (2026-10-15): a revision is free on every tier, Next waits for grading, a pause is not a stage view', async () => {
  // P2 1: a Pro revision used to count against the month, so "does not use up another task" was false
  // for the learners who pay. P2 2: Next stayed enabled while the improved version was being graded.
  // P2 3: the next stage was reported as viewed while its part's pause screen covered it.
  const { freeRevisionsSince, REVISIONS_PER_TASK } = await import('../netlify/functions/evaluate-writing.mjs');
  assert.equal(REVISIONS_PER_TASK, 1);
  const month = '2026-10-01T00:00:00.000Z';
  const rows = [
    { task_key: 'a11-l01', created_at: '2026-09-20T10:00:00+00:00' },
    { task_key: 'a11-l01', created_at: '2026-10-02T10:00:00+00:00' }, // its improved version, this month: free
    { task_key: 'a11-l02', created_at: '2026-10-03T10:00:00+00:00' },
    { task_key: 'a11-l02', created_at: '2026-10-04T10:00:00+00:00' }, // its improved version: free
    { task_key: 'a11-l02', created_at: '2026-10-05T10:00:00+00:00' }, // a third text of the same task: counts
  ];
  assert.equal(freeRevisionsSince(rows, month), 2);
  assert.equal(freeRevisionsSince(rows, null), 2, 'lifetime (the trial window): the same two');
  assert.equal(freeRevisionsSince(rows.slice(0, 2), month), 1, 'first text last month, its revision this month: still free');
  assert.equal(freeRevisionsSince(rows.slice(0, 1), month), 0);

  const { readFileSync } = await import('node:fs');
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  const grader = read('netlify/functions/evaluate-writing.mjs');
  // The re-review (same day): the tier budget is one ledger for course AND exam texts, so every
  // course's free revisions leave it whichever task is submitted — an exam text at 19 chargeable + 1
  // free revision is 19/20, not a 429.
  // Third review: the window is counted EXACTLY by the database (a whole-ledger read is capped at
  // 1,000 rows and would undercount), and only course rows are read to find the free revisions.
  const { tierUsage, COURSE_TASK_KEY_LIKE } = await import('../netlify/functions/evaluate-writing.mjs');
  const courseRows = [
    { task_key: 'a11-l01', created_at: '2026-09-28T10:00:00+00:00' }, // last month: outside the window
    { task_key: 'a11-l01', created_at: '2026-10-02T10:00:00+00:00' }, // its free improved version
  ];
  // 19 exam texts + that revision = 20 rows in October, as the database counts them.
  assert.deepEqual(tierUsage(20, courseRows, 'mitteilung-termin-absagen', month), { used: 19, before: 0, revision: false }, 'an exam text sees 19, not 20');
  assert.deepEqual(tierUsage(20, courseRows, 'a11-l01', month), { used: 19, before: 2, revision: false }, 'a third text of a task is chargeable');
  assert.deepEqual(tierUsage(0, courseRows.slice(0, 1), 'a11-l01', month), { used: 0, before: 1, revision: true }, 'the second text of a task is its free revision');
  assert.equal(tierUsage(21, courseRows, 'a11-l02', null).used, 20, 'the trial window is lifetime: 21 rows, one free');
  assert.equal(tierUsage(5, [{ task_key: 'formular-hotel-anmeldung', created_at: '2026-10-02T10:00:00+00:00' }], 'x', month).used, 5, 'an exam row is never a free revision');
  assert.match(grader, /select\('id', \{ count: 'exact', head: true \}\)[\s\S]{0,200}gte\('created_at', since\)/, 'the window is an exact count: no row cap');
  assert.match(grader, /\.like\('task_key', COURSE_TASK_KEY_LIKE\)/);
  assert.match(grader, /usage = tierUsage\(count \?\? 0, rows \|\| \[\], task_key, since\);/);
  // The LIKE pattern and the course-key regex name the same keys.
  const likeRe = new RegExp(`^${COURSE_TASK_KEY_LIKE.replace(/_/g, '.').replace(/%/g, '.*')}$`);
  const { WRITING_TASKS } = await import('../netlify/functions/_shared/writingTasks.mjs');
  for (const { taskKey } of WRITING_TASKS.filter((x) => x.course)) assert.match(taskKey, likeRe, `${taskKey} is read as a course row`);
  for (const { taskKey } of WRITING_TASKS.filter((x) => !x.course)) assert.doesNotMatch(taskKey, likeRe, `${taskKey} (an exam task) is not`);
  assert.match(grader, /course \? !course\.allowed : !revision && used >= limit/, 'a revision passes at the cap');
  // …and the offer to improve is the server's word: a re-run of a Lektion may already have used it.
  assert.match(grader, /can_revise: isCourse && before < REVISIONS_PER_TASK,/);
  assert.match(grader, /used: used \+ \(revision \? 0 : 1\)/);
  assert.doesNotMatch(grader, /\.select\([^)'"`]*\?/, 'no conditional select: the column scanner reads every query (db-columns.test.mjs)');
  const stage = read('src/components/lesson/WritingStage.jsx');
  assert.match(stage, /primaryDisabled=\{!graded \|\| pending\}/);
  assert.match(stage, /onPending=\{setPending\}/);
  const gw = read('src/components/lesson/GradedWriting.jsx');
  assert.match(gw, /canRevise: data\.can_revise === true,/);
  assert.match(gw, /allowRevision && outcome\.canRevise && \(\(\) => \{/, 'the offer needs no correction: a text that misses a point has none');
  assert.match(gw, /const missing = points\.find\(\(_, i\) => !outcome\.leitpunktCheck\[i\]\);/, 'a missing point is the first thing to fix');
  assert.doesNotMatch(gw, /setRevised|\brevised\b/, 'no local memory decides the offer');
  assert.match(gw, /setBusy\(true\);\s*onPending\?\.\(true\);/);
  assert.match(gw, /setBusy\(false\);\s*onPending\?\.\(false\);/);
  const player = read('src/pages/lesson/LessonPlayerPage.jsx');
  // LessonStages mounts after the intro (2026-10-25), so "the intro is done" is no longer a condition there.
  assert.match(player, /if \(preview \|\| pause \|\| !stage \|\| viewedStages\.current\.has\(reachStep\)\) return;/);
  assert.match(player, /\}, \[preview, pause, stage, curriculum\.level, lektion\.id, runId, reachStep, reachSteps, user, startWrite\]\);/);
});

test('Phase 2b: checkpoint passes cannot manufacture or double-tick individual can-dos', async () => {
  const { canDoList } = await import('../src/lib/course/canDo.js');
  for (const cp of CURRICULUM_A11.checkpoints) {
    const lessons = CURRICULUM_A11.lektionen.filter((l) => l.nr <= cp.afterLektion);
    const done = new Set(lessons.map((l) => l.id));
    const evidence = Object.fromEntries(lessons.map((l) => [l.id, l.canDo.map((_, i) => i % 2 === 0)]));
    const before = canDoList(CURRICULUM_A11, done, evidence);
    done.add(cp.id);
    assert.deepEqual(canDoList(CURRICULUM_A11, done, evidence), before, 'the saved pass contains no per-skill evidence');
    assert.ok(canDoList(CURRICULUM_A11, done).filter((c) => done.has(c.lektionId)).every((c) => c.state === 'practise'));
  }
});

test('every curriculum uses its own English orientation and estimates; old completions have no new ability evidence', async () => {
  const { CURRICULA } = await import('../src/data/curricula/index.js');
  const { courseMetaFor, courseArtFor, lektionMinutesEstimate, courseMinutesEstimate } = await import('../src/data/curricula/meta.js');
  const { canDoLines, canDoList, recapCanDo } = await import('../src/lib/course/canDo.js');
  for (const c of Object.values(CURRICULA)) {
    const meta = courseMetaFor(c.level.toUpperCase());
    assert.ok(meta, c.level);
    assert.deepEqual(meta.chapters.flatMap(x => x.lektionen), c.lektionen.map(l => l.nr));
    assert.deepEqual(meta.howItWorksEn.minutesEstimate, courseMinutesEstimate(c));
    for (const l of c.lektionen) {
      assert.deepEqual(canDoLines(l), meta.lektionIntro[l.id].canDoEn);
      assert.equal(canDoLines(l).length, l.canDo.length);
      assert.deepEqual(canDoLines(l, 'de'), l.canDo);
      assert.ok(lektionMinutesEstimate(l).hi > 0);
      const speakers = new Set(l.dialog.lines.map(x => x.speaker));
      assert.deepEqual(new Set(meta.characters.filter(x => x.appearsIn.includes(l.nr)).map(x => x.name)), speakers);
      assert.ok(canDoList(c, new Set([l.id]), {}).filter(x => x.lektionId === l.id).every(x => x.state === 'practise'));
      assert.ok(recapCanDo(l).every(x => !x.shown));
    }
  }
  assert.equal(Object.values(courseMetaFor('a1.2').lektionIntro).flatMap(x => x.canDoEn).length, 48);
  assert.equal(courseArtFor('a1.2').characters.Ana, courseArtFor('a1.1').characters.Ana);
  assert.equal(courseArtFor('a1.2').characters['Frau Fischer'], undefined, 'new cast uses the existing neutral fallback');
  assert.deepEqual(courseArtFor('a1.2').situations, {});
  assert.equal(courseMetaFor('unregistered'), null);
});
