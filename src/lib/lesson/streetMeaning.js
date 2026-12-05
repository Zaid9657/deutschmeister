import {fold} from './germanForms.js';
import {numberWordsToDigits} from './check.js';
import {linkedPredicateConflict} from './predicateFacts.js';

export const streetTask = turn => turn?.meaning?.domain === 'street' ? turn.meaning : null;
const nouns=new Map([
 ['fahrradfahren',['das']],['radfahren',['das']],['taxifahren',['das']],
 ['parken',['das']],['rad',['das']],['müll',['der']],['abfall',['der']],
]);
export const streetNoun = noun => nouns.get(fold(noun));
const nounActivities=new Set(['fahrradfahren','radfahren','taxifahren','parken']);
const allKnown = x => !x || typeof x!=='object' || (!x.unknown?.length && Object.entries(x).every(([k,v])=>k==='unknown' || (Array.isArray(v) ? v.every(allKnown) : allKnown(v))));
const denial = ['nicht','leider nicht','noch nicht','nicht mehr','gar nicht','nie','niemals'];
const negative = c => c.neg || c.elems.some(e=>e.neg || e.np?.neg || e.degree==='nicht' || denial.includes(e.word));
const self = c => ['ich','wir'].includes(c.subj?.head);
const traveler = c => self(c) || c.subj?.head==='man';
const wasteNouns = ['müll','abfall'];
const wasteVerbs = ['mitnehmen','nehmen','bringen','tragen'];
export const streetInfinitive = (task,lemma) => task.act==='waste' ? wasteVerbs.includes(lemma)
 : lemma===task.activity || (task.activity==='laufen' && lemma==='gehen') || (task.activity==='aussteigen' && lemma==='steigen');
export function streetText(text,task) {
 if (task.act==='board') return text.replace(/^Wo\s+(einsteigen|aussteigen)[.!?]?$/u, (_question,verb)=>`Wo soll ich ${verb}?`);
 if (task.act==='waste') return text.replace(/(?<!\p{L})mit\s+(nach Haus(?:e)?)\s+nehmen(?!\p{L})/giu, '$1 mitnehmen');
 const words=text.replace(/(?<!\p{L})nicht (Rad|Fahrrad)(?= fahren(?!\p{L}))/gu, (_phrase,noun)=>'nicht mit dem '+noun);
 if (task.act!=='rule') return words;
 return words.replace(/^Mit (?:dem|einem) (?:Fahrrad|Rad) fahren(?= ist\b)/u, 'Fahrradfahren')
   .replace(/^(Schnell|Langsam) (laufen|gehen)(?= ist\b)/u, (_phrase,speed,verb)=>`${speed}es ${verb[0].toLocaleUpperCase('de')}${verb.slice(1)}`);
}
const allowed = (c,uses,more=[]) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['hier','da','dort','bitte','auch','genau','jetzt',...more].includes(e.word) && !e.neg);
const pp = (c,preps) => c.elems.filter(e=>e.kind==='pp' && preps.includes(e.prep));
const parts = c => c.elems.filter(e=>e.kind==='time');
const journey = c => c.elems.find(e=>e.kind==='pp' && ['mit','in','aus'].includes(e.prep) && ['bus','zug','taxi','fahrrad','bahn','rad'].includes(e.np.head));
const place = c => c.elems.filter(e=>e.kind==='pp' && ['an','auf','in','bei'].includes(e.prep) && !['bus','zug','taxi','fahrrad','bahn','rad'].includes(e.np.head));
const bareAction = c => c.elems.find(e=>e.kind==='inf');
const boardingAction = (c,verb) => c.lemma===verb || c.lemma==='steigen' && ['einsteigen','aussteigen'].includes(verb)
 && journey(c)?.np.head==='bus' && journey(c).prep===(verb==='einsteigen'?'in':'aus');

function action(q,c) {
 if (c.also) return 'word';
 if (c.lemma==='sein' && nounActivities.has(c.subj?.head)) {
  return ['fahrradfahren','radfahren'].includes(c.subj.head) && q.vehicle==='Fahrrad' ? 'yes' : 'word';
 }
 if (c.lemma==='sein' && q.activity==='laufen' && ['laufen','gehen'].includes(c.subj?.head)) {
  return !c.subj.list && c.subj.adjs?.length===1 && c.subj.adjs[0]===q.speed ? 'yes' : 'word';
 }
 if (!boardingAction(c,q.activity) && !(q.activity==='laufen' && c.lemma==='gehen')) return 'word';
 const vehicle=journey(c);
 if (q.activity==='aussteigen' && vehicle && (vehicle.prep!=='aus' || vehicle.np.head!=='bus')) return 'word';
 if (q.vehicle) {
  if (!vehicle && ['rad','fahrrad'].includes(c.acc?.head) && q.vehicle==='Fahrrad') return 'yes';
  if (!vehicle) return 'missing';
  if (vehicle.prep!=='mit' || ![fold(q.vehicle),'rad'].includes(vehicle.np.head)) return 'word';
 }
 if (q.speed) {
  const speed=c.elems.find(e=>e.kind==='adv' && ['langsam','schnell'].includes(e.word));
  if (!speed) return 'missing';
  if (speed.word!==q.speed) return 'word';
 }
 return 'yes';
}

function permitted(q,c) {
 if (c.frag) return 'missing';
 if (!c.question || c.wh || c.perfect || c.past || negative(c)) return 'task';
 const adjective=c.elems.find(e=>['adv','adj'].includes(e.kind) && ['erlaubt','verboten'].includes(e.word));
 if (c.lemma==='sein' && c.subj && adjective) {
  if (adjective.word!=='erlaubt' || linkedPredicateConflict(adjective,['erlaubt'],['verboten'])) return 'task';
 } else if (!traveler(c) || !['dürfen','können'].includes(c.modal)) return 'task';
 const meaning=action(q,c);
 if (meaning!=='yes') return meaning;
 const at=place(c);
 if (q.loc && at.some(e=>e.np.head!==fold(q.loc))) return 'word';
 return allowed(c,[c.subj,c.acc,journey(c),adjective,...at],['langsam','schnell']) ? 'yes' : null;
}

function rule(q,c) {
 if (c.frag) {
  const inf=bareAction(c);
  if (!inf || q.modal!=='müssen') return 'missing';
  if (negative(c)) return 'task';
  const at=place(c);
  if (q.loc && at.some(e=>e.np.head!==fold(q.loc))) return 'word';
  const meaning=action(q,{...c,lemma:inf.verb});
  return meaning==='yes' && !allowed(c,[inf,journey(c),...at],['langsam','zu fuss']) ? null : meaning;
 }
 if (c.question || c.perfect || c.past) return 'task';
 const negativeSentence=negative(c) || c.subj?.head==='niemand';
 const at=place(c);
 if (q.loc && at.some(e=>e.np.head!==fold(q.loc))) return 'word';
 const recognized=c.elems.find(e=>['adv','adj'].includes(e.kind) && ['erlaubt','verboten'].includes(e.word));
 if (recognized && c.lemma==='sein' && q.modal==='dürfen') {
  const opposite=recognized.word==='erlaubt'?'verboten':'erlaubt';
  if ((recognized.word==='verboten')===negativeSentence || linkedPredicateConflict(recognized,[recognized.word],[opposite],!negativeSentence)) return 'task';
 } else {
  const onlySlow = c.modal==='dürfen' && !negativeSentence && q.negative && q.speed==='schnell'
    && c.elems.some(e=>e.kind==='adv' && e.word==='langsam' && e.degree==='nur');
  if (onlySlow && traveler(c) && ['laufen','gehen'].includes(c.lemma)) return allowed(c,[c.subj,...at],['langsam','zu fuss','heute']) ? 'yes' : null;
  // In the answer to an instruction, stating the planned action also confirms it.
  const followsInstruction=q.modal==='müssen' && (!c.modal || c.modal==='sollen');
  if ((c.modal!==q.modal && !followsInstruction) || negativeSentence!==Boolean(q.negative)) return 'task';
  if (!traveler(c) && !(q.negative && c.subj?.head==='niemand')) return 'word';
 }
 const meaning=action(q,c);
 if (meaning!=='yes') return meaning;
 const today=parts(c).filter(t=>t.rel==='heute' && !t.part && t.h===undefined && !t.range);
 return allowed(c,[c.subj,c.acc,journey(c),recognized,...at,...today,...c.elems.filter(e=>denial.includes(e.word))],['langsam','schnell','zu fuss','also','heute']) ? 'yes' : null;
}

function boarding(q,c,embedded=false) {
 if (c.past || c.perfect || negative(c)) return 'task';
 const atStop=c.wh?.prep==='an' && ['haltestelle','station'].includes(c.wh.np?.head);
 if ((!embedded && !c.question) || (c.wh?.word || c.sub)!=='wo' && !atStop) return 'task';
 if (!traveler(c)) return 'word';
 if (!boardingAction(c,q.verb)) return 'word';
 if (c.modal && !['können','sollen','müssen','dürfen'].includes(c.modal)) return 'task';
 const vehicle=journey(c);
 if (vehicle && vehicle.np.head!=='bus') return 'word';
 return allowed(c,[c.subj,vehicle]) ? 'yes' : null;
}

function waste(q,c) {
 if (c.question || c.past || c.perfect || negative(c)) return 'task';
 const inf=c.frag && bareAction(c);
 const object=c.frag ? c.elems.find(e=>e.kind==='np' || e.kind==='pron') : c.acc;
 if (object && (object.list || ![...wasteNouns,'ihn'].includes(object.head))) return 'word';
 if (c.frag && object && !object.combos.some(form=>form.c==='a')) return 'article';
 const goal=pp(c,['nach','zu','in','an','auf']);
 const home=goal.find(e=>e.prep==='nach' && ['haus','hause'].includes(e.np.head));
 const other=c.elems.find(e=>e.kind==='adv' && ['zu hause','nach hause'].includes(e.word));
 const homeward=home || other?.word==='nach hause';
 const carryingModal=c.lemma===c.modal && ['müssen','sollen'].includes(c.modal)
   && (wasteNouns.includes(c.subj?.head) || traveler(c) && object);
 const withPart=carryingModal && c.elems.find(e=>e.kind==='adv' && e.word==='mit');
 if (q.goal==='mitnehmen') {
  if (c.frag) return inf?.verb==='mitnehmen' && allowed(c,[object,inf,home,homeward && other]) ? 'yes' : 'missing';
  if (withPart) return allowed(c,[c.subj,object,withPart,home,homeward && other]) ? 'yes' : null;
  if (wasteNouns.includes(c.subj?.head) && c.lemma==='mitkommen') return allowed(c,[c.subj]) ? 'yes' : null;
  if (!traveler(c) || c.lemma!=='mitnehmen') return 'task';
  if (![...wasteNouns,'ihn'].includes(c.acc?.head)) return 'word';
  return allowed(c,[c.subj,c.acc,home,homeward && other]) ? 'yes' : null;
 }
 if (!homeward) return goal.length || other ? 'word' : 'missing';
 if (goal.length>1) return 'word';
 if (carryingModal) return allowed(c,[c.subj,object,withPart,home,other]) ? 'yes' : null;
 if (!c.frag) {
  if (wasteNouns.includes(c.subj?.head) && ['kommen','gehen'].includes(c.lemma)) return allowed(c,[c.subj,home,other]) ? 'yes' : null;
  if (!traveler(c) || !wasteVerbs.includes(c.lemma)) return 'task';
  if (![...wasteNouns,'ihn'].includes(c.acc?.head)) return 'word';
 }
 return allowed(c,[c.subj,object,inf,home,other]) ? 'yes' : null;
}

function time(q,c) {
 if (c.question || c.past || c.perfect || negative(c)) return 'task';
 const clocks = parts(c);
 const selected = clocks.find(t=>t.clock);
 if (!selected) return 'missing';
 if (q.act==='window' && c.frag && c.elems[0]?.kind==='num' && c.elems[1]===selected && selected.prep==='bis' && c.elems.length===2) {
  const opening=Number(numberWordsToDigits(c.elems[0].head));
  return opening*60===q.start && selected.h*60+(selected.m||0)===q.end ? 'yes' : 'word';
 }
 const late = clocks.some(t=>(t.parts || [t]).some(p=>['nachmittag','abend','nacht'].includes(p.part)));
 const minutes = (selected.h + (late && selected.h<12 ? 12 : 0))*60+(selected.m||0);
 if (q.start!==minutes) return 'word';
 let startAction, permission;
 if (q.act==='window') {
  if (!selected.range || selected.untilH*60+(selected.untilM||0)!==q.end) return 'word';
  if (!c.frag && (c.modal || !['fahren','verkehren'].includes(c.lemma) || !['bus','er'].includes(c.subj?.head))) return 'task';
 } else {
  if (selected.prep!=='ab' || selected.range) return 'word';
  if (c.lemma==='sein' && c.subj?.head===q.verb && !c.subj.list) {
   permission=c.elems.find(e=>['adv','adj'].includes(e.kind) && ['möglich','erlaubt'].includes(e.word));
   if (linkedPredicateConflict(permission,['möglich','erlaubt'],['unmöglich','verboten'])) return 'task';
  }
  if (c.acc?.infinitive && c.acc.head===q.verb && c.elems[0]===c.acc && c.before===1 && ['können','dürfen'].includes(c.modal)) startAction=c.acc;
  const asTraveler=traveler(c) && (boardingAction(c,q.verb) || startAction) && (!c.modal || ['können','dürfen'].includes(c.modal));
  if (!c.frag && !asTraveler && !permission) return 'task';
 }
 const vehicle=journey(c);
 if (q.act==='start' && vehicle && (vehicle.np.head!=='bus' || vehicle.prep!=='in')) return 'word';
 return allowed(c,[c.subj,startAction,permission,...clocks,...(q.act==='start' ? [vehicle] : [])],['erst','schon']) ? 'yes' : null;
}

export function streetMeaning(turn,sentences) {
 const q=streetTask(turn);
 if (!q || !sentences || !allKnown(sentences)) return null;
 const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
 const [main,complement]=clauses;
 if (q.act==='mayAsk' && clauses.length===2 && main.frag && complement.joined===',' && complement.question
   && !complement.wh && !complement.perfect && !complement.past && !negative(main) && !negative(complement)) {
  const inf=bareAction(main);
  const permission=complement.elems.find(e=>['adv','adj'].includes(e.kind) && e.word==='erlaubt');
  const permissionQuestion=complement.lemma==='sein' && ['das','es'].includes(complement.subj?.head)
    && permission && !linkedPredicateConflict(permission,['erlaubt'],['verboten']);
  const modalQuestion=traveler(complement) && complement.acc?.head==='das' && ['dürfen','können'].includes(complement.lemma);
  const at=[...place(main),...place(complement)];
  if (q.loc && at.some(e=>e.np.head!==fold(q.loc))) return 'word';
  if (inf && (permissionQuestion || modalQuestion) && allowed(main,[inf,journey(main),...at],['langsam','zu fuss'])
    && allowed(complement,[complement.subj,complement.acc,permission,...at])) return action(q,{...main,lemma:inf.verb});
 }
 if (q.act==='board' && clauses.length===2 && complement.dependent && complement.joined===','
   && main.question && !main.wh && !main.past && !main.perfect && !negative(main)
   && main.subj?.head==='sie' && main.subj.formal!==false && ['sagen','wissen'].includes(main.lemma)
   && (!main.modal || main.modal==='können') && (!main.dat || ['mir','uns'].includes(main.dat.head))
   && allowed(main,[main.subj,main.dat])) return boarding(q,complement,true);
 if (['mayAsk','rule'].includes(q.act) && clauses.length===2 && complement.zu && complement.joined===','
   && main.lemma==='sein' && main.subj?.head==='es') {
  const predicate=main.elems.find(e=>e.kind==='adj' && ['erlaubt','verboten'].includes(e.word));
  if (!predicate || main.past || main.perfect || !allowed(main,[main.subj,predicate,...place(main)])) return null;
  const expected=q.act==='mayAsk' ? main.question && !negative(main) : !main.question && (predicate.word==='verboten')!==negative(main);
  if (!expected) return 'task';
  const at=[...place(main),...place(complement)];
  if (q.loc && at.some(e=>e.np.head!==fold(q.loc))) return 'word';
  if (!allowed(complement,[journey(complement),...at],['langsam','schnell','zu fuss'])) return null;
  return action(q,complement);
 }
 if (clauses.length!==1) return clauses.length ? null : 'missing';
 const [c]=clauses;
 if (q.act==='mayAsk') return permitted(q,c);
 if (q.act==='rule' && c.lemma==='sein' && c.subj?.head==='es') return null;
 if (q.act==='rule') return rule(q,c);
 if (q.act==='board') return boarding(q,c);
 if (q.act==='waste') return waste(q,c);
 if (q.act==='window' || q.act==='start') return time(q,c);
 return null;
}
