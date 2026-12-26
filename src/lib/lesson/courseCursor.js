import { packRun, unpackRun, stageItemCounts } from './runState.js';
import { buildLesson } from './buildLesson.js';
import { requeueFor, unservableIds } from './requeue.js';
import { politeCaseItem } from '../../data/lessonPools/quality.js';
import { groupWords } from './wortfeldPacing.js';

// Sync identifiers and learning results only. Never send item bodies, typed answers,
// personalisation, speech, or a warm-up card's text. Rebuild those items from the course.
function compactItem(item) {
  return { id: item.id, pairs: item.confused?.map(p => item.pairs?.findIndex(q => q.de === p.de)) };
}

export function compactCursor(snapshot) {
  const run = packRun(snapshot, snapshot.savedAt);
  return {
    ...run,
    dueCards: run.dueCards.map(({ cardKey, step }) => ({ cardKey, step })),
    attempts: run.attempts.map(({ itemId, stage, pass, correct, errorTag, result, revealed, listened }) =>
      ({ itemId, stage, pass, correct, errorTag, result, revealed, listened })),
    misses: run.misses.map(compactItem),
    requeued: run.requeued.map(item => item.id),
    skills: Object.fromEntries(['speaking', 'writing'].filter(k => run.skills[k]).map(k => {
      const { state, lines, scoredLines, pct, limitReached } = run.skills[k];
      return [k, { state, lines, scoredLines, pct, limitReached }];
    })),
  };
}

export function cursorFromRow(row, now = Date.now()) {
  const raw = row?.resume_cursor;
  if (!raw || raw.savedAt !== row.resume_at || raw.savedAt <= Date.parse(row.completed_at)) return null;
  if (!Number.isSafeInteger(raw.attempt) || raw.attempt < 1 || raw.attempt > 10000 ||
      !Number.isSafeInteger(raw.itemIndex) || raw.itemIndex < 0 ||
      !Number.isSafeInteger(raw.stageIndex) || raw.stageIndex < 0) return null;
  return unpackRun(raw, now);
}

export function expandCursor(row, { curriculum, lektion, pool, cardIndex }, now = Date.now()) {
  const run = cursorFromRow(row, now);
  if (!run || row.level !== curriculum.level || row.lektion_id !== lektion.id ||
      run.flow !== (lektion.flow || 'legacy') || run.dueCards.length > 4) return null;
  const dueCards = run.dueCards.map(({ cardKey, step }) => ({ cardKey, step, ...cardIndex.get(cardKey) }));
  if (dueCards.some(card => !card.front)) return null;
  const { stages } = buildLesson({ curriculum, lektion, pool, dueCards, attempt: run.attempt });
  const stage = stages[run.stageIndex];
  if (!stage || run.stageKey !== stage.key || stage.kind === 'recap') return null;
  // Dictation and writing construct their graded items inside the React
  // screens. Recreate those identities here, from the current lesson only.
  const items = new Map(stages.flatMap(s => s.items || []).map(i => [i.id, i]));
  for (const line of stages.find(s => s.kind === 'dictation')?.lines || []) {
    const id = 'dictation-' + line.index;
    const model = { answer: line.de, accepted: [line.de] };
    items.set(id, { id, topic: 'hoeren', kind: 'dictation', stage: 'dictation', type: 'dictation',
      lineIndex: line.index, ...model, caseSensitive: politeCaseItem(model) });
  }
  const writing = stages.find(s => s.kind === 'writing');
  if (writing) {
    const id = 'schreiben-' + (writing.schreiben.taskKey || writing.key);
    items.set(id, { id, stage: 'writing' });
  }
  const misses = run.misses.map(({ id, pairs }) => {
    const item = items.get(id);
    if (!item || !pairs?.length || !item.pairs) return item;
    return { ...item, confused: pairs.map(n => item.pairs[n]).filter(Boolean) };
  });
  if (misses.some(m => !m) || run.attempts.some(a => !a || typeof a.itemId !== 'string')) return null;
  const used = [...run.attempts.filter(a => a.stage !== 'requeue').map(a => a.itemId), ...unservableIds(pool, lektion.nr)];
  const requeued = run.requeued.length ? requeueFor(misses, pool, used, { level: curriculum.level }) : [];
  if (run.requeued.length !== requeued.length || requeued.some((it, i) => it.id !== run.requeued[i])) return null;
  const count = stageItemCounts(stages)[stage.key];
  const limit = stage.kind === 'wortfeld' ? groupWords(stage.words).length
    : stage.kind === 'read' ? stage.items.length + 1
      : stage.kind === 'requeue' ? requeued.length
        : ['warmup', 'practice', 'dictation', 'sound', 'fluency', 'scene', 'derived'].includes(stage.kind) ? count : 1;
  if (run.stageCounts?.[stage.key] !== count || run.itemIndex >= limit) return null;
  return { ...run, dueCards, misses, requeued };
}
