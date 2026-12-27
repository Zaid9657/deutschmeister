import { useCallback, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import StageShell from './StageShell.jsx';
import GradedWriting, { forgetAssessedWriting } from './GradedWriting.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { writingSummary } from '../../lib/lesson/skillStatus.js';

/**
 * Stage 6 — Schreiben. A Formular (fields) or a Mitteilung (short message),
 * graded by the AI on the four exam criteria.
 *
 * The exercise itself lives in GradedWriting.jsx (reusable — the checkpoint's
 * Schreiben section takes the same component); this stage only supplies the
 * task and reports the score upward.
 *
 * THE TASK COMES FROM THE BANK, BY KEY. `schreiben.taskKey` resolves in
 * src/data/writingTasks.js to the `goethe_a1` task whose prompt the server
 * builds the rubric from — scripts/validate-curriculum.mjs pins that the two
 * agree, so the screen can never show one exercise while the grader marks
 * another.
 *
 * PROP CONTRACT. `onBack`/`onDone` are unchanged, so the player needs no edit.
 * `onResult` is OPTIONAL and follows the player's own recordResult signature
 * (item, { correct, errorTag }) — wire it in LessonPlayerPage to have the
 * writing score land in lesson_attempts with the error tag 'Schreiben'.
 */

/** Below this share of the maximum the Lektion counts the writing as a miss. */
const PASS_PCT = 0.6;

export default function WritingStage({ stage, lektionId: place = null, onBack, onDone, onResult, onReport, onPending }) {
  const schreiben = stage.schreiben || {};
  const { user } = useAuth();
  // The key of the saved draft and of the request, unchanged; `place` is only the way back from the sign-up.
  const lektionId = stage.lektionId || null;
  // Starts false even after a reload: an assessment GradedWriting kept (keepAssessed) is reported
  // back through handleResult on mount, which opens Next without a second grading request.
  const [graded, setGraded] = useState(false);
  // A text is being graded — the first one or the improved version. Leaving now would unmount its
  // feedback while the request still spends the learner's revision (Codex review, 2026-10-15).
  const [pending, setLocalPending] = useState(false);
  const setPending = useCallback(busy => {
    setLocalPending(busy);
    onPending?.(busy);
  }, [onPending]);
  const [lang] = useLessonLang();

  // Moving on ends the kept assessment: Back keeps it, and a later re-run of the Lektion starts a
  // new text instead of inheriting this one.
  const next = useCallback(() => {
    forgetAssessedWriting(user?.id, schreiben.taskKey, lektionId);
    onDone?.();
  }, [user?.id, schreiben.taskKey, lektionId, onDone]);

  const handleResult = useCallback(
    (r) => {
      setGraded(true);
      // assessed vs. self-checked, for the recap's writing line (skillStatus.js)
      if (typeof onReport === 'function') onReport(writingSummary(r));
      if (typeof onResult !== 'function') return;
      // An ungraded submission (checklist fallback) has no pct and must not be
      // logged as a wrong answer — silence is honest, a 0 would not be.
      if (!r.scored || typeof r.pct !== 'number') return;
      const correct = r.pct >= PASS_PCT;
      onResult(
        { id: `schreiben-${schreiben.taskKey || stage.key}`, stage: 'writing' },
        { correct, errorTag: correct ? null : 'Schreiben', result: r },
      );
    },
    [onResult, onReport, schreiben.taskKey, stage.key],
  );

  return (
    <StageShell stage={stage}
      eyebrow={t('stage.writing.eyebrow', lang)}
      part={stage.part}
      title={<span lang="de">{schreiben.taskDe}</span>}
      lead={(lang !== 'de' && schreiben.taskEn) || null}
      onBack={onBack}
      primaryLabel={t('action.next', lang)}
      onPrimary={next}
      primaryDisabled={!graded || pending}
    >
      <GradedWriting
        task={{
          examKey: 'goethe_a1',
          taskKey: schreiben.taskKey,
          kind: schreiben.kind,
          taskDe: schreiben.taskDe,
          taskEn: schreiben.taskEn,
          fields: schreiben.fields,
          leitpunkte: schreiben.leitpunkte,
          minWords: schreiben.minWords,
          maxWords: schreiben.maxWords,
          sample: schreiben.sample,
          starters: schreiben.starters,
        }}
        allowRevision
        keepAssessed
        onPending={setPending}
        lektionId={lektionId}
        place={place}
        onResult={handleResult}
      />
    </StageShell>
  );
}
