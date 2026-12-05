import { linkedPredicateConflict } from './predicateFacts.js';
import {fold} from './germanForms.js';

export const partyTask = turn => turn?.meaning?.domain === 'party' ? turn.meaning : null;
const nouns=new Map([
 ['eier',['pl']],['nudeln',['pl']],['kartoffeln',['pl']],['pasta',['die']],['obst',['das']],
 ['schokolade',['die']],['fisch',['der']],['reis',['der']],['käse',['der']],['essen',['das']],
 ['apfelsaft',['der']],['orangensaft',['der']],['traubensaft',['der']],
]);
export const partyNoun = noun => nouns.get(fold(noun));
export function partyText(text,task) {
 if (task.act==='past' && task.verb==='trinken') {
  // The contracted meal adjunct occupies the same clause position as dabei.
  return text.replace(/(?<!\p{L})(?:[Zz]um|[Bb]eim)\s+Essen(?!\p{L})/gu, (_phrase,offset)=>offset===0 ? 'Dabei' : 'dabei');
 }
 if (task.act==='taste') return text.replace(/^(?:Ich finde|Wir finden),\s*(?=\p{L})/iu,'');
 if (task.act==='past' && task.context) {
  const front=text.match(/^Das hat (\p{Lu}[\p{L}-]*) (.+)$/u);
  return front ? `${front[1]} hat das ${front[2]}` : text;
 }
 if (task.act!=='leave') return text;
 // A final timing clarification belongs with the departure it specifies.
 const timing=text.match(/^(.+?\s)((?:weg|los)?gegangen|verlassen),\s*(?:und zwar|also)\s+(früh|spät)([.!]?)$/iu);
 if (timing) return `${timing[1]}${timing[3]} ${timing[2]}${timing[4]}`;
 const front=text.match(/^((?:(?:Schon|Sehr) )?früh (?:gegangen|weggegangen|losgegangen)) (ist|sind) (\p{Lu}[\p{L}-]*(?: und \p{Lu}[\p{L}-]*)?)([.!]?)$/iu);
 if (!front) return text;
 const [,predicate,verb,person,stop]=front;
 return `${person} ${verb} ${predicate[0].toLocaleLowerCase('de')}${predicate.slice(1)}${stop}`;
}
const kinds=new Map([['ei','eier'],['kartoffel','kartoffeln'],['nudel','nudeln'],['pasta','nudeln'],['apfelsaft','saft'],['orangensaft','saft'],['traubensaft','saft']]);
const pleasant=['lecker','gut','köstlich'];
const unpleasant=['schlecht','eklig','ungeniessbar'];
const know = v => !v || typeof v!=='object' || (!v.unknown?.length && Object.entries(v).every(([k,x])=>k==='unknown' || (Array.isArray(x)?x.every(know):know(x))));
const denial=['nicht','leider nicht','gar nicht','überhaupt nicht','noch nicht','nicht mehr','nie','niemals'];
const negative = c => c.neg || c.elems.some(e=>e.neg || e.np?.neg || denial.includes(e.word)
  || (Array.isArray(e.degree) ? e.degree.includes('nicht') : denial.includes(e.degree)));
const allowed = (c,uses,more=[]) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['auch','schon','noch','wirklich','leider','gern','gerne','sehr','sogar',...more].includes(e.word) && !e.neg);
const qualifyTime = c => c.elems.filter(e=>e.kind==='time');
const subject=(c,q)=>fold(q.person)==='ich'
  ? !c.subj?.or && (['ich','wir'].includes(c.subj?.head) || c.subj?.items?.some(n=>n.head==='ich'))
  : !c.subj?.list && c.subj?.head===fold(q.person);
const canonical=head=>kinds.get(head)||head;
const pp = (c,prep) => c.elems.filter(e=>e.kind==='pp' && e.prep===prep);
// A purchase may include where it happened. Only a static, affirmative shop
// location is incidental. Its noun must never count as one of the purchases.
const shopPrepositions = new Map([
 ['supermarkt','in'], ['laden','in'], ['geschäft','in'], ['bäckerei','in'],
 ['metzgerei','in'], ['markt','auf'], ['wochenmarkt','auf'],
]);
const shopLocation = e => e.kind==='pp' && !e.neg && !e.np.neg && !e.np.list
 && shopPrepositions.get(e.np.head)===e.prep && e.np.combos?.some(form=>form.c==='d');
const partyNouns=['fest','party','feier'];
const partyContext = c => c.elems.filter(e=>e.kind==='pp' && ['auf','bei','für','zu'].includes(e.prep) && partyNouns.includes(e.np.head));
const foodHeads = n => n?.heads || (n ? [n.head] : []);
const anchoredSubject = (c,q) => c.subj?.kind==='pron' && c.subj.head===q.actorPronoun && c.reading?.persons?.includes('er');
function identifiedPerson(c) {
 if (c.lemma!=='sein' || c.perfect || c.question || c.modal || negative(c)) return null;
 if (c.elems.length!==2 || !c.reading?.persons?.includes('er')) return null;
 if (!c.elems.some(e=>e.kind==='pron' && e.head==='das')) return null;
 return c.elems.find(e=>e.kind==='name')?.head;
}

function past(q,clauses) {
 const supplied=[];
 const expected=q.things.map(fold).map(canonical);
 let verbShown=false;
 let cookNamed=false;
 for (const c of clauses) {
  if (q.context && !cookNamed) {
   const identity=identifiedPerson(c);
   if (identity) {
    if (identity!==fold(q.person)) return 'actor';
    cookNamed=true;
    continue;
   }
  }
  // A related taste comment can follow an already stated cooking action.
  if (cookNamed && verbShown && [false,true].some(negative=>taste({thing:q.things[0],pronoun:'er',negative},c)==='yes')) continue;
  if (c.question || c.modal || negative(c)) return 'task';
  if (c.past) return cookNamed && verbShown ? null : 'task';
  if (c.frag) {
   const food=c.elems.find(e=>e.kind==='np' || e.kind==='list');
   if (!verbShown || !food || c.joined!=='und' && !c.elems.some(e=>e.word==='auch')) return 'task';
   if (!allowed(c,[food],['dazu']) || food.or) return null;
   supplied.push(...foodHeads(food));
   continue;
  }
  if (!c.perfect) return 'task';
  const cooks=q.context && q.verb==='kochen' && c.acc && ['machen','zubereiten'].includes(c.lemma);
  const namesCook=subject(c,q);
  const sameCook=cookNamed && anchoredSubject(c,q);
  if (!namesCook && !sameCook && (c.lemma===q.verb || cooks)) return 'actor';
  if (c.lemma!==q.verb && !cooks) {
   return cookNamed && verbShown && c.lemma!==q.verb ? null : 'word';
  }
  if (c.acc?.or || c.acc?.items?.some(n=>n.neg)) return 'word';
  const diners=q.context ? pp(c,'für').filter(e=>e.np.kind==='pron' && ['mich','uns'].includes(e.np.head)) : [];
  const sides=q.verb==='essen' && expected.length>1 && c.acc
   ? pp(c,'mit').filter(e=>['np','list'].includes(e.np?.kind) && foodHeads(e.np).every(n=>expected.includes(canonical(n))))
   : [];
  if (sides.some(e=>e.np.or || e.np.items?.some(n=>n.neg))) return 'word';
  const extras=['nur','dabei','dort','viel','wenig'];
  if (verbShown) extras.push('dazu');
  const shop=q.verb==='kaufen' ? c.elems.find(shopLocation) : null;
  if (!allowed(c,[c.subj,c.acc,...qualifyTime(c),...partyContext(c),...diners,...sides,shop],extras)) return null;
  const named=[...foodHeads(c.acc),...sides.flatMap(e=>foodHeads(e.np))];
  const pointsToFood=c.acc?.kind==='pron' && ['ihn','den','das','es'].includes(c.acc.head);
  const namedInQuestion=q.context && (named.length===1 && pointsToFood || !named.length && c.lemma===q.verb);
  supplied.push(...(namedInQuestion ? expected : named));
  verbShown=true;
  if (q.context && namesCook) cookNamed=true;
 }
 const food=supplied.map(canonical);
 if (food.some(n=>!expected.includes(n))) return 'food';
 if (verbShown && food.length && new Set(food).size<expected.length) return 'bothFoods';
 return new Set(food).size===expected.length && verbShown ? 'yes' : 'missing';
}

function taste(q,c) {
 if (c.question || c.modal) return 'task';
 const judges=c.lemma==='finden' && (c.past || c.perfect) && ['ich','wir'].includes(c.subj?.head);
 const thing=judges ? c.acc : c.subj;
 const masculine=q.pronoun==='er';
 const pronoun=judges && masculine ? 'ihn' : q.pronoun;
 const demonstrative=masculine ? (judges ? 'den' : 'der') : 'die';
 if (!c.frag) {
  if (thing?.list || ![fold(q.thing),pronoun,demonstrative,'das'].includes(thing?.head)) return 'word';
  if (thing.kind==='np' && !thing.combos.some(form=>form.c===(judges ? 'a' : 'n') && form.g!=='pl')) return 'word';
  if (!judges && !c.reading?.persons?.includes('er')) return 'agreement';
 }
 const denied=negative(c);
 const tasteWord = c.elems.find(e=>['adv','adj'].includes(e.kind) && [...pleasant,...unpleasant].includes(e.word));
 if (linkedPredicateConflict(tasteWord,pleasant,unpleasant,!q.negative)) return 'word';
 if (c.dat && !['mir','uns'].includes(c.dat.head)) return 'word';
 if (c.frag || c.lemma==='sein' && c.past || judges) {
  if (!tasteWord) return 'missing';
 } else if (c.lemma!=='schmecken' || !c.perfect) return 'task';
 const badTaste=unpleasant.includes(tasteWord?.word);
 if (denied && badTaste) return q.negative ? 'word' : null;
 const tastesGood=!denied && !badTaste;
 if (tastesGood===Boolean(q.negative)) return 'word';
 return allowed(c,[c.subj,thing,c.dat,tasteWord,...qualifyTime(c),...c.elems.filter(e=>e.kind==='adv' && denial.includes(e.word))],denied ? ['überhaupt'] : []) ? 'yes' : null;
}

function leave(q,c,identified=false) {
 if (c.question || c.frag || c.past || c.modal || !c.perfect || negative(c)) return 'task';
 if (!subject(c,q) && !(identified && anchoredSubject(c,q))) return 'actor';
 const explicitEvent=c.lemma==='verlassen' && partyNouns.includes(c.acc?.head);
 if (!explicitEvent && !['gehen','weggehen','losgehen'].includes(c.lemma)) return 'word';
 const when=c.elems.filter(e=>e.kind==='adv' && ['früh','spät'].includes(e.word));
 if (when.some(e=>e.word==='spät')) return 'word';
 if (pp(c,'zu').some(e=>partyNouns.includes(e.np.head))) return 'word';
 const origin=pp(c,'von').filter(e=>partyNouns.includes(e.np.head));
 const home=pp(c,'nach').filter(e=>['haus','hause'].includes(e.np.head));
 return allowed(c,[c.subj,explicitEvent?c.acc:null,...when,...qualifyTime(c),...origin,...home],['nach hause','gleich']) ? 'yes' : null;
}

export function partyMeaning(turn,sentences) {
 const q=partyTask(turn);
 if (!q || !sentences || !know(sentences)) return null;
 const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
 if (q.act==='past' && clauses.length) return past(q,clauses);
 const [c,followUp]=clauses;
 if (q.act==='leave' && clauses.length===2) {
  const identity=identifiedPerson(c);
  if (identity) return identity===fold(q.person) ? leave(q,followUp,true) : 'actor';
 }
 if (clauses.length!==1) return clauses.length ? null : 'missing';
 if (q.act==='taste') return taste(q,c);
 if (q.act==='leave') return leave(q,c);
 return null;
}
