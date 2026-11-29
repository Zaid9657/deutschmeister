// Housing facts are authored on the turn; model sentences never decide meaning.
import { numberWordsToDigits } from './check.js';
import { fold } from './germanForms.js';

export const housingTask = turn => turn?.meaning?.domain === 'housing' ? turn.meaning : null;
export const roomNoun = noun => /^(?:küche|badezimmer|bad|wohnzimmer|schlafzimmer|zimmer|arbeitszimmer|kinderzimmer|esszimmer|flur)$/u.test(noun);
const elements = c => c.elems || [];
const pps = c => elements(c).filter(e => e.kind === 'pp' && !e.attr);
const members = n => n?.items ? n.items.flatMap(members) : n ? [n] : [];
const noUnknown = x => !x || typeof x !== 'object' || (!x.unknown?.length && Object.entries(x).every(([k,v]) => k === 'unknown' || (Array.isArray(v) ? v.every(noUnknown) : noUnknown(v))));
const denied = c => c.neg || elements(c).some(e => e.neg || e.np?.neg || (e.kind === 'adv' && ['nicht','nie','niemals'].includes(e.word)));
const number = w => /^\d+$/u.test(numberWordsToDigits(w)) ? Number(numberWordsToDigits(w)) : null;
const room = w => fold(w) === 'bad' ? 'badezimmer' : fold(w);
const ordinal = w => {
  const stem = fold(w).replace(/(?:en|em|er|es|e)$/u,'');
  const irregular = { erst:1, dritt:3, siebt:7, siebent:7, acht:8 };
  if (irregular[stem] !== undefined) return irregular[stem];
  const suffix=stem.endsWith('st') ? 'st' : stem.endsWith('t') ? 't' : null;
  const n=suffix ? number(stem.slice(0,-suffix.length)) : null;
  return n!==null && (n>=20 ? suffix==='st' : suffix==='t' && ![1,3,8].includes(n)) ? n : null;
};

// Surface equivalences, before the shared clause reader: currency typography,
// cardinal spelling, monthly unit, and the floor noun already supplied by the cue.
// Endings are retained: a faulty "im dritte" must still fail the grammar.
export function housingText(text) {
  return numberWordsToDigits(text)
    .replace(/€|\bEUR\b/giu,'Euro')
    .replace(/(\d+),(?:-|00)?(?=\s*Euro\b)/giu,'$1')
    .replace(/(?<!\p{L})(?:m(?:²|2)|qm)(?!\p{L}|\d)/giu,'Quadratmeter')
    .replace(/\bpro Monat\b/giu,'im Monat')
    .replace(/^(\p{L}+er|\d+\.)\s+(Stock|Stockwerk)([.!]?)$/iu,(all,w,noun,end)=>{
      const n=/^\d+\.$/u.test(w) ? Number(w.slice(0,-1)) : ordinal(w);
      return n===null ? all : `Im ${n}. ${noun}${end}`;
    })
    .replace(/(?<!\p{L})(im|in dem|auf dem)\s+(\p{L}+en|\d+\.)(?=\s*(?:[.!?,]|$))/giu,'$1 $2 Stock')
    .replace(/(?<!\p{L})(\p{L}+(?:en|er))(?=\s+(?:Stock|Stockwerk)\b)/giu,(w) => {
      const n=ordinal(w); return n === null ? w : n+'.';
    });
}

// Diagnose only after the corrected phrase has a complete housing reading.
export function housingFloorRepairs(text) {
  const out=[];
  const article=text.replace(/\b(in|auf)\s+(\p{L}+en|\d+\.)\s+(Stock|Stockwerk)\b/giu,'$1 dem $2 $3');
  if (article!==text) out.push(article);
  const ending=text.replace(/\b(im|in dem|auf dem)\s+(\p{L}+|\d+)\s+(Stock|Stockwerk)\b/giu,(all,prep,word,noun)=>{
    const n=number(word);
    // Regular suffixes cannot replace the irregular stems or the t/st boundary.
    const stem=fold(word).replace(/(?:st|t)(?:en|em|er|es|e)$/u,'');
    const regular=stem!==fold(word) ? (stem==='ein' ? 1 : number(stem)) : null;
    const value=n ?? (ordinal(word)===null ? regular : null);
    return value===null ? all : `${prep} ${value}. ${noun}`;
  });
  if (ending!==text) out.push(ending);
  return out;
}
const nounPronoun = (noun, turn, readings) => {
  const g=(readings?.(noun) || turn.lexicon?.genders?.get?.(fold(noun)))?.filter(gender => gender !== 'pl');
  return g?.length === 1 ? {der:'er',die:'sie',das:'es'}[g[0]] : null;
};
const subject = (c, noun, turn, readings) => {
  if (c.subj?.head === fold(noun)) return true;
  const p=nounPronoun(noun,turn,readings);
  return p && c.subj?.head === p && c.subj.formal !== true && c.reading?.persons?.includes('er');
};
const present = c => !c.perfect && !c.past && !c.modal && !c.passive;
const plain = c => !c.question && present(c);
const only = (c, allowed) => elements(c).every(e => allowed.includes(e) || (e.kind === 'adv' && e.word === 'bitte'));

/** yes / a named fault / null (unverified), over a complete grammatical reading. */
export function housingMeaning(turn, sentences, readings) {
  const q=housingTask(turn);
  if (!q || !sentences || !noUnknown(sentences)) return null;
  if (sentences.some(s=>s.clauses.some(c=>c.reading?.persons?.length===1 && c.reading.persons[0]==='du'))) return 'address';
  const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
  if (!clauses.length) return 'missing';
  if (clauses.some(denied)) return 'task';
  if (q.oneSentence && sentences.length !== 1) return 'task';
  if (clauses.some(c=>c.subj?.adjs?.length)) return null;
  const answer = result => result === 'yes' && q.oneSentence && clauses.every(c=>c.frag) ? 'missing' : result;
  if (q.act === 'askRent') {
    if (!q.subject || clauses.length !== 1) return null;
    const c=clauses[0], monthly=pps(c).filter(p=>p.prep==='in' && p.np.head==='monat');
    const targets=pps(c).filter(p=>p.prep==='für');
    const times=elements(c).filter(e=>e.kind==='time' && e.period==='monat' && !e.month);
    if (!present(c)) return null;
    if (!c.question) return 'task';
    if (!only(c,[c.subj,c.acc,...monthly,...times,...targets])) {
      return c.wh && (c.subj?.head === fold(q.subject) || c.acc?.head === 'zimmer') ? 'task' : null;
    }
    if (targets.some(p=>p.np.adjs?.length)) return null;
    if (targets.some(p=>p.np.head!==fold(q.subject))) return 'word';
    if (c.lemma === 'kosten' && ['was','wie viel'].includes(c.wh?.word)) return c.subj?.head === 'miete' || subject(c,q.subject,turn,readings) ? 'yes' : 'word';
    if (c.lemma === 'sein' && ['wie','wie hoch','wie viel'].includes(c.wh?.word)) return c.subj?.head === 'miete' ? 'yes' : 'task';
    if (c.subj?.head === fold(q.subject) || c.acc?.head === 'zimmer') return 'task';
    return null;
  }
  if (clauses.some(c=>c.question || (!c.frag && !plain(c)))) return null;
  if (q.act === 'number') {
    if (!Number.isFinite(q.value) || !q.subject) return null;
    const unit={rent:'euro',rooms:'zimmer',size:'quadratmeter'}[q.measure];
    if (!unit) return null;
    for (const c of clauses) {
      const value = c.frag ? elements(c).find(e=>e.kind==='np'||e.kind==='num') : c.acc || c.pred;
      if (!value || value.list || value.adjs?.length) return null;
      if (!c.frag) {
        const kind = q.measure === 'rent' ? (c.lemma==='kosten' && subject(c,q.subject,turn,readings)) || (['sein','betragen'].includes(c.lemma) && c.subj?.head==='miete') || (c.lemma==='sein' && c.subj?.head==='das')
          : q.measure === 'rooms' ? (c.lemma==='haben' && subject(c,q.subject,turn,readings)) || (c.lemma==='geben' && c.subj?.head==='es')
            : ['sein','haben'].includes(c.lemma) && subject(c,q.subject,turn,readings);
        if (!kind) {
          if (([c.acc?.head,c.pred?.head].includes(fold(q.subject)) && c.subj?.amount) || (c.pred?.head === 'miete' && c.subj?.amount)) return 'verb';
          if (c.subj?.head === 'sie' && c.reading?.persons?.includes('sie')) return 'verb';
          if (c.lemma === 'kosten' && nounPronoun(q.subject,turn,readings) && ['er','sie','es'].includes(c.subj?.head)) return 'word';
          return null;
        }
      }
      const monthly=elements(c).filter(e=>e.kind==='time' && e.period==='monat' && !e.month);
      const size=elements(c).filter(e=>e.kind==='adj' && e.words?.length===1 && e.words[0]==='gross' && !e.degree?.length);
      if ((q.measure!=='rent' && monthly.length) || (q.measure!=='size' && size.length)
        || !only(c,[c.subj,value,...monthly,...size])) return null;
      const n=number(value.amount ?? (value.kind==='num'?value.head:''));
      if (n === null) return null;
      if (value.kind!=='num' && value.head!==unit) return 'word';
      if (n!==q.value) return 'word';
    }
    return answer('yes');
  }
  if (q.act === 'rooms') {
    if (!Array.isArray(q.rooms) || !q.rooms.length || !q.subject) return null;
    const wanted = new Set(q.rooms.map(room));
    const said=[];
    for (const c of clauses) {
      const there=c.lemma==='sein' && elements(c).some(e=>e.kind==='adv' && ['da','dort','hier'].includes(e.word));
      const inventory=c.frag ? elements(c).filter(e=>e.combos) : c.acc ? [c.acc] : there ? [c.subj] : [];
      const frame=c.frag || (c.lemma==='haben' && subject(c,q.subject,turn,readings)) || (c.lemma==='geben' && c.subj?.head==='es')
        || (c.lemma==='brauchen' && c.subj?.head==='ich') || there;
      if (!frame) {
        if (c.lemma === 'haben' && (c.acc?.head === fold(q.subject) || (c.subj?.head === 'sie' && c.reading?.persons?.includes('sie')))) return 'verb';
        return null;
      }
      const location=pps(c).filter(p=>p.prep==='in' && p.c.includes('d') && p.np.head===fold(q.subject) && !p.np.adjs?.length);
      const adverbs=there ? elements(c).filter(e=>e.kind==='adv' && ['da','dort','hier'].includes(e.word)) : [];
      if (!inventory.length || !only(c,[c.subj,...inventory,...location,...adverbs])) return null;
      if (inventory.some(n=>n.or) || c.joined==='oder') return 'task';
      for (const n of inventory.flatMap(members)) {
        if (n.adjs?.length || n.kind!=='np') return null;
        // This is a set task, so counts other than one add unasked information.
        if (n.amount && number(n.amount)!==1) return null;
        said.push(room(n.head));
      }
    }
    if (new Set(said).size!==said.length) return 'word';
    return answer(said.length===wanted.size && said.every(n=>wanted.has(n)) ? 'yes' : 'word');
  }
  if (q.act === 'floor') {
    if (!Number.isInteger(q.floor) || q.floor<0) return null;
    for (const c of clauses) {
      const ownFlat=q.subject==='ich' && c.lemma==='sein' && c.subj?.head==='wohnung' && c.subj.det==='mein';
      const resident=q.resident ? subject(c,q.resident,turn,readings) : c.subj?.head===fold(q.subject);
      if (!c.frag && !ownFlat && !(c.lemma==='wohnen' && resident)) {
        return q.resident && nounPronoun(q.resident,turn,readings) && c.lemma==='wohnen' && ['ich','er','sie','es'].includes(c.subj?.head) ? 'word' : null;
      }
      const places=pps(c);
      const below=elements(c).filter(e=>e.kind==='adv' && e.word==='unten');
      if (places.length!==1 || !only(c,[c.subj,...places,...below])) return null;
      const p=places[0], n=p.np;
      if (!['in','auf'].includes(p.prep)) return null;
      if (!p.c.includes('d')) return 'article';
      if (!['stock','stockwerk','erdgeschoss'].includes(n.head)) return null;
      const floor=n.head==='erdgeschoss' ? (n.adjs?.length ? null : 0)
        : n.adjs?.length===1 && /^#\d+$/u.test(n.adjs[0]) ? Number(n.adjs[0].slice(1)) : null;
      if (floor===null) return null;
      if (n.head!=='erdgeschoss' && floor===0) return 'word';
      if (below.length && floor!==0) return null;
      if (floor!==q.floor) return 'word';
    }
    return answer('yes');
  }
  return null;
}
