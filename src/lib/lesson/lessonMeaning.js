import { practiceMassNoun, practiceMeaning, practiceNoun } from './practiceMeaning.js';

const verifiers = new Map([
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
