// Guard suite for the exam-track layer (renovation Phase 3).
//
// What each pin defends:
//   1. REGISTRY INTEGRITY — every track's slug/level/sublevels/guideSlug must
//      resolve: the /pruefung/ hubs, the dashboard exam goal and the future
//      mock/writing keys all trust this registry blindly.
//   2. TRUTH BANS — the guides' outcome-promise ban applies here, plus an
//      official-material ban: practice content styled after an exam must never
//      claim to BE the exam (telc/Goethe are other people's trademarks).
//   3. DISCLAIMER — anywhere mock-style material is described, the disclaimer
//      module must be what renders (present, and carrying the key phrases).
//   4. THREE-PLACE RULE for the new segment — /pruefung must be copied into
//      dist/ by the netlify build command, whitelisted in the sitemap filter,
//      and required by check-built-html.

import { writingBankKey } from '../src/lib/writingStandIn.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { EXAM_TRACKS, examTrackByKey, examTrackBySlug, MOCK_DISCLAIMER_DE } from '../src/data/examTracks.js';
import { levels as ALL_LEVELS } from '../src/data/content.js';
import { sitemapFilter } from '../astro-site/src/lib/sitemapFilter.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const netlifyToml = readFileSync(join(root, 'netlify.toml'), 'utf8');
// The sitemap filter lives in its own module since 2026-11-15; the config uses it.
const astroConfig = readFileSync(join(root, 'astro-site/src/lib/sitemapFilter.js'), 'utf8');
const checkBuiltHtml = readFileSync(join(root, 'scripts/check-built-html.mjs'), 'utf8');
const hubsSrc = readFileSync(join(root, 'astro-site/src/data/exams/index.js'), 'utf8');
const hubRenderer = readFileSync(join(root, 'astro-site/src/pages/pruefung/[slug].astro'), 'utf8');

// ── 1. registry integrity ────────────────────────────────────────────────

test('every exam track is well-formed and resolvable', () => {
  assert.ok(EXAM_TRACKS.length >= 4, 'the four launch tracks must exist');
  const keys = new Set();
  const slugs = new Set();
  for (const t of EXAM_TRACKS) {
    assert.match(t.key, /^[a-z0-9_]+$/, `key not machine-safe: ${t.key}`);
    assert.match(t.slug, /^[a-z0-9-]+$/, `slug not URL-safe: ${t.slug}`);
    assert.ok(!keys.has(t.key) && !slugs.has(t.slug), `duplicate track: ${t.key}`);
    keys.add(t.key);
    slugs.add(t.slug);
    assert.ok(t.nameDe && t.level, `name/level missing on ${t.key}`);
    for (const sub of t.sublevels) {
      assert.ok(ALL_LEVELS.includes(sub), `${t.key} references unknown sublevel ${sub}`);
    }
    assert.equal(examTrackByKey(t.key), t);
    assert.equal(examTrackBySlug(t.slug), t);
    // guideSlug must resolve to a real guide module
    assert.ok(
      readFileSync(join(root, `astro-site/src/data/guides/${t.guideSlug}.js`), 'utf8').length > 0,
      `${t.key} points at a guide that does not exist: ${t.guideSlug}`
    );
  }
});

test('hasMock/hasWriting flags match the actual content modules', async () => {
  const { MOCK_EXAMS } = await import('../src/data/mockExams/index.js');
  const { WRITING_TASKS } = await import('../src/data/writingTasks.js');
  for (const t of EXAM_TRACKS) {
    assert.equal(
      !!t.hasMock,
      !!MOCK_EXAMS[t.key],
      `${t.key}: hasMock=${t.hasMock} but mock content ${MOCK_EXAMS[t.key] ? 'exists' : 'does not exist'} — the hub would advertise a tool that ${t.hasMock ? "isn't there" : 'exists unlinked'}`
    );
    assert.equal(
      !!t.hasWriting,
      WRITING_TASKS.some((w) => w.examKey === t.key),
      `${t.key}: hasWriting flag drifted from the writing task bank`
    );
  }
});

test('every track has a hub copy entry in the exams data module', () => {
  for (const t of EXAM_TRACKS) {
    assert.ok(hubsSrc.includes(`${t.key}:`), `HUB_COPY missing for ${t.key}`);
  }
});

test('each hub\'s writing and mock steps open that hub\'s own exam', async () => {
  // The steps linked the bare /schreiben (which falls back to the profile's exam
  // or telc B1 — a Start Deutsch 1 visitor got a B1 complaint letter) and the
  // bare /modelltest (which asks for the exam again). Both slugged SPA routes
  // exist (App.jsx, netlify.toml); they take no trailing slash.
  const { EXAM_HUBS } = await import('../astro-site/src/data/exams/index.js');
  const { resolveModelltest } = await import('../src/data/modelltest.js');
  let writing = 0;
  let mocks = 0;
  for (const hub of EXAM_HUBS) {
    for (const step of hub.path) {
      if (/^\/schreiben/.test(step.href)) {
        writing += 1;
        assert.equal(step.href, `/schreiben/${hub.slug}`, `${hub.slug}: the writing step must carry the hub's exam`);
        assert.equal(examTrackBySlug(step.href.split('/')[2])?.key, hub.key, `${hub.slug}: /schreiben/<slug> must resolve to this exam`);
      }
      if (/^\/modelltest/.test(step.href)) {
        mocks += 1;
        const resolved = resolveModelltest(step.href.split('/')[2]);
        assert.ok(resolved, `${hub.slug}: ${step.href} resolves to no mock exam`);
        assert.equal(resolved.key, hub.key, `${hub.slug}: ${step.href} opens another exam's mock`);
      }
    }
  }
  // Every hub: an exam without letters of its own opens another exam's and says so in the step.
  assert.equal(writing, EXAM_TRACKS.length, 'one writing step per hub');
  for (const hub of EXAM_HUBS.filter((h) => !h.hasWriting)) {
    const step = hub.path.find((s) => s.href.startsWith('/schreiben/'));
    const bank = EXAM_TRACKS.find((t) => t.key === writingBankKey(hub));
    assert.ok(step.body.includes(`Eigene Aufgaben für ${hub.nameDe} haben wir noch nicht`) && step.body.includes(bank.nameDe), hub.slug);
  }
  assert.equal(mocks, EXAM_TRACKS.filter((t) => t.hasMock).length, 'one mock step per hub with a mock');
  assert.match(netlifyToml, /from = "\/schreiben\/\*"/, 'the slugged writing route is in the SPA allow-list');
});

// ── 2. truth bans ────────────────────────────────────────────────────────

const OUTCOME = /\b(garantiert bestehst|bestehst du garantiert|Bestehensgarantie|100\s?% Erfolg|sicher bestehen)\b/i;
// Never claim official material or affiliation. "kein offizielles …" (the
// disclaimer's own phrasing) is explicitly allowed.
const OFFICIAL = /(offiziell(e|es)? (telc|goethe|dtz|prüfungs))(?!.*kein)|original[- ]?(telc|goethe)[- ]?(aufgaben|material|prüfung)|von (telc|goethe) zertifiziert/i;

test('exam surfaces carry no outcome promises and no official-material claims', () => {
  for (const [file, allowDisclaimer] of [
    ['src/data/examTracks.js', true],
    ['astro-site/src/data/exams/index.js', false],
    ['astro-site/src/pages/pruefung/[slug].astro', false],
    ['astro-site/src/pages/pruefung/index.astro', false],
  ]) {
    const body = readFileSync(join(root, file), 'utf8');
    assert.ok(!OUTCOME.test(body), `${file} contains an outcome promise`);
    const stripped = allowDisclaimer
      ? body.replace(/kein offizielles Prüfungsmaterial/g, '')
      : body;
    assert.ok(!OFFICIAL.test(stripped), `${file} claims official material or affiliation`);
  }
});

// ── 3. the disclaimer ────────────────────────────────────────────────────

test('the mock disclaimer says what it must', () => {
  assert.match(MOCK_DISCLAIMER_DE, /kein offizielles Prüfungsmaterial/);
  assert.match(MOCK_DISCLAIMER_DE, /keine offizielle Bewertung/);
  assert.match(MOCK_DISCLAIMER_DE, /keiner Verbindung/);
});

// ── 4. three-place rule for the new segment ──────────────────────────────

test('/pruefung is merged, sitemapped and required in the built-HTML check', () => {
  // Production and CI use the same directory-discovering merge script. This
  // prevents any new Astro route family from being omitted in one environment.
  assert.ok(
    netlifyToml.includes('node scripts/merge-site-builds.mjs'),
    'netlify.toml must use the shared Astro merge script'
  );
  const ciWorkflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
  assert.ok(
    ciWorkflow.includes('node scripts/merge-site-builds.mjs'),
    'ci.yml must use the same Astro merge script'
  );
  assert.ok(
    astroConfig.includes("page.includes('/pruefung/')"),
    'the sitemap filter (astro-site/src/lib/sitemapFilter.js) must whitelist /pruefung/'
  );
  for (const t of EXAM_TRACKS) {
    assert.ok(sitemapFilter(`https://deutsch-meister.de/pruefung/${t.slug}/`), `/pruefung/${t.slug}/ is listed in the sitemap`);
  }
  for (const t of EXAM_TRACKS) {
    assert.ok(
      checkBuiltHtml.includes(`pruefung/${t.slug}/index.html`),
      `check-built-html REQUIRED list missing pruefung/${t.slug}`
    );
  }
});

// ── 5. mock content integrity (Phase 5a) ─────────────────────────────────

test('every mock exam is internally consistent', async () => {
  const { MOCK_EXAMS, countScorableItems } = await import('../src/data/mockExams/index.js');
  const { scoreObjectiveSections } = await import('../src/services/examScoring.js');

  // Parallel forms (src/data/mockExams/forms.js) meet the same contract as their mock.
  const withForms = Object.entries(MOCK_EXAMS).flatMap(([key, m]) => [[key, m], ...Object.values(m.forms || {}).map((f) => [key, f])]);
  for (const [examKey, mock] of withForms) {
    assert.ok(examTrackByKey(examKey), `mock keyed to unknown exam ${examKey}`);
    assert.equal(mock.examKey, examKey, `${examKey}: a form keeps its exam key`);
    assert.match(mock.title, /Kurzversion/, `${examKey}: shortened sets must say so in the title`);
    assert.ok(mock.passPercent >= 50 && mock.passPercent <= 100);

    // Build the perfect answer sheet and require a perfect score from the
    // scorer — this catches an answer key referencing a missing id/option.
    const perfect = {};
    for (const section of mock.sections) {
      for (const part of section.parts) {
        if (part.type === 'matching') {
          const optionKeys = new Set(part.options.map((o) => o.key));
          for (const t of part.texts) {
            const ans = part.answers[t.id];
            assert.ok(optionKeys.has(ans), `${part.key}: answer for ${t.id} is not an option`);
            perfect[`${part.key}:${t.id}`] = ans;
          }
          // Distractors must exist (otherwise matching is process of elimination)
          assert.ok(part.options.length > part.texts.length, `${part.key}: no distractor headings`);
        } else if (part.type === 'mc-group') {
          for (const item of part.items) {
            assert.ok(item.options.some((o) => o.key === item.answer), `${item.id}: answer not among options`);
            perfect[item.id] = item.answer;
          }
        } else if (part.type === 'cloze') {
          const gapIds = new Set(part.gaps.map((g) => g.id));
          for (const piece of part.gapsText) {
            if (piece.gap) assert.ok(gapIds.has(piece.gap), `${part.key}: text references unknown gap ${piece.gap}`);
          }
          for (const gap of part.gaps) {
            assert.ok(gap.options.some((o) => o.key === gap.answer), `${gap.id}: answer not among options`);
            perfect[gap.id] = gap.answer;
          }
        } else if (part.type === 'listening') {
          assert.ok(/^[AB][12]\.[12]$/.test(part.level), `${part.key}: listening level must be the DB uppercase form`);
          assert.ok(Number.isInteger(part.exerciseNumber) && part.exerciseNumber >= 1 && part.exerciseNumber <= 6);
          // A-level exercises carry 23 questions since Waves 2–5; before Wave 5
          // PR D1 no mock declared a cap, so goethe_a1 presented 46 Hören items.
          // Every mock listening part now caps what the runner renders and scores.
          assert.ok(
            Number.isInteger(part.questionMax) && part.questionMax > 0,
            `${examKey}/${part.key}: a mock listening part needs a numeric questionMax`
          );
        } else if (part.type === 'writing') {
          assert.ok(part.task && part.criteria?.length >= 3, `${part.key}: writing needs a task + criteria`);
        } else {
          assert.fail(`${part.key}: unknown part type ${part.type}`);
        }
      }
    }
    const result = scoreObjectiveSections(mock, perfect);
    assert.equal(result.score, result.maxScore, `${examKey}: perfect sheet does not score 100%`);
    assert.equal(result.maxScore, countScorableItems(mock), `${examKey}: scorer and counter disagree`);
    // And an empty sheet scores zero
    assert.equal(scoreObjectiveSections(mock, {}).score, 0);
  }
});

// The Goethe A2 Kurzversion (Wave 5 PR D1) is the first mock that rehearses all
// four Lesen Teile of one exam, incl. Teil 4 as a `matching` part with a
// distractor, and the first whose Hören plays once (`playsAllowed: 1`) on
// BOTH parts because the runner's clock never pauses for audio.
test('the goethe_a2 mock covers all four Lesen Teile, caps and single-plays both Hören parts', async () => {
  const { MOCK_EXAMS } = await import('../src/data/mockExams/index.js');
  const mock = MOCK_EXAMS.goethe_a2;
  assert.ok(mock, 'MOCK_EXAMS.goethe_a2 must exist');
  const hoeren = mock.sections.find((s) => s.key === 'hoeren');
  const lesen = mock.sections.find((s) => s.key === 'lesen');
  const schreiben = mock.sections.find((s) => s.key === 'schreiben');
  assert.ok(hoeren && lesen && schreiben, 'three sections: hoeren, lesen, schreiben');

  const listening = hoeren.parts.filter((p) => p.type === 'listening');
  assert.equal(listening.length, 2, 'two Hören parts');
  for (const p of listening) {
    assert.equal(p.level, 'A2.2', `${p.key}: the A2 mock listens at A2.2`);
    assert.equal(p.questionMax, 5, `${p.key}: 5 items per Hören part (10 in total)`);
    assert.equal(p.playsAllowed, 1, `${p.key}: played once — the section clock never pauses for audio`);
  }
  assert.notEqual(listening[0].exerciseNumber, listening[1].exerciseNumber, 'two distinct A2.2 exercises');

  const types = lesen.parts.map((p) => p.type);
  assert.equal(lesen.parts.length, 4, 'four Lesen Teile');
  assert.deepEqual(types.slice(0, 3), ['mc-group', 'mc-group', 'mc-group'], 'Teile 1–3 are a/b/c');
  assert.equal(types[3], 'matching', 'Teil 4 is Zuordnung');
  const teil4 = lesen.parts[3];
  assert.ok(teil4.options.length > teil4.texts.length, 'Teil 4 needs a distractor Anzeige');
  assert.ok(teil4.options.some((o) => o.key === 'x'), 'Teil 4 carries the "keine Anzeige passt" option');
  const lesenItems = lesen.parts.slice(0, 3).reduce((n, p) => n + p.items.length, 0) + teil4.texts.length;
  assert.equal(lesenItems, 10, '10 Lesen items');

  const writing = schreiben.parts.filter((p) => p.type === 'writing');
  assert.equal(writing.length, 2, 'SMS + E-Mail');
  assert.match(mock.intro, /Sprechen/, 'the intro must say there is no Sprechen');
});

test('the mock surfaces render the disclaimer and the Richtwert label', () => {
  for (const file of [
    'src/pages/Modelltest/ModelltestHub.jsx',
    'src/pages/Modelltest/ModelltestOverview.jsx',
    'src/pages/Modelltest/ModelltestRun.jsx',
    'src/pages/Modelltest/ModelltestResult.jsx',
  ]) {
    const body = readFileSync(join(root, file), 'utf8');
    assert.ok(body.includes('MOCK_DISCLAIMER_DE'), `${file} does not render the disclaimer`);
  }
  const result = readFileSync(join(root, 'src/pages/Modelltest/ModelltestResult.jsx'), 'utf8');
  assert.match(result, /Richtwert — keine offizielle Bewertung/);
});

test('the /modelltest routes follow the three-place rule', () => {
  const appSrc = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  assert.ok(appSrc.includes('path="/modelltest"'), 'hub route missing');
  assert.ok(appSrc.includes('path="/modelltest/:examSlug/result/:attemptId"'), 'result route missing');
  assert.ok(netlifyToml.includes('from = "/modelltest"'), 'netlify.toml allow-list missing /modelltest');
  assert.ok(netlifyToml.includes('from = "/modelltest/*"'), 'netlify.toml allow-list missing /modelltest/*');
});

// ── 6. hub provenance renders ────────────────────────────────────────────

test('the hub renderer shows factsCheckedOn, sources and the non-affiliation line', () => {
  assert.match(hubRenderer, /factsCheckedOn/);
  assert.match(hubRenderer, /sources\.map/);
  assert.match(hubRenderer, /kein Prüfungsanbieter/);
});

// ── 7. course tests (Course Factory Wave 2 PR D) ─────────────────────────
//
// A course test (src/data/courseTests) is our OWN end-of-course checkpoint,
// written in an exam's STYLE but never a new exam track of its own — these
// pins keep that boundary real: `key` must never collide with an EXAM_TRACKS
// key (a course test writing into the wrong identity space), and `formatOf`
// must always resolve to a real one (the style it borrows must exist).

test('every course test is well-formed, distinct from EXAM_TRACKS, and shape-valid', async () => {
  const { COURSE_TESTS } = await import('../src/data/courseTests/index.js');
  const { countScorableItems } = await import('../src/data/mockExams/index.js');
  const { scoreObjectiveSections } = await import('../src/services/examScoring.js');

  // Each course test ships its own migrations/*abschlusstest*.sql that
  // re-creates exam_attempts_exam_key_check with the FULL list — so the
  // newest file (by name; the files are date-prefixed) must carry every
  // COURSE_TESTS key, or a later migration silently narrowed the CHECK
  // back and the earlier test's attempts would start failing to insert.
  const abschlussMigrations = readdirSync(join(root, 'migrations'))
    .filter((f) => /abschlusstest.*\.sql$/.test(f))
    .sort();
  assert.ok(abschlussMigrations.length >= 2, 'expected the A1.1 and A1.2 Abschlusstest migrations');
  const newestMigration = readFileSync(join(root, 'migrations', abschlussMigrations.at(-1)), 'utf8');
  const checkList = newestMigration.match(/ADD CONSTRAINT exam_attempts_exam_key_check\s+CHECK \(exam_key IN \(([^)]*)\)\)/);
  assert.ok(checkList, `${abschlussMigrations.at(-1)} must re-create exam_attempts_exam_key_check with an IN (...) list`);
  const admittedKeys = new Set([...checkList[1].matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]));
  // Only a track WITH a mock ever writes an exam_attempts row under its own
  // key, so only those keys must survive in the CHECK. A track that is
  // identity-only for now (guide + hub + writing tasks, hasMock false — e.g.
  // goethe_a2 in Wave 4 PR D1) gets admitted by the first Abschlusstest
  // migration that follows it; requiring it here would force every new track
  // to ship an exam_attempts migration it cannot yet use.
  for (const t of EXAM_TRACKS.filter((track) => track.hasMock)) {
    assert.ok(admittedKeys.has(t.key), `${abschlussMigrations.at(-1)} dropped exam-track key ${t.key} from the CHECK`);
  }

  assert.ok(COURSE_TESTS.length >= 2, 'the A1.1 and A1.2 Abschlusstests must both exist');
  const examKeys = new Set(EXAM_TRACKS.map((t) => t.key));
  const seenKeys = new Set();
  const seenSlugs = new Set();

  for (const ct of COURSE_TESTS) {
    assert.ok(!examKeys.has(ct.key), `course test key ${ct.key} collides with an EXAM_TRACKS key`);
    assert.ok(examKeys.has(ct.formatOf), `${ct.key}: formatOf (${ct.formatOf}) is not a real EXAM_TRACKS key`);
    assert.match(ct.level, /^[ab][12]\.[12]$/, `${ct.key}: level must be a lowercase sublevel`);
    assert.ok(!seenKeys.has(ct.key) && !seenSlugs.has(ct.slug), `duplicate course test: ${ct.key}`);
    seenKeys.add(ct.key);
    seenSlugs.add(ct.slug);
    assert.ok(
      admittedKeys.has(ct.key),
      `${abschlussMigrations.at(-1)} must list ${ct.key} in exam_attempts_exam_key_check (the newest migration re-creates the full list)`
    );

    const mock = ct.mock;
    assert.equal(mock.examKey, ct.key);
    assert.match(mock.title, /Kurzversion/, `${ct.key}: shortened sets must say so in the title`);
    assert.ok(mock.passPercent >= 50 && mock.passPercent <= 100);

    const perfect = {};
    for (const section of mock.sections) {
      for (const part of section.parts) {
        if (part.type === 'matching') {
          // Same branch as the MOCK_EXAMS loop above (Wave 5 PR D2: the
          // Abschlusstest A2.2 rehearses Lesen Teil 4 as Zuordnung) — the
          // perfect sheet needs the `${part.key}:${text.id}` entries, or the
          // scorer counts the texts into maxScore and the 100 % check fails.
          const optionKeys = new Set(part.options.map((o) => o.key));
          for (const t of part.texts) {
            const ans = part.answers[t.id];
            assert.ok(optionKeys.has(ans), `${part.key}: answer for ${t.id} is not an option`);
            perfect[`${part.key}:${t.id}`] = ans;
          }
          assert.ok(part.options.length > part.texts.length, `${part.key}: no distractor headings`);
        } else if (part.type === 'mc-group') {
          for (const item of part.items) {
            assert.ok(item.options.some((o) => o.key === item.answer), `${item.id}: answer not among options`);
            perfect[item.id] = item.answer;
          }
        } else if (part.type === 'listening') {
          assert.match(part.level, /^[AB][12]\.[12]$/, `${part.key}: listening level must be the DB uppercase form`);
          assert.ok(Number.isInteger(part.exerciseNumber) && part.exerciseNumber >= 1 && part.exerciseNumber <= 6);
          // Every A1 listening exercise carries 23 questions since Wave 2/3;
          // a course test's Hören part must cap what the runner renders and
          // scores, or the 10 : 8 Hören/Lesen weighting silently becomes 23 : 8.
          assert.ok(
            Number.isInteger(part.questionMax) && part.questionMax > 0,
            `${ct.key}/${part.key}: a course-test listening part needs a numeric questionMax`
          );
        } else if (part.type === 'writing') {
          assert.ok(part.task && part.criteria?.length >= 3, `${part.key}: writing needs a task + criteria`);
        } else {
          assert.fail(`${part.key}: unexpected part type ${part.type} for a course test`);
        }
      }
    }
    const result = scoreObjectiveSections(mock, perfect);
    assert.equal(result.score, result.maxScore, `${ct.key}: perfect sheet does not score 100%`);
    assert.equal(result.maxScore, countScorableItems(mock), `${ct.key}: scorer and counter disagree`);
    assert.equal(scoreObjectiveSections(mock, {}).score, 0);
  }
});

test('the resolver serves both registries and the guard reads its gateLevel', async () => {
  const { resolveModelltest } = await import('../src/data/modelltest.js');
  const { courseTestBySlug } = await import('../src/data/courseTests/index.js');

  const ct = courseTestBySlug('abschlusstest-a1-1');
  const resolvedCourse = resolveModelltest('abschlusstest-a1-1');
  assert.equal(resolvedCourse.kind, 'course');
  assert.equal(resolvedCourse.key, ct.key);
  assert.equal(resolvedCourse.gateLevel, 'a1.1', 'a course test gates on its own level, never the exam-track top sublevel');

  const resolvedA12 = resolveModelltest('abschlusstest-a1-2');
  assert.equal(resolvedA12.kind, 'course');
  assert.equal(resolvedA12.key, 'a1_2_abschluss');
  assert.equal(resolvedA12.gateLevel, 'a1.2', 'the A1.2 Abschlusstest gates on a1.2 — a paid level, never free');

  const resolvedA21 = resolveModelltest('abschlusstest-a2-1');
  assert.equal(resolvedA21.kind, 'course');
  assert.equal(resolvedA21.key, 'a2_1_abschluss');
  assert.equal(resolvedA21.gateLevel, 'a2.1', 'the A2.1 Abschlusstest gates on a2.1 — the paid A2 course');

  const resolvedExam = resolveModelltest('start-deutsch-1');
  assert.equal(resolvedExam.kind, 'exam');
  assert.equal(resolvedExam.gateLevel, 'a1.2', 'an exam track still gates on its band-top sublevel');

  assert.equal(resolveModelltest('no-such-slug'), null);

  const guardSrc = readFileSync(join(root, 'src/components/ExamSubscriptionGuard.jsx'), 'utf8');
  assert.match(guardSrc, /resolveModelltest/, 'ExamSubscriptionGuard must resolve through the shared registry');
});

// ── 8. questionMax — the runner's listening-question cap (Wave 3 PR D) ────
//
// useExerciseDetails() returns every question of an exercise; the pure
// helper decides which ones a part renders AND registers for scoring. The
// runner must go through it (a `questionMax` field the runner ignores is a
// silent no-op — exactly the 23-vs-8 defect this exists to prevent).

test('selectListeningQuestions caps at questionMax, orders by question_number, and is a no-op without a cap', async () => {
  const { selectListeningQuestions } = await import('../src/data/courseTests/listeningQuestions.js');
  const qs = Array.from({ length: 23 }, (_, i) => ({ id: `q${23 - i}`, question_number: 23 - i, correct_answer: 'a' }));
  const original = qs.map((q) => q.question_number);

  const capped = selectListeningQuestions(qs, { questionMax: 10 });
  assert.equal(capped.length, 10);
  assert.deepEqual(capped.map((q) => q.question_number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(qs.map((q) => q.question_number), original, 'input must not be mutated');

  const all = selectListeningQuestions(qs, {});
  assert.equal(all.length, 23);
  assert.deepEqual(all.map((q) => q.question_number), Array.from({ length: 23 }, (_, i) => i + 1));
  assert.equal(selectListeningQuestions(qs, { questionMax: 0 }).length, 23, 'a zero cap means no cap');
  assert.equal(selectListeningQuestions(qs, { questionMax: '10' }).length, 23, 'a non-numeric cap means no cap');
  assert.equal(selectListeningQuestions(qs, { questionMax: 50 }).length, 23, 'a cap above the count keeps everything');
  assert.deepEqual(selectListeningQuestions(undefined, { questionMax: 10 }), []);

  // Rows without a question_number cannot be placed against a cap and are dropped only when one is set.
  const mixed = [{ id: 'x' }, { id: 'y', question_number: 2 }, { id: 'z', question_number: 1 }];
  assert.deepEqual(selectListeningQuestions(mixed, { questionMax: 5 }).map((q) => q.id), ['z', 'y']);
  assert.deepEqual(selectListeningQuestions(mixed, {}).map((q) => q.id), ['z', 'y', 'x']);
});

test('the runner renders and scores listening parts through selectListeningQuestions', () => {
  const runSrc = readFileSync(join(root, 'src/pages/Modelltest/ModelltestRun.jsx'), 'utf8');
  assert.match(runSrc, /selectListeningQuestions\(allQuestions, part\)/, 'MockListeningPart must filter through the shared helper');
  // The registration for scoring and the rendering map must both read the
  // filtered `questions`, never the hook's raw list.
  assert.match(runSrc, /registerKey\(\s*part\.key,\s*questions\.map/);
  assert.match(runSrc, /\{questions\.map\(\(q\) =>/);
  assert.ok(!/allQuestions\.map/.test(runSrc), 'nothing may render or score the unfiltered list');
});

// A listening part may cap its own plays (`playsAllowed`); the Abschlusstest
// A2.1 plays its 8:38 Hören once inside a 15-minute section. Like questionMax,
// the field is only real if the runner reads it — pin the resolution line and
// that nothing reads the module default directly any more.
test('the runner honours a per-part playsAllowed cap (Wave 4 PR D2)', () => {
  const runSrc = readFileSync(join(root, 'src/pages/Modelltest/ModelltestRun.jsx'), 'utf8');
  assert.match(runSrc, /const PLAYS_ALLOWED = 2;/, 'the default stays two plays for every mock that does not set the field');
  assert.match(runSrc, /const playsAllowed = part\.playsAllowed \?\? PLAYS_ALLOWED;/, 'MockListeningPart must resolve the per-part cap');
  assert.match(runSrc, /const canPlay = plays < playsAllowed;/, 'the play guard must read the resolved cap');
  assert.match(runSrc, /copy\.playsLeft\(playsAllowed - plays\)/, 'the counter label must read the resolved cap');
  assert.match(runSrc, /playsLeft: \(n\) => `Noch \$\{n\}× abspielbar/, 'and say it');
  assert.ok(!/plays < PLAYS_ALLOWED|PLAYS_ALLOWED - plays/.test(runSrc), 'nothing may read the module constant directly once a part can override it');
});

test('a course final test cannot be passed with a section answered by one constant guess (sectionPasses, 2026-11-20)', async () => {
  const { attemptVerdict, sectionGuessCeiling, scoreObjectiveSections, mergeListeningResult, verdictFor } = await import('../src/services/examScoring.js');
  const { COURSE_TESTS } = await import('../src/data/courseTests/index.js');
  for (const { mock, slug } of COURSE_TESTS) {
    const items = mock.sections.flatMap((s) => s.parts.flatMap((p) => p.items || []));
    if (!items.length) continue;
    // The independent score's case: the first option everywhere, listening 7 of 10.
    const first = Object.fromEntries(items.map((it) => [it.id, it.options[0].key]));
    const guessed = mergeListeningResult(scoreObjectiveSections(mock, first), { score: 7, max: 10 });
    const attempt = { score: guessed.score, max_score: guessed.maxScore, section_scores: guessed.sectionScores };
    assert.equal(attemptVerdict(attempt, mock), 'nicht-bereit', `${slug}: a section passed by one constant answer`);
    // Every answer right passes, as before.
    const right = Object.fromEntries(items.map((it) => [it.id, it.answer]));
    const known = mergeListeningResult(scoreObjectiveSections(mock, right), { score: 7, max: 10 });
    assert.notEqual(attemptVerdict({ score: known.score, max_score: known.maxScore, section_scores: known.sectionScores }, mock), 'nicht-bereit', slug);
    for (const section of mock.sections) assert.ok(sectionGuessCeiling(section) <= (section.parts.flatMap((p) => p.items || []).length || 0), slug);
  }
  // An attempt saved without section scores is judged by its percent alone.
  const a11 = COURSE_TESTS.find((t) => t.slug === 'abschlusstest-a1-1').mock;
  assert.equal(attemptVerdict({ score: 11, max_score: 18 }, a11), verdictFor(61, a11.passPercent));
  for (const file of ['src/pages/Modelltest/ModelltestResult.jsx', 'src/lib/course/levelTestReconcile.js']) {
    assert.match(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', file), 'utf8'), /attemptVerdict/, file);
  }
});
