import { fold } from './germanForms.js';

export const familyTask = turn => turn?.meaning?.domain === 'family' ? turn.meaning : null;
const equivalent = new Map([
 ['grossmutter','oma'],['grossvater','opa'],['mama','mutter'],['papa','vater'],['mutti','mutter'],['vati','vater'],
 ['froh','glücklich'],['fröhlich','glücklich'],['unglücklich','traurig'],['dame','frau'],['herr','mann'],
]);
const names = new Map([
 ['grossmutter',['die']],['grossvater',['der']],['grosseltern',['pl']],['eltern',['pl']],
 ['foto',['das']],['fotos',['pl']],['familienfoto',['das']],['familienbild',['das']],
 ['haar',['das']],['haare',['pl']],['dame',['die']],['herr',['der']],['mama',['die']],['papa',['der']],['mutti',['die']],['vati',['der']],
]);
export const familyNoun = noun => names.get(fold(noun));
const entry = value => equivalent.get(fold(value)) || fold(value);
const own = n => !n?.of && (n?.detKind!=='poss' || n.det==='mein');
const firstRelative = n => n?.det==='mein' && !n.of;
const listed = (n) => n?.items || (n ? [n] : []);
const hasCase = (n, expected) => n.combos?.some(slot=>slot.c===expected);
const equalNames = (one,two) => one.length === two.length && new Set(one).size === one.length && one.every(n=>two.includes(n));
const negatives = ['nicht','gar nicht','nie','niemals'];
const negated = (c, exempt) => c.neg || c.elems.some(e=>e!==exempt && (e.neg || e.np?.neg || e.degree==='nicht' || negatives.includes(e.word)));
const allKnown = x => !x || typeof x!=='object' || (!x.unknown?.length && Object.entries(x).every(([k,v])=>k==='unknown' || (Array.isArray(v) ? v.every(allKnown) : allKnown(v))));
const allowed = (c,uses) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['hier','da','dort','bitte','auch','sehr','wirklich','ganz','ja','denn','eher','links','rechts','jetzt','gerade','leider'].includes(e.word) && !e.neg);
export const familyMassNoun = noun => fold(noun)==='haar';
export const familyNickname = noun => ['mama','papa','mutti','vati','oma','opa'].includes(fold(noun));
const hair = n => ['haar','haare'].includes(n?.head);
const female = q => ['Frau','Tante','Mutter','Schwester','Oma'].includes(q.person) || q.pronoun==='sie';
const pointedPerson = q => female(q)?'frau':'mann';
const photoLocations = c => c.elems.filter(e=>e.kind==='pp' && ['auf','in'].includes(e.prep) && e.c==='d'
  && ['foto','bild','familienfoto','familienbild'].includes(e.np.head));
const pointedPronoun = (q,n) => n?.kind==='pron' && n.formal!==true
  && (female(q) ? ['sie','die'] : ['er','der']).includes(n.head);
const describes = c => ['sein','aussehen'].includes(c.lemma);
const singularPerson = c => c.reading?.persons?.includes('er');
const opposite = new Map([['klein','gross'],['gross','klein'],['traurig','glücklich'],['glücklich','traurig'],['lang','kurz'],['kurz','lang']]);

function adjectiveFact(trait, value) {
 const target=fold(value);
 const other=opposite.get(target);
 const assertions=[trait,...(trait.linked || [])];
 if (assertions.some(a=>a.join==='oder'
   || entry(a.word)===target && a.neg || entry(a.word)===other && !a.neg)) return 'word';
 if (assertions.some(a=>entry(a.word)===target && !a.neg)) return 'yes';
 return assertions.some(a=>entry(a.word)===other && a.neg) ? 'compatible' : 'word';
}

function who(q,c) {
 if (c.past || c.perfect || negated(c)) return 'task';
 if (!c.question || !['sein','dasein'].includes(c.lemma) || c.wh?.word!=='wer') return c.question ? 'task' : null;
 if (!c.reading?.persons?.includes('er')) return 'agreement';
 const photo=photoLocations(c);
 if (photo.length!==c.elems.filter(e=>e.kind==='pp').length) return 'word';
 const target = c.subj?.head==='wer' ? c.pred : c.subj;
 if (!target && !photo.length && c.lemma!=='dasein') return 'missing';
 if (target?.list) return 'word';
 if (target && !hasCase(target,'n')) return 'article';
 if (target && !pointedPronoun(q,target) && !['das','person',pointedPerson(q)].includes(entry(target.head))) return 'word';
 return allowed(c,[c.subj,c.pred,...photo]) ? 'yes' : null;
}

function relative(q,c) {
 if (c.question || c.past || c.perfect || negated(c)) return 'task';
 const goal = fold(q.person);
 if (c.frag) {
  const relative=c.elems.find(e=>e.kind==='np');
  if (!relative) return null;
  if (relative.list || entry(relative.head)!==goal || !own(relative)) return 'word';
  if (!hasCase(relative,'n')) return 'article';
  return allowed(c,[relative]) ? 'yes' : null;
 }
 if (c.lemma!=='sein') return null;
 if (!singularPerson(c)) return 'agreement';
 const pointer=c.subj?.kind==='pron' || ['frau','mann','person'].includes(entry(c.subj?.head));
 const relation=pointer ? c.pred : c.subj;
 const pointed=pointer ? c.subj : c.pred;
 if (relation?.list || pointed?.list || entry(relation?.head)!==goal || !own(relation)) return 'word';
 if (!hasCase(relation,'n')) return 'article';
 const photos = photoLocations(c);
 if (pointed && !pointedPronoun(q,pointed) && !['das','es',pointedPerson(q),'person'].includes(entry(pointed.head))) return 'word';
 const present = c.elems.some(e=>e.kind==='adv' && ['hier','da','dort'].includes(e.word));
 if (!pointed && !photos.length && !present) return 'missing';
 if (!firstRelative(relation) && relation.detKind==='poss' || relation.det==='ein') return 'word';
 return allowed(c,[relation,pointed,...photos]) ? 'yes' : null;
}

function person(q,c) {
 const n=c.subj;
 return !n?.list && (pointedPronoun(q,n)
   || n && [fold(q.person),pointedPerson(q),'person'].includes(entry(n.head)) && own(n) && n.det!=='ein');
}

function describe(q,c) {
 if (c.question || c.past || c.perfect) return 'task';
 const trait=c.elems.find(e=>e.kind==='adj' || e.kind==='adv' && entry(e.word)===fold(q.trait));
 if (c.frag) return trait && adjectiveFact(trait,q.trait)==='yes' ? 'missing' : 'word';
 if (!person(q,c)) return 'word';
 if (!singularPerson(c)) return 'agreement';
 if (negated(c,trait)) return 'task';
 if (c.lemma==='freuen' && fold(q.trait)==='glücklich' && c.refl?.head==='sich') {
  return allowed(c,[c.subj,c.refl,...photoLocations(c)]) ? 'yes' : null;
 }
 if (!describes(c) || !trait) return null;
 const today = c.elems.filter(e=>e.kind==='time' && e.rel==='heute' && !e.part && e.h===undefined);
 return allowed(c,[c.subj,trait,...photoLocations(c),...today]) ? adjectiveFact(trait,q.trait) : null;
}

const sameHairOwner = (q,n) => !n.list && (!n.of || entry(n.of)===fold(q.person))
  && (n.detKind!=='poss' || n.det===(q.pronoun==='sie'?'ihr':'sein') && !n.formalDet);

function describeHair(q,c) {
 if (c.question || c.past || c.perfect) return 'task';
 if (c.frag) return 'missing';
 const pluralPointer=c.subj?.head==='die' && c.subj.kind==='pron' && c.reading?.persons?.includes('sie');
 if (describes(c) && (hair(c.subj) || c.subj?.head==='es' || pluralPointer)) {
  const n=c.subj;
  if (!sameHairOwner(q,n)) return 'word';
  const trait=c.elems.find(e=>e.kind==='adj' || e.kind==='adv' && ['lang','kurz'].includes(e.word));
  if (!trait) return 'missing';
  const owners = c.elems.filter(e=>e.kind==='pp' && e.prep==='von');
  if (owners.some(e=>entry(e.np.head)!==fold(q.person) || !own(e.np))) return 'word';
  if (negated(c,trait)) return 'task';
  return allowed(c,[n,trait,...owners,...photoLocations(c)]) ? adjectiveFact(trait,q.trait) : null;
 }
 if (!['haben','tragen'].includes(c.lemma)) return null;
 if (!person(q,c) || !hair(c.acc) || !sameHairOwner(q,c.acc)) return 'word';
 if (!singularPerson(c)) return 'agreement';
 const worn = c.lemma==='tragen' ? c.elems.find(e=>['adj','adv'].includes(e.kind) && ['lang','kurz'].includes(e.word)) : null;
 if (negated(c,worn)) return 'task';
 const lengths=(c.acc.adjs || []).filter(a=>['lang','kurz'].includes(a));
 const stated=worn && adjectiveFact(worn,q.trait);
 if (stated==='word' || lengths.some(length=>length!==q.trait) || !lengths.length && !stated) return 'word';
 if (!allowed(c,[c.subj,c.acc,worn,...photoLocations(c)])) return null;
 return lengths.length ? 'yes' : stated;
}

function pair(q,clauses,text) {
 const supplied=[];
 const explicit=[];
 let collective=0;
 const expected=q.people.map(fold);
 for (const [i,c] of clauses.entries()) {
  if (c.question || c.past || c.perfect || negated(c)) return 'task';
  const previous = clauses[i-1];
  if (c.frag && c.joined==='und' && previous?.lemma==='sein' && previous.pred
    && ['das','es'].includes(previous.subj?.head) && !previous.reading?.persons?.includes('sie')) return 'agreement';
  const subject = c.subj;
  const pointer = !subject?.list && subject?.formal!==true && ['das','es','sie'].includes(subject?.head);
  const here=c.elems.some(e=>e.kind==='adv' && ['hier','da','dort'].includes(e.word));
  const photo=photoLocations(c).length;
  const seen=c.lemma==='sehen' && (subject?.head==='ich' || subject?.head==='man' && photo
    || subject?.head==='sie' && subject.formal===true && (here || photo));
  const found = c.frag ? c.elems.find(e=>e.kind==='np') : seen ? c.acc : pointer ? c.pred : subject;
  if (!found || !c.frag && !seen && !['sein','dasein'].includes(c.lemma)) return null;
  if (found.or || listed(found).some(n=>!own(n))) return 'word';
  const object = seen || c.frag && c.joined==='und' && previous?.lemma==='sehen';
  if (listed(found).some(n=>!hasCase(n,object ? 'a' : 'n'))) return 'article';
  const named=listed(found).map(n=>entry(n.head)).flatMap(n=>{
   if (n==='eltern' || n==='grosseltern') {
    collective++;
    return n==='eltern' ? ['mutter','vater'] : ['oma','opa'];
   }
   explicit.push(n);
   return [n];
  });
  if (named.some(n=>!expected.includes(n))) return 'word';
  if (!c.frag && !seen && named.length>1 && !c.reading?.persons?.includes('sie')) return 'agreement';
  const directions = c.elems.filter(e=>e.kind==='adv' && ['links','rechts'].includes(e.word) && !e.degree);
  if (!allowed(c,[subject,c.pred,found,...directions,...photoLocations(c)])) return null;
  supplied.push(...named);
 }
 // Naming both people after the collective noun explains the same pair.
 const explainsPair=collective===1 && text.includes(',') && equalNames(explicit,expected);
 return equalNames(supplied,expected) || explainsPair ? 'yes' : 'missing';
}

export function familyMeaning(turn,sentences,text='') {
 const q=familyTask(turn);
 if (!q || !sentences || !allKnown(sentences)) return null;
 const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
 if (q.act==='pair' && clauses.length) return pair(q,clauses,text);
 if (!clauses.length) return 'missing';
 if (q.act==='describe' || q.act==='hair') {
  if (sentences.length!==1 || clauses.length>2) return null;
  const findings=clauses.map(c=>q.act==='describe' ? describe(q,c) : describeHair(q,c));
  const fault=findings.find(result=>result && result!=='yes' && result!=='compatible');
  if (fault) return fault;
  return findings.includes('yes') && findings.every(Boolean) ? 'yes' : null;
 }
 if (clauses.length!==1) return null;
 if (q.act==='askWho') return who(q,clauses[0]);
 if (q.act==='identify') return relative(q,clauses[0]);
 return null;
}
