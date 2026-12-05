import {fold} from './germanForms.js';
import { linkedPredicateConflict } from './predicateFacts.js';

export const householdTask = turn => turn?.meaning?.domain === 'household' ? turn.meaning : null;
const nouns=new Map([
 ['hilfe',['die']],['hilfestellung',['die']],['waschautomat',['der']],
 ['kühlschrank',['der']],['terrasse',['die']],['teppich',['der']],['vorleger',['der']],
]);
export const householdNoun = noun => nouns.get(fold(noun));
const fetchVerbs = ['holen','bringen','herbringen','geben'];

export function householdReaderOptions(task) {
 if (task.act==='appointment') return { appointmentClockSubject: true };
 if (task.act==='fetch') return { requestInfinitive: (lemma,elems)=>fetchVerbs.includes(lemma) && elems.some(e=>e.combos) };
 if (task.act==='help') return { formalPossessiveAtStart: true };
 return {};
}

export function householdText(text, task) {
 if (task.act==='available') return text.replace(/(?<!\p{L})(?:im Moment|momentan|zurzeit)(?!\p{L})/giu, (phrase) =>
   /^\p{Lu}/u.test(phrase) ? 'Jetzt' : 'jetzt');
 if (['help','fetch'].includes(task.act)) {
  return text.replace(/^bitte,?\s+(können|könnten|würden)(?=\s+Sie\b)/iu,
   (_phrase,verb)=>verb[0].toLocaleUpperCase('de')+verb.slice(1));
 }
 return text;
}
const equivalents = new Map([['waschautomat','waschmaschine'],['vorleger','teppich'],['hilfestellung','hilfe']]);
const entry = n => equivalents.get(n?.head) || n?.head;
const same = (n,expected,pronoun) => !n?.list && (entry(n)===fold(expected) || Boolean(pronoun && n?.head===pronoun && n?.kind==='pron'));
const partnerHelp = n => same(n,'Hilfe') && (n.detKind!=='poss' || n.formalDet===true);
const formal = n => n?.kind==='pron' && n.head==='sie' && n.formal!==false;
const formalDative = n => n?.kind==='pron' && n.head==='ihnen' && n.formal!==false;
const self = n => ['ich','wir'].includes(n?.head);
const allKnown = x => !x || typeof x!=='object' || (!x.unknown?.length && Object.entries(x).every(([k,v])=>k==='unknown' || (Array.isArray(v) ? v.every(allKnown) : allKnown(v))));
const denial = ['nicht','leider nicht','noch nicht','nicht mehr','gar nicht','nie','niemals'];
const negative = c => c.neg || c.elems.some(e=>e.neg || e.np?.neg || e.degree==='nicht' || denial.includes(e.word));
const allowed = (c,uses,more=[]) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['bitte','doch','jetzt','auch','mal','gleich','noch','leider','gern','gerne','gut',...more].includes(e.word) && !e.neg);
const pp = (c,preps) => c.elems.filter(e=>e.kind==='pp' && preps.includes(e.prep));
const locations = c => pp(c,['in','auf','bei','an','zu','nach']);
const times = c => c.elems.filter(e=>e.kind==='time');
const wrongRecipient = c => c.dat && !['mir','uns'].includes(c.dat.head);
const knownPlace = (c,q,need) => {
 const p=locations(c);
 if (p.length!==1) return [p.length ? 'word' : need ? 'missing' : 'yes',p];
 if (p[0].prep!==q.prep || !same(p[0].np,q.loc)) return ['word',p];
 if (p[0].c!=='d') return ['article',p];
 return ['yes',p];
};

function help(q,c,courtesy) {
 if (c.past || c.perfect || negative(c)) return 'task';
 const need = c.frag && c.elems.find(e=>e.kind==='np' && partnerHelp(e));
 const polite = courtesy || c.elems.some(e=>e.kind==='adv' && e.word==='bitte');
 const helpRequest=c.lemma==='bitten' && pp(c,['um']).find(e=>e.c==='a' && partnerHelp(e.np));
 const receiving=c.question && !c.wh && self(c.subj) && partnerHelp(c.acc)
   && ['haben','bekommen','kriegen'].includes(c.lemma) && (!c.modal || ['können','dürfen','würde'].includes(c.modal));
 const request = need && polite
   || c.lemma==='helfen' && formal(c.subj) && (c.question || c.imperative || polite)
   || c.lemma==='bitten' && self(c.subj) && (!c.acc || formal(c.acc)) && helpRequest
   || ['brauchen','benötigen','möchten'].includes(c.lemma) && self(c.subj) && partnerHelp(c.acc)
   || receiving;
 if (!request) return 'task';
 if (wrongRecipient(c)) return 'word';
 const activity=c.elems.find(e=>e.kind==='pp' && e.prep==='bei' && ['kochen','aufräumen','putzen','arbeit','aufgabe'].includes(e.np.head));
 const placeInput=activity ? {...c,elems:c.elems.filter(e=>e!==activity)} : c;
 const [at,place]=knownPlace(placeInput,q,true);
 if (at!=='yes') return at;
 const today=times(c).filter(t=>t.rel==='heute' && !t.part && t.h===undefined && !t.range);
 return allowed(c,[c.subj,c.acc,c.dat,need,helpRequest,activity,...place,...today],['kurz','heute']) ? 'yes' : null;
}

function appliance(q,c) {
 const boughtRecently = c.perfect && c.lemma==='kaufen';
 if (c.question || c.past || c.perfect && !boughtRecently || negative(c)) return 'task';
 const pointing = c.lemma==='sein' && ['das','es'].includes(c.subj?.head);
 const presentAt=c.elems.find(e=>e.kind==='adv' && ['hier','da','dort'].includes(e.word));
 const presentObject=['sein','stehen'].includes(c.lemma) && presentAt;
 const statedObject=c.lemma==='sein' || presentObject ? c.subj : c.acc;
 const n=c.frag ? c.elems.find(e=>e.kind==='np') : pointing ? c.pred : statedObject;
 if (!n) return null;
 if (!same(n,q.thing) || (n.adjs||[]).some(a=>a!=='neu')) return 'word';
 if (c.frag) return allowed(c,[n]) ? 'yes' : null;
 if (boughtRecently && self(c.subj)) {
  const recent=c.elems.find(e=>e.kind==='adv' && ['gerade','frisch','neu'].includes(e.word));
  return (recent || n.adjs?.includes('neu')) && allowed(c,[c.subj,n,recent]) ? 'yes' : null;
 }
 if (self(c.subj) && c.lemma==='haben') return allowed(c,[c.subj,n]) ? 'yes' : null;
 if (presentObject && n.adjs?.includes('neu') && allowed(c,[c.subj,n,presentAt])) return 'yes';
 if (c.lemma!=='sein') return 'task';
 const state=c.elems.find(e=>['adv','adj'].includes(e.kind) && e.word==='neu');
 const bought=c.state==='kaufen' && c.elems.find(e=>e.word==='frisch');
 if (linkedPredicateConflict(state,['neu'],['alt','gebraucht'])) return 'word';
 if (state || bought) return allowed(c,[c.subj,n,state,bought]) ? 'yes' : null;
 if (pointing && allowed(c,[c.subj,n])) return 'yes';
 return c.elems.some(e=>['adv','adj'].includes(e.kind)) ? 'word' : 'missing';
}

function position(q,c) {
 const finding=c.lemma==='finden' && (c.subj?.head==='man' || formal(c.subj) && c.reading?.persons?.includes('sie'));
 if (c.question || c.past || c.perfect || c.modal && !(finding && c.modal==='können') || negative(c)) return 'task';
 const [at,place] = knownPlace(c,q,true);
 if (at!=='yes') return at;
 if (c.frag) return 'missing';
 const furniture=finding ? c.acc : c.subj;
 if (!same(furniture,q.thing,q.pronoun)) return 'word';
 if (!finding && !['sein','stehen','liegen','sichbefinden','befinden','hängen'].includes(c.lemma)) return 'task';
 const context = q.loc==='Terrasse' ? 'draussen' : 'drinnen';
 if (place[0].attr && !c.elems.some(e=>e.kind==='adv' && e.word===context)) return 'order';
 if (c.elems.some(e=>['drinnen','draussen'].includes(e.word) && e.word!==context)) return 'word';
 const reflexive=['sichbefinden','befinden'].includes(c.lemma) && c.refl;
 return allowed(c,[c.subj,furniture,reflexive,...place],['gerade','hier','da','dort','hinten','vorn','vorne','oben','unten','links','rechts',context]) ? 'yes' : null;
}

function fetch(q,c,courtesy) {
 if (c.past || c.perfect || negative(c)) return 'task';
 const polite = courtesy || c.elems.some(e=>e.kind==='adv' && e.word==='bitte');
 const object=c.frag ? c.elems.find(e=>['np','pron'].includes(e.kind)) : c.acc;
 if (c.frag) {
  if (!object || !polite) return 'missing';
 } else if (!formal(c.subj) || !fetchVerbs.includes(c.lemma)
   || !(c.question || c.imperative || polite)) return 'task';
 if (!same(object,q.thing,q.pronoun)) return object ? 'word' : 'missing';
 if (c.frag && !object.combos.some(form=>form.c==='a')) return 'article';
 if (c.modal && !['können','möchten','wollen','würde'].includes(c.modal)) return 'task';
 const from=pp(c,['von','aus']);
 if (from.length && !q.origin) return null;
 if (from.length>1 || from.some(e=>e.np.head!==fold(q.origin.place) || e.prep!==q.origin.prep)) return 'word';
 const beneficiary=pp(c,['für']);
 if (beneficiary.some(e=>e.c!=='a')) return 'article';
 const action=c.frag && c.elems.find(e=>e.kind==='inf' && fetchVerbs.includes(e.verb));
 return allowed(c,[c.subj,object,c.dat,action,...from,...beneficiary],['her','kurz']) ? 'yes' : null;
}

function available(q,c,polarity) {
 const expected=q.yes;
 if (!c) return polarity ? (polarity==='nein')!==expected ? 'yes' : 'task' : 'missing';
 if (c.question || c.perfect || c.past) return 'task';
 const no = Boolean(negative(c) || c.frag && c.elems.some(e=>denial.includes(e.word)));
 if (polarity && (polarity==='nein')===expected) return 'task';
 const later=c.elems.filter(e=>e.word==='später' && (e.kind==='adv' || c.frag && e.kind==='adj'));
 if (later.length) {
  const now=c.elems.some(e=>e.kind==='adv' && ['jetzt','gerade','gleich','sofort'].includes(e.word));
  const statedDelay=later.every(e=>[e.degree].flat().every(word=>word==null || ['erst','leider'].includes(word)));
  if (expected || no || now || times(c).length || !statedDelay) return 'task';
  if (!c.frag && (!self(c.subj) || !['helfen','kommen','können'].includes(c.lemma)
    || c.modal && c.modal!=='können')) return 'task';
  if (c.dat && !formalDative(c.dat)) return 'word';
  return allowed(c,[c.subj,c.dat,...later],['erst']) ? 'yes' : null;
 }
 if (c.frag) {
  const noTime=c.elems.find(e=>e.kind==='np' && e.head==='zeit' && !e.list && e.det==='kein' && e.neg);
  const today=times(c).filter(t=>t.rel==='heute' && !t.part && t.h===undefined && !t.range);
  if (noTime) return !expected && allowed(c,[noTime,...today],['heute','gerade']) ? 'yes' : 'task';
  if (polarity==='nein' && c.elems.every(e=>e.kind==='adv' && e.word==='leider')) return 'yes';
  const acknowledgement = c.elems.every(e=>e.kind==='adv' && ['gern','gerne','leider','leider nicht','nicht','ja','nein','jetzt','doch','natürlich'].includes(e.word));
  return acknowledgement && expected!==no ? 'yes' : 'task';
 }
 const impersonal=['gehen','passen'].includes(c.lemma) && ['es','das'].includes(c.subj?.head);
 if (!self(c.subj) && !impersonal) return 'word';
 const working = c.lemma==='arbeiten' && c.modal==='müssen';
 const state = c.lemma==='sein' && c.elems.find(e=>['adv','adj'].includes(e.kind) && ['frei','beschäftigt'].includes(e.word));
 if (working && no) return 'task';
 if (working || state) {
  const willing=state?.word==='frei' ? !no : state?.word==='beschäftigt' && no;
  return Boolean(willing)===expected && allowed(c,[c.subj,state],['gerade']) ? 'yes' : 'task';
 }
 if (impersonal || ['helfen','kommen','können'].includes(c.lemma) || c.lemma==='haben' && c.acc?.head==='zeit') {
  if (expected===no || c.modal && c.modal!=='können') return 'task';
  if (c.dat && !formalDative(c.dat)) return 'word';
  if (times(c).some(t=>t.rel && t.rel!=='heute' || t.part || t.h!==undefined)
    || c.elems.some(e=>e.kind==='adv' && ['morgen','übermorgen','später'].includes(e.word))) return 'word';
  return allowed(c,[c.subj,c.acc,c.dat,...times(c),...c.elems.filter(e=>denial.includes(e.word))],['heute','gerade','sofort','natürlich']) ? 'yes' : null;
 }
 return null;
}

function appointment(q,c) {
 if (c.perfect || c.past || negative(c)) return 'task';
 const all=times(c);
 const clock=all.flatMap(t=>t.parts?.some(p=>p.h!==undefined)?t.parts:[t]).filter(t=>t.h!==undefined);
 if (clock.length!==1) return clock.length?'word':'missing';
 const [time]=clock;
 if (time.range || time.prep && time.prep!=='um' || time.h*60+(time.m||0)!==q.minutes) return 'word';
 if (all.some(t=>t.rel && t.rel!==q.day) || all.some(t=>['abend','nacht','nachmittag'].includes(t.part))) return 'word';
 if (c.frag) return allowed(c,all,['erst']) ? 'yes' : null;
 const timeStates=['gut','möglich','in ordnung'];
 const state=c.elems.find(e=>['adv','adj'].includes(e.kind) && [...timeStates,'frei','verfügbar'].includes(e.word));
 if (linkedPredicateConflict(state,[...timeStates,'frei','verfügbar'],['schlecht','unmöglich','beschäftigt'])) return 'word';
 if (c.elems.some(e=>['adj','adv'].includes(e.kind)
   && (['schlecht','unmöglich'].includes(e.word) || ['früh','spät'].includes(e.word) && e.degree?.includes('zu')))) return 'task';
 const shared=c.lemma==='treffen' && c.subj?.head==='wir' && (c.acc?.head==='uns' || c.refl?.head==='uns');
 const ownPlan=self(c.subj) && (c.lemma==='haben' && c.acc?.head==='zeit' || ['kommen','können','helfen'].includes(c.lemma));
 const sharedStart=c.subj?.head==='wir' && !c.wh && ['anfangen','beginnen'].includes(c.lemma)
   && (!c.modal || ['können','würde','möchten'].includes(c.modal));
 const requestOpening=c.before===1 && c.elems[0]?.kind==='adv' && c.elems[0].word==='bitte';
 const availableModal=!c.modal || ['können','würde'].includes(c.modal);
 const askPartner=formal(c.subj) && !c.wh && availableModal && (
   c.question && (c.lemma==='haben' && c.acc?.head==='zeit' || !c.acc && ['können','helfen'].includes(c.lemma))
   || c.lemma==='kommen' && !c.acc && (c.question || requestOpening)
 );
 const timeSubject=!c.subj || ['es','zeit'].includes(c.subj.head) || all.includes(c.subj);
 const ownFree=self(c.subj) && availableModal && ['frei','verfügbar'].includes(state?.word);
 const schedule=c.lemma==='sein' && (ownFree || timeSubject && (timeStates.includes(state?.word) || c.subj?.head==='es' && time.prep==='um'));
 const forUs=schedule && pp(c,['für']).find(e=>e.c==='a' && ['mich','uns'].includes(e.np.head));
 const works=c.lemma==='gehen' && timeSubject
   || c.lemma==='passen' && (timeSubject || c.subj?.head==='termin');
 if (!(works || schedule || shared || sharedStart || ownPlan || askPartner)) return 'task';
 const asksTime = c.lemma==='passen' && c.question && formalDative(c.dat);
 const offeringHelp=c.lemma==='helfen' && self(c.subj) && formalDative(c.dat);
 if (wrongRecipient(c) && !asksTime && !offeringHelp) return 'word';
 return allowed(c,[c.subj,c.dat,c.acc,c.refl,state,forUs,...all],['gerade','genau','dann']) ? 'yes' : null;
}

export function householdMeaning(turn,sentences,text) {
 const q=householdTask(turn);
 if (!q) return null;
 if (q.act==='appointment' && /(?<!\p{L})(?:ungefähr|etwa|circa|gegen|kurz (?:vor|nach))(?!\p{L})/iu.test(text)) return 'word';
 if (!sentences || !allKnown(sentences)) return null;
 const all=sentences.flatMap(s=>s.clauses);
 const clauses=all.filter(c=>!c.around);
 const [c,tail]=clauses;
 const courtesy=all.some(c=>c.around==='bitte');
 if (c?.before && c.elems[0]===c.subj && ['help','fetch','appointment'].includes(q.act)) {
  const previous=all[all.indexOf(c)-1];
  if (previous?.around==='bitte' && previous.end===c.start) return 'order';
 }
 if (clauses.length===2 && q.act==='help') {
  if (!c.frag && tail.frag && tail.elems.length===1 && locations(tail).length===1) {
   return help(q,{...c,elems:[...c.elems,...tail.elems]},courtesy);
  }
  if (c.lemma==='haben' && c.question && !c.wh && formal(c.subj) && c.acc?.head==='zeit'
    && !c.acc.list && !c.modal && !c.past && !c.perfect && !negative(c)) {
   const [at,place]=knownPlace(c,q,false);
   const beneficiary=pp(c,['für']).find(e=>e.c==='a' && ['mich','uns'].includes(e.np.head));
   if (allowed(c,[c.subj,c.acc,beneficiary,...place],['kurz'])) {
    if (at!=='yes') return at;
    const request=place.length && !locations(tail).length ? {...tail,elems:[...tail.elems,...place]} : tail;
    return help(q,request,courtesy);
   }
  }
 }
 if (clauses.length===2 && q.act==='fetch') {
  if (c.frag) {
   const first=fetch(q,c,courtesy);
   return first==='yes' ? fetch(q,tail,courtesy) : first;
  }
  if (['brauchen','benötigen'].includes(c.lemma) && self(c.subj)
    && !c.modal && !c.question && !c.past && !c.perfect && !negative(c) && allowed(c,[c.subj,c.acc])) {
   return same(c.acc,q.thing) ? fetch(q,tail,courtesy) : 'word';
  }
  if (c.acc?.kind==='pron' && tail.frag && tail.joined===',' && tail.elems.length===1 && tail.elems[0].kind==='np') {
   const request=fetch(q,c,courtesy);
   return request==='yes' ? fetch(q,tail,true) : request;
  }
 }
 if (clauses.length>1) return null;
 if (q.act==='available') {
  const negativeReplies=['nein','leider nein','leider nicht'];
  const replies=all.map(c=>c.around).filter(word=>['ja','doch',...negativeReplies].includes(word));
  const polarities=replies.map(word=>negativeReplies.includes(word) ? 'nein' : 'ja');
  if ((!c || c.frag) && new Set(polarities).size>1) return 'task';
  return available(q,c,polarities.at(-1));
 }
 if (!c) return 'missing';
 if (q.act==='help') return help(q,c,courtesy);
 if (q.act==='appliance') return appliance(q,c);
 if (q.act==='position') return position(q,c);
 if (q.act==='fetch') return fetch(q,c,courtesy);
 if (q.act==='appointment') return appointment(q,c);
 return null;
}
