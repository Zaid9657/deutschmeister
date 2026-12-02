// Communicative meanings for a route. These inspect parsed constituents, never
// accepted sentences. A later situation adds its own domain with the same contract.
import { fold } from './germanForms.js';

export const routeTask = (turn) => turn?.meaning?.domain === 'route' ? turn.meaning : null;
const STOP = new Set(['haltestelle', 'strassenbahnhaltestelle']);
const DIRECTIONS = new Set(['links', 'rechts', 'geradeaus']);
const allowedAdverbs = new Set(['bitte', 'zuerst', 'erst', 'dann', 'danach', 'jetzt', 'hier', 'da', 'dort', 'auch', 'direkt', ...DIRECTIONS, 'nach links', 'nach rechts']);
const elements = (c) => c.elems || [];
const pps = (c) => elements(c).filter(e => e.kind === 'pp' && !e.attr);
const advs = (c) => elements(c).filter(e => e.kind === 'adv').map(e => e.word);
const subject = (c, who) => c.subj?.head === who;
const formal = (c) => subject(c, 'sie') && c.subj.formal !== false && c.reading?.persons?.includes('sie');
const direct = (c) => formal(c) && !c.wh && !c.modal && !c.perfect && !c.past;
const to = (c, noun) => pps(c).some(e => e.prep === 'zu' && e.c === 'd' && e.np.head === fold(noun));
const atPlace = (p, place) => place && p.prep === place.prep && p.c === 'd' && p.np.head === fold(place.noun);
const at = (c, place) => pps(c).some(p => atPlace(p, place));
const direction = (c) => advs(c).filter(w => DIRECTIONS.has(w) || /^nach (links|rechts)$/u.test(w)).map(w => w.replace(/^nach /u, ''));
const denied = (c) => c.neg || elements(c).some(e => e.neg || e.np?.neg || (e.kind === 'adv' && /^(nicht|nie|niemals)$/u.test(e.word)));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const noUnknown = (x) => !x || typeof x !== 'object' || (!x.unknown?.length && Object.entries(x).every(([k, v]) => k === 'unknown' || (Array.isArray(v) ? v.every(noUnknown) : noUnknown(v))));


function routeSequence(clauses) {
  const events = [];
  for (const c of clauses) {
    const dirs = direction(c), a = advs(c);
    if (!dirs.length) continue;
    const first = a.some(w => ['zuerst', 'erst'].includes(w));
    const next = a.some(w => ['dann', 'danach'].includes(w));
    if (dirs.length > 1 && (first || next)) return null;
    if (first && next) return null;
    for (const d of dirs) events.push({ direction: d, order: first ? 0 : next ? 1 : null });
  }
  return events;
}

/** yes / named task fault / null (unverified). The complete parsed answer must fit. */
export function routeMeaning(turn, sentences) {
  const q = routeTask(turn);
  if (!q || !sentences) return null;
  if (['direction', 'route'].includes(q.act) && (!Array.isArray(q.steps) || !q.steps.length)) return null;
  if (q.act === 'direction' && q.heardSteps?.length > 1
    && (!Number.isInteger(q.focus) || q.focus < 0 || q.focus >= q.heardSteps.length || q.steps[0] !== q.heardSteps[q.focus])) return null;
  if (['stop', 'place'].includes(q.act) && (!q.place?.prep || !q.place?.noun || (q.act === 'place' && !q.subject))) return null;
  const all = sentences.flatMap(s => s.clauses);
  if (!noUnknown(sentences)) return null;
  if (all.some(c => elements(c).some(e => e.head === 'du' || e.head === 'dir' || e.head === 'dich')
    || (c.reading?.persons?.length === 1 && c.reading.persons[0] === 'du')
    || /^(entschuldige|entschuldige bitte|sag mal)$/u.test(c.around || ''))) return 'address';
  const clauses = all.filter(c => !c.around);
  if (!clauses.length) return 'task';
  if (clauses.some(denied)) return 'task';
  if (q.oneSentence && sentences.length !== 1) return 'task';
  if (q.act !== 'askWay' && sentences.some(s => s.stop === '?')) return 'task';
  // Only a verified fragment gets the sentence prompt; a wrong fact keeps its fault.
  const answer = result => result === 'yes' && q.oneSentence && clauses.every(c => c.frag) ? 'missing' : result;
  // Added content whose meaning is not part of this domain stays unverified.
  if (clauses.some(c => advs(c).some(w => !allowedAdverbs.has(w))
    || [c.subj, c.acc, c.dat, ...pps(c).map(p => p.np)].some(np => np?.adjs?.length))) return null;
  if (q.act === 'askWay') {
    // Extra location facts or modifiers are not facts this task provides.
    if (clauses.some(c => c.subj?.adjs?.length || c.acc?.adjs?.length
      || pps(c).length > 1 || pps(c).some(p => p.prep !== 'zu'))) return null;
    if (!q.target || clauses.some(c => c.perfect || (c.past && !c.polite))) return null;
    const type = c => c.wh?.word === 'wie' && c.lemma === 'kommen' && subject(c, 'ich') && (!c.modal || c.modal === 'können') ? 'to'
      : c.wh?.word === 'wo' && ['sein', 'liegen', 'stehen'].includes(c.lemma) && !c.modal ? 'at'
        : c.wh?.word === 'wo' && c.lemma === 'gehen' && subject(c, 'es') && !c.modal ? 'to'
          : c.wh?.word === 'wo' && c.lemma === 'finden' && subject(c, 'ich') && (!c.modal || c.modal === 'können') ? 'find'
            : c.lemma === 'suchen' && subject(c, 'ich') && !c.wh && (!c.modal || ['möchten', 'müssen'].includes(c.modal)) ? 'find'
              : ['sagen', 'zeigen', 'erklären'].includes(c.lemma) && formal(c) && c.dat?.head === 'mir'
              && c.acc?.head === 'weg' && (!c.modal || c.modal === 'können') ? 'to' : null;
    if (clauses.some(c => !type(c))) return null;
    const answers = c => type(c) === 'at' ? c.subj?.head === fold(q.target)
      : type(c) === 'find' ? c.acc?.head === fold(q.target) : to(c, q.target);
    return answer(clauses.every(answers) ? 'yes' : 'word');
  }
  if (q.act === 'direction' || q.act === 'route') {
    if (clauses.some(c => !c.frag && (c.lemma !== 'gehen' || c.perfect || c.past
      || (q.act === 'route' ? !direct(c) : (!(formal(c) || subject(c, 'ich')) || (c.modal && !['müssen', 'sollen', 'können'].includes(c.modal))))))) return null;
    if (clauses.some(c => c.acc || c.dat || pps(c).some(p => !atPlace(p, q.at)
      && (p.prep !== 'zu' || p.np.head !== fold(q.target || ''))))) return null;
    const events = routeSequence(clauses);
    if (!events) return null;
    if (events.length === 1) {
      const event = events[0];
      if (q.act === 'direction' && q.heardSteps?.length > 1 && event.order !== null && event.order !== q.focus) return 'word';
      return answer(same([event.direction], q.steps) ? 'yes' : 'word');
    }
    if (events.length === 2 && events.some(e => e.order !== null)) {
      const explicit = events.filter(e => e.order !== null);
      if (explicit.length === 2 && explicit[0].order === explicit[1].order) return 'word';
      const ordered = events.map((e, i) => ({ ...e, order: e.order ?? 1 - events[1 - i].order })).sort((a, b) => a.order - b.order);
      const said = ordered.map(e => e.direction);
      return answer(same(said, q.steps) || (q.heardSteps && same(said, q.heardSteps)) ? 'yes' : 'word');
    }
    // Without sequencing language, "straight ahead and left" may describe a
    // diagonal or two steps. Do not pretend the order was verified.
    return events.length ? null : 'missing';
  }
  if (q.act === 'stop' || q.act === 'place') {
    const genders = turn.lexicon?.genders?.get?.(fold(q.subject || ''));
    const pronoun = genders?.length === 1 ? { der: 'er', die: 'sie', das: 'es' }[genders[0]] : null;
    const stop = (c) => (q.act === 'place' ? (subject(c, fold(q.subject))
      || (pronoun && subject(c, pronoun) && c.subj.formal !== true && c.reading?.persons?.includes('er')))
      : STOP.has(c.subj?.head) || (subject(c, 'sie') && c.subj.formal !== true && c.reading?.persons?.includes('er')))
      && ['sein', 'liegen', 'stehen'].includes(c.lemma) && !c.question && !c.modal && !c.perfect && !c.past;
    const tram = (c) => q.act === 'stop' && c.subj?.head === 'strassenbahn' && c.lemma === 'halten' && !c.question && !c.modal && !c.perfect && !c.past;
    const locationFragment = c => c.frag && elements(c).every(e => e.kind === 'pp' || (e.kind === 'adv' && e.word === 'bitte'));
    if (!clauses.every(c => stop(c) || tram(c) || locationFragment(c))) return null;
    // An opposite or additional location cannot prove the requested fact.
    if (clauses.some(c => pps(c).length !== 1 || c.acc || c.dat)) return null;
    if (clauses.some(c => pps(c)[0].np.head !== fold(q.place.noun))) return 'word';
    if (clauses.some(c => pps(c)[0].prep === q.place.prep && pps(c)[0].c !== 'd')) return 'article';
    // A different local relation to the same place is not the supplied fact.
    return clauses.every(c => at(c, q.place)) ? answer('yes') : null;
  }
  if (q.act === 'transport') {
    if (!q.vehicle || !q.target) return null;
    if (!clauses.every(c => ['nehmen', 'fahren'].includes(c.lemma) && direct(c))) return null;
    const vehicle = c => c.lemma === 'nehmen' ? c.acc?.head === fold(q.vehicle)
      : pps(c).some(p => p.prep === 'mit' && p.c === 'd' && p.np.head === fold(q.vehicle));
    if (clauses.some(c => !vehicle(c))) return 'word';
    const destinations = c => pps(c).filter(p => !(c.lemma === 'fahren' && p.prep === 'mit'));
    if (clauses.some(c => destinations(c).length > 1 || destinations(c).some(p => p.prep !== 'zu')
      || (c.lemma === 'fahren' && pps(c).filter(p => p.prep === 'mit').length !== 1)
      || c.dat || (c.lemma === 'fahren' && c.acc))) return null;
    return answer(clauses.every(c => !destinations(c).length || to(c, q.target)) ? 'yes' : 'word');
  }
  return null;
}
