import { fold } from './germanForms.js';

export const practiceTask = turn => turn?.meaning?.domain === 'practice' ? turn.meaning : null;

const nouns = new Map([
  ['schmerzen',['pl']], ['kopfschmerzen',['pl']], ['halsschmerzen',['pl']], ['bauchschmerzen',['pl']], ['zahnschmerzen',['pl']],
  ['kopfweh',['das']], ['halsweh',['das']], ['bauchweh',['das']],
  ['arzttermin',['der']], ['sprechstundentermin',['der']], ['termin',['der']], ['termine',['pl']],
  ['gesundheitskarte',['die']], ['krankenkassenkarte',['die']], ['versicherungskarte',['die']], ['bankkarte',['die']],
  ['krankenkasse',['die']],
  ['husten',['der']], ['tropfen',['pl']], ['tabletten',['pl']],
]);
export const practiceNoun = noun => nouns.get(fold(noun));
export const practiceMassNoun = noun => ['kopfweh','halsweh','bauchweh','husten'].includes(fold(noun));
const oneOf = (value,list) => list.includes(value);
const heads = noun => noun?.heads || (noun ? [noun.head] : []);
const own = noun => !noun?.of && (!noun?.detKind || noun.detKind !== 'poss' || noun.det === 'mein');
const first = c => c.subj?.head === 'ich';
const you = c => c.subj?.head === 'sie' && c.subj.formal !== false && c.reading?.persons?.includes('sie');
const negated = c => c.neg || c.elems.some(e => e.neg || e.np?.neg || e.degree === 'nicht'
  || (e.kind === 'adv' && ['nicht','noch nicht','nicht mehr','gar nicht','nie','niemals'].includes(e.word)));
const noUnknown = x => !x || typeof x !== 'object'
  || (!x.unknown?.length && Object.entries(x).every(([key,v]) => key === 'unknown'
    || (Array.isArray(v) ? v.every(noUnknown) : noUnknown(v))));
const allowed = (c, used, adverbs = []) => c.elems.every(e => used.includes(e)
  || (e.kind === 'adv' && oneOf(e.word,['bitte','auch','noch','leider','ja','doch',...adverbs]) && !e.neg && !e.degree));
const appointmentWord = n => oneOf(n?.head,['termin','termine','arzttermin','sprechstundentermin']);
const appointmentObject = (n, q) => appointmentWord(n) || n?.kind==='pron'
  && (n.head==='einen' || !q.day && ['ihn','den'].includes(n.head));
const insuranceWord = n => oneOf(n?.head,['versichertenkarte','versicherungskarte','krankenkassenkarte','gesundheitskarte','karte','sie','die']);
const samePart = (head, expected) => head === expected || (expected==='hände' && head==='händen');
const painPosition = c => c.elems.filter(e=>e.kind==='pp' && ['in','an'].includes(e.prep));
const intensity = ['sehr','stark','ein bisschen','ein wenig','etwas','ganz','viel'];
const currentModifiers = ['heute','jetzt','gerade','schon'];
const elapsedTimeNouns = ['minute','minuten','stunde','stunden','tag','tagen','woche','wochen','monat','monaten','jahr','jahren',
  'morgen','vormittag','mittag','nachmittag','abend','nacht','aufstehen','frühstück','mittagessen','abendessen'];

function pain(q,c) {
  const part = fold(q.part);
  const names = [part+'schmerzen',part+'weh'];
  if (c.frag) {
    return c.elems.some(n=>samePart(n.head,part) || names.includes(n.head)) ? 'missing' : null;
  }
  if (c.question || c.perfect || c.past || c.modal || negated(c)) return 'task';
  const painTimes=c.elems.filter(e=>e.kind==='time' || e.kind==='pp' && e.prep==='seit');
  const currentPain = e => (e.prep==='seit' && (e.kind==='pp'
    ? ['gestern','heute'].includes(e.np.head) || e.np.kind==='np' && elapsedTimeNouns.includes(e.np.head)
    : !e.range && (['gestern','heute','jetzt'].includes(e.rel) || e.day || e.month || e.h!==undefined)))
    || e.kind==='time' && !e.prep && e.rel==='heute';
  const ongoing = c.elems.filter(e=>e.kind==='adv' && e.word==='noch' && e.degree==='immer');
  if (painTimes.some(e=>!currentPain(e))) return 'task';
  if (['wehtun','schmerzen'].includes(c.lemma)) {
    if (!own(c.subj) || c.dat && c.dat.head!=='mir') return 'word';
    const sites = painPosition(c);
    if (c.subj?.head==='es') {
      if (!sites.length) return 'missing';
      if (sites.length!==1 || !samePart(sites[0].np.head,part) || !own(sites[0].np)) return 'word';
    } else if (heads(c.subj).length!==1 || !samePart(c.subj?.head,part) || sites.length) return 'word';
    return allowed(c,[c.subj,c.dat,...sites,...painTimes,...ongoing],[...intensity,...currentModifiers,'hier','da']) ? 'yes' : null;
  }
  if (c.lemma!=='haben') return null;
  if (!first(c) || !own(c.acc)) return 'word';
  if (c.acc?.head === 'schmerzen') {
    const site = painPosition(c);
    if (site.length!==1) return 'missing';
    if (!samePart(site[0].np.head,part) || !own(site[0].np)) return 'word';
    return allowed(c,[c.subj,c.acc,...site,...painTimes,...ongoing],['sehr','stark',...currentModifiers]) ? 'yes' : null;
  }
  if (!names.includes(c.acc?.head)) return 'word';
  return allowed(c,[c.subj,c.acc,...painTimes,...ongoing],['sehr','stark',...currentModifiers]) ? 'yes' : null;
}

function absence(q,c,replied) {
  const symptom = fold(q.symptom);
  if (c.question || c.perfect || c.past || c.modal) return 'task';
  if (!c.frag && !first(c)) return 'word';
  if (c.frag || c.lemma==='haben') {
    const mention = c.frag ? c.elems.find(e=>e.kind==='np' || e.kind==='pron') : c.acc;
    const negativePronouns=symptom==='fieber' ? ['keins','keines'] : ['keine'];
    if (mention?.kind==='pron' && negativePronouns.includes(mention.head)) return 'yes';
    const negatives = c.elems.filter(e=>e.kind==='adv' && ['nicht','leider nicht'].includes(e.word));
    const neutral = e => (e.kind==='adv' && ['leider','auch','zum glück','wirklich','heute','jetzt','gerade','überhaupt','mehr'].includes(e.word))
      || (e.kind==='pp' && e.prep==='zu' && e.np.head==='glück')
      || (e.kind==='time' && !e.prep && e.rel==='heute' && e.h===undefined);
    if (!mention && c.frag && negatives.length===1 && c.elems.every(e=>negatives.includes(e) || neutral(e))) return 'yes';
    const pronoun = mention?.kind==='pron' && (mention.head==='das' || mention.head===(symptom==='fieber' ? 'es' : 'sie'));
    if (mention?.head!==symptom && !pronoun) return mention ? 'word' : replied==='nein' ? 'missing' : null;
    const oneNegation=Number(Boolean(mention.neg)) + negatives.length === 1;
    return oneNegation && c.elems.every(e=>[c.subj,mention,...negatives].includes(e) || neutral(e)) ? 'yes' : 'task';
  }
  if (c.lemma==='sein') {
    const pred = c.elems.find(e=>e.kind==='adj' && e.word==='erkältet');
    if (pred) return symptom !== 'erkältung' ? 'word' : negated(c) ? 'yes' : 'task';
    const without = c.elems.find(e=>e.kind==='pp' && e.prep==='ohne');
    if (without) return without.np.head===symptom && !negated(c) ? 'yes' : 'word';
  }
  return null;
}

function card(q,c,courtesy) {
  const brought=c.perfect && first(c) && ['mitbringen','mitnehmen'].includes(c.lemma);
  const offered = !q.confirm && you(c) && c.lemma==='nehmen' && !c.modal && !c.wh
    && (courtesy || c.elems.some(e=>e.kind==='adv' && e.word==='bitte'));
  if ((c.question && !offered) || negated(c) || (c.perfect && !brought) || c.past) return 'task';
  const here = c.elems.find(e=>e.kind==='adv' && ['hier','da'].includes(e.word));
  const pointing = c.lemma==='sein' && c.subj?.head==='das';
  const card = c.frag ? c.elems.find(e=>e.kind==='np') : c.lemma==='sein' ? (pointing ? c.pred : c.subj) : c.acc;
  if (card && (!insuranceWord(card) || !own(card))) return 'word';
  if (c.frag) {
    if (!card && !here) return 'missing';
    return (here || courtesy || card?.det==='mein') && allowed(c,[card,here]) ? 'yes' : null;
  }
  const holder = c.elems.find(e=>e.kind==='pp' && e.prep==='bei');
  if (holder && holder.np.head!=='mir') return 'word';
  const carried = c.elems.find(e=>e.kind==='pp' && e.prep==='in' && e.c==='d'
    && ['tasche','jackentasche','handtasche','hosentasche','hand','rucksack','geldbeutel','geldbörse','portemonnaie'].includes(e.np.head));
  if (carried && !own(carried.np)) return 'word';
  const insurer = c.elems.find(e=>e.kind==='pp' && e.prep==='für' && e.np.head==='krankenkasse');
  if (c.lemma==='sein' && card && (here || pointing || c.pred?.head==='das' || q.confirm && (holder || carried))) {
    return allowed(c,[c.subj,c.pred,here,holder,insurer,carried]) ? 'yes' : null;
  }
  const recipient = c.dat?.head;
  if (recipient && !['ihnen'].includes(recipient)) return 'word';
  if (!card) return null;
  if (brought) {
    const current=c.elems.filter(e=>e.kind==='time' && !e.prep && e.rel==='heute' && e.h===undefined);
    return allowed(c,[c.subj,card,here,holder,insurer,...current],['heute','gerade']) ? 'yes' : null;
  }
  const shown = here && you(c) && (c.lemma==='haben' || !q.confirm && c.lemma==='sehen' && c.modal==='können');
  if (offered || shown) return allowed(c,[c.subj,card,here]) ? 'yes' : null;
  if (first(c) && c.lemma==='tragen' && !c.modal && (holder || carried)) {
    return allowed(c,[c.subj,card,here,holder,carried]) ? 'yes' : null;
  }
  if (['zeigen','geben','reichen'].includes(c.lemma) && first(c) && !c.modal) return allowed(c,[c.subj,c.dat,card,here]) ? 'yes' : null;
  if (first(c) && (c.lemma==='dabeihaben' || c.lemma==='haben' && (q.confirm || here || courtesy))) {
    const carrying = c.elems.find(e=>e.kind==='adv' && e.word==='dabei' && ['immer','noch'].includes(e.degree));
    return allowed(c,[c.subj,card,here,carrying,carried],['dabei','immer']) ? 'yes' : null;
  }
  return c.lemma==='haben' && first(c) ? null : 'task';
}

const appointmentDate = e => e.kind==='pp' && e.prep==='für' && e.np.kind==='date';
const calendar = e => e.kind==='time' || appointmentDate(e);
const arranging = ['vereinbaren','machen','ausmachen','abmachen','buchen','reservieren','finden'];

function appointment(q,c,courtesy,embedded=false,contextDates=[]) {
  if (negated(c) || c.perfect || c.past) return 'task';
  const noun = c.frag ? c.elems.find(e=>e.kind==='np' || appointmentObject(e,q)) : c.subj?.kind==='np' ? c.subj : c.acc;
  const object = appointmentObject(c.acc,q);
  const polite = courtesy || c.elems.some(e=>e.kind==='adv' && e.word==='bitte');
  const asking = c.question || embedded || c.imperative || polite && you(c) && ['geben','vereinbaren'].includes(c.lemma);
  const asksStaff = you(c) && c.lemma==='haben' && asking;
  const asksForTime = asksStaff && noun?.head==='zeit';
  const openSlot = q.day && c.question && c.subj?.head==='es' && c.lemma==='geben' && c.acc?.head==='etwas';
  if (noun && !appointmentObject(noun,q) && !asksForTime && !openSlot) return 'word';
  if (noun && !own(noun)) return 'word';
  const free = c.elems.find(e=>['adv','adj'].includes(e.kind) && ['frei','möglich'].includes(e.word));
  const times = [...c.elems,...contextDates].filter(e=>e.kind==='time');
  const dates = [...c.elems,...contextDates].filter(appointmentDate);
  const dateProposal = c.lemma==='sein' && c.reading?.polite && c.subj?.head==='es' && c.wh?.word==='wie';
  if (times.some(time=>time.prep==='mit') && !dateProposal) return 'task';
  const markedDays = c.elems.filter(e=>e.kind==='adv' && ['heute','morgen','übermorgen','gestern'].includes(e.word)
    && ['auch','erst','schon','noch','nur'].includes(e.degree));
  const recipient = c.elems.find(e=>e.kind==='pp' && e.prep==='für' && e.np.kind!=='date');
  if (q.day) {
    const days = [...dates.map(date=>date.np.head),...markedDays.map(day=>day.word),...times.flatMap(t=>t.parts || [t]).map(t=>t.rel || t.day).filter(Boolean)];
    if (days.some(day=>day!==q.day)) return 'word';
    if (!days.length) return 'missing';
  }
  if (recipient && !['mich','uns','termin','arzttermin'].includes(recipient.np.head)) return 'word';
  if (c.dat && !['mir','uns'].includes(c.dat.head) && !(c.lemma==='passen' && c.dat.head==='ihnen')) return 'word';
  const provider = c.elems.find(e=>e.kind==='pp' && e.prep==='bei');
  if (provider && !['ihnen','arzt','ärztin'].includes(provider.np.head)) return 'word';
  const visits = ['kommen','vorbeikommen'].includes(c.lemma);
  const destination = visits ? c.elems.find(e=>e.kind==='pp' && ['in','zu','nach'].includes(e.prep)) : null;
  if (destination && !['praxis','arzt','ärztin'].includes(destination.np.head)) return 'word';
  if (c.frag) {
    if (noun && !noun.combos?.some(form=>form.c==='a')) return 'article';
    return polite && (noun || q.day && (times.length || dates.length || markedDays.length))
      && allowed(c,[noun,recipient,provider,...times,...dates,...markedDays],['dann','gern','gerne']) ? 'yes' : 'missing';
  }
  const offer=c.elems.find(e=>e.kind==='pp' && e.prep==='mit' && appointmentWord(e.np));
  const contextDay = q.day && !c.wh && !noun && oneOf(c.subj?.head,['es','das']) && (times.length || dates.length || markedDays.length);
  const possibility = c.lemma==='gehen' && (appointmentWord(c.subj) || c.subj?.head==='es' && offer || contextDay)
    || c.lemma==='passen' && contextDay
    || dateProposal && times.some(time=>time.prep==='mit');
  const canAsk = ['können','dürfen'].includes(c.modal);
  const staffOffers = you(c) && (!c.modal || canAsk) && ['haben','geben','anbieten',...arranging].includes(c.lemma);
  const learnerAsks = first(c) && (canAsk && ['haben','bekommen',...arranging].includes(c.lemma) || !c.modal && c.lemma==='bekommen')
    || c.subj?.head==='wir' && canAsk && arranging.includes(c.lemma);
  const isRequest = asking
    ? possibility || (appointmentWord(c.subj) && c.lemma==='sein' && free)
      || (object && (staffOffers || learnerAsks))
      || (c.subj?.head==='es' && c.lemma==='geben' && (object || openSlot))
      || (first(c) && ((c.wh?.word || c.sub)==='wann' || times.length || dates.length) && ['können','dürfen'].includes(c.modal) && visits)
      || asksForTime || (asksStaff && free && !noun)
    : first(c) && object && (
      ['möchten','brauchen'].includes(c.lemma)
      || c.lemma==='haben' && c.reading?.polite && (polite || c.elems.some(e=>e.kind==='adv' && ['gern','gerne'].includes(e.word)))
      || c.lemma==='wünschen' && c.dat?.head==='mir'
      || ['möchten','würde'].includes(c.modal) && ['haben','bekommen',...arranging].includes(c.lemma));
  if (!isRequest) return 'task';
  return allowed(c,[c.subj,c.acc,free,recipient,provider,destination,offer,c.dat,...times,...dates,...markedDays],['gern','gerne','wieder','heute','vielleicht','neu','bald','dann']) ? 'yes' : null;
}

const herMedicine = noun => ['tablette','sie','die'].includes(noun?.head) && !noun.of && noun.formal!==true
  && (noun.detKind!=='poss' || noun.det==='ihr' && !noun.formalDet);
const instructionModals = ['sollen','müssen'];

function schedule(q,clauses) {
  if (clauses.some(c=>c.joined==='oder' || negated(c) || c.question || c.perfect || c.past)) return 'task';
  const targets=[];
  for (const [i,c] of clauses.entries()) {
    let subject=c.subj;
    let object=c.acc;
    // The tablet or its feminine pointing pronoun can precede Ana.
    if (['tablette','die'].includes(subject?.head) && (object?.kind==='name'
      || object?.head==='sie' && object.formal!==true && c.reading?.persons?.includes('er'))) {
      [subject,object]=[object,subject];
    }
    if (!c.frag) {
      const next = clauses[i+1];
      const carriesModal = instructionModals.includes(c.lemma) && !object && next?.joined==='und' && next.modal===c.lemma
        && next.subj?.head===subject?.head && ['nehmen','einnehmen'].includes(next.lemma);
      if (!carriesModal && (!['nehmen','einnehmen'].includes(c.lemma) || (c.modal && !instructionModals.includes(c.modal)))) return 'task';
      const isAna=subject?.head==='ana' || subject?.head==='sie' && subject.formal!==true && c.reading?.persons?.includes('er');
      if (!isAna) return 'word';
      if (c.dat?.head==='tablette' && !herMedicine(object)) return 'article';
      if (!carriesModal && !herMedicine(object)) return 'word';
    }
    const found=c.elems.filter(e=>e.kind==='time');
    const dayParts=c.elems.filter(e=>e.kind==='adv' && ['morgens','vormittags','mittags','nachmittags','abends','nachts'].includes(e.word)
      && (!e.degree || ['nur','immer'].includes(e.degree)));
    const times = found.flatMap(t=>t.parts || [t]);
    const daily = p => p.part==='tag' && p.prep==='jeden' && p.h===undefined && !p.rel && !p.day;
    const scheduleParts = times.filter(p=>!daily(p));
    if (found.some(t=>t.alternative) || scheduleParts.some(p=>p.part
      && (p.h!==undefined || p.rel || p.day || ![undefined,'am','jeden'].includes(p.prep)))) return 'word';
    if (scheduleParts.some(p=>!p.part)) return null;
    targets.push(...scheduleParts.map(p=>p.part),...dayParts.map(t=>t.word.slice(0,-1)));
    if (!allowed(c,[subject,object,...found,...dayParts],['nur','immer','täglich','wieder'])) return null;
  }
  if (targets.some(t=>!q.parts.includes(t))) return 'word';
  return q.parts.every(p=>targets.includes(p)) ? 'yes' : 'missing';
}

export function practiceMeaning(turn,sentences,text) {
  const q = practiceTask(turn);
  if (!q || !noUnknown(sentences)) return null;
  if (!sentences) {
    // The omitted object in this negative reply is the symptom named by the partner.
    return q.act==='absence' && /^nein,?\s+habe ich (?:leider\s+)?nicht[.!]?$/iu.test(text) ? 'yes' : null;
  }
  const all=sentences.flatMap(s=>s.clauses);
  const courtesy=all.some(c=>['bitte','bitte sehr','bitte schön'].includes(c.around));
  const polarity=all.find(c=>['nein','ja','doch'].includes(c.around))?.around;
  const clauses=all.filter(c=>!c.around);
  if (q.act==='schedule') return clauses.length ? schedule(q,clauses) : 'missing';
  if (q.act==='appointment' && clauses.length===2) {
    const [lead,question]=clauses;
    if (lead.question && !lead.wh && you(lead) && ['sagen','wissen'].includes(lead.lemma)
      && !negated(lead) && !lead.past && !lead.perfect && (!lead.modal || lead.modal==='können')
      && (!lead.dat || ['mir','uns'].includes(lead.dat.head)) && allowed(lead,[lead.subj,lead.dat])
      && question.dependent && question.joined===',' && ['wann','ob'].includes(question.wh?.word || question.sub)) {
      return appointment(q,question,courtesy,true);
    }
    const proposedDay=lead.elems.filter(calendar);
    const clinic=lead.elems.find(e=>e.kind==='pp' && ['in','zu','bei'].includes(e.prep)
      && ['praxis','arzt','ärztin','ihnen'].includes(e.np.head));
    const visit = q.day && proposedDay.length && first(lead) && !lead.question && !lead.past && !lead.perfect
      && !negated(lead) && ['möchten','wollen','können'].includes(lead.modal)
      && ['kommen','vorbeikommen'].includes(lead.lemma)
      && allowed(lead,[lead.subj,clinic,...proposedDay],['gern','gerne','hier','dann']);
    if (visit) return appointment(q,question,courtesy,false,proposedDay);
  }
  if (q.act==='card' && clauses.length===2) {
    const pointer=clauses.find(c=>c.frag && c.elems.length===1 && c.elems[0].kind==='adv'
      && ['hier','da'].includes(c.elems[0].word));
    if (pointer) {
      const shown=clauses.find(c=>c!==pointer);
      return polarity==='nein' ? 'task' : card(q,{...shown,elems:[...shown.elems,...pointer.elems]},courtesy);
    }
  }
  if (!clauses.length && q.act==='card') {
    if (polarity==='nein') return 'task';
    if (courtesy || q.confirm && polarity==='ja') return 'yes';
    return 'missing';
  }
  if (clauses.length!==1) return !clauses.length && q.act==='absence' && polarity ? polarity==='nein' ? 'yes' : 'task' : null;
  const c=clauses[0];
  if (q.act==='pain') return pain(q,c);
  if (q.act==='absence') return polarity && polarity!=='nein' ? 'task' : absence(q,c,polarity);
  if (q.act==='card') return polarity==='nein' ? 'task' : card(q,c,courtesy);
  if (q.act==='appointment') return appointment(q,c,courtesy);
  return null;
}
