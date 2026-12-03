// Entity, inventory and measured-amount facts are authored on the turn.
// Shopping reuses these rules and the same clause/order/repair pipeline.
import { numberWordsToDigits } from './check.js';
import { ADVERBS, fold } from './germanForms.js';

export const housingTask = turn => ['housing','shopping'].includes(turn?.meaning?.domain) ? turn.meaning : null;
const receiptNouns = new Map([
  ['quittung', ['die']], ['beleg', ['der']], ['kassenbon', ['der']], ['kassenzettel', ['der']], ['bon', ['der']],
]);
const shoppingNouns = new Map([
  ...receiptNouns, ['nähe', ['die']], ['plan', ['der']], ['liter', ['der', 'das']], ['gramm', ['das']],
]);
const euroNotes = new Map([
  [5,'Fünfer'], [10,'Zehner'], [20,'Zwanziger'], [50,'Fünfziger'],
  [100,'Hunderter'], [200,'Zweihunderter'], [500,'Fünfhunderter'],
]);
const noteValues = new Map([...euroNotes].map(([value,label])=>[fold(label),value]));
export const shoppingNoun = noun => shoppingNouns.get(fold(noun)) ?? (noteValues.has(fold(noun)) ? ['der','pl'] : null);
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
export function housingText(text, task, readings) {
  const source=task?.domain==='shopping' ? String(text)
    .replace(/(?<!\p{L})krieg(e|st|t|en)(?!\p{L})/giu,(word,end)=>(word[0]===word[0].toUpperCase()?'B':'b')+'ekomm'+end.toLowerCase())
    .replace(/(?<![\p{L}\d])(\d+|\p{L}+)[-‑]Euro[-‑]?Schein(?!\p{L})/giu,(word,denomination)=>euroNotes.get(number(denomination)) ?? word)
    .replace(/(?<!\p{L})(?:kg|Kilogramm)(?!\p{L})/giu,'Kilo')
    .replace(/(?<!\p{L})(?:Stk|St)\.?(?!\p{L})/giu,'Stück') : text;
  const surface=String(source).normalize('NFC');
  return surface.replace(/\p{L}+/gu,(word,at)=>{
    const next=surface.slice(at+word.length).match(/^\s+(\p{L}+)/u)?.[1];
    return task?.domain==='shopping' && /^eins$/iu.test(word) && next && !ADVERBS.has(fold(next))
      && readings?.(next)?.length ? word : numberWordsToDigits(word);
  })
    .replace(/(?<!\p{L})(\d+)\s+(Stücke)(?!\p{L})/giu,(all,n,unit)=>task?.domain==='shopping' && Number(n)>1 ? n+' '+unit.slice(0,-1) : all)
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

// Keep grammatical number forms visible before cardinal normalisation erases them.
// A repair is only a diagnosis candidate; the caller verifies the complete reading.
export function shoppingNumberRepairs(text) {
  const out=[];
  for (const ending of ['', 'e', 'en', 'em', 'er', 'es']) {
    const one=text.replace(/(?<!\p{L})eins(?=\s+\p{L})/giu,'ein'+ending);
    if (one!==text) out.push({text:one,fault:'article'});
  }
  const cardinal=text.replace(/(?<!\p{L})(\p{L}+?)en(?=\s+\p{L})/giu,(all,stem)=>number(stem)>1 && number(all)===null ? stem : all);
  if (cardinal!==text) out.push({text:cardinal,fault:'word'});
  const unit=text.replace(/(?<!\p{L})(\d+|\p{L}+)\s+Stücken(?=\s|[.!?,]|$)/giu,(all,n)=>number(n)>1 ? n+' Stücke' : all);
  if (unit!==text) out.push({text:unit,fault:'article'});
  const singular=text.replace(/(?<!\p{L})(ein|1)\s+(Kilos|Kilogramme|Stücke)(?!\p{L})/giu,(_,n,unit)=>n+' '+unit.replace(/s$|e$/u,''));
  if (singular!==text) out.push({text:singular,fault:'article'});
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
const shoppingOnly = (c, allowed) => elements(c).every(e => allowed.includes(e)
  || (e.kind === 'adv' && ['bitte','hier','da','dort','auch','ebenfalls','noch','gern','gerne','nur','genau','ausserdem'].includes(e.word))
  || (e.kind === 'pp' && e.prep === 'zu' && e.word === 'zum' && e.c === 'd' && e.np.head === 'beispiel'
    && !e.np.adjs?.length && !e.np.amount && !e.np.neg)
  || (e.kind === 'time' && e.rel === 'heute' && (!e.parts || e.parts.every(p=>p.rel==='heute'))));
const amountOf = n => n ? number(String(n.amount ?? (n.kind==='num' ? n.head : n.det==='ein' ? 1 : ''))) : null;
const purchasePurpose = c => pps(c).filter(p=>p.prep==='für' && ['np','pron'].includes(p.np.kind)
  && !p.np.list && !p.np.amount && !p.np.adjs?.length);
const wantedGoods = (names, wanted) => names.length===wanted.length && new Set(names).size===names.length
  && names.every(n=>wanted.map(fold).includes(n)) ? 'yes' : 'word';
const receiveVerbs = ['bekommen','kriegen','erhalten'];
const purchaseVerbs = [...receiveVerbs,'brauchen','benötigen','möchten','wollen','nehmen','kaufen','bestellen','suchen'];
const ownQuestion = c => c.question && !c.wh && ['ich','wir'].includes(c.subj?.head)
  && !['müssen','sollen','möchten','wollen'].includes(c.modal);
const permission = c => ['können','dürfen'].includes(c.modal) || c.polite;
const receivingQuestion = c => ownQuestion(c) && (
  (receiveVerbs.includes(c.lemma) && !['müssen','sollen','möchten','wollen'].includes(c.modal))
  || (['haben','nehmen','mitnehmen'].includes(c.lemma) && permission(c)));
const goodsQuestion = c => receivingQuestion(c)
  || (ownQuestion(c) && permission(c) && ['kaufen','bestellen'].includes(c.lemma));
const buyerDative = n => n?.kind === 'pron' && ['mir','uns'].includes(n.head);
function sellerOrderRequest(c) {
  if (!['geben','einpacken','verkaufen'].includes(c.lemma) || c.subj?.head !== 'sie' || c.subj.formal !== true || c.wh) return null;
  // The reader parses the formal imperative's verb-first order as inversion.
  const first = elements(c)[0];
  const request = c.modal ? c.question && permission(c)
    : c.question || (c.before === 1 && first?.kind === 'adv' && first.word === 'bitte');
  if (!request) return null;
  // With case-syncretic forms, identify the buyer and goods once both cases are possible.
  const swapped = buyerDative(c.acc) && c.acc.combos?.some(x=>x.c==='d')
    && c.dat?.kind==='np' && c.dat.combos?.some(x=>x.c==='a');
  return swapped ? { object:c.dat, recipient:c.acc } : { object:c.acc, recipient:c.dat };
}
const paymentQuestion = c => ownQuestion(c) && permission(c) && ['geben','zahlen','bezahlen'].includes(c.lemma);
const shoppingRequest = (c, questionRequest = false) => !c.perfect && !c.past && !c.passive
  && (!c.modal || ['möchten','wollen'].includes(c.modal) || questionRequest);

/** Shopping acts add payment and receipt requests to the existing fact reader. */
function shoppingMeaning(q, clauses, turn, readings, sentences, isPluralOf) {
  const finish = result => result==='yes' && q.oneSentence && clauses.every(c=>c.frag) ? 'missing' : result;
  if (q.act==='need') {
    if (!Array.isArray(q.goods) || !q.goods.length) return null;
    const named=[];
    for (const c of clauses) {
      const giving=sellerOrderRequest(c);
      const request=goodsQuestion(c) || giving;
      if (c.question && !request) return 'task';
      if (!shoppingRequest(c,request)) return null;
      const nouns=c.frag ? elements(c).filter(e=>e.combos) : [giving ? giving.object : c.acc].filter(Boolean);
      if (!c.frag && !purchaseVerbs.includes(c.lemma)
        && !(c.lemma==='haben' && c.polite) && !request) return null;
      if (!c.frag && !giving && !['ich','wir'].includes(c.subj?.head)) return c.subj?.kind==='pron' ? 'word' : null;
      if (giving?.recipient && !buyerDative(giving.recipient)) return 'word';
      const purpose=purchasePurpose(c);
      const extra=elements(c).filter(e=>e.kind==='adv' && e.word==='dazu');
      if (!nouns.length || purpose.length>1 || !shoppingOnly(c,[c.subj,...nouns,giving?.recipient,...purpose,...extra])) return null;
      for (const n of nouns.flatMap(members)) {
        if (n.kind!=='np' || n.adjs?.length) return null;
        // A need identifies the goods; a grammatical positive amount may add detail.
        // Quantity tasks below still require their exact authored amount and unit.
        if ((n.amount || n.measure) && !(amountOf(n)>0)) return null;
        const singular=n.combos?.some(x=>x.g==='pl') && q.goods.find(g=>isPluralOf(n.head,fold(g)));
        named.push(singular ? fold(singular) : n.head);
      }
    }
    return finish(wantedGoods(named,q.goods));
  }
  if (q.act==='quantity' || q.act==='payment') {
    if (!Number.isFinite(q.value) || (q.act==='quantity' && (!q.goods || !q.unit))) return null;
    let quantified=0;
    for (const c of clauses) {
      const money=q.act==='payment';
      // A deictic fragment may be separated from the amount by a comma.
      if (money && c.frag && elements(c).length && elements(c).some(e=>e.kind==='adv' && ['hier','da'].includes(e.word))
        && elements(c).every(e=>e.kind==='adv' && ['hier','da','bitte'].includes(e.word))) continue;
      const giving=!money && sellerOrderRequest(c);
      const request=money ? paymentQuestion(c) : goodsQuestion(c) || giving;
      if (c.question && !request) return 'task';
      if (!shoppingRequest(c,request)) return null;
      const withMoney=pps(c).filter(p=>p.prep==='mit');
      const recipient=money ? pps(c).filter(p=>p.prep==='für' && p.np.head==='sie' && p.np.formal) : [];
      // An accusative recipient can otherwise be read as the object, with money
      // occupying the dative slot. Identify that understood case error explicitly.
      if (money && c.lemma==='geben' && ['ich','wir'].includes(c.subj?.head)
        && c.acc?.kind==='pron' && c.acc.head==='sie' && c.acc.formal && c.dat?.money
        && shoppingOnly(c,[c.subj,c.acc,c.dat])) return amountOf(c.dat)===q.value ? 'article' : 'word';
      const object=giving ? giving.object : c.acc;
      const dative=giving ? giving.recipient : c.dat;
      const value=c.frag ? elements(c).find(e=>['np','num'].includes(e.kind)) || (money && withMoney.length===1 ? withMoney[0].np : null)
        : object || c.pred || (money && withMoney.length===1 ? withMoney[0].np : c.lemma==='sein' ? c.subj : null);
      if (!value || value.list) return null;
      const unit=money ? 'euro' : fold(q.unit);
      const statedUnit=value.measure || value.head;
      const half=!money && ['kilo','gramm'].includes(statedUnit) && value.det==='ein'
        && value.adjs?.length===1 && value.adjs[0]==='halb';
      if (value.adjs?.length && !half) return null;
      // A supplied goods label may precede a measured fragment: Brot: 1 kg.
      if (c.frag && value.kind==='np' && amountOf(value)===null && !value.measure) {
        if (!shoppingOnly(c,[value])) return null;
        if (value.head!==(money ? 'euro' : fold(q.goods))) return 'word';
        continue;
      }
      quantified++;
      const pointing=c.lemma==='sein' && (['das','es'].includes(c.subj?.head) || c.subj===value);
      const buying=!money && ['ich','wir'].includes(c.subj?.head) && (purchaseVerbs.includes(c.lemma) || c.lemma==='haben');
      const paying=money && ((['ich','wir'].includes(c.subj?.head) && (['geben','zahlen','bezahlen'].includes(c.lemma)
          || (c.lemma==='haben' && recipient.length===1)))
        || (['haben',...receiveVerbs].includes(c.lemma) && c.subj?.head==='sie' && c.subj.formal && c.reading?.persons?.includes('sie')));
      const measured=!money && ['sein','wiegen','haben'].includes(c.lemma) && subject(c,q.goods,turn,readings);
      const available=!money && c.lemma==='geben' && c.subj?.head==='es' && !c.modal;
      if (money && c.lemma==='haben' && ['ich','wir'].includes(c.subj?.head) && !pps(c).length) return null;
      if (!c.frag && !pointing && !buying && !paying && !measured && !available && !request) return c.subj?.kind==='pron' ? 'word' : null;
      if (dative && !(money && dative.head==='ihnen' && dative.formal!==false) && !(giving && buyerDative(dative))) return 'word';
      const weight=measured && fold(q.unit)==='kilo' ? elements(c).filter(e=>e.kind==='adj' && e.words?.length===1 && e.word==='schwer' && !e.degree?.length && !e.neg) : [];
      const canRefer=!money && (c.frag || buying || giving) && !value.measure && value.head===unit;
      const partitive=canRefer
        ? pps(c).filter(p=>p.prep==='von' && p.np.kind==='np' && !p.np.list && !p.np.amount && !p.np.adjs?.length) : [];
      const reference=canRefer ? elements(c).filter(e=>e.kind==='adv' && e.word==='davon') : [];
      const purpose=money ? [] : purchasePurpose(c);
      if (partitive.length+reference.length>1 || purpose.length>1) return null;
      if (partitive.length && partitive[0].np.head!==fold(q.goods)) return 'word';
      if (!shoppingOnly(c,[c.subj,value,dative,...weight,...recipient,...partitive,...reference,...purpose,...(money ? withMoney : [])])) return null;
      const n=amountOf(value);
      if (n===null) return null;
      if (pointing && !measured && n>1 && c.reading?.persons?.includes('er') && !c.reading.persons.includes('sie')) return 'agreement';
      const note=money ? noteValues.get(value.head) : undefined;
      const grams=unit==='kilo' && statedUnit==='gramm';
      if (value.kind!=='num' && !note) {
        if ((!grams && statedUnit!==unit) || (value.measure && value.head!==fold(q.goods))) return 'word';
      }
      const amount=(note ? n*note : grams ? n/1000 : n)*(half ? 0.5 : 1);
      if (amount!==q.value) return 'word';
    }
    return quantified ? finish('yes') : null;
  }
  if (q.act==='receipt') {
    if (!Array.isArray(q.goods)) return null;
    if (clauses.length!==1 && !clauses.slice(1).every(c=>c.frag && c.joined==='und'
      && elements(c).length && elements(c).every(e=>e.kind==='pp' && e.prep==='für'))) return null;
    let c=clauses.length===1 ? clauses[0] : {...clauses[0],elems:clauses.flatMap(elements)};
    // Question intonation also permits a subject-first finite question.
    if (!c.frag && sentences.length===1 && sentences[0].stop==='?' && elements(c)[0]===c.subj) c={...c,question:true};
    const elliptical=c.frag && sentences.length===1 && sentences[0].stop==='?'
      && sentences[0].clauses.some(part=>part.around==='bitte' || elements(part).some(e=>e.kind==='adv' && e.word==='bitte'));
    if (!c.question && !elliptical) return 'task';
    if (c.perfect || c.past || c.passive) return null;
    const pronoun=nounPronoun(q.subject||'Quittung',turn,readings);
    const request=c.lemma==='bitten' && ownQuestion(c) && permission(c) ? pps(c).filter(p=>p.prep==='um') : [];
    if (request.length>1) return null;
    const object=elliptical ? elements(c).find(e=>e.combos) : request[0]?.np ?? c.acc;
    const receipt=members(object).filter(n=>receiptNouns.has(n.head)
      || (n.kind==='pron' && n.formal!==true && n.head===(pronoun==='er'?'ihn':pronoun)));
    const recipient=pps(c).filter(p=>p.prep==='für' && ['mich','uns'].includes(p.np.head));
    const purpose=pps(c).filter(p=>p.prep==='für' && !recipient.includes(p));
    if (c.wh) return 'task';
    if (purpose.some(p=>!q.goods.map(fold).includes(p.np.head))) return 'word';
    if (purpose.some(p=>p.np.adjs?.length)) return null;
    const receive=receivingQuestion(c);
    const give=c.subj?.head==='sie' && (c.subj.formal || c.reading?.persons?.includes('sie'))
      && ((c.lemma==='haben' && !c.modal) || (['geben','ausstellen'].includes(c.lemma) && c.dat?.head==='mir' && !['müssen','sollen'].includes(c.modal)));
    const available=c.lemma==='geben' && c.subj?.head==='es' && !c.modal;
    if (!receive && !give && !available && !elliptical && !request.length) return c.acc ? 'task' : null;
    const reference=elements(c).filter(e=>e.kind==='adv' && e.word==='dafür');
    if (!shoppingOnly(c,[c.subj,object,c.dat,...recipient,...purpose,...reference,...request])) return null;
    if (!receipt.length && members(object).some(n=>n.kind==='np' && !readings?.(n.head)?.length)) return null;
    if (receipt.length!==1 || members(object).length!==1) return 'word';
    if (receipt[0].adjs?.length || (receipt[0].amount && number(receipt[0].amount)!==1)) return null;
    return 'yes';
  }
  return null;
}

/** yes / a named fault / null (unverified), over a complete grammatical reading. */
export function housingMeaning(turn, sentences, readings, isPluralOf) {
  const q=housingTask(turn);
  if (!q || !sentences || !noUnknown(sentences)) return null;
  if (sentences.some(s=>s.clauses.some(c=>c.reading?.persons?.length===1 && c.reading.persons[0]==='du'))) return 'address';
  const clauses=sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
  if (!clauses.length) return 'missing';
  if (clauses.some(denied)) return 'task';
  if (q.oneSentence && sentences.filter(s=>s.clauses.some(c=>!c.around)).length !== 1) return 'task';
  if (clauses.some(c=>c.subj?.adjs?.length)) return null;
  const answer = result => result === 'yes' && q.oneSentence && clauses.every(c=>c.frag) ? 'missing' : result;
  if (q.domain==='shopping' && q.act!=='inventory') return shoppingMeaning(q,clauses,turn,readings,sentences,isPluralOf);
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
  if (q.act==='inventory' && clauses.some(c=>c.question)) return 'task';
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
  if (q.act === 'rooms' || q.act === 'inventory') {
    const items=q.act==='rooms' ? q.rooms : q.members;
    const normalize=q.act==='rooms' ? room : fold;
    if (!Array.isArray(items) || !items.length || !q.subject) return null;
    const wanted = new Set(items.map(normalize));
    const said=[];
    let finite=false;
    for (const c of clauses) {
      finite=!c.frag || Boolean(c.joined && finite);
      if (q.act==='inventory' && c.lemma==='brauchen') return 'task';
      if (q.act==='inventory' && c.question) return 'task';
      const location=pps(c).filter(p=>p.c.includes('d') && !p.np.adjs?.length
        && ((p.prep==='in' && (p.np.head===fold(q.subject) || (q.act==='inventory' && p.np.head==='nähe' && p.np.det==='der')))
          || (q.act==='inventory' && p.prep==='auf' && p.np.head==='plan')));
      const local=q.act==='inventory' && (location.length || elements(c).some(e=>e.kind==='adv' && ['hier','da','dort'].includes(e.word)));
      const there=c.lemma==='sein' && (elements(c).some(e=>e.kind==='adv' && ['da','dort','hier'].includes(e.word)) || (q.act==='inventory' && location.length));
      const finding=local && c.lemma==='finden' && (['ich','wir'].includes(c.subj?.head) || (c.subj?.head==='sie' && c.subj.formal));
      const pointing=q.act==='inventory' && c.lemma==='sein' && ['das','es'].includes(c.subj?.head);
      const inventory=c.frag ? elements(c).filter(e=>e.combos) : c.acc ? [c.acc] : pointing ? [c.pred].filter(Boolean) : there ? [c.subj] : [];
      const frame=c.frag || (c.lemma==='haben' && (subject(c,q.subject,turn,readings) || (local && c.subj?.head==='wir'))) || (c.lemma==='geben' && c.subj?.head==='es')
        || (c.lemma==='brauchen' && c.subj?.head==='ich') || finding || there || pointing;
      if (!frame) {
        if (c.lemma === 'haben' && (c.acc?.head === fold(q.subject) || (c.subj?.head === 'sie' && c.reading?.persons?.includes('sie')))) return 'verb';
        return null;
      }
      const adverbs=there ? elements(c).filter(e=>e.kind==='adv' && ['da','dort','hier'].includes(e.word)) : [];
      if (!inventory.length || !(q.act==='inventory' ? shoppingOnly : only)(c,[c.subj,...inventory,...location,...adverbs])) return null;
      if (inventory.some(n=>n.or) || c.joined==='oder') return 'task';
      for (const n of inventory.flatMap(members)) {
        if (n.adjs?.length || n.kind!=='np') return null;
        // Article-free shop lists are fragments; a finite clause needs determiners
        // on every singular count noun, including a partly determined list.
        if (q.act==='inventory' && finite && n.bare && !n.stuff && !n.combos.every(x=>x.g==='pl')) return 'article';
        // This is a set task, so counts other than one add unasked information.
        if (n.amount && number(n.amount)!==1) return null;
        said.push(normalize(n.head));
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
