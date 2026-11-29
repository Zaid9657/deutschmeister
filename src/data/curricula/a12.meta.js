// English orientation translates the curriculum's own goals, in the same order.
import { CURRICULUM_A12 } from './a12.js';
import { chapterGroups, charactersOf, courseMinutesEstimate, weeklyEstimate } from './a11.meta.js';

const INTRO = [
  [
    "Directions: asking the way and understanding it",
    "I can politely ask the way.",
    "I can understand directions with left, right and straight ahead.",
    "I can say where the stop is.",
    "I can explain how to get to the town hall in one sentence."
  ],
  [
    "Housing and reading flat advertisements",
    "I can understand a flat advertisement with numbers.",
    "I can ask about the rent.",
    "I can name the rooms in a flat.",
    "I can say which floor I live on."
  ],
  [
    "In town: running errands and shopping",
    "I can say what I need in town.",
    "I can pay at the till and ask for a receipt.",
    "I can name the shops in town.",
    "I can give a quantity: one kilo, one piece."
  ],
  [
    "Hotels, appointments and complaints",
    "I can say that something does not work.",
    "I can say that something is missing from the room.",
    "I can politely ask for a new bill.",
    "I can make negative statements with kein and nicht."
  ],
  [
    "Plans and wishes: arranging an outing",
    "I can ask about departure using question words.",
    "I can say when a train or bus leaves.",
    "I can say how often I do something.",
    "I can arrange an outing or a visit to a concert."
  ],
  [
    "Health, the body and the doctor",
    "I can say what hurts.",
    "I can name parts of the body such as the head and throat.",
    "I can ask for an appointment at the doctor's surgery.",
    "I can understand when I should take a tablet."
  ],
  [
    "Describing appearance and character",
    "I can ask who the woman in the photo is.",
    "I can say whether a person is tall or short.",
    "I can name people in my family.",
    "I can say whether someone is happy or sad."
  ],
  [
    "Housework: tasks in the flat",
    "I can politely ask someone for help.",
    "I can name household appliances.",
    "I can say where a piece of furniture is.",
    "I can respond to a request."
  ],
  [
    "Traffic and environmental rules",
    "I can ask what I am allowed to do and what I am not.",
    "I can say what I have to do.",
    "I can understand a traffic rule.",
    "I can say where the rubbish goes."
  ],
  [
    "Buying clothes and making comparisons",
    "I can say who I am buying something for.",
    "I can ask about the size.",
    "I can say which jacket fits me.",
    "I can compare two things: cheaper than."
  ],
  [
    "Weather and seasons",
    "I can say what the weather is like today.",
    "I can give the temperature in degrees.",
    "I can say what the weather is like in summer and winter.",
    "I can say since when it has been raining."
  ],
  [
    "Celebrations: talking about yesterday's party",
    "I can use the perfect tense to say what I did.",
    "I can say what I ate at the party.",
    "I can name food for a party.",
    "I can say whether something was tasty."
  ]
];
const CHAPTERS = [
  ['Unterwegs und zu Hause', 'Out and about and at home'],
  ['Hotel, Pläne und Gesundheit', 'Hotels, plans and health'],
  ['Menschen und Zusammenleben', 'People and living together'],
  ['Kleidung, Wetter und Feste', 'Clothes, weather and celebrations'],
];
export const A12_META = {
  level: CURRICULUM_A12.level,
  code: CURRICULUM_A12.code,
  chapters: chapterGroups(CURRICULUM_A12).map((lektionen, i) => ({ nr: i + 1, lektionen, titleDe: CHAPTERS[i][0], titleEn: CHAPTERS[i][1] })),
  // No biography is invented for the new cast. The dialogue decides who appears.
  characters: charactersOf(CURRICULUM_A12, {}, {}),
  lektionIntro: Object.fromEntries(CURRICULUM_A12.lektionen.map((l, i) => [l.id, { situationEn: INTRO[i][0], canDoEn: INTRO[i].slice(1) }])),
  weeklyEstimate: (curriculum = CURRICULUM_A12, perWeek) => weeklyEstimate(curriculum, perWeek),
  howItWorksEn: { minutesPerLektion: weeklyEstimate(CURRICULUM_A12).minutesPerLektion, minutesEstimate: courseMinutesEstimate(CURRICULUM_A12) },
};
