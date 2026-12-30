// Original public tasks, independent of the graded bank. Chapter numbers refer
// to related situations in the course outlines, not a promise of an identical exercise.
export const grammarApplications = {
  "nouns-gender": {
    "prompt": "Auf dem Markt kaufe ich Birnen. ___ Birne ist süß.",
    "correct": "Die",
    "other": "Der",
    "hint": "Learn the pair die Birne. Der belongs with Apfel."
  },
  "definite-articles": {
    "prompt": "Da liegt ein Apfel. ___ Apfel kostet einen Euro.",
    "correct": "Der",
    "other": "Das",
    "hint": "You know which apple it is now. Apfel is masculine and the subject."
  },
  "personal-pronouns": {
    "prompt": "Frau Müller, ___ sind sehr freundlich.",
    "correct": "Sie",
    "other": "sie",
    "hint": "Use a capital S when you address Frau Müller directly. Lowercase sie refers to someone else."
  },
  "verb-sein": {
    "prompt": "Hallo, ich ___ Lara. Und du?",
    "correct": "bin",
    "other": "bist",
    "hint": "Use bin to introduce yourself and bist to ask about the other person."
  },
  "alphabet-pronunciation": {
    "prompt": "Mein Name ist Simon. Ich buchstabiere den ersten Buchstaben. ___",
    "correct": "Es",
    "other": "Zett",
    "hint": "Simon starts with S, pronounced Es when spelling. Zett names the letter Z."
  },
  "verb-haben": {
    "prompt": "Entschuldigung, ___ Sie einen Moment?",
    "correct": "haben",
    "other": "hat",
    "hint": "The polite Sie takes the same verb form as the plural sie. Hat goes with er or sie in the singular."
  },
  "indefinite-articles": {
    "prompt": "In der Tasche ist ___ Banane.",
    "correct": "eine",
    "other": "ein",
    "hint": "Banane is feminine. Choose eine for a single banana and ein for a single apple here."
  },
  "present-tense-regular": {
    "prompt": "Tom, ___ du heute Fußball?",
    "correct": "spielst",
    "other": "spielt",
    "hint": "With du add -st to spiel-. With ihr add -t."
  },
  "possessive-articles": {
    "prompt": "Ich heiße Mila. Das ist ___ Schwester.",
    "correct": "meine",
    "other": "mein",
    "hint": "Schwester is feminine. Compare meine Schwester with mein Bruder."
  },
  "separable-verbs-intro": {
    "prompt": "Wann rufst du mich ___? (anrufen)",
    "correct": "an",
    "other": "auf",
    "hint": "Split anrufen after an. Auf belongs to a different verb, such as aufstehen."
  },
  "yes-no-questions": {
    "prompt": "Du fragst nach dem Kurs. ___ er heute?",
    "correct": "Beginnt",
    "other": "Beginnen",
    "hint": "Start a yes-or-no question with the verb. Er refers to one course, so use the singular."
  },
  "time-and-dates": {
    "prompt": "Der Bus fährt um 8.30 Uhr. Also um ___.",
    "correct": "halb neun",
    "other": "halb acht",
    "hint": "Halfway to nine means 8.30. Halfway to eight means 7.30."
  },
  "basic-sentence-structure": {
    "prompt": "Heute ___ im Büro.",
    "correct": "arbeite ich",
    "other": "ich arbeite",
    "hint": "Heute already takes the first position. Put the verb second and the subject after it."
  },
  "nominative-case": {
    "prompt": "Wer wartet am Bahnhof? ___ wartet dort.",
    "correct": "Der Mann",
    "other": "Den Mann",
    "hint": "Ask who is waiting. The answer is the subject, so choose the nominative."
  },
  "accusative-intro": {
    "prompt": "Ich suche ___ Bahnhof.",
    "correct": "den",
    "other": "der",
    "hint": "The station is what you are looking for. A masculine direct object takes den."
  },
  "numbers-counting": {
    "prompt": "Die Jacke kostet 24 Euro. Das sind ___ Euro.",
    "correct": "vierundzwanzig",
    "other": "zweiundvierzig",
    "hint": "Say four before twenty for 24. Reversing the digits gives 42."
  },
  "question-words": {
    "prompt": "___ wohnst du? In Bonn.",
    "correct": "Wo",
    "other": "Wohin",
    "hint": "In Bonn names a place. Wohin asks for a destination."
  },
  "negation": {
    "prompt": "Der Zug ist heute ___ pünktlich.",
    "correct": "nicht",
    "other": "kein",
    "hint": "Negate the adjective with nicht. Use kein before a noun such as Zug."
  },
  "modal-verbs-intro": {
    "prompt": "Ich habe eine Fahrkarte. Jetzt ___ ich mitfahren.",
    "correct": "kann",
    "other": "können",
    "hint": "Conjugate können for ich. Keep mitfahren in the infinitive at the end."
  },
  "prepositions-accusative": {
    "prompt": "Das Geschenk ist für ___ Vater.",
    "correct": "meinen",
    "other": "meinem",
    "hint": "Für requires the accusative. Meinem is dative."
  },
  "stem-changing-verbs": {
    "prompt": "Mira ___ jeden Morgen mit dem Rad zur Arbeit.",
    "correct": "fährt",
    "other": "fahrt",
    "hint": "Fahren changes a to ä with er or sie in the singular. Fahrt goes with ihr."
  },
  "imperative": {
    "prompt": "Tom, ___ bitte die Tür zu!",
    "correct": "mach",
    "other": "macht",
    "hint": "You are speaking to one friend. Use macht when addressing several friends."
  },
  "perfekt-intro": {
    "prompt": "Gestern habe ich Pizza ___. (machen)",
    "correct": "gemacht",
    "other": "machen",
    "hint": "With habe use the past participle. Machen is the infinitive."
  },
  "dative-prepositions-intro": {
    "prompt": "Ich komme mit ___ Bus.",
    "correct": "dem",
    "other": "den",
    "hint": "Mit always takes the dative. Bus is masculine singular."
  },
  "dative-case": {
    "prompt": "Ich zeige ___ Kollegin den Pausenraum.",
    "correct": "der",
    "other": "die",
    "hint": "The colleague receives the information. Use the dative for her and the accusative for the room.",
    "chapter": 8
  },
  "prepositions-dative": {
    "prompt": "Ich komme gerade aus ___ Praxis.",
    "correct": "der",
    "other": "die",
    "hint": "Aus takes the dative, even when you are moving. Praxis is feminine.",
    "chapter": 7
  },
  "two-way-prepositions": {
    "prompt": "Wohin? Ich laufe ___ Park.",
    "correct": "in den",
    "other": "im",
    "hint": "Wo asks where the running happens. Wohin asks where you are heading. Crossing into the park calls for the accusative.",
    "chapter": 10
  },
  "possessive-pronouns": {
    "prompt": "Ist das dein Handy? Ja, das ist ___.",
    "correct": "meins",
    "other": "mein",
    "hint": "The pronoun replaces das Handy. Mein would need the noun after it here.",
    "chapter": 2
  },
  "separable-verbs": {
    "prompt": "Der Zug kommt zehn Minuten später ___. (ankommen)",
    "correct": "an",
    "other": "ab",
    "hint": "Ankommen describes arrival. Abfahren describes departure.",
    "chapter": 9
  },
  "perfect-tense-haben": {
    "prompt": "Ich ___ die Jacke gestern gekauft.",
    "correct": "habe",
    "other": "bin",
    "hint": "Kaufen takes an object here and forms the perfect with haben.",
    "chapter": 4
  },
  "perfect-tense-sein": {
    "prompt": "Unsere Gäste ___ gestern angekommen.",
    "correct": "sind",
    "other": "haben",
    "hint": "Arrival changes location. Use sein with angekommen.",
    "chapter": 12
  },
  "imperative-mood": {
    "prompt": "Frau Klein, ___ Sie bitte diese Tablette.",
    "correct": "nehmen",
    "other": "nimm",
    "hint": "Keep the formal Sie and use nehmen. Nimm is for someone you address as du.",
    "chapter": 7
  },
  "adjective-endings-intro": {
    "prompt": "Ich suche einen ___ Mantel.",
    "correct": "warmen",
    "other": "warmer",
    "hint": "Einen marks a masculine direct object. The adjective takes -en.",
    "chapter": 4
  },
  "pronouns-accusative-dative": {
    "prompt": "Ali hat Geburtstag. Ich schenke ___ ein Buch.",
    "correct": "ihm",
    "other": "ihn",
    "hint": "Ali receives the book. Ihm marks the recipient and ihn a direct object.",
    "chapter": 6
  },
  "modal-verbs-past": {
    "prompt": "Gestern ___ ich den Termin absagen. (müssen)",
    "correct": "musste",
    "other": "muss",
    "hint": "Gestern places the cancellation in the past. Muss is present tense.",
    "chapter": 1
  },
  "temporal-prepositions": {
    "prompt": "Wir haben für sechs Personen reserviert, ___ acht Uhr.",
    "correct": "um",
    "other": "am",
    "hint": "Use um for a time on the clock and am for a day.",
    "chapter": 5
  },
  "reflexive-verbs": {
    "prompt": "Ich freue ___ auf das nächste Treffen.",
    "correct": "mich",
    "other": "mir",
    "hint": "Sich freuen takes an accusative reflexive pronoun. Mir is dative.",
    "chapter": 1
  },
  "simple-past-sein-haben": {
    "prompt": "Letztes Wochenende ___ wir an der Nordsee.",
    "correct": "waren",
    "other": "war",
    "hint": "Wir needs the plural form. War works with ich and er.",
    "chapter": 2
  },
  "coordinating-conjunctions": {
    "prompt": "Die Serie ist spannend, aber ___ zu lang.",
    "correct": "sie ist",
    "other": "ist sie",
    "hint": "Aber connects two main clauses. The subject can still come first in the second clause.",
    "chapter": 3
  },
  "subordinating-conjunctions": {
    "prompt": "Ich schicke das Paket zurück, ___ der Inhalt falsch ist.",
    "correct": "weil",
    "other": "denn",
    "hint": "The final ist signals a subordinate clause. Denn would require main clause order.",
    "chapter": 5
  },
  "subordinate-word-order": {
    "prompt": "Sagen Sie Frau Dietrich bitte, dass ich morgen ___.",
    "correct": "zurückrufe",
    "other": "rufe zurück",
    "hint": "After dass the whole verb goes to the end. Keep the prefix attached.",
    "chapter": 11
  },
  "comparative": {
    "prompt": "Der neue Vertrag ist günstiger ___ der alte.",
    "correct": "als",
    "other": "wie",
    "hint": "A comparative such as günstiger needs als. Use wie with genauso günstig.",
    "chapter": 6
  },
  "superlative": {
    "prompt": "Von allen Tarifen ist dieser ___.",
    "correct": "am günstigsten",
    "other": "am günstiger",
    "hint": "Compare one plan with all the others using am and the ending -sten here.",
    "chapter": 6
  },
  "future-tense": {
    "prompt": "Nächstes Jahr werde ich eine Ausbildung ___.",
    "correct": "beginnen",
    "other": "begonnen",
    "hint": "Future werden takes the infinitive. Begonnen is a participle.",
    "chapter": 12
  },
  "konjunktiv-ii-polite": {
    "prompt": "Bitte besonders höflich. ___ Sie mich morgen zurückrufen?",
    "correct": "Könnten",
    "other": "Konnten",
    "hint": "The umlaut makes the request polite. Without it you ask about past ability.",
    "chapter": 11
  },
  "verbs-with-prepositions-intro": {
    "prompt": "Ich bewerbe mich ___ die freie Stelle.",
    "correct": "um",
    "other": "bei",
    "hint": "Use um for the job and bei for the employer.",
    "chapter": 8
  },
  "indirect-questions-intro": {
    "prompt": "Ist der Tisch noch da? Wissen Sie, ___ er noch da ist?",
    "correct": "ob",
    "other": "wenn",
    "hint": "An indirect yes-or-no question starts with ob. Wenn introduces a condition here.",
    "chapter": 4
  },
  "infinitive-with-zu-intro": {
    "prompt": "Ich plane, nächstes Jahr ___. (umziehen)",
    "correct": "umzuziehen",
    "other": "zu umziehen",
    "hint": "With this separable verb, place zu between um and ziehen.",
    "chapter": 12
  },
  "genitive-case": {
    "prompt": "Hier ist der Kalender ___ Teams.",
    "correct": "des",
    "other": "dem",
    "hint": "Whose calendar is it? The genitive shows it belongs to the team.",
    "chapter": 1
  },
  "genitive-prepositions": {
    "prompt": "Wegen ___ Streiks fällt der Zug aus.",
    "correct": "des",
    "other": "den",
    "hint": "In standard written German wegen takes the genitive. Streiks already shows the ending.",
    "chapter": 7
  },
  "relative-clauses-nom-acc": {
    "prompt": "Der Techniker, ___ ich angerufen habe, kommt gleich.",
    "correct": "den",
    "other": "der",
    "hint": "Ich is the subject of the relative clause. The technician is the direct object.",
    "chapter": 3
  },
  "relative-clauses-dat-gen": {
    "prompt": "Die Kollegin, ___ ich helfe, schreibt den Bericht.",
    "correct": "der",
    "other": "die",
    "hint": "Helfen requires the dative inside the relative clause, even if the colleague is the main subject.",
    "chapter": 4
  },
  "konjunktiv-ii-wurde": {
    "prompt": "An deiner Stelle ___ ich Kurs B wählen.",
    "correct": "würde",
    "other": "wurde",
    "hint": "You are giving hypothetical advice. Wurde describes a past event.",
    "chapter": 6
  },
  "konjunktiv-ii-ware-hatte": {
    "prompt": "Wenn ich mehr Zeit ___, würde ich Kuchen backen.",
    "correct": "hätte",
    "other": "wäre",
    "hint": "Start from Zeit haben to build the hypothetical form. Wäre comes from sein.",
    "chapter": 11
  },
  "infinitive-with-zu": {
    "prompt": "Ich habe vergessen, dir ___. (antworten)",
    "correct": "zu antworten",
    "other": "antworten",
    "hint": "Vergessen introduces an infinitive with zu. A modal verb would take the bare infinitive.",
    "chapter": 9
  },
  "um-zu-ohne-zu": {
    "prompt": "Mein Ziel ist eine Korrektur. Ich schreibe, ___ den Fehler zu melden.",
    "correct": "um",
    "other": "ohne",
    "hint": "Um signals the purpose of writing. Ohne would mean you left the mistake unreported.",
    "chapter": 8
  },
  "temporal-clauses": {
    "prompt": "___ ich letztes Jahr zum ersten Mal ins Büro kam, war ich nervös.",
    "correct": "Als",
    "other": "Wenn",
    "hint": "A single event in the past needs als. Wenn can describe repeated visits.",
    "chapter": 12
  },
  "obwohl-damit-sodass": {
    "prompt": "Ich schicke dir den Plan, ___ du die Frist kennst.",
    "correct": "damit",
    "other": "obwohl",
    "hint": "The goal is for you to know the deadline. Obwohl would introduce a contrast.",
    "chapter": 4
  },
  "adverbial-connectors": {
    "prompt": "Der Zug fällt aus. Deshalb ___ den Bus.",
    "correct": "nehme ich",
    "other": "ich nehme",
    "hint": "Deshalb fills the first slot. Put the finite verb immediately after it.",
    "chapter": 7
  },
  "two-part-connectors": {
    "prompt": "Wir brauchen sowohl Brot ___ Käse.",
    "correct": "als auch",
    "other": "oder",
    "hint": "Sowohl includes both items. Entweder would introduce a choice.",
    "chapter": 11
  },
  "passive-voice-present": {
    "prompt": "Die Werkstatt repariert das Gerät heute.",
    "task": "Focus on the device. Use the present passive.",
    "models": [
      "Das Gerät wird heute repariert.",
      "Heute wird das Gerät in der Werkstatt repariert."
    ],
    "hint": "Use wird and the participle. Who does the repair is optional.",
    "chapter": 10
  },
  "passive-voice-past": {
    "prompt": "Die Firma lieferte die Ware zu spät.",
    "task": "Report the delay in the past passive.",
    "models": [
      "Die Ware wurde zu spät geliefert.",
      "Die Ware ist zu spät geliefert worden."
    ],
    "hint": "Keep the delay. Use wurde or the perfect with worden.",
    "chapter": 2
  },
  "verbs-with-prepositions": {
    "prompt": "Die Firma bezahlt den Kurs. Ich möchte mich bedanken.",
    "task": "Thank your employer formally using sich bedanken.",
    "models": [
      "Ich bedanke mich bei Ihnen für die Übernahme der Kurskosten.",
      "Für die Finanzierung des Kurses möchte ich mich herzlich bei Ihnen bedanken."
    ],
    "hint": "Use bei for the person and für for the reason.",
    "chapter": 4
  },
  "adjective-declension-strong": {
    "prompt": "Busse fahren regelmäßig. Viele Menschen brauchen sie.",
    "task": "Put regelmäßig before Busse without an article.",
    "models": [
      "Viele Menschen brauchen regelmäßige Busse.",
      "Regelmäßige Busse sind für viele Menschen wichtig."
    ],
    "hint": "Without an article, the plural adjective ends in -e here.",
    "chapter": 5
  },
  "adjective-declension-weak-mixed": {
    "prompt": "Der Termin ist neu. Bitte bestätigen Sie ihn.",
    "task": "Ask for confirmation using neu before Termin.",
    "models": [
      "Bitte bestätigen Sie den neuen Termin.",
      "Könnten Sie mir den neuen Termin bestätigen?"
    ],
    "hint": "Keep the request polite. Den marks the accusative and neu takes -en.",
    "chapter": 3
  },
  "simple-past-narrative": {
    "prompt": "Der Bus ist ausgefallen. Ich bin zu Fuß gegangen.",
    "task": "Tell the story in the simple past.",
    "models": [
      "Der Bus fiel aus. Ich ging zu Fuß.",
      "Als der Bus ausfiel, ging ich zu Fuß."
    ],
    "hint": "Keep both events. The prefix of ausfallen separates in a main clause.",
    "chapter": 7
  },
  "indirect-questions": {
    "prompt": "Wann endet die Frist?",
    "task": "Ask the office indirectly and politely.",
    "models": [
      "Können Sie mir sagen, wann die Frist endet?",
      "Ich würde gern wissen, wann die Frist endet."
    ],
    "hint": "Keep wann and move the verb to the end of the indirect question.",
    "chapter": 8
  },
  "n-declension": {
    "prompt": "Ein neuer Kollege kommt. Sie begrüßen ihn.",
    "task": "Replace ihn with the full noun phrase.",
    "models": [
      "Sie begrüßen den neuen Kollegen.",
      "Den neuen Kollegen begrüßen Sie."
    ],
    "hint": "Check the article, adjective and final -n on the masculine noun.",
    "chapter": 12
  },
  "konjunktiv-ii-past": {
    "prompt": "Wir haben zu spät bestellt. Die Lieferung kam zu spät.",
    "task": "Imagine a different past and its result.",
    "models": [
      "Wenn wir früher bestellt hätten, wäre die Lieferung pünktlich gekommen.",
      "Hätten wir früher bestellt, wäre die Lieferung rechtzeitig eingetroffen."
    ],
    "hint": "Combine hätten with the order and wäre with the arrival.",
    "chapter": 7
  },
  "konjunktiv-i-reported-speech": {
    "prompt": "Mira sagt „Ich arbeite heute zu Hause.“",
    "task": "Report her statement using Konjunktiv I.",
    "models": [
      "Mira sagt, sie arbeite heute zu Hause.",
      "Mira erklärt, dass sie heute zu Hause arbeite."
    ],
    "hint": "Change the perspective to sie and use arbeite to mark reported speech.",
    "chapter": 6
  },
  "passive-alternatives": {
    "prompt": "Der Parkplatz kann umgestaltet werden.",
    "task": "Express the same possibility without werden.",
    "models": [
      "Der Parkplatz lässt sich umgestalten.",
      "Eine Umgestaltung des Parkplatzes ist möglich."
    ],
    "hint": "Keep the possibility open. A firm promise would change the meaning.",
    "chapter": 3
  },
  "participial-adjectives": {
    "prompt": "Wir zeigen Daten, die wir erhoben haben.",
    "task": "Replace the relative clause with a participle before Daten.",
    "models": [
      "Wir zeigen die erhobenen Daten.",
      "Die von uns erhobenen Daten zeigen wir jetzt."
    ],
    "hint": "The data have already been collected. Give the participle an adjective ending.",
    "chapter": 5
  },
  "extended-attributes": {
    "prompt": "Die Studie, die 2025 in Köln erschien, ist umstritten.",
    "task": "Move the year and place into an attribute before Studie.",
    "models": [
      "Die 2025 in Köln erschienene Studie ist umstritten.",
      "Die in Köln im Jahr 2025 erschienene Studie ist umstritten."
    ],
    "hint": "Preserve place and time. Put the inflected participle next to the noun.",
    "chapter": 11
  },
  "double-infinitive": {
    "prompt": "Wir mussten den Plan ändern.",
    "task": "Use the perfect tense and keep the obligation.",
    "models": [
      "Wir haben den Plan ändern müssen.",
      "Den Plan haben wir ändern müssen."
    ],
    "hint": "End with the main infinitive followed by müssen. Avoid gemusst here.",
    "chapter": 7
  },
  "causative-constructions": {
    "prompt": "Eine Fachfirma prüft für uns den Entwurf.",
    "task": "Describe the commission from our perspective using lassen.",
    "models": [
      "Wir lassen den Entwurf von einer Fachfirma prüfen.",
      "Den Entwurf lassen wir von einer Fachfirma prüfen."
    ],
    "hint": "We commission the work. The firm checks the draft. Keep prüfen in the infinitive.",
    "chapter": 12
  },
  "nominalization": {
    "prompt": "Viele lehnen es ab, das Bargeld abzuschaffen.",
    "task": "Turn abschaffen into a noun for a short report.",
    "models": [
      "Viele lehnen die Abschaffung des Bargelds ab.",
      "Die Abschaffung von Bargeld stößt bei vielen auf Ablehnung."
    ],
    "hint": "Capitalize the noun and preserve who opposes the change.",
    "chapter": 9
  },
  "advanced-conjunctions": {
    "prompt": "Das Modell spart Zeit. Das gilt nur bei guter Planung.",
    "task": "Restrict the claim with sofern or vorausgesetzt.",
    "models": [
      "Das Modell spart Zeit, sofern wir gut planen.",
      "Vorausgesetzt, wir planen gut, spart das Modell Zeit."
    ],
    "hint": "Keep the condition and check the position of the verb after the connector.",
    "chapter": 2
  },
  "modal-particles": {
    "prompt": "Erzähl uns von deinem Vorschlag.",
    "task": "Make this invitation to a colleague sound warmer with a modal particle.",
    "models": [
      "Erzähl uns doch von deinem Vorschlag.",
      "Erzähl uns doch mal von deinem Vorschlag."
    ],
    "hint": "Read it aloud. Aim for encouragement, not impatience.",
    "chapter": 4
  },
  "functional-verb-structures": {
    "prompt": "Wir entscheiden morgen über das Angebot.",
    "task": "Replace entscheiden with a noun and a supporting verb.",
    "models": [
      "Wir treffen morgen eine Entscheidung über das Angebot.",
      "Morgen treffen wir eine Entscheidung über das Angebot."
    ],
    "hint": "Use the natural verb for Entscheidung and retain the date.",
    "chapter": 5
  },
  "subjunctive-fixed-expressions": {
    "prompt": "Ein Punkt ist besonders wichtig. Die Kosten bleiben gleich.",
    "task": "Highlight this fact in a presentation using sei.",
    "models": [
      "Besonders hervorgehoben sei, dass die Kosten gleich bleiben.",
      "Es sei betont, dass die Kosten unverändert bleiben."
    ],
    "hint": "Use sei to draw attention and keep the factual claim intact.",
    "chapter": 10
  },
  "complex-sentence-building": {
    "prompt": "Die Öffnung bringt Umsatz. Sie belastet das Team. Ich bin dagegen.",
    "task": "Combine all three ideas. Concede the benefit and explain your position.",
    "models": [
      "Obwohl die Öffnung Umsatz bringt, bin ich dagegen, weil sie das Team belastet.",
      "Ich bin gegen die Öffnung, weil sie trotz des zusätzlichen Umsatzes das Team belastet."
    ],
    "hint": "Make the concession and the reason distinct. Check both verb positions.",
    "chapter": 3
  },
  "register-style": {
    "prompt": "Hey Tom, schick mir bitte den Plan bis Freitag. Ich brauche ihn für die Sitzung.",
    "task": "Write to your manager, Frau Klein, instead. Keep the deadline and the reason.",
    "models": [
      "Sehr geehrte Frau Klein, könnten Sie mir bitte bis Freitag den Plan schicken? Ich benötige ihn für die Sitzung.",
      "Guten Tag Frau Klein, für die Sitzung brauche ich den Plan. Wären Sie so freundlich, ihn mir bis Freitag zu senden?"
    ],
    "hint": "Check the greeting, a polite request with Sie, the Friday deadline and the reason for asking.",
    "chapter": 8
  },
  "future-perfect": {
    "prompt": "Der Bericht ist am Freitag fertig.",
    "task": "Say what we will have completed by Friday using Futur II.",
    "models": [
      "Bis Freitag werden wir den Bericht fertiggestellt haben.",
      "Wir werden den Bericht bis Freitag abgeschlossen haben."
    ],
    "hint": "Use werden with a past participle and the final auxiliary infinitive.",
    "chapter": 7
  },
  "review-integration": {
    "prompt": "Der Raum ist klein. Er ist barrierefrei. Wir empfehlen ihn.",
    "task": "Give a formal recommendation that acknowledges one drawback.",
    "models": [
      "Obwohl der Raum klein ist, empfehlen wir ihn, weil er barrierefrei ist.",
      "Trotz seiner geringen Größe empfehlen wir den Raum aufgrund seiner Barrierefreiheit."
    ],
    "hint": "Keep the drawback and explain what justifies the recommendation. Compare the verbal and nominal versions.",
    "chapter": 12
  }
};
