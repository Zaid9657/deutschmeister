// Optional glosses often supply a role, a target verb or the intention of a sentence.
// Keep those constraints visible in both languages. Scope to the original German task
// so a rewritten prompt does not accidentally inherit a stale instruction.
export const grammarCues = {
  'basic-sentence-structure': {
    "Heute ___ wir ins Kino.": {"verbCue": "gehen"},
    "Am Samstag ___ ich Tennis.": {"verbCue": "spielen"},
    "Hier ___ Deutsch.": {"cue": "Express what people speak here. Use an impersonal subject."},
    "Deutsch ___ ich jeden Tag.": {"verbCue": "lernen"},
  },
  'modal-verbs-intro': {
    "___ du mir helfen?": {"cue": "Ask about ability."},
    "Wir ___ heute ins Kino gehen.": {"cue": "Express a firm intention."},
    "Ich möchte einen Kaffee ___.": {"cue": "You are placing an order."},
    "___ ich hier rauchen?": {"cue": "Ask for permission."},
  },
  'prepositions-accusative': {
    "Ich gehe nicht ohne ___ Freund.": {"cue": "Use a possessive for the speaker."},
  },
  'dative-case': {
    "Kannst du ___ helfen?": {"cue": "The speaker needs help."},
    "Er hilft seinen ___.": {"cue": "Use the plural of Freund."},
  },
  'prepositions-dative': {
    "Ich wohne bei ___ Eltern.": {"cue": "Use a possessive for the speaker."},
    "Ich komme gerade ___ Arzt.": {"cue": "You are coming from the doctor. Contract the preposition and article."},
    "Sie geht ___ Schule.": {"cue": "Give the destination. Contract the preposition and article."},
  },
  'two-way-prepositions': {
    "Ich bin ___ Kino.": {"cue": "You are inside. Contract the preposition and article."},
    "Ich gehe ___ Kino.": {"cue": "You are going inside. Contract the preposition and article."},
  },
  'temporal-prepositions': {
    "SMS an eine Freundin: Ich bin erst ___ neun Uhr zu Hause.": {"cue": "Give an approximate time."},
  },
  'subordinating-conjunctions': {
    "Ich hoffe, dass du mir helfen ___.": {"verbCue": "können"},
    "Weil ich morgen arbeiten ___, gehe ich früh ins Bett.": {"verbCue": "müssen"},
    "Ich weiß, dass er gestern ___.": {"cue": "Use the perfect tense.", "verbCue": "ankommen"},
    "___ ich Zeit habe, komme ich mit.": {"cue": "Make your participation conditional."},
  },
  'future-tense': {
    "Ich werde morgen nach Berlin ___.": {"cue": "You will travel by road or rail."},
  },
  'subordinate-word-order': {
    "Ich weiß, dass er Deutsch ___.": {"verbCue": "lernen"},
    "Er ist müde, weil er früh ___.": {"verbCue": "aufstehen"},
    "Sie sagt, dass sie nicht kommen ___.": {"verbCue": "können"},
    "Wenn es ___, bleiben wir zu Hause.": {"verbCue": "regnen"},
    "Ich weiß nicht, ob er heute ___.": {"verbCue": "kommen"},
    "Wenn ich ins Bett ___, putze ich mir die Zähne.": {"verbCue": "gehen"},
    "Er sagt, dass er morgen früh aufstehen ___.": {"verbCue": "müssen"},
  },
  'coordinating-conjunctions': {
    "Ich mag Pizza ___ Pasta.": {"cue": "Include both foods."},
    "Das Buch ist lang, ___ interessant.": {"cue": "Emphasize the contrast."},
  },
  'um-zu-ohne-zu': {
    "Er ging, ___ zu bezahlen.": {"cue": "He left the bill unpaid."},
    "Ich bin hier, um dir zu ___.": {"cue": "You came to help."},
    "Er hat geantwortet, ohne ___.": {"verbCue": "nachdenken"},
    "Statt ___, lese ich lieber.": {"verbCue": "fernsehen"},
    "Ich rufe früh an, um einen Termin zu ___.": {"cue": "Your aim is to get an appointment."},
  },
  'temporal-clauses': {
    "___ ich den Mietvertrag unterschreibe, lese ich die Bedingungen genau.": {"cue": "Read the terms first."},
    "___ ich auf meinen Termin warte, fülle ich das Formular aus.": {"cue": "Both events happen at the same time."},
  },
  'genitive-case': {
    "Die Farbe des ___ ist schön.": {"cue": "Describe the colour of the house."},
  },
  'genitive-prepositions': {
    "___ können wir ins Kino gehen.": {"cue": "Say it is fine with you in one word."},
  },
  'infinitive-with-zu': {
    "Vergiss nicht, mich ___!": {"verbCue": "anrufen"},
    "Es ist schwer, früh ___.": {"verbCue": "aufstehen"},
    "Ich habe keine Lust, heute ___.": {"verbCue": "arbeiten"},
    "Es ist mir wichtig, pünktlich zur Arbeit ___.": {"verbCue": "kommen"},
    "Vergiss nicht, den Termin ___!": {"verbCue": "absagen"},
  },
  'adverbial-connectors': {
    "Ich habe Kopfschmerzen. ___ nehme ich eine Tablette.": {"cue": "Give a consequence. Start with Desh…"},
    "Der Kollege ist krank. ___ übernehme ich sein Projekt.": {"cue": "Give a consequence. Start with Desw…"},
    "Der Nachbar feiert jede Nacht laut. ___ beschwere ich mich beim Vermieter.": {"cue": "Give a consequence. Start with Dar…"},
    "Die Prüfung ist schwer. Ich melde mich ___ an.": {"cue": "Show that the difficulty does not deter you."},
    "Das Hotel ist teuer. Es liegt ___ weit vom Strand entfernt.": {"cue": "Add another drawback."},
    "Bring deinen Ausweis mit. ___ kannst du das Formular nicht abgeben.": {"cue": "Say what will happen otherwise."},
    "Wir schmücken zuerst den Raum. ___ backen wir den Kuchen.": {"cue": "Introduce the next step with a four-letter connector."},
    "Ich fülle das Formular beim Arzt aus. ___ warte ich im Wartezimmer.": {"cue": "Introduce the next step with a six-letter connector."},
    "Er lernt jeden Abend. ___ trinkt er viel Kaffee.": {"cue": "Both events happen at the same time."},
    "Meine Schwester liest gern Bücher. ___ sieht mein Bruder lieber fern.": {"cue": "Emphasize the contrast."},
  },
  'konjunktiv-ii-wurde': {
    "Er würde das nie ___.": {"cue": "Use a three-letter verb meaning to do."},
    "___ Sie mir bitte helfen?": {"verbCue": "können"},
    "Du ___ mehr schlafen.": {"verbCue": "sollen"},
    "Ich ___ eigentlich mehr arbeiten.": {"verbCue": "müssen"},
  },
  'passive-voice-present': {
    "Das Auto wird ___.": {"verbCue": "waschen"},
    "Das Buch wird von ___ gelesen.": {"cue": "The speaker is doing the reading."},
  },
  'passive-voice-past': {
    "Der Brief wurde von ___ geschickt.": {"cue": "Use a pronoun referring to one man."},
  },
  'indirect-questions': {
    "Ich weiß nicht, wo er ___.": {"verbCue": "sein"},
    "Weißt du, wann er ___?": {"verbCue": "kommen"},
    "Ich frage mich, ___ er kommt.": {"cue": "Use an indirect yes-or-no question."},
    "Er fragt, ___ du Zeit hast.": {"cue": "Use an indirect yes-or-no question."},
    "Ich weiß nicht, was ich machen ___.": {"verbCue": "sollen"},
    "Sie fragt, wo sie parken ___.": {"verbCue": "können"},
  },
  'n-declension': {
    "Ich sehe den ___.": {"cue": "Refer to a male university student."},
    "Ich helfe dem ___.": {"cue": "Refer to a male colleague."},
    "Das ist das Auto des ___.": {"cue": "Refer to a male customer."},
    "Ich kenne einen ___.": {"cue": "Refer to a Frenchman."},
    "Ich spreche mit dem ___.": {"cue": "Refer to a gentleman."},
    "Der ___ spielt im Garten.": {"cue": "Refer to a boy."},
    "Ich gebe dem ___ ein Paket.": {"cue": "Refer to a male neighbour."},
  },
  'konjunktiv-i-reported-speech': {
    "Er meinte, er ___ morgen kommen.": {"verbCue": "können"},
    "Er behauptete, er ___ nichts.": {"verbCue": "wissen"},
    "Die Zeitung berichtete, es ___ Probleme.": {"verbCue": "geben"},
  },
  'participial-adjectives': {
    "Das ___ Kind liegt im Bett.": {"verbCue": "schlafen"},
    "Das ___ Fenster muss repariert werden.": {"verbCue": "brechen"},
    "Der ___ Zug fährt auf Gleis 3.": {"verbCue": "ankommen"},
    "Die ___ Briefe liegen auf dem Tisch.": {"verbCue": "schreiben"},
    "Ein ___ Kind stand an der Ecke.": {"verbCue": "weinen"},
    "Ich esse nur ___ Gemüse.": {"verbCue": "kochen"},
    "Die ___ Passagiere sind ungeduldig.": {"verbCue": "warten"},
  },
  'passive-alternatives': {
    "Der Text ist gut ___.": {"verbCue": "lesen"},
    "Ist das Wasser ___?": {"verbCue": "trinken"},
    "Das Ziel ist ___.": {"verbCue": "erreichen"},
  },
  'double-infinitive': {
    "Ich habe nicht kommen ___.": {"cue": "Express inability."},
    "Er hat früh aufstehen ___.": {"cue": "Express necessity."},
    "Sie hat mich besuchen ___.": {"cue": "Express a firm intention."},
    "Die Kinder haben draußen spielen ___.": {"cue": "The children had permission."},
    "Ich ___ kommen können.": {"cue": "Express an unreal past possibility."},
    "Du hättest das wissen ___.": {"cue": "Express necessity."},
    "Ich habe das machen ___.": {"cue": "Someone expected you to do it."},
  },
  'nominalization': {
    "Das ___ an der Stadt ist die Natur.": {"cue": "Use a noun based on schön."},
    "Ich habe das ___ vergessen.": {"cue": "Use a noun based on the superlative of wichtig."},
    "Der ___ muss im Bett bleiben.": {"cue": "Use a noun based on krank."},
  },
  'konjunktiv-ii-past': {
    "Ich hätte das nicht tun ___.": {"cue": "Express regret about what you did."},
    "Er hätte kommen ___.": {"cue": "Express an unreal past possibility."},
  },
  'modal-particles': {
    "Kannst du mir ___ helfen?": {"cue": "Make a quick, informal request."},
    "Das ist ___ toll!": {"cue": "Express delighted surprise."},
    "Das ist ___ so. Da kann man nichts machen.": {"cue": "Show resignation."},
    "Mach dir keine Sorgen. Das wird ___ klappen.": {"cue": "Reassure the listener."},
    "Was machst du ___ hier?": {"cue": "Show curiosity."},
    "___ wollte ich zu Hause bleiben, aber...": {"cue": "Introduce your original intention."},
    "Er ist nicht da. Er ist ___ krank.": {"cue": "Express a probability."},
    "Mach das ___ nicht!": {"cue": "Give a strong warning."},
    "Du weißt ___, dass ich Recht habe.": {"cue": "Remind the listener of something they already know."},
    "Schau ___ ___ her!": {"cue": "Make a warm invitation using two particles."},
  },
  'review-integration': {
    "Der von uns ___ Mitarbeiter beginnt morgen.": {"verbCue": "einstellen"},
    "Er sagte, er ___ krank.": {"cue": "Report the statement formally."},
  },
  'future-perfect': {
    "Sie wird es ___ haben.": {"cue": "Say she probably forgot it."},
  },
  'complex-sentence-building': {
    "Der Mann, der gestern ___, ist mein Bruder.": {"cue": "Use the simple past.", "verbCue": "kommen"},
    "___ er klug ist, hat er Erfolg.": {"cue": "Give the reason for his success."},
    "Wenn du kommst, können wir, ___ das Wetter gut ist, wandern.": {"cue": "Introduce a condition beginning with s."},
  },
  'advanced-conjunctions': {
    "Er hilft gern, ___ er Zeit hat.": {"cue": "Add a supporting reason."},
    "___ das Wetter gut ist, gehen wir.": {"cue": "Introduce a condition beginning with s."},
    "Ich komme, ___ ich krank bin.": {"cue": "Make illness the only exception."},
    "Er lernt, ___ er viel liest.": {"cue": "Explain how he learns."},
    "___ es regnet, gehen wir spazieren.": {"cue": "Introduce a concession beginning with Obg…"},
    "Er ging, ___ er sich verabschiedete.": {"cue": "He left without saying goodbye."},
    "Ich habe kein Geld, ___ Zeit.": {"cue": "Emphasize that time is even less available."},
  },
};
