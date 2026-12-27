import { groupWords } from './wortfeldPacing.js';

// Only learner activities are destinations. The engine still owns the retry
// draw, final check and recap. A key belongs to one skill, even if the task
// combines several skills. The lesson builder supplies their canonical order.
export const skillActivities = {
  hear: ['warmup', 'pretest', 'scene', 'dialog', 'dictation'],
  words: ['wortfeld', 'phonetik', 'sound'],
  read: ['read'],
  rule: ['notice', 'practice', 'derived'],
  talk: ['fluency', 'speaking'],
  write: ['writing'],
};
const allowed = new Set(Object.values(skillActivities).flat());
export const canChoose = stage => allowed.has(stage?.key);
export const activitiesFor = (stages, skill) => stages.filter(stage => skillActivities[skill]?.includes(stage.key));

// Only allowlisted step IDs and integer positions travel in a bookmark.
// In particular, never store a writing draft, transcript, or learner name.
export function cleanTrail(value) {
  const completed = new Set(Array.isArray(value?.completed) ? value.completed : []);
  const positions = {};
  for (const key of allowed) {
    const position = value?.positions?.[key];
    if (Number.isSafeInteger(position) && position > 0 && !completed.has(key)) positions[key] = position;
  }
  const speechSkipped = value?.speechSkipped === true && !completed.has('speaking');
  return { completed: [...allowed].filter(key => completed.has(key)), positions, ...(speechSkipped ? { speechSkipped } : {}) };
}

function positionCount(stage) {
  switch (stage.kind) {
    case 'warmup': return stage.cards.length;
    case 'scene': return stage.chunks.length * 3;
    case 'wortfeld': return groupWords(stage.words).length;
    case 'read': return stage.items.length + 1;
    case 'fluency': case 'dictation': return stage.lines.length;
    case 'sound': case 'practice': case 'derived': return stage.items.length;
    default: return 1;
  }
}

export function initialTrail(stages, run, counts) {
  // Legacy linear runs always reached the current step through its predecessors.
  // A new run started directly at Writing has no such implicit completions.
  if (!run) return cleanTrail();
  if (run.trail == null) {
    const at = stages.findIndex(s => s.key === run.stageKey);
    const prior = stages.slice(0, Math.max(0, at));
    const speechSkipped = prior.some(s => s.key === 'speaking' && s.readAloud.some(line => !run.readAloud?.[line.index]));
    return cleanTrail({ completed: prior.filter(s => !speechSkipped || s.key !== 'speaking').map(s => s.key), speechSkipped });
  }
  const { completed, positions, speechSkipped } = cleanTrail(run.trail);
  const stable = stages.filter(s => canChoose(s) && counts[s.key] === run.stageCounts?.[s.key]);
  return {
    ...(speechSkipped && stable.some(s => s.key === 'speaking') ? { speechSkipped } : {}),
    completed: stable.filter(s => completed.includes(s.key)).map(s => s.key),
    positions: Object.fromEntries(stable.filter(s => positions[s.key] < positionCount(s)).map(s => [s.key, positions[s.key]])),
  };
}

export function leaveActivity(trail, stage, itemIndex) {
  if (!canChoose(stage) || trail.completed.includes(stage.key)) return trail;
  return { ...trail, positions: { ...trail.positions, [stage.key]: itemIndex } };
}

export function finishActivity(stages, index, trail, readAloud) {
  const step = stages[index];
  if (!canChoose(step)) return { trail, target: index + 1 };
  // Speaking already allows “Skip for now”. Preserve that exit and the
  // original recap, but never award a completion tick for unfinished lines.
  const skipped = step.key === 'speaking' && step.readAloud.some(line => !readAloud?.[line.index]);
  const next = cleanTrail(skipped
    ? { ...trail, speechSkipped: true }
    : { ...trail, completed: [...trail.completed, step.key] });
  const pending = s => canChoose(s) && !next.completed.includes(s.key) && !(s.key === 'speaking' && next.speechSkipped);
  const destination = stages.findIndex(pending);
  // There is no edge into the assessed tail until each learning activity
  // reached its own onDone (or the final item's onNext), including optional speech.
  return { trail: next, target: destination >= 0 ? destination : stages.findIndex(s => !canChoose(s)) };
}
