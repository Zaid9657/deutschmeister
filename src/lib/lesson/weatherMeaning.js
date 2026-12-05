import { linkedPredicateConflict } from './predicateFacts.js';
import {fold} from './germanForms.js';
import {numberWordsToDigits} from './check.js';

export const weatherTask = turn => turn?.meaning?.domain === 'weather' ? turn.meaning : null;
const nouns=new Map([
 ['grad',['pl']],['temperatur',['die']],['wolken',['pl']],['regen',['der']],
 ['woche',['die']],['wochen',['pl']],['schnee',['der']],
]);
export const weatherNoun = noun => nouns.get(fold(noun));
export const weatherMassNoun = noun => ['sonne','wetter','regen','wind','schnee'].includes(fold(noun));
export function weatherText(text,task) {
 if (task.act==='season' && ['schneien','regnen'].includes(task.trait)) {
  return text.replace(/(?<!\p{L})(fällt\s+)(bei (?:uns|mir))\s+((?:viel\s+)?(?:Schnee|Regen))(?=[.!]?$)/u,'$1$3 $2');
 }
 if (task.act!=='degrees') return text;
 // Read the grammar without the sign or the spelled-out unit. The number check uses the original text.
 const plain=text.replace(/(?<=Grad)\s+Celsius(?!\p{L})/gu,'').replace(/°\s*C(?!\p{L})/gu,'Grad')
  .replace(/(?<!\p{L})(?:minus|plus)\s+|[-−+]\s*(?=\d)/giu,'');
 const front=plain.match(/^(bei (?:uns|mir)|hier|da|dort|draußen)\s+(sind|ist)\s+es\s+([^.!?]+)([.!]?)$/iu);
 return front ? `Es ${front[2]} ${front[3]} ${front[1].toLocaleLowerCase('de')}${front[4]}` : plain;
}
const know = v => !v || typeof v!=='object' || (!v.unknown?.length && Object.entries(v).every(([k,x])=>k==='unknown' || (Array.isArray(x)?x.every(know):know(x))));
const negative = c => c.neg || c.elems.some(e=>e.neg || e.np?.neg || e.degree==='nicht' || ['nicht','leider nicht','gar nicht','noch nicht','nicht mehr','nie'].includes(e.word));
const self = c => ['ich','wir'].includes(c.subj?.head);
const allowed = (c,uses,more=[]) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['hier','da','dort','genau','wirklich','ganz','schon','noch','sehr','heute',...more].includes(e.word) && !e.neg);
const pp = (c,prep) => c.elems.filter(e=>e.kind==='pp' && e.prep===prep);
const times = c => c.elems.filter(e=>e.kind==='time');
const where = c => pp(c,'bei').filter(e=>['mir','uns'].includes(e.np.head));
const temperatureNumber=text=>numberWordsToDigits(fold(text));
const allSeasons=['sommer','winter','frühling','herbst'];
const contradicts = new Map([['warm',['kalt']],['kalt',['warm']],['sonnig',['sonnenlos']],['windig',['windstill']]]);

export function bareTemperature(q,text) {
 if (q.act!=='degrees') return null;
 const local=temperatureNumber(text).replace(/^\s*(?:bei (?:uns|mir)|hier|draussen)\s*:\s*/u,'');
 const split=local.match(/^\s*(minus\s+|plus\s+|[-−+]\s*)?(\d+)(?:[,.](\d+))?\s*(?:grad(?:\s+celsius)?|°(?:\s*c)?)?\s*[.!]?\s*$/u);
 if (!split) return null;
 const value = Number(split[2]+'.'+(split[3] || '0'));
 const actual = split[1] && /^(?:minus|[-−])/u.test(split[1]) ? -value : value;
 return actual===q.amount ? 'yes' : 'word';
}

function condition(q,c) {
 if (c.frag) return 'missing';
 if (c.past || c.perfect || c.question || c.modal || negative(c)) return 'task';
 const when=times(c);
 const seasons=when.filter(e=>allSeasons.includes(e.month || e.part));
 const seasonSubject=c.lemma==='sein' && allSeasons.includes(c.subj?.head) ? c.subj.head : null;
 const seasonObject=c.lemma==='haben' && self(c) && allSeasons.includes(c.acc?.head) && !c.acc.list ? c.acc : null;
 const named=seasons.map(e=>e.month || e.part);
 if (seasonSubject) named.push(seasonSubject);
 if (seasonObject) named.push(seasonObject.head);
 if (q.period && (named.length!==1 || named[0]!==q.period)) return named.length?'word':'missing';
 if (!q.period && (named.length || when.some(e=>e.rel && e.rel!=='heute'))) return 'word';
 const adj=c.elems.find(e=>e.kind==='adj' || e.kind==='adv' && ['sonnig','windig','warm','kalt','wolkig','stark'].includes(e.word));
 const weatherObject=self(c) && c.lemma==='haben' || c.subj?.head==='es' && c.lemma==='geben' ? c.acc : null;
 const source = weatherObject?.head;
 const adjectiveFact=adj?.word==='regnerisch' ? 'regnen' : adj?.word;
 const semantic=(c.lemma==='regnen' || c.lemma==='schneien') && c.subj?.head==='es' ? c.lemma
  : c.lemma==='scheinen' && c.subj?.head==='sonne' || source==='sonne' ? 'sonnig'
  : c.subj?.head==='wind' && (c.lemma==='wehen' || c.lemma==='sein' && (
    ['stark','frisch'].includes(adj?.word) || c.subj.adjs?.includes('stark'))) || source==='wind' ? 'windig'
  : q.period && (source==='schnee' || c.lemma==='fallen' && c.subj?.head==='schnee') ? 'schneien'
  : q.period && (source==='regen' || c.lemma==='fallen' && c.subj?.head==='regen') ? 'regnen'
  : source==='wetter' || seasonObject ? weatherObject.adjs?.find(a=>['sonnig','windig','warm','kalt','wolkig'].includes(a))
  : c.lemma==='sein' && (['es','wetter'].includes(c.subj?.head) || seasonSubject) ? adjectiveFact : null;
 if (semantic!==q.trait) return semantic ? 'word' : 'task';
 const opposite=contradicts.get(q.trait) || [];
 if (linkedPredicateConflict(adj,[q.trait],opposite) || (source==='wetter' || seasonObject) && weatherObject.adjs?.some(a=>opposite.includes(a))) return 'word';
 const windDegree=c.lemma==='wehen' && c.elems.find(e=>e.kind==='adv' && e.word==='stark');
 return allowed(c,[c.subj,weatherObject,adj,windDegree,...when,...where(c)],q.period?['meistens','oft','häufig']:[]) ? 'yes' : null;
}

function degrees(q,c,text) {
 const bare=bareTemperature(q,text);
 if (bare) return bare;
 if (c.past || c.perfect || c.question || c.modal || negative(c)) return 'task';
 const valuePhrase=pp(c,'bei').find(e=>e.np.head==='grad' && c.subj?.head==='temperatur' && c.lemma==='liegen');
 const n=valuePhrase?.np || c.elems.find(e=>e.head==='grad' && e.amount);
 if (!n) return c.elems.some(e=>e.amount)?'word':'missing';
 const amount=Number(temperatureNumber(n.amount));
 const sign = /(?<!\p{L})minus(?!\p{L})|[-−]\s*\d/u.test(text) ? -1 : 1;
 if (amount*sign!==q.amount) return 'word';
 const commonSubject = c.subj?.head==='es' || c.subj?.head==='temperatur';
 const location=c.elems.find(e=>e.kind==='adv' && ['draussen','hier','da','dort'].includes(e.word));
 const locally=where(c);
 const actualTemperature = c.lemma==='sein' && (commonSubject || c.subj?.head==='grad' && (location || locally.length || c.elems.some(e=>e.head==='es')))
   || c.lemma==='haben' && (self(c) || c.subj?.head==='es')
   || c.lemma==='liegen' && valuePhrase
   || c.lemma==='betragen' && c.subj?.head==='temperatur';
 if (!c.frag && !actualTemperature) return 'task';
 const context = c.elems.find(e=>e.head==='es' || e.head==='temperatur');
 const when=times(c);
 if (when.some(e=>e.rel && e.rel!=='heute' || e.part)) return 'word';
 const degree=c.elems.find(e=>c.lemma==='sein' && ['adv','adj'].includes(e.kind) && ['warm','kalt'].includes(e.word));
 // The measured plural supplies the agreement when there is no temperature adjective.
 if (c.lemma==='sein' && c.subj?.head==='es' && !degree && amount!==1 && !c.reading?.persons?.includes('sie')) return 'agreement';
 return allowed(c,[c.subj,c.acc,context,n,valuePhrase,degree,location,...locally,...when]) ? 'yes' : null;
}

function since(q,c) {
 if (c.past || c.perfect || c.question || c.modal || negative(c)) return 'task';
 const rain=c.lemma==='regnen' && c.subj?.head==='es'
  || ['fallen','andauern','dauern'].includes(c.lemma) && c.subj?.head==='regen'
  || c.lemma==='haben' && self(c) && c.acc?.head==='regen';
 if (!c.frag && !rain) return 'word';
 const time=times(c).filter(t=>t.prep==='seit');
 const pps=pp(c,'seit');
 if (time.length + pps.length !==1) return 'word';
 const moment=time[0] || pps[0];
 if (moment.range || moment.alternative || moment.days?.length>1 || moment.np?.list) return 'word';
 if (q.amount===1) {
  const oneWeek=moment.np?.head==='woche' && (moment.np.det==='ein' || moment.np.amount && temperatureNumber(moment.np.amount)==='1');
  const sevenDays=moment.np?.head==='tagen' && temperatureNumber(moment.np.amount)==='7';
  if ((!oneWeek && !sevenDays) || moment.c!=='d') return 'word';
 } else if (moment.day!==q.period && moment.np?.head!==q.period) return 'word';
 return allowed(c,[c.subj,c.acc,moment,...where(c)]) ? 'yes' : null;
}

function destination(q,c) {
 if (c.past || c.perfect || c.question || negative(c)) return 'task';
 const travel=fold(q.place)==='brücke' ? ['an','auf'] : ['an','in'];
 const route=c.elems.filter(e=>e.kind==='pp' && (e.prep==='zu' || e.c==='a' && travel.includes(e.prep)));
 if (route.length!==1 || route[0].np.head!==fold(q.place)) return route.length?'word':'missing';
 const thereafter=pp(c,'nach');
 if (thereafter.some(e=>e.np.head!=='regen') || pp(c,'vor').length) return 'word';
 const impersonal=c.subj?.head==='es' && c.lemma==='gehen';
 if (!c.frag && (!self(c) && !impersonal || !['gehen','fahren','laufen'].includes(c.lemma))) return 'task';
 const when=c.before;
 if (when?.sub) {
   const rainStops=when.lemma==='aufhören' && when.subj?.head==='regen' && !negative(when);
   const noMoreRain=when.lemma==='regnen' && when.subj?.head==='es'
     && when.elems.some(e=>e.kind==='adv' && e.word==='nicht mehr');
   if (!['wenn','sobald'].includes(when.sub) || !rainStops && !noMoreRain) return 'task';
 }
 return allowed(c,[c.subj,...route,...thereafter],['dann','danach','später']) ? 'yes' : null;
}

export function weatherMeaning(turn,sentences,text) {
 const q=weatherTask(turn);
 if (!q) return null;
 const bare=bareTemperature(q,text);
 if (bare) return bare;
 if (q.act==='degrees' && /(?<!\p{L})(?:ungefähr|etwa|circa|fahrenheit|unter null)(?!\p{L})|°\s*F(?!\p{L})/iu.test(text)) return 'word';
 if (!sentences) return q.act==='since' && /(?<!\p{L})vor\s+(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)(?!\p{L}).*(?:regnet|geregnet)(?!\p{L})/iu.test(text) ? 'task' : null;
 if (!know(sentences)) return null;
 const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
 const [place,after]=clauses;
 if (q.act==='go' && clauses.length===2 && place.frag && after.frag && after.joined===','
   && after.elems.length===1 && pp(after,'nach').length===1) {
  return destination(q,{...place,elems:[...place.elems,...after.elems]});
 }
 if (clauses.length!==1) return clauses.length ? null : 'missing';
 const [c]=clauses;
 if (['season','condition'].includes(q.act)) return condition(q,c);
 if (q.act==='degrees') return degrees(q,c,text);
 if (q.act==='since') return since(q,c);
 if (q.act==='go') return destination(q,c);
 return null;
}
