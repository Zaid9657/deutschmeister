// The German half of dashboardPractice.js, lesson by lesson in the same order: the same German
// sentence, the same skill and the same place of the right answer. The questions are asked in simple
// German instead of asking for an English word, so two of them have their own choices (A1.2, 1 and 6).
function lesson(title, detail, prompt, sentence, choices, answer, hint, explanation) {
  return { preview: { title, detail }, practice: { prompt, sentence, choices, answer, hint, explanation, choiceLang: 'de' } };
}

const lessons = {
  'a1.1': [
    lesson(
      'Sich vorstellen', 'Begrüßen Sie jemanden, nennen Sie Ihren Namen und buchstabieren Sie ihn.',
      'Welches Wort passt?', 'Hallo, ich ___ Lina.',
      ['sind', 'bin'], 'bin', 'Achten Sie auf das Wort „ich“.',
      'Zu „ich“ gehört „bin“: „Ich bin Lina.“ Zu „wir“ und „Sie“ gehört „sind“.',
    ),
    lesson(
      'Über den Beruf sprechen', 'Sagen Sie, woher Sie kommen und was Sie beruflich machen.',
      'Welches Wort sagt, was Lina macht?', 'Lina ist Studentin.',
      ['Studentin', 'ist'], 'Studentin', 'Suchen Sie das Wort für eine Person.',
      'Eine Studentin lernt an der Universität. „Ist“ ist das Verb.',
    ),
    lesson(
      'Über die Familie sprechen', 'Stellen Sie jemanden aus Ihrer Familie vor und sagen Sie, welche Sprachen Sie sprechen.',
      'Welches Wort nennt eine Person aus der Familie?', 'Meine Schwester spricht Deutsch.',
      ['spricht', 'Schwester'], 'Schwester', 'Suchen Sie ein Nomen. Nomen schreibt man groß.',
      'Die Schwester gehört zur Familie. „Spricht“ ist das Verb.',
    ),
    lesson(
      'Nach dem Preis fragen', 'Fragen Sie auf dem Flohmarkt, was etwas kostet, und sagen Sie, was Sie kaufen.',
      'Fragen Sie nach dem Preis.', 'Wie ___ kostet das Buch?',
      ['viel', 'alt'], 'viel', 'Es geht um Geld, nicht um Jahre.',
      '„Wie viel kostet …?“ fragt nach dem Preis. „Wie alt …?“ fragt nach dem Alter.',
    ),
    lesson(
      'Dinge im Kursraum finden', 'Nennen Sie Dinge im Kursraum, beschreiben Sie ihre Farben und fragen Sie, wo sie sind.',
      'Sie suchen den Stift. Welches Wort passt?', '___ ist der Stift?',
      ['Wer', 'Wo'], 'Wo', 'Sie fragen nach einem Ort.',
      '„Wo“ fragt nach einem Ort. „Wer“ fragt nach einer Person.',
    ),
    lesson(
      'Im Büro anfangen', 'Melden Sie sich am Telefon und sagen Sie, was Sie brauchen.',
      'Welches Wort ist das Verb?', 'Ich brauche ein Telefon.',
      ['brauche', 'Telefon'], 'brauche', 'Das Verb steht hier direkt nach „ich“.',
      '„Brauche“ ist das Verb: ich brauche, Sie brauchen. „Telefon“ ist ein Nomen.',
    ),
    lesson(
      'Über Hobbys sprechen', 'Erzählen Sie, was Sie gern machen, und fragen Sie, wann jemand Zeit hat.',
      'Welches Wort zeigt, dass Tennis Ihnen Spaß macht?', 'Ich spiele gern Tennis.',
      ['spiele', 'gern'], 'gern', 'Suchen Sie das Wort nach dem Verb.',
      '„Ich spiele gern Tennis“ heißt: Tennis macht mir Spaß.',
    ),
    lesson(
      'Einen Termin machen', 'Fragen Sie nach der Uhrzeit und vereinbaren Sie einen Termin.',
      'Welches Wort passt zur Uhrzeit?', 'Der Termin ist ___ zehn Uhr.',
      ['am', 'um'], 'um', 'Vor einem Tag steht „am“. Hier steht eine Uhrzeit.',
      'Vor einer Uhrzeit steht „um“: um zehn Uhr. Vor einem Tag steht „am“: am Montag.',
    ),
    lesson(
      'Im Café bestellen', 'Bestellen Sie ein Getränk und nehmen Sie ein Angebot höflich an oder lehnen Sie es höflich ab.',
      'Bestellen Sie höflich einen Kaffee.', 'Einen Kaffee, ___.',
      ['bitte', 'gestern'], 'bitte', 'Welches Wort macht die Bestellung höflich?',
      'Mit „bitte“ bestellen Sie höflich. „Gestern“ ist der Tag vor heute.',
    ),
    lesson(
      'Mit dem Zug fahren', 'Fragen Sie nach der Abfahrt und dem Preis und achten Sie auf Verspätungen.',
      'Fragen Sie nach der Abfahrtszeit.', '___ fährt der Zug ab?',
      ['Warum', 'Wann'], 'Wann', 'Die Antwort ist eine Uhrzeit.',
      '„Wann“ fragt nach der Zeit. „Warum“ fragt nach dem Grund.',
    ),
    lesson(
      'Den Tag beschreiben', 'Sagen Sie, wann Sie aufstehen, was Sie machen und wann Sie einkaufen können.',
      'Ihr Tag beginnt. Welches Wort fehlt?', 'Ich stehe um sieben Uhr ___.',
      ['auf', 'ein'], 'auf', 'Das Verb heißt „aufstehen“. Welcher Teil steht am Ende?',
      '„Aufstehen“ ist ein trennbares Verb: „Ich stehe um sieben Uhr auf.“',
    ),
    lesson(
      'Zu einer Feier einladen', 'Sprechen Sie über Ihren Geburtstag, laden Sie Gäste ein und gratulieren Sie.',
      'Welches Wort nennt einen Grund zum Feiern?', 'Im Mai habe ich Geburtstag.',
      ['Mai', 'Geburtstag'], 'Geburtstag', 'Ein Wort ist ein Monat. Das andere Wort ist der Grund.',
      'Den Geburtstag feiert man. Der Mai ist ein Monat.',
    ),
  ],
  'a1.2': [
    lesson(
      'Nach dem Weg fragen', 'Finden Sie den Weg zum Rathaus. Fragen Sie höflich und verstehen Sie die Antwort.',
      'Was ist das Gegenteil von „links“?', 'Gehen Sie nach links.',
      ['rechts', 'geradeaus'], 'rechts', 'Denken Sie an Ihre Hände: Eine Hand ist links, die andere …',
      '„Links“ und „rechts“ sind Gegenteile. „Geradeaus“ heißt: Sie biegen nicht ab.',
    ),
    lesson(
      'Eine Wohnungsanzeige lesen', 'Prüfen Sie die Zahl der Zimmer, fragen Sie nach der Miete und sagen Sie, in welchem Stock Sie wohnen.',
      'Das zahlen Sie jeden Monat für Ihre Wohnung. Welches Wort ist richtig?', 'Wie hoch ist die Miete?',
      ['hoch', 'Miete'], 'Miete', 'Suchen Sie das Nomen nach „die“.',
      'Die Miete zahlen Sie jeden Monat. Die Frage heißt: Wie viel kostet die Wohnung?',
    ),
    lesson(
      'In der Stadt einkaufen', 'Nennen Sie die Menge, bezahlen Sie an der Kasse und bitten Sie um eine Quittung.',
      'Sie haben bezahlt und möchten einen Beleg. Was sagen Sie?', 'Eine ___, bitte.',
      ['Quittung', 'Wohnung'], 'Quittung', 'Sie bekommen das Papier an der Kasse.',
      'Auf der Quittung steht, was Sie bezahlt haben. In einer Wohnung wohnt man.',
    ),
    lesson(
      'Ein Problem im Hotel melden', 'Sagen Sie an der Rezeption, was fehlt oder kaputt ist, und bitten Sie um eine korrigierte Rechnung.',
      'Die Dusche ist kaputt. Welches Wort passt?', 'Die Dusche funktioniert ___.',
      ['kein', 'nicht'], 'nicht', 'Nach der Lücke kommt kein Nomen.',
      '„Nicht“ verneint hier das Verb. „Kein“ steht vor einem Nomen: kein Wasser.',
    ),
    lesson(
      'Das Wochenende planen', 'Prüfen Sie die Abfahrtszeiten und verabreden Sie sich zu einem Ausflug.',
      'Die Antwort heißt: „Jeden Tag.“ Welches Wort passt in die Frage?', 'Wie ___ fahren Sie mit dem Bus?',
      ['oft', 'spät'], 'oft', 'Sie möchten wissen, wie viele Fahrten es sind.',
      '„Wie oft …?“ fragt zum Beispiel: jeden Tag oder einmal pro Woche? „Wie spät …?“ fragt nach der Uhrzeit.',
    ),
    lesson(
      'In der Arztpraxis anrufen', 'Bitten Sie um einen Termin und sagen Sie, wo Sie Schmerzen haben.',
      'Wo haben Sie Schmerzen?', 'Mein Kopf tut weh.',
      ['am Hals', 'am Kopf'], 'am Kopf', 'Dort trägt man einen Hut.',
      '„Mein Kopf tut weh“ heißt: Ich habe Kopfschmerzen. Der Hals ist unter dem Kopf.',
    ),
    lesson(
      'Eine Person auf einem Foto beschreiben', 'Stellen Sie jemanden aus Ihrer Familie vor und sagen Sie, wie die Person aussieht oder sich fühlt.',
      'Welches Wort sagt, wie es Ihrem Bruder geht?', 'Mein Bruder ist glücklich.',
      ['Bruder', 'glücklich'], 'glücklich', 'Suchen Sie das Wort nach „ist“.',
      '„Glücklich“ heißt: Er freut sich, es geht ihm sehr gut. Der Bruder ist die Person.',
    ),
    lesson(
      'Zu Hause um Hilfe bitten', 'Bitten Sie höflich um Hilfe, nennen Sie Dinge im Haushalt und sagen Sie, wo sie sind.',
      'Bitten Sie höflich um Hilfe.', 'Können Sie mir bitte ___?',
      ['helfen', 'hilft'], 'helfen', 'Nach „können“ steht das andere Verb im Infinitiv.',
      '„Können Sie mir bitte helfen?“ Der Infinitiv „helfen“ steht am Ende.',
    ),
    lesson(
      'Regeln im Alltag verstehen', 'Fragen Sie, was erlaubt ist, und sagen Sie, was Sie tun müssen.',
      'Sie möchten hier parken. Ist das erlaubt? Fragen Sie.', '___ ich hier parken?',
      ['Muss', 'Darf'], 'Darf', 'Sie fragen, ob etwas erlaubt ist.',
      '„Darf ich …?“ fragt: Ist das erlaubt? „Muss ich …?“ fragt: Ist das nötig?',
    ),
    lesson(
      'Passende Kleidung finden', 'Fragen Sie nach Ihrer Größe, sagen Sie, ob etwas passt, und vergleichen Sie zwei Preise.',
      'Sie vergleichen zwei Preise. Welches Wort passt?', 'Diese Jacke ist billiger ___ die andere.',
      ['als', 'wie'], 'als', 'Achten Sie auf „billiger“: Die Preise sind verschieden.',
      'Nach „billiger“, „größer“ oder „besser“ steht „als“.',
    ),
    lesson(
      'Über das Wetter sprechen', 'Nennen Sie die Temperatur und sagen Sie, wie lange es schon regnet.',
      'Am Montag hat der Regen angefangen. Welches Wort passt?', 'Es regnet ___ Montag.',
      ['bis', 'seit'], 'seit', 'Der Montag ist der Anfang, nicht das Ende.',
      '„Seit Montag“ heißt: Es hat am Montag angefangen und regnet noch. „Bis Montag“ nennt das Ende.',
    ),
    lesson(
      'Von einer Feier erzählen', 'Erzählen Sie, was Sie gemacht und gegessen haben und wie es geschmeckt hat.',
      'Welches Wort passt zu „Kuchen“?', 'Ich habe Kuchen ___.',
      ['gegessen', 'getrunken'], 'gegessen', 'Isst man Kuchen oder trinkt man ihn?',
      'Kuchen isst man: „Ich habe Kuchen gegessen.“ Kaffee trinkt man: „Ich habe Kaffee getrunken.“',
    ),
  ],
};

function entry(level, nr) {
  if (!Number.isInteger(nr) || nr < 1) return null;
  return lessons[String(level).toLowerCase()]?.[nr - 1] ?? null;
}

export const lessonPreviewDe = (level, nr) => entry(level, nr)?.preview ?? null;
export const practiceForLessonDe = (level, nr) => entry(level, nr)?.practice ?? null;
