import { buildSoundItems, nounsOf } from './guidedSound.js';
import { metIn } from './wortfeldPacing.js';
import { courseLexicon, nextAfter } from './finalCheck.js';
import { CURRICULUM_A11 } from '../../data/curricula/a11.js';

export const SCENE_PHASES = ['hear', 'meaning', 'say'];
export const sceneStep = (index) => `scene:${Math.floor(index / SCENE_PHASES.length) + 1}:${SCENE_PHASES[index % SCENE_PHASES.length]}`;

/** The legacy builder owns every draw and unchanged stage. Only input pacing changes. */
export function buildGuided(options, buildLegacy) {
  const { lektion } = options;
  const legacy = buildLegacy({ ...options, lektion: { ...lektion, flow: undefined } });
  const lines = lektion.dialog.lines.map((l) => l.de);
  const met = (word) => metIn(word.de || word.word, lines);
  const sceneWords = lektion.wortfeld.filter(met);
  const chunks = lektion.guided.chunks.map((chunk, index) => {
    const sourceLines = lektion.dialog.lines.slice(chunk.from, chunk.to);
    return {
      ...chunk,
      cue: chunk.say.line > 0 ? { ...lektion.dialog.lines[chunk.say.line - 1], index: chunk.say.line - 1 } : undefined,
      lines: lektion.dialog.lines.slice(chunk.from, chunk.to).map((l, i) => ({ ...l, index: chunk.from + i })),
      meaning: { ...chunk.meaning, id: `scene-${lektion.id}-${index + 1}`, type: 'multiple_choice', accepted: [chunk.meaning.answer],
        explanationDe: sourceLines.map((l) => `${l.speaker}: „${l.de}“`).join(' '),
        explanationEn: sourceLines.map((l) => `${l.speaker}: “${l.en}”`).join(' '),
      },
      say: { ...chunk.say, ...lektion.dialog.lines[chunk.say.line] },
    };
  });
  const byKind = (kind) => legacy.stages.find((s) => s.kind === kind);
  const part = (kind, n) => ({ ...byKind(kind), part: n });
  const soundItems = buildSoundItems(lektion, nounsOf([...CURRICULUM_A11.lektionen, ...(options.curriculum?.lektionen || [lektion])]));
  const read = lektion.guided.read;
  const stages = [
    ...legacy.stages.filter((s) => s.kind === 'warmup'),
    part('pretest', 1),
    { nr: 1, key: 'scene', kind: 'scene', part: 1, chunks, title: lektion.dialog.title, glossOpen: true },
    { ...part('wortfeld', 1), words: sceneWords },
    { nr: 3, key: 'sound', kind: 'sound', part: 1, items: soundItems },
    { nr: 3, key: 'read', kind: 'read', part: 1, ...read, glossary: lektion.wortfeld, words: lektion.wortfeld.filter((w) => !met(w)),
      items: read.questions.map((q, i) => ({ ...q, id: `read-${lektion.id}-${i + 1}`, type: 'multiple_choice', feedbackKey: 'read', accepted: [q.answer] })) },
    ...['notice', 'practice', 'derived', 'dictation'].map((kind) => part(kind, 2)),
    // Every line said from memory has a cue: the line before it, or for the scene's opening line the situation
    // (`setting`, `settingEn`; the main session's screen walk, Lektionen 4, 6, 10).
    { nr: 4, key: 'fluency', kind: 'fluency', part: 2, lines: chunks.map((c) => ({ ...c.say, cue: c.cue || { de: lektion.dialog.setting, en: lektion.dialog.settingEn } })) },
    part('speaking', 3), part('writing', 3), part('requeue', 3),
    ...(lektion.guided.check ? [{ nr: 7, key: 'check', kind: 'check', part: 3, next: nextAfter(options.curriculum, lektion),
      check: { ...lektion.guided.check, lexicon: courseLexicon(options.curriculum || { lektionen: [lektion] }) } }] : []),
    { ...part('recap', 3), nextHook: lektion.nextHook },
  ];
  return { ...legacy, flow: 'guided', stages };
}
