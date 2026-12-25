-- 2026-12-25 — grammar lessons: wrong or too absolute rules, and spelling slips.
--
-- Found by the website review of 2026-12-24 and by reading every "always",
-- "never" and "no exceptions" line of the snapshot. What was wrong, and the
-- German that shows it:
--   * "Ich mag DIE Musik" was taught as the normal way to say "I like music".
--     A general statement has no article: "Ich mag Musik". Articles where English
--     has none are real in "im Sommer", "am Montag", "die Schweiz".
--   * "-ung = always feminine. No exceptions!": der Sprung, der Schwung, der Dung.
--     True for the ending -ung, not for words where -ung belongs to the stem.
--   * "-chen and -lein always das, no exceptions": der Kuchen, der Drachen.
--   * "Female people are always feminine": das Mädchen, on the same page.
--   * "W is always the sound V", "Z is always the sound TS", read backwards:
--     die Vase, der November; rechts, nichts.
--   * "no exceptions" to verb-second in main clauses: Kommst du? Komm!
--   * "es war is always singular, never waren": "Es waren viele Leute da."
--   * auf, über "ALWAYS accusative" with a fixed verb: bestehen auf + dative.
--   * modal particles "never at the end": "Komm doch!", "Warte mal!", taught on
--     the same page.
-- The rest are slips: "bestimmtes", "kommas", "verb", "position", "realitätsstatus",
-- "Ich Stelle das Glas", emphasis capitals the page turned into "dem lehrer", "in die usa", "a gps".
--
-- Text only: no price, access rule, answer or option changes. Every UPDATE runs
-- only while the old text is still there, so a second run changes nothing.
-- grammar-content-cache.json carries the same text, and the Arabic catalogues know
-- both the old and the new English sentences.

begin;

-- A1.1 definite-articles
update grammar_rules
set content = jsonb_set(jsonb_set(content,
      '{content_en}', to_jsonb('Use der/die/das when talking about something specific that both speaker and listener know: ''Das Buch ist gut'' (the book we both know about). Use ein/eine when introducing something new: ''Ich habe ein Buch'' (A book, any book). General statements need no article, just like English: ''Ich mag Musik'' (I like music). But German uses the definite article in some places where English has none: ''im Sommer'' (in summer), ''am Montag'' (on Monday), ''die Schweiz'' (Switzerland).'::text)),
      '{content_de}', to_jsonb('Verwende der/die/das für etwas Bestimmtes, das beide kennen.'::text)),
    memory_trick_en = 'No article: "Ich mag Musik" (I like music). With an article: "im Sommer" (in summer), because im = in dem.',
    memory_trick_de = 'Ohne Artikel: "Ich mag Musik." Mit Artikel: "im Sommer" (im = in dem).',
    key_insight_en = 'General statements need no article: Ich mag Musik. Seasons, days and some countries do take one: im Sommer, am Montag, die Schweiz.',
    key_insight_de = 'Allgemeine Aussagen stehen ohne Artikel: Ich mag Musik. Jahreszeiten, Tage und einige Länder stehen mit Artikel: im Sommer, am Montag, die Schweiz.'
where id = 'fb99776b-fad3-43d8-aacb-3e96a29bdf40'
  and content #>> '{content_en}' = 'Use der/die/das when talking about something specific that both speaker and listener know: ''Das Buch ist gut'' (the book we both know about). Use ein/eine when introducing something new: ''Ich habe ein Buch'' (A book, any book). German also uses definite articles in places English doesn''t: ''Ich mag die Musik'' (I like music — German uses ''die'' even for general concepts).'
  and content #>> '{content_de}' = 'Verwende der/die/das für etwas bestimmtes, das beide kennen.'
  and memory_trick_en = 'English: "I like music." German: "Ich mag DIE Musik." German adds "the" to general statements.'
  and memory_trick_de = 'Englisch: "I like music." Deutsch: "Ich mag DIE Musik."'
  and key_insight_en = 'German uses definite articles MORE than English — especially for general categories and abstract concepts.'
  and key_insight_de = 'Deutsch verwendet bestimmte Artikel MEHR als Englisch.';

-- A1.1 definite-articles
update grammar_rules
set content = jsonb_set(content,
      '{mistakes,2,memory_trick_en}', to_jsonb('When -chen or -lein makes a word smaller, the word takes das: das Mädchen, das Brötchen.'::text))
where id = 'bd2fad17-8e15-4c7c-94cf-eb7c9c61e9d6'
  and content #>> '{mistakes,2,memory_trick_en}' = '-chen and -lein always trigger ''das'' — no exceptions!';

-- A1.1 definite-articles
update grammar_examples
set explanation_en = 'The ending -ung makes a noun feminine: die Zeitung, die Wohnung. In a few short words -ung is not an ending but part of the word itself: der Sprung (jump).',
    explanation_de = 'Die Endung -ung macht ein Nomen feminin. In kurzen Wörtern wie der Sprung ist -ung keine Endung.'
where id = 'e57edb36-d196-461d-bcbd-abb9cef7bab6'
  and explanation_en = '-ung ending = always feminine. No exceptions!'
  and explanation_de = 'Endung -ung = immer feminin.';

-- A1.1 nouns-gender
update grammar_exercises
set explanation_en = 'Nouns with the ending -ung are feminine. In der Sprung (jump), -ung is not an ending but part of the word itself.',
    explanation_de = 'Nomen mit der Endung -ung sind feminin. In „der Sprung“ ist -ung keine Endung, sondern ein Teil des Wortes.'
where id = '89f19829-11d0-4a96-9cd4-f4b26d40b6ff'
  and explanation_en = '-ung is 100% feminine with no exceptions.'
  and explanation_de = '-ung ist 100% feminin ohne Ausnahmen.';

-- A1.1 definite-articles
update grammar_exercises
set why_correct_en = 'Words for women are normally feminine: die Frau, die Mutter, die Schwester. An exception is das Mädchen.',
    why_correct_de = 'Wörter für Frauen sind normalerweise feminin. Eine Ausnahme ist das Mädchen.'
where id = '7b20214e-1cb3-44e6-a885-5fd75c0c3f34'
  and why_correct_en = 'Female people are always feminine: die Frau, die Mutter, die Schwester.'
  and why_correct_de = 'Weibliche Personen sind immer feminin.';

-- A1.1 nouns-gender
update grammar_exercises
set why_correct_en = 'Meaning-based gender: words for women normally take die. An exception is das Mädchen.',
    why_correct_de = 'Bedeutungsbasiertes Genus: Wörter für Frauen haben normalerweise den Artikel die. Eine Ausnahme ist das Mädchen.'
where id = '319b95b6-ca95-5b56-b585-09aaaba51d9c'
  and why_correct_en = 'Meaning-based gender: female people always take die.'
  and why_correct_de = 'Bedeutungsbasiertes Genus: weibliche Personen nehmen immer die.';

-- A1.1 alphabet-pronunciation
update grammar_exercises
set why_correct_en = 'In German, the letter W sounds like English V.',
    why_correct_de = 'Der Buchstabe W klingt im Deutschen wie das englische V.'
where id = '8cdb1026-03d3-56ae-a3b7-a18c487f7e33'
  and why_correct_en = 'The sound V always corresponds to the letter W in German.'
  and why_correct_de = 'Der Laut V entspricht im Deutschen immer dem Buchstaben W.';

-- A1.1 alphabet-pronunciation
update grammar_exercises
set why_correct_en = 'In German, the letter Z sounds like TS.',
    why_correct_de = 'Der Buchstabe Z klingt im Deutschen wie TS.'
where id = '6a53567a-8df7-5d07-95d1-fe0629a40cb2'
  and why_correct_en = 'The sound TS always corresponds to the letter Z in German.'
  and why_correct_de = 'Der Laut TS entspricht im Deutschen immer dem Buchstaben Z.';

-- A1.2 basic-sentence-structure
update grammar_rules
set content = jsonb_set(content,
      '{mistakes,4,explanation_en}', to_jsonb('In a statement, the verb is always in position 2. Yes/no questions and commands start with the verb: Kommst du? Komm!'::text))
where id = '6503ad88-97bb-4cd0-b5a4-98ce946c325f'
  and content #>> '{mistakes,4,explanation_en}' = 'There are no exceptions to this rule in main clauses.';

-- A2.1 prepositions-dative
update grammar_rules
set memory_trick_en = 'nach Berlin, nach Deutschland BUT zu meinem Freund, zum Arzt, in die Schweiz, in die Türkei.',
    memory_trick_de = 'nach Berlin, nach Deutschland ABER zu meinem Freund, zum Arzt, in die Schweiz, in die Türkei.'
where id = '91c5bad4-03ea-41b3-97a4-9411a21b9a0b'
  and memory_trick_en = 'nach Berlin, nach Deutschland BUT zu meinem Freund, zum Arzt, in die Schweiz, in die USA.'
  and memory_trick_de = 'nach Berlin, nach Deutschland ABER zu meinem Freund, zum Arzt, in die Schweiz, in die USA.';

-- A2.1 two-way-prepositions
update grammar_rules
set content = jsonb_set(jsonb_set(content,
      '{analogy_en}', to_jsonb('Imagine a navigation app: ''navigating to'' (Wohin? = accusative) vs ''current location'' (Wo? = dative). When you''re moving to a destination, use accusative. When you''ve arrived and are stationary, use dative.'::text)),
      '{paragraphs_en,2}', to_jsonb('The same verb can trigger different cases with the same preposition: ''Ich stelle das Glas auf den Tisch'' (I place the glass onto the table — movement/acc) vs. ''Das Glas steht auf dem Tisch'' (The glass stands on the table — location/dat).'::text))
where id = 'f8299b00-bbdf-4f99-939a-deae3e40f62f'
  and content #>> '{analogy_en}' = 'Imagine a gps: ''navigating to'' (Wohin? = accusative) vs ''current location'' (Wo? = dative). When you''re moving to a destination, use accusative. When you''ve arrived and are stationary, use dative.'
  and content #>> '{paragraphs_en,2}' = 'The same verb can trigger different cases with the same preposition: ''Ich Stelle das Glas auf den Tisch'' (I place the glass onto the table — movement/acc) vs. ''Das Glas steht auf dem Tisch'' (The glass stands on the table — location/dat).';

-- A2.2 simple-past-sein-haben
update grammar_rules
set memory_trick_en = 'es gab never changes for plural: Es gab viele Probleme. With an adjective, es war stays the same too: Es war kalt.',
    memory_trick_de = 'es gab bleibt auch im Plural gleich: Es gab viele Probleme. Mit Adjektiv bleibt auch es war gleich: Es war kalt.',
    key_insight_en = 'es gab always stays singular, just like es gibt in the present.',
    key_insight_de = 'es gab steht immer im Singular, genau wie es gibt im Präsens.'
where id = '6865ec4c-24b4-5fe8-b04f-fff794fb85d0'
  and memory_trick_en = 'es gab and es war never change for plural: always gab, always war.'
  and memory_trick_de = 'es gab und es war ändern sich nie im Plural.'
  and key_insight_en = 'es gab and es war always stay singular, unlike es gibt in the present.'
  and key_insight_de = 'es gab und es war stehen immer im Singular.';

-- A2.2 simple-past-sein-haben
update grammar_rules
set content = jsonb_set(jsonb_set(content,
      '{mistakes,1,explanation_en}', to_jsonb('With an adjective about the weather, the verb is singular: Es war kalt.'::text)),
      '{mistakes,1,explanation_de}', to_jsonb('Beim Wetter mit Adjektiv steht das Verb im Singular: Es war kalt.'::text)),
    memory_trick_en = 'es gab: always singular. es war with an adjective: always singular.',
    memory_trick_de = 'es gab: immer Singular. es war mit Adjektiv: immer Singular.'
where id = 'e056934e-2d6b-5e6e-bbee-dc81084fb502'
  and content #>> '{mistakes,1,explanation_en}' = 'es war is always singular; never waren.'
  and content #>> '{mistakes,1,explanation_de}' = 'es war ist immer Singular, nie waren.'
  and memory_trick_en = 'es war and es gab: always singular, always fixed.'
  and memory_trick_de = 'es war und es gab: immer Singular, immer fest.';

-- A2.2 simple-past-sein-haben
update grammar_exercises
set explanation_en = 'The sentence is about the weather and has an adjective (kalt), so the verb is singular: war, not waren.',
    explanation_de = 'Der Satz beschreibt das Wetter mit einem Adjektiv (kalt). Das Verb steht deshalb im Singular: war, nicht waren.'
where id = 'd2072227-0a14-548a-9cc9-a41aae0da3ee'
  and explanation_en = 'es war is always singular; waren is wrong here.'
  and explanation_de = 'es war ist immer Singular, waren ist hier falsch.';

-- B1.1 relative-clauses-nom-acc
update grammar_rules
set content = jsonb_set(content,
      '{mistakes,3,explanation_de}', to_jsonb('Relativsätze brauchen Kommas! Eins vor dem Relativpronomen, eins nach dem Satz.'::text))
where id = '5431bffa-cba7-47fc-a5e8-36bb19e743b0'
  and content #>> '{mistakes,3,explanation_de}' = 'Relativsätze brauchen kommas! Eins vor dem Relativpronomen, eins nach dem Satz.';

-- B1.2 passive-voice-present
update grammar_rules
set key_insight_en = 'von + dative = by whom. Das Buch wird von dem Lehrer gelesen = by the teacher.',
    key_insight_de = 'von + Dativ = von wem. Das Buch wird von dem Lehrer gelesen.'
where id = 'ba4165cc-a869-41db-8aa1-0a9a84a25ffa'
  and key_insight_en = 'von + dative = by whom. Das Buch wird VON DEM LEHRER gelesen = by the teacher.'
  and key_insight_de = 'von + Dativ = von wem. Das Buch wird VON DEM LEHRER gelesen.';

-- B1.2 verbs-with-prepositions
update grammar_rules
set content = jsonb_set(jsonb_set(content,
      '{sections,1,content_en}', to_jsonb('The preposition in these combinations takes a Fixed case:

ALWAYS accusative: für, um, gegen
USUALLY accusative: auf, über (but: bestehen auf + dative)
• Ich warte auf den Bus. (masc. acc.)
• Sie interessiert sich für das Buch. (neut. acc.)

ALWAYS dative: mit, von, bei, nach, aus, zu
• Er spricht mit dem Lehrer. (masc. dat.)
• Das hängt von der Situation ab. (fem. dat.)

Note: Even two-way prepositions (auf, an, über) take a Fixed case with these verbs!'::text)),
      '{sections,1,content_de}', to_jsonb('Die Präposition bestimmt den Fall: für/um/gegen = Akkusativ. auf/über = meist Akkusativ (aber: bestehen auf + Dativ). mit/von/bei/nach = Dativ.'::text))
where id = 'b37e4ea4-87a6-41b5-b1a6-93300ef01888'
  and content #>> '{sections,1,content_en}' = 'The preposition in these combinations takes a Fixed case:

ALWAYS accusative: auf, für, über, um, gegen
• Ich warte auf den Bus. (masc. acc.)
• Sie interessiert sich für das Buch. (neut. acc.)

ALWAYS dative: mit, von, bei, nach, aus, zu
• Er spricht mit dem Lehrer. (masc. dat.)
• Das hängt von der Situation ab. (fem. dat.)

Note: Even two-way prepositions (auf, an, über) take a Fixed case with these verbs!'
  and content #>> '{sections,1,content_de}' = 'Die Präposition bestimmt den Fall: auf/für/über/um = Akkusativ. mit/von/bei/nach = Dativ.';

-- B2.2 review-integration
update grammar_rules
set content = jsonb_set(content,
      '{description_de}', to_jsonb('Zeitformen zeigen, wann etwas passiert. Modi zeigen, ob etwas wirklich ist.'::text))
where id = '7792eafe-49d5-487a-8cc0-bf55d699983a'
  and content #>> '{description_de}' = 'Zeiten sagen Wann. Modi sagen realitätsstatus.';

-- B2.2 modal-particles
update grammar_rules
set content = jsonb_set(content,
      '{sections,1,content_en}', to_jsonb('Modal particles usually come:

• after the conjugated verb
• after pronouns
• before other elements

Das ist ja interessant!
Kannst du mir mal helfen?
Komm doch her!
Das habe ich dir doch gesagt!

They never open a sentence. In very short commands they can come last: Komm doch! Warte mal!'::text))
where id = 'd585a298-a0f1-466a-b866-fd43bb6ac81f'
  and content #>> '{sections,1,content_en}' = 'Modal particles usually come:

• after the conjugated verb
• after pronouns
• before other elements

Das ist ja interessant!
Kannst du mir mal helfen?
Komm doch her!
Das habe ich dir doch gesagt!

They''re never at the very beginning or end of a sentence.';

-- A2.2 subordinate-word-order
update grammar_rules
set content = jsonb_set(content,
      '{sections,0,content_de}', to_jsonb('Konjunktion + Subjekt + [Objekte/Zeit/Ort] + Verb (konjugiert)'::text))
where id = '39c4667a-d53b-47ec-b510-7df7868eb2ec'
  and content #>> '{sections,0,content_de}' = 'Konjunktion + Subjekt + [Objekte/Zeit/Ort] + verb (konjugiert)';

-- A2.1 two-way-prepositions
update grammar_rules
set content = jsonb_set(content,
      '{content_de}', to_jsonb('Diese Verben signalisieren eine Position und lösen Dativ aus.'::text))
where id = 'b2d7c335-f335-4d0f-8c5a-c0d1f62faf48'
  and content #>> '{content_de}' = 'Diese Verben signalisieren position und lösen Dativ aus.';

commit;

-- To undo: the old texts are the values in the WHERE conditions above. Swap them
-- with the values after "set" and run the file again.
