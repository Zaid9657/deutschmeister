import { partyMeaning, partyNoun, partyText } from './partyMeaning.js';
import { weatherMeaning, weatherNoun, weatherText, weatherMassNoun } from './weatherMeaning.js';
import { clothesMeaning, clothesNoun, clothesText } from './clothesMeaning.js';
import { streetMeaning, streetNoun, streetText, streetInfinitive } from './streetMeaning.js';
import { householdMeaning, householdNoun, householdReaderOptions, householdText } from './householdMeaning.js';
import { familyMassNoun, familyMeaning, familyNickname, familyNoun } from './familyMeaning.js';
import { practiceMassNoun, practiceMeaning, practiceNoun } from './practiceMeaning.js';

const verifiers = new Map([
  ['party', {
    meaning: partyMeaning,
    noun: partyNoun,
    normalize: partyText,
    readerOptions: task => ({ isAdditionalAdverb: word => task.act === 'taste' && word === 'köstlich' }),
  }],
  ['weather', {
    meaning: weatherMeaning,
    noun: weatherNoun,
    readerOptions: (task, context) => ({
      isMass: noun => weatherMassNoun(noun) || context.isMass(noun),
      isAdditionalAdverb: word => task.trait==='windig' && word==='stark',
      ...(['condition','season'].includes(task.act) ? { additionalPredicativeAdjectives: ['regnerisch','kühl'] } : {}),
      ...(task.act==='go' ? { allowDirectionalFragment: e=>['auf','in','an'].includes(e.prep) } : {}),
    }),
    normalize: weatherText,
  }],
  ['clothes', {
    meaning: clothesMeaning,
    noun: clothesNoun,
    fixedSpelling: task => task.act==='fit' && task.trait!=='gut' ? [task.trait] : [],
    readerOptions: task => ({
      clothesBareWithout: task.act === 'without',
      clothesObjectComparative: task.act === 'compare',
      isAdditionalAdverb: word => task.act === 'compare' && word==='deutlich',
    }),
    normalize: clothesText,
  }],
  ['street', {
    meaning: streetMeaning,
    noun: streetNoun,
    readerOptions: (task, context) => ({
      streetWaste: task.act === 'waste',
      streetLegalInfinitive: ['mayAsk','rule'].includes(task.act),
      ...(task.act==='rule' ? { isAdditionalAdverb: word=>word==='also' } : {}),
      ...(task.act==='waste' ? { isAdditionalAdverb: word=>word==='mit' } : {}),
      ...(['mayAsk','rule','waste'].includes(task.act) ? { requestInfinitive: lemma=>streetInfinitive(task,lemma) } : {}),
      isMass: noun => ['parken','radfahren','fahrradfahren','taxifahren'].includes(noun.toLocaleLowerCase('de')) || context.isMass(noun),
    }),
    normalize: streetText,
  }],
  ['household', {
    meaning: householdMeaning,
    noun: householdNoun,
    normalize: householdText,
    readerOptions: householdReaderOptions,
    fixedSpelling: task => task.loc ? [task.loc] : [],
    clockSubject: task => task.act === 'appointment' ? c => c.subj?.kind === 'when' : undefined,
  }],
  ['family', {
    meaning: familyMeaning,
    noun: familyNoun,
    readerOptions: (task, context) => ({
      isMass: noun => familyMassNoun(noun) || context.isMass(noun),
      isAdditionalAdverb: word => task.act==='describe' && word==='eher',
      coordinatedAttributives: task.act==='hair',
      ...(task.act==='pair' ? { isInventoryNoun:familyNickname } : {}),
    }),
  }],
  ['practice', {
    meaning: practiceMeaning,
    noun: practiceNoun,
    factTerms: task => task.act==='pain' ? [task.part] : [],
    fixedSpelling: task => task.act==='schedule' ? task.parts : [],
    allowLocativeSubject: task => task.act==='appointment',
    readerOptions: (task, context) => ({
      scheduleTimes: task.act === 'schedule',
      practicePainTiming: task.act === 'pain',
      ...(task.act==='pain' ? { additionalAttributiveAdjectives: ['link','recht'] } : {}),
      ...(task.act==='appointment' ? {
        practiceAppointment: true,
        ellipticNoun: { head:'termin', genders:['der'] },
      } : {}),
      isMass: noun => practiceMassNoun(noun) || context.isMass(noun),
    }),
  }],
]);

export const lessonMeaning = turn => verifiers.get(turn?.meaning?.domain);
