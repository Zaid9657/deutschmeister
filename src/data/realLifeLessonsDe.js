// What the start page says about data/realLifeLessons.js and the situations of lib/realLifePractice.js
// when the learner uses the app in German. The German words, dialogues and speaking tasks are the same.
// `question.correct` is the same place in the list as in the English lesson (tests/dashboard-german.test.mjs).

export const SITUATIONS_DE = {
  job: { title: 'Vorstellungsgespräch', cue: 'Von Ihrer Erfahrung erzählen' },
  doctor: { title: 'Arzttermin', cue: 'Eine passende Zeit finden' },
  flat: { title: 'Wohnungsbesichtigung', cue: 'Nach der Miete fragen' },
  office: { title: 'Ausländerbehörde', cue: 'Nach Unterlagen fragen' },
  university: { title: 'Einschreibung an der Uni', cue: 'Mit dem Studierendenbüro sprechen' },
};

export const REAL_LIFE_DE = {
  job: {
    easy: {
      title: 'Von der letzten Arbeit erzählen',
      grammar: { explanation: 'Mit „habe“ und „gearbeitet“ sprechen Sie über frühere Arbeit. „Gearbeitet“ steht am Ende.', example: 'Ich habe in Bonn gearbeitet.' },
      question: {
        prompt: 'Wann war die Person an der Kasse?',
        options: ['Jeden Nachmittag', 'Jeden Vormittag', 'Nur am Samstag'],
        correct: 1, explanation: '„Vormittag“ ist die Zeit vor zwölf Uhr. Die Person war jeden Vormittag an der Kasse.',
      },
    },
    stretch: {
      title: 'Zeigen, wie Sie ein Problem bei der Arbeit gelöst haben',
      grammar: { explanation: 'Im Nebensatz mit „weil“ steht das konjugierte Verb am Ende. „Ausgefallen war“ zeigt: Das Fahrzeug fiel zuerst aus, danach kam die Lieferung zu spät.', example: 'Die Lieferung kam zu spät, weil ein Fahrzeug ausgefallen war.' },
      question: {
        prompt: 'Was konnten die Kunden wählen?',
        options: ['Eins von zwei Fahrzeugen', 'Geld zurück oder einen Rabatt', 'Einen von zwei neuen Lieferterminen'],
        correct: 2, explanation: '„Zwei Ersatztermine“ sind zwei andere Termine für die Lieferung.',
      },
    },
  },
  doctor: {
    easy: {
      title: 'Einen Termin in der Arztpraxis vereinbaren',
      grammar: { explanation: 'Vor einem Tag steht „am“, vor einer Uhrzeit steht „um“.', example: 'Der Termin ist am Montag um fünfzehn Uhr.' },
      question: {
        prompt: 'Welchen Termin nimmt die Person am Telefon?',
        options: ['Montag um 15 Uhr', 'Montag um 9 Uhr', 'Dienstag um 15 Uhr'],
        correct: 0, explanation: 'Die Person nimmt den Termin am Nachmittag. Fünfzehn Uhr ist am Nachmittag, neun Uhr am Vormittag.',
      },
    },
    stretch: {
      title: 'Einen Arzttermin wegen der Arbeit verschieben',
      grammar: { explanation: 'Mit „Ginge es …?“ fragen Sie höflich nach einer anderen Möglichkeit. In einer Ja-Nein-Frage steht das Verb am Anfang.', example: 'Ginge es auch am Donnerstag?' },
      question: {
        prompt: 'Welchen neuen Termin nimmt die Person?',
        options: ['Mittwoch um 10:00 Uhr', 'Donnerstag um 15:30 Uhr', 'Donnerstag um 16:30 Uhr'],
        correct: 1, explanation: '„Halb vier“ ist eine halbe Stunde vor vier. Die Person braucht einen Termin am Nachmittag, also um 15:30 Uhr.',
      },
    },
  },
  flat: {
    easy: {
      title: 'Fragen, was zur Miete gehört',
      grammar: { explanation: 'In einer Ja-Nein-Frage steht das Verb am Anfang. Danach kommt das Subjekt.', example: 'Ist die Heizung dabei?' },
      question: {
        prompt: 'Was kostet bei dieser Wohnung extra?',
        options: ['Die Heizung', 'Die Besichtigung', 'Der Strom'],
        correct: 2, explanation: '„Strom zahlen Sie extra“ heißt: Der Strom gehört nicht zur Miete.',
      },
    },
    stretch: {
      title: 'Die Kosten klären, bevor Sie eine Wohnung mieten',
      grammar: { explanation: '„Darin“ nimmt etwas wieder auf, das schon genannt wurde. Hier ist der Betrag aus der Anzeige gemeint.', example: 'Sind die Heizkosten darin enthalten?' },
      question: {
        prompt: 'Was ist in den 950 Euro aus der Anzeige enthalten?',
        options: ['Die Kaltmiete und die Nebenkosten mit Heizung', 'Nur die Kaltmiete', 'Die Kaltmiete, die Heizung und der Strom'],
        correct: 0, explanation: 'Zu den 200 Euro Nebenkosten gehört auch die Heizung. „Strom kommt noch dazu“ heißt: Der Strom kostet extra.',
      },
    },
  },
  office: {
    easy: {
      title: 'Fragen, welche Unterlagen Sie mitbringen sollen',
      grammar: { explanation: 'Mit „soll“ steht das andere Verb am Ende der Frage: „mitbringen“.', example: 'Welche Unterlagen soll ich mitbringen?' },
      question: {
        prompt: 'Wo steht die Liste?',
        options: ['An einer Infotafel', 'In der E-Mail mit der Bestätigung', 'In einem Brief per Post'],
        correct: 1, explanation: 'Die Behörde nennt die E-Mail mit der Terminbestätigung. Dort steht die Liste.',
      },
    },
    stretch: {
      title: 'Nach einem fehlenden Anhang fragen',
      grammar: { explanation: 'Mit „ob“ beginnt eine indirekte Ja-Nein-Frage. Das konjugierte Verb steht am Ende.', example: 'Könnten Sie mir sagen, ob der Termin noch steht?' },
      question: {
        prompt: 'Die Person bittet um die Datei. Was möchte sie danach wissen?',
        options: ['Ob es einen früheren Termin gibt', 'Ob die Behörde Fotos annimmt', 'Ob der Termin morgen stattfindet'],
        correct: 2, explanation: '„Ob der Termin morgen noch steht“ heißt: ob der Termin wirklich stattfindet.',
      },
    },
  },
  university: {
    easy: {
      title: 'Den Schalter für die Einschreibung finden',
      grammar: { explanation: 'Zu „ich“ gehört hier „mich“: Ich schreibe mich ein. Nach „möchte“ steht „einschreiben“ am Ende.', example: 'Ich möchte mich einschreiben.' },
      question: {
        prompt: 'Wohin soll die Person gehen?',
        options: ['Zu Schalter drei in Gebäude B', 'Zu Schalter zwei in Gebäude B', 'Zu Schalter drei in Gebäude A'],
        correct: 0, explanation: '„Schalter drei“ ist die Nummer des Schalters. „Gebäude B“ sagt, in welchem Gebäude er ist.',
      },
    },
    stretch: {
      title: 'Eine Frist mit dem Studierendenbüro klären',
      grammar: { explanation: '„Erst“ zeigt, dass etwas später passiert als erwartet. Hier muss die Person bis Mittwoch warten.', example: 'Ich bekomme den Nachweis erst am Mittwoch.' },
      question: {
        prompt: 'Bis wann kann die Person den Nachweis hochladen?',
        options: ['Bis Mittwoch', 'Bis Freitag', 'Bis Montag'],
        correct: 1, explanation: 'Der Nachweis kommt am Mittwoch. Die Frist zum Hochladen ist der Freitag.',
      },
    },
  },
};
