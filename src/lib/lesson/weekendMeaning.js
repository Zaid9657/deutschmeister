// The timetable and outing turns compare facts in the learner's own wording.
import { fold } from './germanForms.js';

export const weekendTask = turn => turn?.meaning?.domain === 'weekend' ? turn.meaning : null;

const departureVerbs = ['fahren', 'abfahren', 'losfahren', 'gehen', 'losgehen', 'starten'];
const timeWords = ['wann', 'um wie viel uhr', 'wie viel uhr', 'wie spät'];
const harmless = ['bitte', 'genau', 'dann', 'also', 'ja', 'zusammen', 'gemeinsam', 'gern', 'gerne', 'doch', 'denn'];
const frequency = new Map([
  ['oft', 'oft'], ['häufig', 'oft'],
  ['manchmal', 'manchmal'], ['ab und zu', 'manchmal'], ['hin und wieder', 'manchmal'], ['gelegentlich', 'manchmal'],
  ['nie', 'nie'], ['niemals', 'nie'], ['immer', 'immer'], ['selten', 'selten'], ['meistens', 'meistens'],
]);
const PM = ['nachmittag', 'abend', 'nacht'];
const nouns = new Map([
  ['bahn', ['die']], ['ice', ['der']], ['regionalzug', ['der']], ['abfahrtszeit', ['die']], ['uhrzeit', ['die']],
]);
const weekdays=['montag','dienstag','mittwoch','donnerstag','freitag','samstag','sonnabend','sonntag'];
export const weekendNoun = (noun,action) => nouns.get(fold(noun)) || (action==='propose' && weekdays.includes(fold(noun)) ? ['der'] : null);
const formal = c => c.subj?.head === 'sie' && c.subj.formal !== false && c.reading?.persons?.includes('sie');
const denied = c => c.neg || c.elems.some(e => e.neg || e.np?.neg || e.degree === 'nicht'
  || (e.kind === 'adv' && ['nicht','noch nicht','nicht mehr','gar nicht','nie','niemals'].includes(e.word)));
const noUnknown = x => !x || typeof x !== 'object'
  || (!x.unknown?.length && Object.entries(x).every(([key,v]) => key === 'unknown'
    || (Array.isArray(v) ? v.every(noUnknown) : noUnknown(v))));
const allowed = (c, used, localAdverbs = []) => c.elems.every(e => used.includes(e)
  || (['adv','adj'].includes(e.kind) && (harmless.includes(e.word) || localAdverbs.includes(e.word))
    && (!e.degree || Array.isArray(e.degree) && !e.degree.length) && !e.neg));
const vehicle = (noun, expected) => noun?.head === fold(expected)
  || (expected === 'Zug' && ['bahn','ice','regionalzug'].includes(noun?.head));
const destinations = c => c.elems.filter(e => e.kind === 'pp' && ['nach','zu','in','an','auf'].includes(e.prep));
const transportNouns = new Set(['zug','bus','bahn','ice','regionalzug','auto','taxi','fahrrad','s-bahn','u-bahn','strassenbahn']);
export const weekendBareVehicle = head => transportNouns.has(head);
const aboard = e => e.kind==='pp' && e.prep==='in' && e.c==='d' && transportNouns.has(e.np.head);
const times = c => c.elems.filter(e => e.kind === 'time');
const weekendTimes = c => times(c).filter(e=>e.part==='wochenende' && e.prep==='am' && !e.range);
const vehiclePhrase = e=>e.kind==='pp' && e.prep==='mit' && transportNouns.has(e.np.head);
const travelers = c => ['wir','ich'].includes(c.subj?.head);
const timetableTraveler = c => travelers(c) || c.subj?.head==='man';
const travelOption = c => c.modal==='können' && timetableTraveler(c) && departureVerbs.includes(c.lemma);
const impersonalStart = c => c.subj?.head==='es' && c.lemma==='losgehen';
const compoundDeparture = new Map([['zugabfahrt','zug'],['busabfahrt','bus'],['bahnabfahrt','bahn']]);
const clockSubject = head => ['abfahrt','abfahrtszeit','uhrzeit'].includes(head) || compoundDeparture.has(head);
export const weekendClockSubject = c => c.lemma === 'sein' && clockSubject(c.subj?.head);

function departureSubject(c, q) {
  const subject = c.subj;
  if (!subject) return null;
  if (['ankommen','kommen','dauern'].includes(c.lemma)) return 'task';
  if (c.lemma==='nehmen' && travelers(c) && c.acc && !c.dat) return vehicle(c.acc,q.vehicle) ? 'yes' : 'word';
  if (c.acc || c.dat) return null;
  const compound = compoundDeparture.get(subject.head);
  if (c.lemma==='sein' && compound) return vehicle({head:compound},q.vehicle) ? 'yes' : 'word';
  if (impersonalStart(c)) return 'yes';
  if ((['abfahrt','abfahrtszeit'].includes(subject.head) || q.act==='departure' && subject.head==='uhrzeit')
    && ['sein','stattfinden','liegen'].includes(c.lemma)) {
    const owner = subject.of?.replace(/(?<=(?:zug|bus))(?:ses|es|s)$/u,'');
    return !owner || vehicle({ head:owner },q.vehicle) ? 'yes' : 'word';
  }
  if (!departureVerbs.includes(c.lemma)) return null;
  if (timetableTraveler(c)) return 'yes';
  const pronoun = subject.kind === 'pron' && subject.head === 'er' && ['Bus','Zug'].includes(q.vehicle);
  return vehicle(subject,q.vehicle) || pronoun ? 'yes' : 'word';
}

function departureFacts(c, q) {
  const who = departureSubject(c,q);
  if (who !== 'yes') return who;
  const goals = destinations(c).filter(e=>!aboard(e));
  if (goals.length > 1 || goals.some(p => p.prep !== q.prep || p.np.head !== fold(q.destination))) return 'word';
  // „im Zug nach Köln“ names the transport and then its destination.
  const means = c.elems.filter(e=>e.kind==='pp' && (e.prep==='mit' || e.prep==='für' && clockSubject(c.subj?.head)) || aboard(e));
  const service = timetableTraveler(c) || impersonalStart(c) || clockSubject(c.subj?.head);
  if (means.length>1 || means.some(e=>!service || !vehicle(e.np,q.vehicle))) return 'word';
  const origins = c.elems.filter(e=>e.kind==='pp' && ['von','aus'].includes(e.prep));
  const owner = c.subj?.head==='abfahrt' || c.subj?.head==='abfahrtszeit' ? origins.find(e=>e.prep==='von' && vehicle(e.np,q.vehicle)) : null;
  if (!goals.length && origins.some(e=>e.np.head===fold(q.destination))) return 'word';
  if (origins.some(e=>e!==owner && e.np.kind!=='place')) return 'word';
  return allowed(c,[c.subj,c.acc,...goals,...means,...times(c),owner],['schon','erst','eigentlich']) ? 'yes' : null;
}

function askDeparture(q, clauses, sentence) {
  const [first, embedded] = clauses;
  if (!first) return null;
  if (first.frag) {
    return sentence?.stop === '?' && first.elems.length === 1 && timeWords.includes(first.elems[0].word) ? 'yes' : null;
  }
  const inquiry = formal(first) && ['sagen','nennen','wissen'].includes(first.lemma)
    || travelers(first) && first.lemma==='fragen' && first.modal==='können';
  // Uns can be read as accusative or dative. With sagen it is the recipient of the embedded question.
  const recipient = first.dat || (first.lemma==='sagen' && first.acc?.head==='uns' ? first.acc : null);
  if (clauses.length > 2 || (embedded && (!inquiry || !first.question || first.wh || first.past || first.perfect
    || (recipient && !['mir','uns'].includes(recipient.head)) || !allowed(first,[first.subj,recipient])))) return null;
  const question = embedded || first;
  if (!embedded && !question.question) return departureSubject(question,q) ? 'task' : null;
  const when = question.wh?.word || question.sub;
  if (!timeWords.includes(when) && !(['um','zu'].includes(question.wh?.prep) && ['uhrzeit','zeit'].includes(question.wh.np?.head))) {
    return question.question || departureSubject(question,q) ? 'task' : null;
  }
  if (question.perfect || question.past || question.modal && !travelOption(question) || denied(question)
    || times(question).some(t=>t.h !== undefined)) return 'task';
  return departureFacts(question,q);
}

function statedTime(q, c) {
  const stated = times(c);
  const clock = stated.flatMap(t=>t.parts?.some(p=>p.h !== undefined) ? t.parts : [t]).filter(t=>t.h !== undefined);
  if (clock.length > 1 || clock.some(t=>t.range || (t.prep && t.prep !== 'um') || t.h > 23 || t.m > 59)) return 'word';
  if (c.frag) {
    const goals = destinations(c);
    if (goals.length>1 || goals.some(e=>e.prep!==q.prep || e.np.head!==fold(q.destination))) return 'word';
    if (!clock.length || !allowed(c,[...stated,...goals])) return null;
  } else {
    if (c.question || c.perfect || c.past || c.modal && !travelOption(c) || denied(c)) return 'task';
    const facts = departureFacts(c,q);
    if (facts !== 'yes') return facts;
  }
  const time = clock[0];
  if (!time) return 'missing';
  const evening = stated.some(t=>PM.includes(t.part)) && time.h < 12;
  if ((time.h + (evening ? 12 : 0)) * 60 + (time.m || 0) !== q.minutes) return 'word';
  return c.frag && q.oneSentence ? 'missing' : 'yes';
}

function travelHabit(q, c) {
  const habits = c.elems.filter(e=>e.kind === 'adv' && frequency.has(e.word));
  if (habits.length > 1) return 'word';
  if (!habits.length) {
    return !c.frag && ['fahren','nehmen','benutzen'].includes(c.lemma) && ['ich','wir'].includes(c.subj?.head)
      && !c.question ? 'missing' : null;
  }
  const [habit] = habits;
  if (habit.degree === 'nicht' || frequency.get(habit.word) !== q.frequency) return 'word';
  if (habit.degree && !['sehr','recht','ziemlich','ganz','wirklich','besonders','nur','auch'].includes(habit.degree)) return null;
  const means = c.elems.filter(e=>e.kind==='pp' && e.prep==='mit' || aboard(e));
  if (means.length>1 || means.some(e=>!vehicle(e.np,q.vehicle))) return 'word';
  if (c.frag) return allowed(c,[...habits,...means,...weekendTimes(c)],['auch']) ? 'yes' : null;
  if (c.question || c.past || c.perfect || c.modal || denied(c)) return 'task';
  if (!['ich','wir'].includes(c.subj?.head)) return 'word';
  const underway = c.lemma==='sein' && c.elems.find(e=>e.kind==='adv' && e.word==='unterwegs');
  if (['fahren','reisen'].includes(c.lemma) || underway || c.lemma==='sein' && means.some(aboard)) {
    // „Zug fahren“ names the means of travel without an article.
    if (c.acc && (c.lemma!=='fahren' || means.length || !c.acc.bare || c.acc.list
      || c.acc.adjs?.length || !vehicle(c.acc,q.vehicle))) return 'word';
  } else if (['nehmen','benutzen'].includes(c.lemma)) {
    if (!vehicle(c.acc,q.vehicle) || means.length) return 'word';
  } else return null;
  return allowed(c,[c.subj,c.acc,...means,habit,underway,...weekendTimes(c)],['auch']) ? 'yes' : null;
}

function correctedHabit(q, correction, answer) {
  const adverbs = correction.elems.filter(e=>e.kind==='adv' && frequency.has(e.word));
  const [unwanted] = adverbs;
  if (adverbs.length!==1 || unwanted.degree!=='nicht') return 'task';
  if (!correction.frag && (!travelers(correction) || correction.question || correction.perfect || correction.past
    || correction.modal || !['fahren','reisen','nehmen','benutzen'].includes(correction.lemma))) return 'task';
  const wanted = answer.elems.find(e=>e.kind==='adv' && frequency.has(e.word));
  if (wanted && frequency.get(wanted.word)===frequency.get(unwanted.word)) return 'task';
  const means = correction.elems.filter(e=>e.kind==='pp' && e.prep==='mit');
  if (means.length>1 || !allowed(correction,[correction.subj,correction.acc,unwanted,...means,...weekendTimes(correction)])) return null;
  if (!answer.frag || correction.frag) return travelHabit(q,answer);
  // A fragment after „sondern“ can inherit the traveler and their previously named vehicle.
  const replacement = answer.elems.find(e=>e.kind==='np' && transportNouns.has(e.head));
  const replacesVehicle = Boolean(replacement || answer.elems.some(vehiclePhrase));
  const inherited = correction.elems.filter(e=>e!==unwanted
    && (!replacesVehicle || !means.includes(e) && e!==correction.acc));
  return travelHabit(q,{ ...correction, acc:replacesVehicle ? replacement : correction.acc,
    neg:false, elems:[...inherited,...answer.elems] });
}

function outing(q,c, sentence,inquiry) {
  const idea = c.question && c.wh?.word==='wie' && c.subj?.head==='es' && c.lemma==='sein' && c.reading?.polite;
  const opinion = formal(c) && c.question
    && (c.wh?.word==='was' && c.lemma==='halten' || c.wh?.word==='wie' && c.lemma==='finden');
  if (c.past || c.perfect || (c.wh && !idea && !opinion) || denied(c)) return 'task';
  const allTimes = times(c);
  const introducedDays=c.elems.filter(e=>e.kind==='pp' && e.prep==='an' && e.c==='d' && weekdays.includes(e.np.head));
  const days = allTimes.filter(t=>t.day);
  if (days.some(t=>t.day !== fold(q.day)) || introducedDays.some(e=>e.np.head!==fold(q.day))) return 'word';
  if (allTimes.some(t=>t.range || t.date || !t.day && t.h===undefined)
    || days.some(t=>t.prep && t.prep !== 'am')) return null;
  if (!days.length && !introducedDays.length) return 'missing';
  const planTimes=[...allTimes,...introducedDays];
  const modes=c.elems.filter(vehiclePhrase);
  if (modes.length>1) return 'word';
  if (opinion) {
    const topics=c.elems.filter(e=>e.kind==='pp' && e.prep==='von');
    const activity=c.lemma==='halten' && topics.length===1 ? topics[0].np : c.lemma==='finden' ? c.acc : null;
    if (activity?.head!==fold(q.activity)) return 'word';
    return allowed(c,[c.subj,c.acc,...topics,...planTimes]) ? 'yes' : null;
  }
  if (!c.question && c.lemma==='sein' && c.reading?.polite && c.subj?.kind==='np') {
    const favorable=c.elems.find(e=>['adv','adj'].includes(e.kind) && ['schön','gut','toll'].includes(e.word));
    if (favorable) return c.subj.head===fold(q.activity) && allowed(c,[c.subj,favorable,...planTimes]) ? 'yes' : 'word';
  }
  const companion = c.elems.filter(e=>e.kind==='pp' && e.prep==='mit' && !vehiclePhrase(e));
  if (formal(c) && c.question && !c.wh && c.lemma==='haben' && c.acc?.head==='lust') {
    const goals = destinations(c).filter(e=>!introducedDays.includes(e));
    if (!goals.length) return 'missing';
    if (goals.length!==1 || goals.some(e=>e.prep!=='auf' || e.c!=='a' || e.np.head!==fold(q.activity))) return 'word';
    if (companion.length>1 || companion.some(p=>!['mir','uns'].includes(p.np.head))) return 'word';
    return allowed(c,[c.subj,c.acc,...planTimes,...goals,...modes,...companion]) ? 'yes' : null;
  }
  if (idea) {
    if (companion.length!==1 || companion[0].np.head!==fold(q.activity)) return 'word';
    return allowed(c,[c.subj,...companion,...planTimes,...modes]) ? 'yes' : null;
  }
  if (companion.length>1 || companion.some(p=>!['mir','ihnen','uns'].includes(p.np.head))) return 'word';
  const invitationToJoin = c.lemma==='kommen' && formal(c) && c.question
    && destinations(c).some(e=>['zu','in','auf'].includes(e.prep));
  const joining = invitationToJoin || ['mitkommen','mitgehen','mitfahren'].includes(c.lemma);
  const invitation = joining || ['möchten','wollen','können','würde'].includes(c.modal);
  const proposal = c.frag ? sentence?.stop==='?'
    : inquiry==='interest' && companion.every(p=>p.np.head==='mir')
    || inquiry==='invitation' && ['wir','ich'].includes(c.subj?.head)
    || c.subj?.head==='wir' && (!c.modal || ['können','wollen','möchten','sollen'].includes(c.modal))
    || formal(c) && c.question && (companion.some(p=>p.np.head==='mir') || invitation && !companion.length)
    || c.subj?.head==='ich' && ['würde','möchten'].includes(c.modal) && companion.some(p=>p.np.head==='ihnen');
  if (!proposal) return 'task';
  const goals = destinations(c).filter(e=>!introducedDays.includes(e));
  const object = c.acc || (c.frag && c.elems.find(e=>e.kind==='np' && e.head===fold(q.activity)));
  if (goals.length>1 || goals.some(e=>e.np.head!==fold(q.activity) || (e.prep==='zu' ? e.c!=='d' : e.c!=='a'))) return 'word';
  if (object && object.head!==fold(q.activity)) return 'word';
  if (!object && !goals.length) return 'missing';
  if (!c.frag && !joining && !['gehen','fahren','kommen','machen','unternehmen','besuchen','wollen','möchten','können'].includes(c.lemma)) return null;
  if (fold(q.activity) === 'konzert' && !c.frag
    && (object ? c.lemma !== 'besuchen' : !joining && !['gehen','fahren','kommen'].includes(c.lemma))) return 'word';
  if (fold(q.activity) === 'ausflug' && !c.frag) {
    const proposeTrip = object && ['machen','unternehmen'].includes(c.lemma);
    const goOnTrip = (joining || ['gehen','fahren','kommen'].includes(c.lemma))
      && goals.some(e=>['auf','zu'].includes(e.prep));
    if (!proposeTrip && !goOnTrip) return 'word';
  }
  return allowed(c,[c.subj,object,...planTimes,...goals,...companion,...modes]) ? 'yes' : null;
}

export function weekendMeaning(turn, sentences) {
  const q = weekendTask(turn);
  if (!q || !sentences || !noUnknown(sentences)) return null;
  const clauses = sentences.flatMap(s=>s.clauses).filter(c=>!c.around);
  if (clauses.some(c=>c.reading?.persons?.length===1 && c.reading.persons[0]==='du')) return 'address';
  const first = clauses[0];
  if (!first) return 'missing';
  const sentence = sentences.find(s=>s.clauses.includes(first));
  if (q.act==='askDeparture') return askDeparture(q,clauses,sentence);
  if (q.act==='departure' && clauses.length>1 && clauses.every(c=>c.frag)
    && sentences.filter(s=>s.clauses.some(c=>!c.around)).length===1) {
    return statedTime(q,{ ...first, elems:clauses.flatMap(c=>c.elems) });
  }
  if (q.act==='habit' && clauses.length===2) {
    const [context, answer]=clauses;
    const corrects = answer.joined==='sondern' || answer.joined==='aber'
      && context.elems.some(e=>e.kind==='adv' && e.degree==='nicht' && frequency.has(e.word));
    if (corrects) return correctedHabit(q,context,answer);
  }
  if (q.act==='habit' && sentences[0]?.clauses[0]?.around==='nein') {
    const [correction,answer]=clauses;
    if (q.frequency==='manchmal' && clauses.length===2 && correction.frag && correction.elems.length===1
      && correction.elems[0].word==='oft' && denied(correction)) return travelHabit(q,answer);
    return 'task';
  }
  if (q.act==='habit' && clauses.length===2) {
    const [context, answer]=clauses;
    const when=weekendTimes(answer);
    if (!context.frag && answer.frag && when.length===1 && allowed(answer,when,['auch'])) {
      return travelHabit(q,{...context,elems:[...context.elems,...answer.elems]});
    }
    const means = context.elems.filter(e=>e.kind==='pp' && e.prep==='mit');
    if (context.frag && means.length===1 && allowed(context,means)
      && sentences.find(s=>s.clauses.includes(context))?.stop==='?') {
      if (!vehicle(means[0].np,q.vehicle)) return 'word';
      if (sentences.find(s=>s.clauses.includes(answer))?.clauses.some(c=>c.around==='nein')) return 'task';
      return travelHabit(q,answer);
    }
    const frequencyOnly=context.elems.filter(e=>e.kind==='adv' && frequency.has(e.word));
    if (context.frag && frequencyOnly.length===1 && allowed(context,frequencyOnly) && !answer.frag) {
      return travelHabit(q,{ ...answer, elems:[...frequencyOnly,...answer.elems] });
    }
  }
  if (q.act==='propose' && clauses.length===2) {
    const [main, complement] = clauses;
    if (formal(main) && main.question && main.lemma==='haben' && main.acc?.head==='lust' && !denied(main)
      && !main.perfect && !main.past && complement.joined===',' && !complement.subj && !complement.frag
      && allowed(main,[main.subj,main.acc])) return outing(q,complement,sentence,'interest');
    const invitation=clauses.find(c=>formal(c) && c.question && !c.wh && ['mitkommen','mitgehen','mitfahren'].includes(c.lemma)
      && !c.past && !c.perfect && !denied(c) && allowed(c,[c.subj]));
    if (invitation) {
      const plan=clauses.find(c=>c!==invitation);
      return outing(q,plan,sentences.find(s=>s.clauses.includes(plan)),'invitation');
    }
  }
  if (clauses.length!==1) return null;
  if (q.act==='departure') return statedTime(q,first);
  if (q.act==='habit') return travelHabit(q,first);
  if (q.act==='propose') return outing(q,first,sentence);
  return null;
}
