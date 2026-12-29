// Text pairs from migrations/2026-12-25-grammar-wrong-rules.sql. Apply only
// to the original text at the exact field. Newer edits, even in the same row,
// survive. Both the public build and the cache export read these corrections.
export const reviewedGrammar = {
  'fb99776b-fad3-43d8-aacb-3e96a29bdf40': [
    ["content.content_en", "Use der/die/das when talking about something specific that both speaker and listener know: 'Das Buch ist gut' (the book we both know about). Use ein/eine when introducing something new: 'Ich habe ein Buch' (A book, any book). German also uses definite articles in places English doesn't: 'Ich mag die Musik' (I like music — German uses 'die' even for general concepts).", "Use der/die/das when talking about something specific that both speaker and listener know: 'Das Buch ist gut' (the book we both know about). Use ein/eine when introducing something new: 'Ich habe ein Buch' (A book, any book). General statements need no article, just like English: 'Ich mag Musik' (I like music). But German uses the definite article in some places where English has none: 'im Sommer' (in summer), 'am Montag' (on Monday), 'die Schweiz' (Switzerland)."],
    ["content.content_de", "Verwende der/die/das für etwas bestimmtes, das beide kennen.", "Verwende der/die/das für etwas Bestimmtes, das beide kennen."],
    ["memory_trick_en", "English: \"I like music.\" German: \"Ich mag DIE Musik.\" German adds \"the\" to general statements.", "No article: \"Ich mag Musik\" (I like music). With an article: \"im Sommer\" (in summer), because im = in dem."],
    ["memory_trick_de", "Englisch: \"I like music.\" Deutsch: \"Ich mag DIE Musik.\"", "Ohne Artikel: \"Ich mag Musik.\" Mit Artikel: \"im Sommer\" (im = in dem)."],
    ["key_insight_en", "German uses definite articles MORE than English — especially for general categories and abstract concepts.", "General statements need no article: Ich mag Musik. Seasons, days and some countries do take one: im Sommer, am Montag, die Schweiz."],
    ["key_insight_de", "Deutsch verwendet bestimmte Artikel MEHR als Englisch.", "Allgemeine Aussagen stehen ohne Artikel: Ich mag Musik. Jahreszeiten, Tage und einige Länder stehen mit Artikel: im Sommer, am Montag, die Schweiz."],
  ],
  'bd2fad17-8e15-4c7c-94cf-eb7c9c61e9d6': [
    ["content.mistakes.2.memory_trick_en", "-chen and -lein always trigger 'das' — no exceptions!", "When -chen or -lein makes a word smaller, the word takes das: das Mädchen, das Brötchen."],
  ],
  'e57edb36-d196-461d-bcbd-abb9cef7bab6': [
    ["explanation_en", "-ung ending = always feminine. No exceptions!", "The ending -ung makes a noun feminine: die Zeitung, die Wohnung. In a few short words -ung is not an ending but part of the word itself: der Sprung (jump)."],
    ["explanation_de", "Endung -ung = immer feminin.", "Die Endung -ung macht ein Nomen feminin. In kurzen Wörtern wie der Sprung ist -ung keine Endung."],
  ],
  '89f19829-11d0-4a96-9cd4-f4b26d40b6ff': [
    ["explanation_en", "-ung is 100% feminine with no exceptions.", "Nouns with the ending -ung are feminine. In der Sprung (jump), -ung is not an ending but part of the word itself."],
    ["explanation_de", "-ung ist 100% feminin ohne Ausnahmen.", "Nomen mit der Endung -ung sind feminin. In „der Sprung“ ist -ung keine Endung, sondern ein Teil des Wortes."],
  ],
  '7b20214e-1cb3-44e6-a885-5fd75c0c3f34': [
    ["why_correct_en", "Female people are always feminine: die Frau, die Mutter, die Schwester.", "Words for women are normally feminine: die Frau, die Mutter, die Schwester. An exception is das Mädchen."],
    ["why_correct_de", "Weibliche Personen sind immer feminin.", "Wörter für Frauen sind normalerweise feminin. Eine Ausnahme ist das Mädchen."],
  ],
  '319b95b6-ca95-5b56-b585-09aaaba51d9c': [
    ["why_correct_en", "Meaning-based gender: female people always take die.", "Meaning-based gender: words for women normally take die. An exception is das Mädchen."],
    ["why_correct_de", "Bedeutungsbasiertes Genus: weibliche Personen nehmen immer die.", "Bedeutungsbasiertes Genus: Wörter für Frauen haben normalerweise den Artikel die. Eine Ausnahme ist das Mädchen."],
  ],
  '8cdb1026-03d3-56ae-a3b7-a18c487f7e33': [
    ["why_correct_en", "The sound V always corresponds to the letter W in German.", "In German, the letter W sounds like English V."],
    ["why_correct_de", "Der Laut V entspricht im Deutschen immer dem Buchstaben W.", "Der Buchstabe W klingt im Deutschen wie das englische V."],
  ],
  '6a53567a-8df7-5d07-95d1-fe0629a40cb2': [
    ["why_correct_en", "The sound TS always corresponds to the letter Z in German.", "In German, the letter Z sounds like TS."],
    ["why_correct_de", "Der Laut TS entspricht im Deutschen immer dem Buchstaben Z.", "Der Buchstabe Z klingt im Deutschen wie TS."],
  ],
  '6503ad88-97bb-4cd0-b5a4-98ce946c325f': [
    ["content.mistakes.4.explanation_en", "There are no exceptions to this rule in main clauses.", "In a statement, the verb is always in position 2. Yes/no questions and commands start with the verb: Kommst du? Komm!"],
  ],
  '91c5bad4-03ea-41b3-97a4-9411a21b9a0b': [
    ["memory_trick_en", "nach Berlin, nach Deutschland BUT zu meinem Freund, zum Arzt, in die Schweiz, in die USA.", "nach Berlin, nach Deutschland BUT zu meinem Freund, zum Arzt, in die Schweiz, in die Türkei."],
    ["memory_trick_de", "nach Berlin, nach Deutschland ABER zu meinem Freund, zum Arzt, in die Schweiz, in die USA.", "nach Berlin, nach Deutschland ABER zu meinem Freund, zum Arzt, in die Schweiz, in die Türkei."],
  ],
  'f8299b00-bbdf-4f99-939a-deae3e40f62f': [
    ["content.analogy_en", "Imagine a gps: 'navigating to' (Wohin? = accusative) vs 'current location' (Wo? = dative). When you're moving to a destination, use accusative. When you've arrived and are stationary, use dative.", "Imagine a navigation app: 'navigating to' (Wohin? = accusative) vs 'current location' (Wo? = dative). When you're moving to a destination, use accusative. When you've arrived and are stationary, use dative."],
    ["content.paragraphs_en.2", "The same verb can trigger different cases with the same preposition: 'Ich Stelle das Glas auf den Tisch' (I place the glass onto the table — movement/acc) vs. 'Das Glas steht auf dem Tisch' (The glass stands on the table — location/dat).", "The same verb can trigger different cases with the same preposition: 'Ich stelle das Glas auf den Tisch' (I place the glass onto the table — movement/acc) vs. 'Das Glas steht auf dem Tisch' (The glass stands on the table — location/dat)."],
  ],
  '6865ec4c-24b4-5fe8-b04f-fff794fb85d0': [
    ["memory_trick_en", "es gab and es war never change for plural: always gab, always war.", "es gab never changes for plural: Es gab viele Probleme. With an adjective, es war stays the same too: Es war kalt."],
    ["memory_trick_de", "es gab und es war ändern sich nie im Plural.", "es gab bleibt auch im Plural gleich: Es gab viele Probleme. Mit Adjektiv bleibt auch es war gleich: Es war kalt."],
    ["key_insight_en", "es gab and es war always stay singular, unlike es gibt in the present.", "es gab always stays singular, just like es gibt in the present."],
    ["key_insight_de", "es gab und es war stehen immer im Singular.", "es gab steht immer im Singular, genau wie es gibt im Präsens."],
  ],
  'e056934e-2d6b-5e6e-bbee-dc81084fb502': [
    ["content.mistakes.1.explanation_en", "es war is always singular; never waren.", "With an adjective about the weather, the verb is singular: Es war kalt."],
    ["content.mistakes.1.explanation_de", "es war ist immer Singular, nie waren.", "Beim Wetter mit Adjektiv steht das Verb im Singular: Es war kalt."],
    ["memory_trick_en", "es war and es gab: always singular, always fixed.", "es gab: always singular. es war with an adjective: always singular."],
    ["memory_trick_de", "es war und es gab: immer Singular, immer fest.", "es gab: immer Singular. es war mit Adjektiv: immer Singular."],
  ],
  'd2072227-0a14-548a-9cc9-a41aae0da3ee': [
    ["explanation_en", "es war is always singular; waren is wrong here.", "The sentence is about the weather and has an adjective (kalt), so the verb is singular: war, not waren."],
    ["explanation_de", "es war ist immer Singular, waren ist hier falsch.", "Der Satz beschreibt das Wetter mit einem Adjektiv (kalt). Das Verb steht deshalb im Singular: war, nicht waren."],
  ],
  '5431bffa-cba7-47fc-a5e8-36bb19e743b0': [
    ["content.mistakes.3.explanation_de", "Relativsätze brauchen kommas! Eins vor dem Relativpronomen, eins nach dem Satz.", "Relativsätze brauchen Kommas! Eins vor dem Relativpronomen, eins nach dem Satz."],
  ],
  'ba4165cc-a869-41db-8aa1-0a9a84a25ffa': [
    ["key_insight_en", "von + dative = by whom. Das Buch wird VON DEM LEHRER gelesen = by the teacher.", "von + dative = by whom. Das Buch wird von dem Lehrer gelesen = by the teacher."],
    ["key_insight_de", "von + Dativ = von wem. Das Buch wird VON DEM LEHRER gelesen.", "von + Dativ = von wem. Das Buch wird von dem Lehrer gelesen."],
  ],
  'b37e4ea4-87a6-41b5-b1a6-93300ef01888': [
    ["content.sections.1.content_en", "The preposition in these combinations takes a Fixed case:\n\nALWAYS accusative: auf, für, über, um, gegen\n• Ich warte auf den Bus. (masc. acc.)\n• Sie interessiert sich für das Buch. (neut. acc.)\n\nALWAYS dative: mit, von, bei, nach, aus, zu\n• Er spricht mit dem Lehrer. (masc. dat.)\n• Das hängt von der Situation ab. (fem. dat.)\n\nNote: Even two-way prepositions (auf, an, über) take a Fixed case with these verbs!", "The preposition in these combinations takes a Fixed case:\n\nALWAYS accusative: für, um, gegen\nUSUALLY accusative: auf, über (but: bestehen auf + dative)\n• Ich warte auf den Bus. (masc. acc.)\n• Sie interessiert sich für das Buch. (neut. acc.)\n\nALWAYS dative: mit, von, bei, nach, aus, zu\n• Er spricht mit dem Lehrer. (masc. dat.)\n• Das hängt von der Situation ab. (fem. dat.)\n\nNote: Even two-way prepositions (auf, an, über) take a Fixed case with these verbs!"],
    ["content.sections.1.content_de", "Die Präposition bestimmt den Fall: auf/für/über/um = Akkusativ. mit/von/bei/nach = Dativ.", "Die Präposition bestimmt den Fall: für/um/gegen = Akkusativ. auf/über = meist Akkusativ (aber: bestehen auf + Dativ). mit/von/bei/nach = Dativ."],
  ],
  '7792eafe-49d5-487a-8cc0-bf55d699983a': [
    ["content.description_de", "Zeiten sagen Wann. Modi sagen realitätsstatus.", "Zeitformen zeigen, wann etwas passiert. Modi zeigen, ob etwas wirklich ist."],
  ],
  'd585a298-a0f1-466a-b866-fd43bb6ac81f': [
    ["content.sections.1.content_en", "Modal particles usually come:\n\n• after the conjugated verb\n• after pronouns\n• before other elements\n\nDas ist ja interessant!\nKannst du mir mal helfen?\nKomm doch her!\nDas habe ich dir doch gesagt!\n\nThey're never at the very beginning or end of a sentence.", "Modal particles usually come:\n\n• after the conjugated verb\n• after pronouns\n• before other elements\n\nDas ist ja interessant!\nKannst du mir mal helfen?\nKomm doch her!\nDas habe ich dir doch gesagt!\n\nThey never open a sentence. In very short commands they can come last: Komm doch! Warte mal!"],
  ],
  '39c4667a-d53b-47ec-b510-7df7868eb2ec': [
    ["content.sections.0.content_de", "Konjunktion + Subjekt + [Objekte/Zeit/Ort] + verb (konjugiert)", "Konjunktion + Subjekt + [Objekte/Zeit/Ort] + Verb (konjugiert)"],
  ],
  'b2d7c335-f335-4d0f-8c5a-c0d1f62faf48': [
    ["content.content_de", "Diese Verben signalisieren position und lösen Dativ aus.", "Diese Verben signalisieren eine Position und lösen Dativ aus."],
  ],
};

// Rows are fresh results of a read. No writes are sent to the database.
export function applyGrammarReview(rows) {
  for (const row of rows) {
    for (const [path, original, replacement] of reviewedGrammar[row.id] ?? []) {
      const keys = path.split('.');
      const field = keys.pop();
      const parent = keys.reduce((value, key) => value?.[key], row);
      if (parent?.[field] === original) parent[field] = replacement;
    }
  }
  return rows;
}
