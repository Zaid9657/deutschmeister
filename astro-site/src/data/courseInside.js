// What a visitor may see of the inside of the courses A2.1 to B2.2 before buying: the first chapter in two
// sentences, four things the course practises, the English chapter titles, and ONE short conversation with
// ONE task. The course itself stays private: no recordings, no pictures, no further answers are kept here.
//
// Every German line and the task are word for word the text of chapter 1 in the edition sold today and in the
// next one, and so are the translations of the lines. Written for this page: the stories, roles, goals and
// places, the English chapter titles the course does not have, and the English of the B2.2 conversation.
// Change the quoted text only together with the course.
//
// TO HIDE THE SAMPLE OF ONE COURSE: set its line below to false. The page then keeps its story, goals and
// chapters and shows no conversation and no task.
export const SHOW_SAMPLE = {
  'a2.1': true,
  'a2.2': true,
  'b1.1': true,
  'b1.2': true,
  'b2.1': true,
  'b2.2': true,
};

// How many units one chapter has, counted from the released course plans (tests/course-shelf.test.mjs).
const UNITS = { 1: 'one', 2: 'two', 3: 'three', 4: 'four' };
export const chapterSentence = ([least, most]) =>
  `A chapter is one situation from everyday life, split into ${UNITS[least]} ${most - least > 1 ? 'to' : 'or'} ${UNITS[most]} units.`;

export const inside = {
  'a2.1': {
    unitsPerChapter: [1, 2],
    story: 'Ana studies in Bremen and has a part-time job. Her work schedule changes, so she calls her dental practice, and the new times it offers fit only in part.',
    people: [['Ana', 'student with a part-time job'], ['Herr Lorenz', 'reception, dental practice']],
    goals: [
      'Move an appointment so that both sides end with the same day and time.',
      'Return or exchange a purchase and choose between two offers with a reason.',
      'Understand an announcement at the station and find a new connection at the desk.',
      'Make plans together, adapt them and describe the experience.',
    ],
    chapters: [
      'The appointment no longer fits', 'Lost and found', 'The heating stays cold',
      'Exchange and compare', 'A table for six', 'Are you coming too?',
      'Ill: pharmacy and practice', 'New in the team', 'Delayed!',
      'Moving house: where does this go?', 'The right course', 'Visitors are coming',
    ],
    sample: {
      icon: 'phone',
      place: 'On the phone: Ana has heard the voicemail and calls back.',
      lines: [
        ['Herr Lorenz', 'Ja, Freitag um Viertel nach acht. Passt Ihnen das?', 'Yes, Friday at a quarter past eight. Does that suit you?'],
        ['Ana', 'Das ist schwierig, da habe ich bis zehn einen Kurs. Geht es auch später?', 'That’s difficult, I have a course until ten then. Is later possible too?'],
        ['Herr Lorenz', 'Am Freitag erst um halb zwölf. Oder Donnerstag in zwei Wochen, um zehn.', 'On Friday not until half past eleven. Or Thursday in two weeks, at ten.'],
        ['Ana', 'Halb zwölf passt mir gut. Also Freitag, der zwölfte, um halb zwölf?', 'Half past eleven suits me well. So Friday the twelfth at half past eleven?'],
      ],
      task: {
        de: 'Passt ___ Mittwoch um neun, Frau Chakiri?',
        en: 'Choose the polite form after passen.',
        options: ['Sie', 'Ihr', 'Ihnen'],
        answer: 'Ihnen',
        why: 'passen + dative: Passt Ihnen …? Das passt mir.',
      },
    },
  },
  'a2.2': {
    unitsPerChapter: [2, 3],
    story: 'Karim is an electrician and new in Bremen. At the language café in the city library everyone talks about their reasons for learning German, and a week later he misunderstands something.',
    people: [['Karim', 'electrician, new in Bremen'], ['Marta', 'new at the language café']],
    goals: [
      'Talk to a stranger for more than a minute and put a misunderstanding right.',
      'Say exactly what is wrong with a delivery and write a complaint.',
      'Open a letter from an office and find what is wanted, by when and what to bring.',
      'Take, check and relay a message.',
    ],
    chapters: [
      'At the language café', 'A weekend by the North Sea', 'What are you watching?',
      'Is it still available?', 'The wrong delivery', 'The new phone contract',
      'A letter from the office', 'The job suits me', 'Trouble in the building',
      'How did it happen?', 'A message for Ms Dietrich', 'What comes next?',
    ],
    sample: {
      icon: 'chat',
      place: 'A week later at the language café: Marta is new, and it is loud.',
      lines: [
        ['Marta', 'Freut mich, Karim! Ich bin Marta. Ich komme aus Polen.', 'Nice to meet you, Karim! I am Marta. I come from Poland.'],
        ['Karim', 'Ah, du kommst aus Portugal? Ich war einmal in Lissabon.', 'Ah, you come from Portugal? I was in Lisbon once.'],
        ['Marta', 'Nein, nicht aus Portugal, sondern aus Polen. Aus Danzig.', 'No, not from Portugal, but from Poland. From Gdansk.'],
        ['Karim', 'Entschuldigung, ich habe mich geirrt. Hier ist es so laut.', 'Sorry, I made a mistake. It is so loud here.'],
      ],
      task: {
        de: 'Eine Person fragt: „Sie wohnen in Hamburg?“ Sie wohnen in Bremen. Was sagen Sie?',
        en: 'A person asks: “You live in Hamburg?” You live in Bremen. What do you say?',
        options: [
          'Nein, nicht in Hamburg, sondern in Bremen.', 'Ja, nicht in Hamburg, sondern in Bremen.',
          'Nein, nicht in Bremen, sondern in Hamburg.', 'Ja, ich wohne in Hamburg.',
        ],
        answer: 'Nein, nicht in Hamburg, sondern in Bremen.',
        why: 'The wrong thing (Hamburg) comes after nicht, the right one (Bremen) after sondern.',
      },
    },
  },
  'b1.1': {
    unitsPerChapter: [2, 3],
    story: 'It is Nour’s first Monday in the new service team. There is a round of introductions, a chat in the kitchenette and the offer to say du.',
    people: [['Nour', 'electronics technician, new in the team'], ['Daniel', 'fitter in the team']],
    goals: [
      'Report a defect in your flat precisely and find an appointment that really fits.',
      'Follow a short briefing and note who does what by when.',
      'Raise a problem with polite requests and propose two solutions.',
      'Talk about the news and pass on only what you can support.',
    ],
    chapters: [
      'New in the team', 'So what happened?', 'The heating stays cold',
      'Who does what by when?', 'How long have you had this?', 'Course A or course B?',
      'The train is cancelled', 'That is not right', 'Can we talk briefly?',
      'What is the news about?', 'Who is bringing what?', 'One year later',
    ],
    // Two chapter titles also stand in A2.1. The line says what is new here.
    fresh: {
      1: 'You know the situation from A2.1. New here: say how you came here and ask the others a fitting question.',
      3: 'You know the situation from A2.1. New here: understand the property managers’ letters and confirm by e-mail.',
    },
    sample: {
      icon: 'chat',
      place: 'In the kitchenette, Monday at 12:30: Daniel asks Nour about her path.',
      lines: [
        ['Daniel', 'Ach, wirklich? Und wie kam es zu dem Wechsel?', 'Oh, really? And how did the change come about?'],
        ['Nour', 'Als meine alte Firma letztes Jahr zugemacht hat, musste ich eine neue Stelle suchen. Ich wollte eigentlich in meiner Stadt bleiben, aber dort gab es nichts.', 'When my old firm closed last year, I had to look for a new job. I actually wanted to stay in my city, but there was nothing there.'],
        ['Daniel', 'Und dann hast du dich bei uns beworben?', 'And then you applied to us?'],
        ['Nour', 'Genau. Vor drei Wochen habe ich den Vertrag unterschrieben, und seit heute bin ich im Team.', 'Exactly. Three weeks ago I signed the contract, and today is my first day in the team.'],
      ],
      task: {
        de: 'Welcher Satz ist richtig? Achten Sie auf Komma und Verb.',
        en: 'Which sentence is correct? Look at the comma and the verb.',
        options: [
          'Ich musste eine neue Stelle suchen, als meine Firma hat zugemacht.',
          'Ich musste eine neue Stelle suchen, als zugemacht hat meine Firma.',
          'Ich musste eine neue Stelle suchen, als meine Firma zugemacht hat.',
        ],
        answer: 'Ich musste eine neue Stelle suchen, als meine Firma zugemacht hat.',
        why: 'In the subordinate clause the verb goes to the end: "zugemacht hat".',
      },
    },
  },
  'b1.2': {
    unitsPerChapter: [2, 4],
    story: 'At the Monday meeting Thao, the team lead, presents a new rule: weekend on-call duty is no longer voluntary. Not everyone in the team sees it the same way.',
    people: [['Nour', 'sees two sides of the new rule'], ['Tomás', 'has two children and is against it']],
    goals: [
      'Say in a meeting what you think of a plan and stay in the conversation when somebody objects.',
      'Join in a public dispute with an opinion, two reasons and an example.',
      'Understand a long official letter and tell another person what they have to do.',
      'Negotiate a workable solution.',
    ],
    chapters: [
      'I see that differently', 'That was not what we agreed', 'The appointment no longer stands',
      'Who pays for the training?', 'Bus line 12 is to be cut', 'What the figures show',
      'How it came about', 'What does the letter say?', 'In the group chat',
      'Repair or replace?', 'The same week off', 'The annual review',
    ],
    sample: {
      icon: 'chat',
      place: 'In the company van after the meeting: Nour and Tomás are on the way to a customer.',
      lines: [
        ['Tomás', 'Sag mal, warum hast du vorhin nicht einfach gesagt, dass du dagegen bist?', 'Tell me, why didn’t you just say earlier that you are against it?'],
        ['Nour', 'Weil ich nicht dagegen bin. Meiner Meinung nach ist der Plan im Grunde fair.', 'Because I’m not against it. In my opinion the plan is basically fair.'],
        ['Tomás', 'Fair? Für Jannik vielleicht. Er hat keine Familie.', 'Fair? For Jannik maybe. He has no family.'],
        ['Nour', 'Das sehe ich anders. Bisher haben drei Leute alles gemacht, und die anderen hatten frei. Das war doch nicht gerecht.', 'I see that differently. Until now three people did everything and the others were off. That wasn’t fair.'],
      ],
      task: {
        de: 'Jannik sagt: „Die Dienste sind fair verteilt, und der Ausgleich stimmt auch.“ Sie sind teilweise seiner Meinung. Was passt?',
        en: 'Jannik says: “The shifts are shared fairly and the compensation is right too.” You partly agree. What fits?',
        options: [
          'Da hast du völlig recht, alles ist jetzt gerecht.',
          'Das sehe ich ganz anders, nichts ist gerecht.',
          'Bei der Verteilung stimme ich dir zu, aber den Ausgleich finde ich unfair.',
        ],
        answer: 'Bei der Verteilung stimme ich dir zu, aber den Ausgleich finde ich unfair.',
        why: 'Agreeing in part = agreeing with one point and disagreeing with another.',
      },
    },
  },
  'b2.1': {
    unitsPerChapter: [3, 4],
    story: 'At a planning office the team has to find a rule for working from home. In the meeting Deniz and Jürgen take two different positions, and afterwards Mira writes a comment on the intranet.',
    people: [['Deniz', 'planner, lives outside the city'], ['Jürgen', 'draughtsman, at the office for 25 years'], ['Katrin', 'team lead, chairs the meeting']],
    goals: [
      'Disagree without losing the other person: show that you have heard the objection, then answer it.',
      'Write the same matter for three readers, in the tone each of them expects.',
      'Reach an agreement when the other side has an interest of its own.',
      'Distinguish observations from explanations when you read about research.',
    ],
    chapters: [
      'Home office or office? Two positions in the team', 'Go or stay? Weighing a decision', 'Parking or garden? Responding to objections',
      'The right tone: one matter, three readers', 'In the seminar: presenting results and answering questions', 'What was said? Reporting what others said exactly',
      'In hindsight: what should we have done differently?', 'Negotiating and justifying a compromise', 'Abolish cash? Reading a commentary and taking a position',
      'Making your case in an interview', 'What the research does and does not show', 'Reaching a shared decision',
    ],
    sample: {
      icon: 'chat',
      place: 'In the meeting room, Tuesday morning: Katrin asks both sides a question.',
      lines: [
        ['Katrin', 'Bevor wir weitermachen: Was findet ihr denn am Vorschlag des anderen richtig? Jürgen?', 'Before we go on: what do you think is right about the other’s proposal? Jürgen?'],
        ['Jürgen', 'Na ja. Für jemanden mit einem langen Arbeitsweg wie Deniz ist ein Tag zu Hause eine echte Entlastung. Das sehe ich ein. Zwei feste Tage im Büro brauchen wir aber trotzdem.', 'Well. For someone with a long commute like Deniz, a day at home is a real relief. I accept that. But we still need two fixed days in the office.'],
        ['Katrin', 'Deniz?', ''],
        ['Deniz', 'Bei neuen Kolleginnen und Kollegen hat Jürgen recht. Wer neu ist, lernt im Büro schneller, weil man einfach mal rüberfragen kann. Für die Einarbeitung wäre ich also öfter da. Grundsätzlich bleibe ich aber bei der freien Wahl.', 'With new colleagues Jürgen is right. Someone new learns faster in the office, because you can just ask across. So for the induction I would be in more often. In principle, though, I stay with free choice.'],
      ],
      task: {
        de: 'Deniz hat gesagt: „Bei neuen Kollegen hat Jürgen recht.“ Ein Bericht lautet: „Deniz ist jetzt für feste Bürotage.“ Was ist falsch?',
        en: 'What is wrong with this report?',
        options: [
          'Ein Zugeständnis wird als neue Position berichtet.',
          'Eine Position wird als bloßes Zugeständnis berichtet.',
          'Das Zugeständnis wird der falschen Person zugeschrieben.',
        ],
        answer: 'Ein Zugeständnis wird als neue Position berichtet.',
        why: 'Deniz only concedes one point and keeps free choice; the report turns it into a new position. The sentence really is Deniz’s, and no position is made smaller – it is the other way round.',
      },
    },
  },
  'b2.2': {
    unitsPerChapter: [3, 4],
    story: 'A planning office is considering a trial four-day week, and Frau Vogel asks you for a neutral overview. You have a staff survey, a magazine article that is clearly in favour, and a phone call with a client who is worried about Fridays.',
    people: [['Frau Vogel', 'team lead at the planning office'], ['Herr Wieland', 'a long-standing client']],
    goals: [
      'Tell someone who has to decide what is known, without slipping your own view in.',
      'Chair a meeting so that everyone gets a say and a result stands at the end.',
      'Write a report that keeps the results separate from the assessment.',
      'Explain detailed terms in simpler words without losing their meaning.',
    ],
    chapters: [
      'Three sources, one overview: the four-day week at the planning office', 'It depends: limiting a position', 'Open on Sundays – what next? A written statement from several sources',
      'Chairing a meeting: letting everyone have a say', 'Negotiating with a mandate: setting conditions, drawing limits', 'Between the lines: a culture conversation and a review',
      'Three months of a four-day week: a report for the management', 'Revising in three passes: reader, cohesion, precision', 'Understanding official German, answering formally',
      'A focused talk with room for questions', 'Explaining detailed terms to two audiences', 'Rooms for everyone? Final project',
    ],
    sample: {
      icon: 'phone',
      place: 'On the phone: Frau Vogel calls Herr Wieland, her client.',
      lines: [
        ['Herr Wieland', 'Und noch etwas, Frau Vogel, nicht böse gemeint: Mehrkosten darf das für uns nicht bedeuten.', 'And one more thing, Ms Vogel, no offence meant: this must not mean extra costs for us.'],
        ['Frau Vogel', 'Da kann ich Sie beruhigen. Am Honorar ändert sich nichts, das ist vertraglich vereinbart.', 'I can reassure you there. Nothing changes about the fee, that is agreed in the contract.'],
        ['Herr Wieland', 'Gut. Und die Bauanträge für die Gartenhöfe? Bleibt es beim April?', 'Good. And the planning applications for the Gartenhöfe? Is it still April?'],
        ['Frau Vogel', 'Davon gehe ich aus. Zusagen kann ich es Ihnen aber erst, wenn feststeht, wie viele Stunden wir in der Probephase arbeiten. Das entscheidet die Geschäftsführung Ende Februar.', 'I assume so. But I can only confirm it once it is settled how many hours we work in the trial phase. The management decides that at the end of February.'],
      ],
      task: {
        de: 'Warum kann Frau Vogel den Termin im April noch nicht zusagen?',
        en: 'Why can Ms Vogel not yet confirm the April date?',
        options: [
          'Weil die Baufirma noch nicht geantwortet hat.',
          'Weil Herr Wieland seine Pläne für den Umbau bisher noch nicht an das Büro geschickt hat.',
          'Weil der künftige Stundenumfang für den Versuch noch nicht geklärt ist.',
        ],
        answer: 'Weil der künftige Stundenumfang für den Versuch noch nicht geklärt ist.',
        why: '“… erst, wenn feststeht, wie viele Stunden wir in der Probephase arbeiten.” How much the team gets done depends on the number of hours.',
      },
    },
  },
};

/** The sample of a course, or null when the owner has switched it off above. */
export const sampleFor = (level) => (SHOW_SAMPLE[level] && inside[level]?.sample) || null;
