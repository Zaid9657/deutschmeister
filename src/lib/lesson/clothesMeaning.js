import { linkedPredicateConflict } from './predicateFacts.js';
import {fold} from './germanForms.js';

export const clothesTask = turn => turn?.meaning?.domain === 'clothes' ? turn.meaning : null;
const nouns=new Map([
 ['größe',['die']],['grösse',['die']],['grössen',['pl']],['kleidergröße',['die']],['kleidergrösse',['die']],
 ['geschenk',['das']],['grossmama',['die']],
 ['socke',['die']],['socken',['pl']],['schuhe',['pl']],['schal',['der']],
 ['oma',['die']],['grossmutter',['die']],['grossvater',['der']],
]);
const sizeOwners=new Map([
 ['jackengrösse','jacke'],['mantelgrösse','mantel'],['pullovergrösse','pullover'],
]);
export const clothesNoun = noun => sizeOwners.has(fold(noun)) ? ['die'] : nouns.get(fold(noun));
const relatives=new Map([['grossmutter','oma'],['grossmama','oma'],['grossvater','opa'],['mama','mutter'],['papa','vater']]);
const know = v => !v || typeof v!=='object' || (!v.unknown?.length && Object.entries(v).every(([k,x])=>k==='unknown' || (Array.isArray(x)?x.every(know):know(x))));
const negative = c => c.neg || c.elems.some(e=>e.neg || e.np?.neg || e.degree==='nicht' || ['nicht','leider nicht','gar nicht','noch nicht','nicht mehr'].includes(e.word));
const self = c => ['ich','wir'].includes(c.subj?.head);
const formal = c => c.subj?.head==='sie' && c.subj.formal!==false;
const fitsWell=['gut','perfekt','prima','wunderbar'];
const fitOpposites=new Map([['gross','klein'],['klein','gross']]);
export function clothesText(text,task) {
 if (task.act==='size') {
  const echoed=text.match(/^((?:D(?:er|ie|as)|Diese[rs]?) [\p{L}-]+) ist (in welcher (?:Kleider)?Größe)( da)?\?$/u);
  if (echoed) {
   const [,item,question,available='']=echoed;
   return `In${question.slice(2)} ist ${item[0].toLocaleLowerCase('de')}${item.slice(1)}${available}?`;
  }
  // The actual label is unstated in the exercise. Parse a proposal as a named size.
  const label=/(?<![\p{L}\p{N}])(?:(in) )?Größe (?:XXS|XS|S|M|L|XL|XXL|XXXL|\d{1,3})(?![\p{L}\p{N}])/gu;
  return text.replace(label,(_match,inSize)=>inSize ? 'in dieser Größe' : 'diese Größe');
 }
 if (task.act==='fit' && task.trait!=='gut') {
  return text.replace(/(?<!\p{L})eine (?:Nummer|Größe) (?=zu (?:groß|klein)(?!\p{L}))/gu, 'etwas ');
 }
 if (task.act!=='compare') return text;
 const front=text.match(/^(billiger als [^.!?]+?)\s+ist\s+([^.!?]+)([.!]?)$/iu);
 if (!front) return text;
 const [,comparison,subject,punctuation]=front;
 return subject[0].toLocaleUpperCase('de')+subject.slice(1)+' ist '+comparison[0].toLocaleLowerCase('de')+comparison.slice(1)+punctuation;
}
const allowed = (c,uses) => c.elems.every(e=>uses.includes(e) || e.kind==='adv' && ['bitte','gern','gerne','auch','doch','hier','noch','leider','jetzt','mal','genau','wirklich','denn'].includes(e.word) && !e.neg);
const pp = (c,prep) => c.elems.filter(e=>e.kind==='pp' && e.prep===prep);
const sizeNouns=new Set(['grösse','grössen','kleidergrösse']);
const sizeWord=noun=>sizeNouns.has(noun) || sizeOwners.has(noun);
const demonstratives={er:'der',sie:'die',ihn:'den'};
const garment=(n,thing,pronoun)=>!n?.list && (n?.head===fold(thing)
  || Boolean(pronoun && n?.kind==='pron' && [pronoun,demonstratives[pronoun]].includes(n.head) && n.formal!==true));

function size(q,c,embedded=false) {
 if (c.perfect || c.past || negative(c)) return 'task';
 if (!c.question && !embedded) return 'task';
 const owners=pp(c,'von');
 const namedOwner=sizeOwners.get(c.acc?.head);
 const namedSize=!c.acc?.list && (c.acc?.of || owners.length || namedOwner) && sizeWord(c.acc?.head) && ['sagen','nennen'].includes(c.lemma);
 if (namedSize) {
  if (!formal(c) || c.dat && c.dat.head!=='mir' || c.modal && c.modal!=='können') return 'task';
  if (namedOwner && namedOwner!==fold(q.thing)) return 'word';
  if (c.acc.of) {
   const owner=fold(q.thing)+(q.pronoun==='er'?'s':'');
   if (c.acc.of!==owner) return c.acc.of===fold(q.thing) ? 'ending' : 'word';
   if (!c.acc.ofGenders?.includes(q.pronoun==='er' ? 'der' : 'die')) return 'article';
  }
  if (owners.length>1 || owners.some(owner=>!garment(owner.np,q.thing))) return 'word';
  return allowed(c,[c.subj,c.acc,c.dat,...owners]) ? 'yes' : null;
 }
 if (c.modal) return 'task';
 const wh = c.wh?.np;
 const splitSize = c.wh?.word==='was' && ['haben','sein'].includes(c.lemma)
   ? pp(c,'für').find(e=>e.np.det==='ein' && sizeWord(e.np.head)) : null;
 const sizeAfterVerb = c.lemma==='haben' && formal(c)
   ? pp(c,'in').find(e=>e.np.det==='welch' && sizeWord(e.np.head)) : null;
 const sizeAdjective=c.wh?.word==='wie gross' && c.lemma==='sein';
 const namedLabel=n=>n?.head==='grösse' && n.det==='dies' && !n.list;
 const specificSize=pp(c,'in').find(e=>namedLabel(e.np));
 const confirmsSize=['sein','haben','geben'].includes(c.lemma) && (specificSize || namedLabel(c.pred) || namedLabel(c.acc));
 if (!sizeWord(wh?.head) && !splitSize && !sizeAfterVerb && !sizeAdjective && !confirmsSize) return 'task';
 const askedOwner=sizeOwners.get(wh?.head || splitSize?.np.head || sizeAfterVerb?.np.head);
 if (askedOwner && askedOwner!==fold(q.thing)) return 'word';
 const asksSeller = c.lemma==='haben' && formal(c) && (c.wh?.prep==='in' || sizeAfterVerb);
 const item = c.subj?.head==='es' && c.lemma==='geben' || asksSeller ? c.acc : c.subj;
 if (!item) return 'missing';
 const points = ['es','das'].includes(item.head) && c.lemma==='sein';
 const related = points ? pp(c,'bei') : [];
 if (related.length>1 || related.some(ref=>!garment(ref.np,q.thing))) return 'word';
 if (!garment(item,q.thing,q.pronoun) && !points) return 'word';
 if (!['sein','haben','geben','wissen'].includes(c.lemma)) return 'task';
 return allowed(c,[c.subj,c.acc,c.pred,wh,splitSize,sizeAfterVerb,specificSize,...related]) ? 'yes' : null;
}

const expectedRecipient=(person,q)=>Boolean(person && !person.list
  && (relatives.get(person.head)||person.head)===fold(q.person)
  && (person.detKind!=='poss' || person.det==='mein'));

function recipient(q,c) {
 if (c.perfect || c.past || c.question || negative(c)) return 'task';
 const objectPronoun=q.pronoun==='er' ? 'ihn' : q.pronoun;
 if (c.lemma==='bekommen') {
  if (!expectedRecipient(c.subj,q) || !garment(c.acc,q.thing,objectPronoun)) return 'word';
  return allowed(c,[c.subj,c.acc]) ? 'yes' : null;
 }
 const receivers=pp(c,'für');
 if (receivers.length>1 || receivers.length && c.dat) return 'word';
 const [receiver]=receivers;
 const indirect=['kaufen','schenken'].includes(c.lemma) ? c.dat : null;
 const person=receiver?.np || indirect;
 if (!person) return 'missing';
 if (!expectedRecipient(person,q)) return 'word';
 if (c.frag) return allowed(c,receivers) ? 'yes' : null;
 const gift = c.lemma==='sein' && ['geschenk','geschenke'].includes(c.pred?.head) && !c.pred.list ? c.pred : null;
 if (c.lemma==='sein') {
  if (!garment(c.subj,q.thing,q.pronoun) && c.subj?.head!=='das') return 'word';
 } else if (['kaufen','nehmen','möchten','suchen','schenken'].includes(c.lemma) && self(c)) {
  if (!garment(c.acc,q.thing,objectPronoun)) return 'word';
 } else return 'task';
 return allowed(c,[c.subj,c.acc,indirect,gift,...receivers]) ? 'yes' : null;
}

function fitAgreement(c) {
 // A genitive plural reading of the same words cannot supply a nominative subject.
 if (c.subj.kind==='np' && !c.subj.combos.some(form=>form.c==='n' && form.g!=='pl')) return 'word';
 return c.reading?.persons?.includes('er') ? null : 'agreement';
}

function fit(q,c,polarity) {
 if (c.past || c.perfect || c.question || c.modal || negative(c)) return 'task';
 if (c.frag) return q.trait==='gut' && polarity!=='nein' && c.elems.length===1 && fitsWell.includes(c.elems[0].word) ? 'yes' : 'missing';
 const judges=q.trait!=='gut' && c.lemma==='finden' && self(c);
 const item=judges ? c.acc : c.subj;
 const itemPronoun=judges && q.pronoun==='er' ? 'ihn' : q.pronoun;
 const contextualSize=q.trait==='gut' && !item?.list && sizeNouns.has(item?.head)
   && (['def','dies'].includes(item.detKind) || item.adjs?.includes('neu'));
 if (!garment(item,q.thing,itemPronoun) && !contextualSize) return 'word';
 if (judges && item.kind==='np' && !item.combos.some(form=>form.c==='a' && form.g!=='pl')) return 'word';
 if (!judges) {
  const agreement=fitAgreement(c);
  if (agreement) return agreement;
 }
 const recipient = c.dat || c.elems.find(e=>e.kind==='pron' && e.head==='mir');
 const forWhom=pp(c,'für');
 if (recipient && recipient.head!=='mir' || forWhom.some(e=>e.np.head!=='mich')) return 'word';
 if (q.trait==='gut') {
  if (polarity==='nein') return 'task';
  const currentSize=pp(c,'in').filter(e=>e.np.det==='dies' && e.np.head==='grösse' && !e.np.list);
  const rightSize=c.lemma==='sein' && c.elems.some(e=>e.kind==='adv' && e.word==='genau')
    && c.elems.find(e=>['adj','adv'].includes(e.kind) && e.word==='richtig');
  if (!['passen','sitzen'].includes(c.lemma) && !rightSize) return 'task';
  if (c.elems.some(e=>['adj','adv'].includes(e.kind) && ['schlecht','falsch'].includes(e.word))) return 'word';
  const degree = c.elems.find(e=>['adv','adj'].includes(e.kind) && fitsWell.includes(e.word));
  if (linkedPredicateConflict(degree,fitsWell,['schlecht','falsch'])
    || linkedPredicateConflict(rightSize,['richtig'],['falsch'])) return 'word';
  return allowed(c,[c.subj,recipient,degree,rightSize,...currentSize,...forWhom]) ? 'yes' : null;
 }
 if ((!judges && c.lemma!=='sein') || polarity==='ja') return 'task';
 const adj=c.elems.find(e=>e.kind==='adj' && ['gross','klein','lang','kurz','eng','weit'].includes(e.word));
 if (!adj || adj.word!==fold(q.trait)) return adj ? 'word' : 'missing';
 if (linkedPredicateConflict(adj,[fold(q.trait)],[fitOpposites.get(fold(q.trait))])) return 'word';
 if (!(adj.degree || []).includes('zu')) return 'missing';
 return allowed(c,[c.subj,item,recipient,adj,...forWhom]) ? 'yes' : null;
}

function compare(q,c) {
 if (c.question || c.perfect || c.past || c.frag || c.modal || negative(c)) return 'task';
 const judges=c.lemma==='finden' && self(c);
 if ((!judges && c.lemma!=='sein') || !garment(judges ? c.acc : c.subj,q.cheaper)) return 'word';
 const compare=c.elems.find(e=>e.kind==='adj' && e.word==='billiger');
 const refs=pp(c,'als');
 if (!compare || !refs.length) return 'missing';
 if (linkedPredicateConflict(compare,['billiger'],['teurer'])) return 'word';
 if (refs.length!==1 || !garment(refs[0].np,q.dearer)) return 'word';
 if (!refs[0].np.combos?.some(f=>f.c===(judges ? 'a' : 'n'))) return 'article';
 const emphasis=c.elems.filter(e=>e.kind==='adv' && e.word==='deutlich');
 const today=c.elems.find(e=>e.kind==='time' && e.rel==='heute' && !e.part && !e.prep);
 return allowed(c,[c.subj,c.acc,compare,today,...refs,...emphasis]) ? 'yes' : null;
}

function without(q,clauses,courtesy) {
 const [c,...rest]=clauses;
 if (!c) return 'missing';
 if (clauses.some(p=>p.question || negative(p) || p.past || p.perfect)) return 'task';
 if (rest.some(p=>!p.frag)) return null;
 const n=c.frag ? c.elems.find(e=>e.kind==='np') : c.acc;
 if (n && !garment(n,q.thing,q.pronoun)) return 'word';
 if (!c.frag && (!self(c) || !['nehmen','kaufen','möchten','haben'].includes(c.lemma))) return 'task';
 const all=clauses.flatMap(p=>pp(p,'ohne'));
 if (!all.length) return 'missing';
 if (all.length!==1 || !garment(all[0].np,q.excluded)) return 'word';
 if (!n && !(c.frag && courtesy)) return 'missing';
 return clauses.every(p=>allowed(p,[c.subj,n,...all,...p.elems.filter(e=>e.kind==='adv' && e.word==='nur')])) ? 'yes' : null;
}

export function clothesMeaning(turn,sentences) {
 const q=clothesTask(turn);
 if (!q || !sentences || !know(sentences)) return null;
 const all=sentences.flatMap(s=>s.clauses);
 const clauses=all.filter(c=>!c.around);
 const polarity=all.find(c=>['ja','nein','doch'].includes(c.around))?.around;
 if (q.act==='without') return without(q,clauses,all.some(c=>c.around==='bitte'));
 const [c,follow]=clauses;
 if (q.act==='compare' && clauses.length===2 && follow.joined===',' && c.lemma==='finden' && self(c)
   && !c.modal && !c.past && !c.perfect && !c.question && !negative(c) && allowed(c,[c.subj])) return compare(q,follow);
 if (q.act==='size' && clauses.length===2 && c.frag && follow.joined===','
   && c.elems.length===1 && garment(c.elems[0],q.thing)) return size(q,follow);
 if (q.act==='size' && clauses.length===2 && follow.dependent && follow.joined===',' && formal(c)
   && c.question && !c.wh && ['wissen','sagen','nennen'].includes(c.lemma) && !c.past && !c.perfect && !negative(c)
   && (!c.dat || c.dat.head==='mir') && allowed(c,[c.subj,c.dat])) return size(q,follow,true);
 if (q.act==='fit' && q.trait==='gut' && !clauses.length) {
  const affirmation=all.some(c=>/^((sehr|ganz) )?gut$/u.test(c.around || ''));
  if (polarity==='nein') return 'task';
  return polarity==='ja' || affirmation ? 'yes' : 'missing';
 }
 if (q.act==='fit' && q.trait!=='gut' && clauses.length===2 && sentences.length===1 && c.lemma==='passen'
   && !c.past && !c.perfect && !c.question && negative(c) && (!c.dat || c.dat.head==='mir')) {
  if (!garment(c.subj,q.thing,q.pronoun)) return 'word';
  const agreement=fitAgreement(c);
  if (agreement) return agreement;
  if (allowed(c,[c.subj,c.dat,...c.elems.filter(e=>['nicht','leider nicht'].includes(e.word))])) return fit(q,follow,polarity);
 }
 if (q.act==='recipient' && clauses.length>1 && clauses.flatMap(c=>pp(c,'für')).length>1) return 'word';
 if (clauses.length!==1) return clauses.length ? null : 'missing';
 if (q.act==='size') return size(q,c);
 if (q.act==='recipient') return recipient(q,c);
 if (q.act==='fit') return fit(q,c,polarity);
 if (q.act==='compare') return compare(q,c);
 return null;
}
