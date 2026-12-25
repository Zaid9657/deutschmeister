// A1.2 — 12 situationale Lektionen (docs/course-factory/a12-rebuild/CONTRACT.md,
// docs/course-standard-2026-09-12.md §2.2, A1.2-Zeile). Gebaut auf der A1.1-Engine: gleiche
// Feldnamen, gleiche Regeln, gleiche Prüfung durch scripts/validate-curriculum.mjs. Die Einheit
// ist die Situation; die Grammatik ist ein Schritt darin.
//
// PROVENANCE. Kann-Beschreibungen folgen dem Goethe-Zertifikat A1 (Start Deutsch 1)
// Prüfungsziele/Testbeschreibung — A1.2 schließt dieselbe Prüfung ab wie A1.1 (`examKey`
// goethe_a1, `testSlug` 'abschlusstest-a1-2', siehe src/data/courses/index.js); die
// Handlungsfelder folgen dem BAMF-Rahmencurriculum; das Wortfeld stammt aus der Tabelle `words`
// (`wordId` = words.id, level a1.2), gezogen am 2026-09-13. Drei Einträge tragen keine id, weil
// die Tabelle sie nicht führt: „die Anzeige" (L2), „funktionieren" (L4) und „der Müll" (L9) —
// dazu die eine Meta-Zeile „die Zahlen 20–100" (L2), die eine MENGE benennt und darum nie eine
// einzelne Wortzeile sein kann. Wer sie in `words` nachpflegt, trägt die id hier nach.
//
// ORDNUNG DER 12 GRAMMATIKTHEMEN (`primarySlug`, eins pro Lektion) UND WARUM:
//   1 basic-sentence-structure  — die Wegbeschreibung lebt von der Inversion („Dann gehen Sie…"),
//                                 also steht der Satzrahmen am Anfang des Halbniveaus.
//   2 numbers-counting          — eine Wohnungsanzeige IST eine Zahl: Miete, Stockwerk, Quadratmeter,
//                                 Ordnungszahl. Zahlen ab 20 und die Ordinalia gehören hierher.
//   3 accusative-intro          — „In der Stadt" ist das erste Handlungsfeld mit Objekten:
//                                 einen Supermarkt brauchen, das Geld bezahlen.
//   4 negation                  — Hotel und Reklamation sind die Sprachhandlung „etwas ist NICHT
//                                 da / funktioniert NICHT". kein- braucht den Akkusativ aus 3.
//   5 question-words            — Pläne macht man mit W-Fragen: Wann? Wohin? Wie oft?
//   6 stem-changing-verbs       — die Arztpraxis fragt mit genau den Wechselverben: nimmt, hilft,
//                                 schläft, isst, sieht. A1.1 hat den Wechsel nur markiert (L3/L7/L11),
//                                 hier bekommt er seine Regel.
//   7 nominative-case           — „Wer ist das?" ist die Frage nach dem Subjekt; Aussehen und
//                                 Charakter beschreibt man mit sein + Nominativ. WARUM NACH DEM
//                                 AKKUSATIV (L3) UND NICHT DAVOR: der Grammatik-Cache führt für
//                                 A1.2 genau zwölf topic_order-Zeilen, es gibt keinen dreizehnten
//                                 Platz und keine Reihenfolge, die diese Datei erfinden darf. Die
//                                 Karte von L7 führt den Nominativ deshalb NICHT als Neueinführung,
//                                 sondern als KONTRAST zum Objekt aus L3 („den Kuchen" gegen „der
//                                 Kuchen") — die Form, die L3 schon voraussetzt, bekommt hier ihren
//                                 Namen (DaF-Review #1, MAJOR Grammatikdeckel).
//   8 imperative                — der Haushalt ist die Bitte: „Komm!", „Hilf mir bitte!",
//                                 „Machen Sie bitte…". Ohne Wechselverben (6) gäbe es kein „Hilf!".
//   9 modal-verbs-intro         — Regeln sind dürfen/müssen/können. Die Satzklammer (Modalverb
//                                 auf 2, Infinitiv am Ende) setzt den Satzrahmen aus 1 voraus.
//  10 prepositions-accusative   — für/ohne/durch braucht den Akkusativ aus 3; der Kleidungskauf
//                                 ist „für meinen Bruder, ohne den Schal". „gegen" kennt der Kurs nur
//                                 als „gegen Kopfschmerzen" (L6), „um" nur als Uhrzeit: zeitliches gegen
//                                 und räumliches um lehrt A1.2 nicht (NEVER_FORMS, DaF-Review #6/#7, B2).
//  11 dative-prepositions-intro — das Wetter trägt die temporalen und lokalen Dativpräpositionen:
//                                 im Sommer, am Abend, seit einer Woche, nach dem Regen.
//  12 perfekt-intro             — das Fest erzählt Vergangenes. Perfekt steht am Ende: haben auf
//                                 Position 2, das Partizip II mit ge-…-t oder ge-…-en, an Verben, die
//                                 der Kurs schon kennt (gefeiert, gekauft, gekocht, gemacht, geholt,
//                                 gegessen, getrunken, gesprochen) — und seit der M7-Entscheidung vom
//                                 2026-10-16 die Partizipien ohne ge- (bezahlt, verstanden,
//                                 telefoniert) und das Perfekt mit sein (Tim ist früh gegangen).
//
// DIE ENTSCHEIDUNG, DIE DER AUFTRAG OFFEN LIESS: WEGBESCHREIBUNG → WELCHE PRÄPOSITIONEN?
// Weder `prepositions-accusative` noch `dative-prepositions-intro`. Beide setzen einen Kasus
// voraus, den A1.2 erst lehrt (Akkusativ in L3, Dativ in L11) — eine Präpositionsregel in L1
// wäre genau der Vorgriff, den die A1.1-Reviews vier Runden lang angemahnt haben. L1 lehrt
// stattdessen den Satzrahmen und nennt „zum Bahnhof / zur Kirche / an der Ecke" ausdrücklich als
// FESTE WENDUNGEN (so wie A1.1 „Ich habe gearbeitet" als Chunk lehrt); die Regel dahinter kommt
// in L11. Von den Akkusativpräpositionen lehrt L10 für, ohne und durch; räumliches „um" lehrt A1.2 nicht.
//
// WAS DIESE ORDNUNG NICHT TRAGEN KANN, UND WO ES STATTDESSEN STEHT:
//   *Modalverben* werden vor L9 gebraucht („Ich möchte ein Ticket", „Wo kann ich…?"). Sie sind
//   darum in FUNCTION_WORDS geführt und werden bis L9 als feste Wendungen benutzt, nicht erklärt.
//   *war/hatte* (Präteritum von sein/haben) hat keinen eigenen Slug; seit der M7-Entscheidung
//   (2026-10-16) lehrt L7 beide mit Notice, Dialoginput und Übung, und L12 benutzt „war" im Dialog.
//   *Komparation* („billiger als") hat ebenfalls keinen Slug: L10 lehrt sie als Muster in der
//   notice, nicht als Lektionsthema.
//
// STUNDEN. Wie in A1.1 rechnet der Validator: 12 × 15 min + 4 × 12 min + 12 × 10 min Engine
// = 348 min ≈ 5,8 h, dazu 4 h begleitende Arbeit je Lektion = 48 h → `hoursTotal: 54`.
// EHRLICH GELESEN: nur die 5,8 h sind geführte Lektionszeit, die als Inhalt existiert. Von den
// begleitenden Materialien fehlen A1.2 sechs Hörübungen für zwölf Lektionen (sechs Lektionen
// haben keine) und zwei Lektionen haben keinen Lesetext. Eine Käuferseite muss beides getrennt
// ausweisen und darf keine „54 Stunden Kurs" behaupten (src/data/marketing.js: measure before
// you claim).
//
// REGISTER. du zwischen den Lernenden (Ana, Tim, Lena), Sie mit Personal und Fremden
// (Frau Fischer, Herr Berg, Frau Kaya, Frau Berger, Herr Schmidt). Die notices sprechen
// unpersönlich, die Aufgaben siezen — nur der Dialog duzt. Keine Erfolgsversprechen, keine
// Prüfungsgebühren in dieser Datei.
//
// ANREDE IM SPRECHAUFTRAG — eine Entscheidung, keine Voreinstellung. `sprechen.open.anrede`
// reist über `saveCourseContext` → `parseCourseTask` → `buildTeacherSystemPrompt` in
// netlify/functions/_shared/speakingAI.mjs; fehlt das Feld, fällt `normalizeAnrede` still auf
// 'Sie' zurück — A1.2 hatte es zwölfmal vergessen (DaF-Review #1, MAJOR anrede). Gesetzt ist es
// jetzt zwölfmal nach EINER Regel: die Anrede folgt dem Gegenüber, das der `promptDe` nennt.
// Nach der Neuzuordnung der Missionen ist dieses Gegenüber in allen zwölf Lektionen eine
// Prüferin, ein Prüfungspartner, Personal oder eine fremde Person — also zwölfmal `Sie`, jedes
// Mal mit der Begründung an der Zeile. Das ist ausdrücklich NICHT der Rückfallwert: unter
// Bekannten (L8 WG, L10 Freundin) spielt die SCHREIB- und die Dialogseite, nicht der
// Sprechauftrag, und der Sprechauftrag ist in jeder dieser Lektionen ein Prüfungsformat.
// DER OFFENE BRUCH, DEN DIESE DATEI NICHT SCHLIESSEN KANN: alle zwölf `speaking_missions` auf
// Level a1.2 duzen in `scenario_de` („Du meldest dich … an"), während jeder `promptDe` siezt.
// Beides anzugleichen heißt, `scenario_de` in der Datenbank auf Sie zu ziehen — eine SQL-
// Migration außerhalb dieser Datei. Bis dahin gilt hier die Prüfungsanrede.

import { FUNCTION_WORDS as FUNCTION_WORDS_A11, DIALOG_NAMES as DIALOG_NAMES_A11 } from './a11.js';
import { LESEN_A12 } from './a12.lesen.js';

/**
 * A1.2 erbt die geschlossene Funktionswortliste von A1.1 und ergänzt sie um das, was ein
 * A1.2-Dialog strukturell braucht, ohne dass es Lektionslexik wäre:
 *  – die finiten Modalverbformen (bis L9 feste Wendungen, dort erst Regel),
 *  – war/hatte und sei/seien (Präteritum und Imperativ von sein/haben, im Standard ohne Slug),
 *  – „gibt" für die existenzielle Wendung „es gibt",
 *  – Konnektoren und Gradpartikeln (danach, zuerst, als, gleich, viel …),
 *  – die Demonstrativa dieser/diese/dieses.
 * Alles andere, was ein Lernender in einem Dialog hört, ist vorher gelehrt worden —
 * `scripts/validate-curriculum.mjs` prüft das durch Tokenisierung (RULE 5).
 */
export const FUNCTION_WORDS = [
  ...FUNCTION_WORDS_A11,
  // The dative question determiner in the fixed floor question (L2).
  'welchem',
  // Modalverben — finite Formen, bis L9 als Wendung benutzt
  'kann', 'kannst', 'können', 'könnt', 'muss', 'musst', 'müssen', 'müsst',
  'darf', 'darfst', 'dürfen', 'dürft', 'will', 'willst', 'wollen', 'wollt',
  'soll', 'sollst', 'sollen', 'sollt', 'möchte', 'möchtest', 'möchten', 'möchtet',
  // sein und haben: Präteritum (Chunk, siehe L12) und Imperativ
  'war', 'warst', 'waren', 'wart', 'hatte', 'hattest', 'hatten', 'hattet', 'sei', 'seid', 'seien',
  // „es gibt"
  'gibt',
  // Die ausgeschriebenen Zahlwörter des Meta-Eintrags „die Zahlen 20–100" (L2). Sie sind keine
  // Lektionslexik — der Wortfeldeintrag benennt eine MENGE und ist darum von RULE 10 ausgenommen —,
  // aber eine Zahlenlektion, die kein Zahlwort schreiben darf, übt Ziffern statt Zahlen
  // (DaF-Review #1, BLOCKER 2). Aufgenommen ist genau, was die Dialoge benutzen.
  'zwanzig', 'einundzwanzig', 'dreißig', 'vierhundertachtzig',
  // Konnektoren, Gradpartikeln, Demonstrativa
  'danach', 'zuerst', 'dort', 'durch', 'gegenüber', 'als', 'denn', 'gleich', 'etwas', 'nichts', 'alles',
  'viel', 'wenig', 'lieber', 'natürlich', 'dieser', 'diese', 'dieses', 'diesen', 'diesem',
];

/** Eigennamen und Anreden, die eine Dialogzeile benutzen darf (A1.1-Besetzung plus Frau Fischer). */
export const DIALOG_NAMES = [...DIALOG_NAMES_A11, 'Fischer'];

export const CURRICULUM_A12 = {
  level: 'a1.2',
  code: 'A1.2',
  examKey: 'goethe_a1',
  examName: 'Start Deutsch 1',
  testSlug: 'abschlusstest-a1-2',
  provenance: {
    // Our own can-do lines, written FOR this course on the basis of the exam goals — not quotations
    // (DaF review #3, Minor: no unverified claim of quoting the Prüfungsziele).
    canDo: 'Eigene Kann-Beschreibungen nach den Prüfungszielen Goethe-Zertifikat A1 Start Deutsch 1 (Goethe-Institut/telc, 2016), keine wörtlichen Zitate',
    wortliste: 'Goethe-Zertifikat A1 Wortliste (≈650 units), zweite Hälfte',
    themen: 'BAMF Rahmencurriculum Integrationskurs (Handlungsfelder)',
  },
  hoursTotal: 54,
  lektionen: [
    {
      nr: 1,
      id: 'a1.2-l01',
      flow: "guided",
      guided: {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 16,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "ba975b9a-7b1f-4ed7-a19e-c5d4392d6e56",
              "52e3479c-a64e-4b60-a32e-79d907d868d6",
              "b69a07dd-e79c-47d5-aed2-dcd5d4666e32",
              "cc7e1cdc-58d7-459a-846d-4707165d36ce",
              "93189677-985d-44c5-af26-efc7596eede0",
              "2dca7ab3-2cd3-464d-8dd7-072507c83664",
              "1c064585-6ce1-4c96-8cb2-a09e3487e8de",
              "88bc189a-41fe-452b-9961-8eec2a852c95",
              "73e7c80c-9bc2-4b15-b363-46ebb76ff433",
              "1698d6ad-6223-419d-98fd-e0ea0139a997",
              "e175e730-63e8-4225-a513-62f31d2e4fb5",
              "457964de-1284-47aa-a6ef-76204a614eef",
              "bf28dfb3-6f9b-480c-bb82-e031c69bd132",
              "43e2d6f9-c713-4542-8861-d482e6008be6",
              "0354cc31-12ff-47e4-9768-77984c109ba6",
              "4ef48528-9278-4ebb-b2bc-e4d43c4b1418"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "99c4113b",
            "meaning": {
              "promptDe": "Wohin möchte Ana? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Ana want to go? Choose the meaning.",
              "options": [
                "To the station.",
                "To the town hall.",
                "To the library."
              ],
              "optionsDe": [
                "Zum Bahnhof.",
                "Zum Rathaus.",
                "Zur Bibliothek."
              ],
              "answer": "To the town hall."
            },
            "say": {
              "line": 0
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "c138f23d",
            "meaning": {
              "promptDe": "Wo geht Ana links? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Ana turn left? Choose the meaning.",
              "options": [
                "At the corner.",
                "At the bridge.",
                "At the station."
              ],
              "optionsDe": [
                "An der Ecke.",
                "An der Brücke.",
                "Am Bahnhof."
              ],
              "answer": "At the corner."
            },
            "say": {
              "line": 2
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "e27abc38",
            "meaning": {
              "promptDe": "Was ist dort? Wählen Sie die Bedeutung.",
              "promptEn": "What is there? Choose the meaning.",
              "options": [
                "A pharmacy and a bank.",
                "A station and a hotel.",
                "Only a church."
              ],
              "optionsDe": [
                "Eine Apotheke und eine Bank.",
                "Ein Bahnhof und ein Hotel.",
                "Nur eine Kirche."
              ],
              "answer": "A pharmacy and a bank."
            },
            "say": {
              "line": 4
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "17476a28",
            "meaning": {
              "promptDe": "Wo ist die Haltestelle? Wählen Sie die Bedeutung.",
              "promptEn": "Where is the stop? Choose the meaning.",
              "options": [
                "At the square.",
                "At the pharmacy.",
                "At the station."
              ],
              "optionsDe": [
                "Am Platz.",
                "An der Apotheke.",
                "Am Bahnhof."
              ],
              "answer": "At the square."
            },
            "say": {
              "line": 6
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "0d1e75c6",
            "meaning": {
              "promptDe": "Was sagt Frau Fischer über Bremen? Wählen Sie die Bedeutung.",
              "promptEn": "What does Frau Fischer say about Bremen? Choose the meaning.",
              "options": [
                "There is no tram.",
                "There is no metro.",
                "There is no town hall."
              ],
              "optionsDe": [
                "Es gibt keine Straßenbahn.",
                "Es gibt keine U-Bahn.",
                "Es gibt kein Rathaus."
              ],
              "answer": "There is no metro."
            },
            "say": {
              "line": 8
            }
          }
        ],
        "read": {
          "titleDe": "Eine Nachricht von Frau Fischer",
          "titleEn": "A message from Frau Fischer",
          "instructionDe": "Lesen Sie die Nachricht. Frau Fischer beschreibt einen anderen Weg zum Rathaus. Beantworten Sie die zwei Fragen.",
          "instructionEn": "Read the message. Frau Fischer describes another route to the town hall. Answer the two questions.",
          "text": "Guten Tag, Ana! Ich bin heute in der Stadt. Die Haltestelle ist an der Ecke. Gehen Sie zuerst geradeaus bis zur Kirche und dann rechts. Das Rathaus ist rechts, die Bank ist links. Am Platz ist die Brücke. Mit der Straßenbahn kommen Sie ins Zentrum. In Bremen gibt es keine U-Bahn. Bis gleich! Frau Fischer",
          "questions": [
            {
              "promptDe": "Wo ist die Haltestelle? Wählen Sie die Antwort.",
              "promptEn": "Where is the stop? Choose the answer.",
              "options": [
                "At the corner.",
                "At the pharmacy.",
                "At the bridge."
              ],
              "optionsDe": [
                "An der Ecke.",
                "An der Apotheke.",
                "An der Brücke."
              ],
              "answer": "At the corner.",
              "explanationDe": "Frau Fischer schreibt: Die Haltestelle ist an der Ecke.",
              "explanationEn": "Frau Fischer writes: the stop is at the corner."
            },
            {
              "promptDe": "Wohin gehen Sie nach der Kirche? Wählen Sie die Antwort.",
              "promptEn": "Which way do you go after the church? Choose the answer.",
              "options": [
                "To the left.",
                "To the right.",
                "Straight ahead."
              ],
              "optionsDe": [
                "Nach links.",
                "Nach rechts.",
                "Geradeaus."
              ],
              "answer": "To the right.",
              "explanationDe": "In der Nachricht steht: Gehen Sie zuerst geradeaus bis zur Kirche und dann rechts.",
              "explanationEn": "The message says: go straight ahead to the church first and then right."
            }
          ]
        },
        "check": {
          "partner": "Frau Fischer",
          "open": {
            "de": "Gestern waren Sie mit Ana auf dem Fest. Heute suchen Sie selbst den Weg. Fragen und antworten Sie Frau Fischer mit eigenen Worten. Nehmen Sie sich Zeit.",
            "en": "Yesterday you were at the party with Ana. Today you find your own way. Ask and answer Frau Fischer in your own words. Take your time."
          },
          "passed": {
            "de": "Sie haben nach dem Weg gefragt, Richtungen verstanden und selbst einen Weg erklärt. Ana hat das Rathaus gefunden. Jetzt geht es weiter zur Wohnungssuche.",
            "en": "You asked the way, understood directions and explained a route yourself. Ana has found the town hall. Next comes the search for a flat."
          },
          "shown": [
            null,
            {
              "de": "Ich kann links, rechts und geradeaus in kurzen gehörten Wegbeschreibungen erkennen.",
              "en": "I can recognise left, right and straight ahead in short spoken directions."
            },
            {
              "de": "Ich kann mit vorgegebenen Angaben sagen, wo die Haltestelle ist.",
              "en": "I can use given facts to say where the stop is."
            },
            null
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag. Wohin möchten Sie?",
                "en": "Hello. Where would you like to go?"
              },
              "taskDe": "Fragen Sie Frau Fischer höflich nach dem Weg zum Rathaus.",
              "taskEn": "Politely ask Frau Fischer the way to the town hall.",
              "accepted": [
                "Wie komme ich zum Rathaus?",
                "Wo ist das Rathaus?"
              ],
              "slot": "destination",
              "meaning": {
                "domain": "route",
                "act": "askWay",
                "target": "Rathaus"
              },
              "example": "Wie komme ich zum Rathaus?",
              "variants": [
                {},
                {
                  "taskDe": "Fragen Sie Frau Fischer höflich nach dem Weg zur Apotheke.",
                  "taskEn": "Politely ask Frau Fischer the way to the pharmacy.",
                  "meaning": {
                    "domain": "route",
                    "act": "askWay",
                    "target": "Apotheke"
                  },
                  "accepted": [
                    "Wie komme ich zur Apotheke?",
                    "Wo ist die Apotheke?"
                  ],
                  "example": "Wie komme ich zur Apotheke?"
                },
                {
                  "taskDe": "Fragen Sie Frau Fischer höflich nach dem Weg zur Kirche.",
                  "taskEn": "Politely ask Frau Fischer the way to the church.",
                  "meaning": {
                    "domain": "route",
                    "act": "askWay",
                    "target": "Kirche"
                  },
                  "accepted": [
                    "Wie komme ich zur Kirche?",
                    "Wo ist die Kirche?"
                  ],
                  "example": "Wie komme ich zur Kirche?"
                }
              ]
            },
            {
              "canDo": 1,
              "taskDe": "Hören Sie. Wohin gehen Sie zuerst? Antworten Sie auf Deutsch.",
              "taskEn": "Listen. Which way do you go first? Answer in German.",
              "accepted": [
                "Geradeaus.",
                "Ich gehe …"
              ],
              "slot": "direction",
              "meaning": {
                "domain": "route",
                "act": "direction",
                "steps": [
                  "geradeaus"
                ],
                "heardSteps": [
                  "geradeaus",
                  "links"
                ],
                "focus": 0
              },
              "listen": "Gehen Sie zuerst geradeaus. Dann gehen Sie links.",
              "example": "Geradeaus.",
              "variants": [
                {},
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie zuerst? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go first? Answer in German.",
                  "listen": "Gehen Sie zuerst links. Dann gehen Sie geradeaus.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "links"
                    ],
                    "heardSteps": [
                      "links",
                      "geradeaus"
                    ],
                    "focus": 0
                  },
                  "accepted": [
                    "Links.",
                    "Ich gehe …"
                  ],
                  "example": "Links."
                },
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie zuerst? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go first? Answer in German.",
                  "listen": "Gehen Sie zuerst rechts. Dann gehen Sie links.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "rechts"
                    ],
                    "heardSteps": [
                      "rechts",
                      "links"
                    ],
                    "focus": 0
                  },
                  "accepted": [
                    "Rechts.",
                    "Ich gehe …"
                  ],
                  "example": "Rechts."
                }
              ]
            },
            {
              "canDo": 1,
              "taskDe": "Hören Sie. Wohin gehen Sie dann? Antworten Sie auf Deutsch.",
              "taskEn": "Listen. Which way do you go next? Answer in German.",
              "accepted": [
                "Links.",
                "Dann gehe ich …"
              ],
              "slot": "direction",
              "meaning": {
                "domain": "route",
                "act": "direction",
                "steps": [
                  "links"
                ],
                "heardSteps": [
                  "geradeaus",
                  "links"
                ],
                "focus": 1
              },
              "listen": "Gehen Sie geradeaus. Dann gehen Sie links.",
              "example": "Dann links.",
              "variants": [
                {},
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie dann? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go next? Answer in German.",
                  "listen": "Gehen Sie geradeaus. Dann gehen Sie rechts.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "rechts"
                    ],
                    "heardSteps": [
                      "geradeaus",
                      "rechts"
                    ],
                    "focus": 1
                  },
                  "accepted": [
                    "Rechts.",
                    "Ich gehe …"
                  ],
                  "example": "Rechts."
                },
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie dann? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go next? Answer in German.",
                  "listen": "Gehen Sie links. Dann gehen Sie geradeaus.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "geradeaus"
                    ],
                    "heardSteps": [
                      "links",
                      "geradeaus"
                    ],
                    "focus": 1
                  },
                  "accepted": [
                    "Geradeaus.",
                    "Ich gehe …"
                  ],
                  "example": "Geradeaus."
                }
              ]
            },
            {
              "canDo": 1,
              "taskDe": "Hören Sie. Wohin gehen Sie an der Ecke? Antworten Sie auf Deutsch.",
              "taskEn": "Listen. Which way do you go at the corner? Answer in German.",
              "accepted": [
                "Rechts.",
                "Ich gehe …"
              ],
              "slot": "direction",
              "meaning": {
                "domain": "route",
                "act": "direction",
                "steps": [
                  "rechts"
                ],
                "heardSteps": [
                  "rechts"
                ],
                "focus": 0,
                "at": {
                  "prep": "an",
                  "noun": "Ecke"
                }
              },
              "listen": "Gehen Sie an der Ecke rechts.",
              "example": "Rechts.",
              "variants": [
                {},
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie an der Ecke? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go at the corner? Answer in German.",
                  "listen": "Gehen Sie an der Ecke geradeaus.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "geradeaus"
                    ],
                    "heardSteps": [
                      "geradeaus"
                    ],
                    "focus": 0,
                    "at": {
                      "prep": "an",
                      "noun": "Ecke"
                    }
                  },
                  "accepted": [
                    "Geradeaus.",
                    "Ich gehe …"
                  ],
                  "example": "Geradeaus."
                },
                {
                  "taskDe": "Hören Sie. Wohin gehen Sie an der Ecke? Antworten Sie auf Deutsch.",
                  "taskEn": "Listen. Which way do you go at the corner? Answer in German.",
                  "listen": "Gehen Sie an der Ecke links.",
                  "meaning": {
                    "domain": "route",
                    "act": "direction",
                    "steps": [
                      "links"
                    ],
                    "heardSteps": [
                      "links"
                    ],
                    "focus": 0,
                    "at": {
                      "prep": "an",
                      "noun": "Ecke"
                    }
                  },
                  "accepted": [
                    "Links.",
                    "Ich gehe …"
                  ],
                  "example": "Links."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Entschuldigung, wo ist die Haltestelle?",
                "en": "Excuse me, where is the stop?"
              },
              "taskDe": "Haltestelle: am Platz. Sagen Sie Frau Fischer in einem Satz, wo die Haltestelle ist.",
              "taskEn": "The stop is at the square. Tell Frau Fischer where the stop is, in one sentence.",
              "accepted": [
                "Die Haltestelle ist …",
                "… ist die Haltestelle."
              ],
              "slot": "location",
              "meaning": {
                "domain": "route",
                "act": "stop",
                "place": {
                  "prep": "an",
                  "noun": "Platz"
                },
                "oneSentence": true
              },
              "example": "Die Haltestelle ist am Platz.",
              "variants": [
                {},
                {
                  "taskDe": "Haltestelle: an der Ecke. Sagen Sie Frau Fischer in einem Satz, wo die Haltestelle ist.",
                  "taskEn": "The stop is at the corner. Tell Frau Fischer where the stop is, in one sentence.",
                  "meaning": {
                    "domain": "route",
                    "act": "stop",
                    "place": {
                      "prep": "an",
                      "noun": "Ecke"
                    },
                    "oneSentence": true
                  },
                  "example": "Die Haltestelle ist an der Ecke."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Und wo ist die Apotheke?",
                "en": "And where is the pharmacy?"
              },
              "taskDe": "Apotheke: an der Ecke. Sagen Sie in einem Satz, wo die Apotheke ist.",
              "taskEn": "The pharmacy is at the corner. Say where the pharmacy is, in one sentence.",
              "accepted": [
                "Die Apotheke ist …",
                "… ist die Apotheke."
              ],
              "slot": "location",
              "meaning": {
                "domain": "route",
                "act": "place",
                "subject": "Apotheke",
                "place": {
                  "prep": "an",
                  "noun": "Ecke"
                },
                "oneSentence": true
              },
              "example": "Die Apotheke ist an der Ecke.",
              "variants": [
                {},
                {
                  "taskDe": "Apotheke: am Platz. Sagen Sie in einem Satz, wo die Apotheke ist.",
                  "taskEn": "The pharmacy is at the square. Say where the pharmacy is, in one sentence.",
                  "meaning": {
                    "domain": "route",
                    "act": "place",
                    "subject": "Apotheke",
                    "place": {
                      "prep": "an",
                      "noun": "Platz"
                    },
                    "oneSentence": true
                  },
                  "example": "Die Apotheke ist am Platz."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Ich frage Sie: Wie komme ich zum Rathaus?",
                "en": "I ask you: how do I get to the town hall?"
              },
              "taskDe": "Zum Rathaus: zuerst geradeaus, dann links. Erklären Sie Frau Fischer den Weg in einem Satz mit Sie.",
              "taskEn": "To the town hall: straight ahead first, then left. Explain the route to Frau Fischer in one sentence using Sie.",
              "accepted": [
                "Gehen Sie …",
                "Zuerst gehen Sie …"
              ],
              "slot": "route",
              "meaning": {
                "domain": "route",
                "act": "route",
                "target": "Rathaus",
                "steps": [
                  "geradeaus",
                  "links"
                ],
                "oneSentence": true
              },
              "example": "Gehen Sie zuerst geradeaus und dann links.",
              "variants": [
                {},
                {
                  "taskDe": "Zum Rathaus: zuerst geradeaus, dann rechts. Erklären Sie Frau Fischer den Weg in einem Satz mit Sie.",
                  "taskEn": "To the town hall: straight ahead first, then right. Explain the route to Frau Fischer in one sentence using Sie.",
                  "meaning": {
                    "domain": "route",
                    "act": "route",
                    "target": "Rathaus",
                    "steps": [
                      "geradeaus",
                      "rechts"
                    ],
                    "oneSentence": true
                  },
                  "example": "Gehen Sie zuerst geradeaus und dann rechts."
                },
                {
                  "taskDe": "Zum Rathaus: zuerst links, dann geradeaus. Erklären Sie Frau Fischer den Weg in einem Satz mit Sie.",
                  "taskEn": "To the town hall: left first, then straight ahead. Explain the route to Frau Fischer in one sentence using Sie.",
                  "meaning": {
                    "domain": "route",
                    "act": "route",
                    "target": "Rathaus",
                    "steps": [
                      "links",
                      "geradeaus"
                    ],
                    "oneSentence": true
                  },
                  "example": "Gehen Sie zuerst links und dann geradeaus."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Und mit der Straßenbahn?",
                "en": "And by tram?"
              },
              "taskDe": "Zum Rathaus mit der Straßenbahn: Geben Sie Frau Fischer die Anweisung in einem Satz mit Sie. Benutzen Sie nehmen.",
              "taskEn": "To the town hall by tram: give Frau Fischer the instruction in one sentence using Sie. Use nehmen.",
              "accepted": [
                "Nehmen Sie …",
                "Zum Rathaus nehmen Sie …"
              ],
              "slot": "transport",
              "meaning": {
                "domain": "route",
                "act": "transport",
                "target": "Rathaus",
                "vehicle": "Straßenbahn",
                "oneSentence": true
              },
              "example": "Nehmen Sie die Straßenbahn zum Rathaus.",
              "variants": [
                {},
                {
                  "cue": {
                    "de": "Und zur Kirche? Mit der Straßenbahn?",
                    "en": "And to the church? By tram?"
                  },
                  "taskDe": "Zur Kirche mit der Straßenbahn: Geben Sie Frau Fischer die Anweisung in einem Satz mit Sie. Benutzen Sie nehmen.",
                  "taskEn": "To the church by tram: give Frau Fischer the instruction in one sentence using Sie. Use nehmen.",
                  "meaning": {
                    "domain": "route",
                    "act": "transport",
                    "target": "Kirche",
                    "vehicle": "Straßenbahn",
                    "oneSentence": true
                  },
                  "accepted": [
                    "Nehmen Sie …",
                    "Zur Kirche nehmen Sie …"
                  ],
                  "example": "Nehmen Sie die Straßenbahn zur Kirche."
                }
              ]
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: die Szene",
                "en": "Part 1: the scene"
              }
            ],
            [
              {
                "de": "Teil 1: die Szene",
                "en": "Part 1: the scene"
              }
            ],
            [
              {
                "de": "Teil 1: die Nachricht",
                "en": "Part 1: the message"
              }
            ],
            [
              {
                "de": "Teil 2: der Satz",
                "en": "Part 2: the sentence"
              }
            ]
          ]
        }
      },
      nextHook: {
        "de": "Ana hat den Weg gefunden. In Lektion 2 liest sie eine Wohnungsanzeige. Passt die Wohnung zu ihr?",
        "en": "Ana has found her way. In Lektion 2 she reads a flat advertisement. Is the flat right for her?"
      },
      slug: 'wie-komme-ich-zum-rathaus',
      title: 'Wie komme ich zum Rathaus?',
      situation: 'Wegbeschreibung: nach dem Weg fragen und ihn verstehen',
      handlungsfeld: 'Mobilität: sich in der Stadt orientieren',
      canDo: [
        'Ich kann höflich nach dem Weg fragen.',
        'Ich kann eine Wegbeschreibung mit links, rechts und geradeaus verstehen.',
        'Ich kann sagen, wo die Haltestelle ist.',
        'Ich kann in einem Satz erklären, wie man zum Rathaus kommt.',
      ],
      examTeile: ['Hören Teil 1', 'Sprechen Teil 3', 'Schreiben Teil 1'],
      grammarSlugs: ['basic-sentence-structure'],
      primarySlug: 'basic-sentence-structure',
      minutes: 15,
      wortfeld: [
        { de: 'Nehmen Sie', word: 'Nehmen Sie', article: null, plural: null, en: 'take … (formal request)', wordId: null },
        { de: 'der Weg', word: 'Weg', article: 'der', plural: 'Wege', en: 'way, path', wordId: 'ba975b9a-7b1f-4ed7-a19e-c5d4392d6e56' },
        { de: 'geradeaus', word: 'geradeaus', article: null, plural: null, en: 'straight ahead', wordId: '52e3479c-a64e-4b60-a32e-79d907d868d6' },
        { de: 'links', word: 'links', article: null, plural: null, en: 'left, on the left', wordId: 'b69a07dd-e79c-47d5-aed2-dcd5d4666e32' },
        { de: 'rechts', word: 'rechts', article: null, plural: null, en: 'right, on the right', wordId: 'cc7e1cdc-58d7-459a-846d-4707165d36ce' },
        { de: 'die Ecke', word: 'Ecke', article: 'die', plural: 'Ecken', en: 'corner', wordId: '93189677-985d-44c5-af26-efc7596eede0' },
        { de: 'die Kirche', word: 'Kirche', article: 'die', plural: 'Kirchen', en: 'church', wordId: '2dca7ab3-2cd3-464d-8dd7-072507c83664' },
        { de: 'die Apotheke', word: 'Apotheke', article: 'die', plural: 'Apotheken', en: 'pharmacy', wordId: '1c064585-6ce1-4c96-8cb2-a09e3487e8de' },
        { de: 'die Bank', word: 'Bank', article: 'die', plural: 'Banken', en: 'bank', wordId: '88bc189a-41fe-452b-9961-8eec2a852c95' },
        { de: 'die Haltestelle', word: 'Haltestelle', article: 'die', plural: 'Haltestellen', en: 'stop', wordId: '73e7c80c-9bc2-4b15-b363-46ebb76ff433' },
        { de: 'die Brücke', word: 'Brücke', article: 'die', plural: 'Brücken', en: 'bridge', wordId: '1698d6ad-6223-419d-98fd-e0ea0139a997' },
        { de: 'der Platz', word: 'Platz', article: 'der', plural: 'Plätze', en: 'square, place', wordId: 'e175e730-63e8-4225-a513-62f31d2e4fb5' },
        { de: 'das Rathaus', word: 'Rathaus', article: 'das', plural: 'Rathäuser', en: 'town hall', wordId: '457964de-1284-47aa-a6ef-76204a614eef' },
        { de: 'das Zentrum', word: 'Zentrum', article: 'das', plural: 'Zentren', en: 'centre, downtown', wordId: 'bf28dfb3-6f9b-480c-bb82-e031c69bd132' },
        { de: 'die U-Bahn', word: 'U-Bahn', article: 'die', plural: 'U-Bahnen', en: 'underground, metro', wordId: '43e2d6f9-c713-4542-8861-d482e6008be6' },
        { de: 'die Straßenbahn', word: 'Straßenbahn', article: 'die', plural: 'Straßenbahnen', en: 'tram', wordId: '0354cc31-12ff-47e4-9768-77984c109ba6' },
        { de: 'die Stadt', word: 'Stadt', article: 'die', plural: 'Städte', en: 'city, town', wordId: '4ef48528-9278-4ebb-b2bc-e4d43c4b1418' },
      ],
      dialog: {
        title: 'Am Platz vor der Kirche',
        setting: 'Nach dem Fest sucht Ana das Rathaus. Frau Fischer hilft ihr.',
        settingEn: 'After the party, Ana is looking for the town hall. Frau Fischer helps her.',
        lines: [
          { speaker: 'Ana', de: 'Entschuldigung, ich wohne nicht hier. Wie komme ich zum Rathaus?', en: 'Excuse me, I do not live here. How do I get to the town hall?' },
          { speaker: 'Frau Fischer', de: 'Zuerst gehen Sie geradeaus bis zur Kirche.', en: 'First you go straight ahead as far as the church.' },
          { speaker: 'Ana', de: 'Und dann? Ist der Weg weit?', en: 'And then? Is it far?' },
          { speaker: 'Frau Fischer', de: 'Nein. Dann gehen Sie an der Ecke links.', en: 'No. Then you go left at the corner.' },
          { speaker: 'Ana', de: 'Ist die Apotheke auch da?', en: 'Is the pharmacy there too?' },
          { speaker: 'Frau Fischer', de: 'Ja. Da ist die Apotheke und auch die Bank.', en: 'Yes. There is the pharmacy and the bank too.' },
          { speaker: 'Ana', de: 'Wo ist hier in der Stadt die Haltestelle für die Straßenbahn?', en: 'Where is the tram stop here in town?' },
          { speaker: 'Frau Fischer', de: 'Am Platz. Da ist auch die Brücke.', en: 'At the square. The bridge is there too.' },
          { speaker: 'Ana', de: 'Zuerst geradeaus, dann links zum Rathaus. Die Haltestelle ist am Platz?', en: 'Straight ahead first, then left to the town hall. The stop is at the square?' },
          { speaker: 'Frau Fischer', de: 'Ja. Nehmen Sie die Straßenbahn ins Zentrum. Bremen hat keine U-Bahn.', en: 'Yes. Take the tram to the centre. Bremen has no metro.' },
        ],
      },
      pretest: {
        promptDe: 'Fragen Sie nach dem Weg zum Rathaus.',
        promptEn: 'Ask the way to the town hall.',
        model: 'Wie komme ich zum Rathaus?',
        accepted: ['Wie komme ich', 'Wo ist', 'Entschuldigung'],
      },
      notice: {
        title: 'Der Satz: das Verb steht auf Position 2',
        bodyDe: "Im Aussagesatz steht das Verb auf Position 2: Sie **gehen** geradeaus. Beginnt Dann den Satz, folgt das Subjekt: Dann **gehen** Sie links. Auch in der W-Frage: Wie **komme** ich zum Rathaus? Bei Bitten steht das Verb vorn: **Gehen Sie** geradeaus. **Nehmen Sie** die Straßenbahn. Feste Wendungen: **zum** Rathaus, **zur** Kirche, **an der** Ecke. Die Präpositionsregel kommt in Lektion 11.",
        bodyEn: "In a statement the verb is in position 2: Sie **gehen** geradeaus. If Dann starts the sentence, the subject follows the verb: Dann **gehen** Sie links. The same in a question with a question word: Wie **komme** ich zum Rathaus? For requests the verb comes first: **Gehen Sie** geradeaus. **Nehmen Sie** die Straßenbahn. Fixed route phrases: **zum** Rathaus, **zur** Kirche, **an der** Ecke. The preposition rule comes in Lektion 11.",
        bodyAr: "في الجملة الخبرية يأتي الفعل في الموقع الثاني: Sie gehen geradeaus. إذا بدأت الجملة بـ Dann، يأتي الفاعل بعد الفعل: Dann gehen Sie links. وكذلك في السؤال الذي يبدأ بأداة استفهام: Wie komme ich zum Rathaus? وفي الطلب الرسمي يأتي الفعل أولًا: Gehen Sie geradeaus. Nehmen Sie die Straßenbahn. احفظوا عبارات الطريق كوحدات ثابتة: zum Rathaus، zur Kirche، an der Ecke. تأتي قاعدة حروف الجر في الدرس 11.",
        examples: ['Zuerst gehen Sie geradeaus bis zur Kirche.', 'Nein. Dann gehen Sie an der Ecke links.'],
        ruleSlug: 'basic-sentence-structure',
      },
      phonetik: { focus: 'Langes und kurzes e: Weg – Ecke', items: ['der WEG', 'die E-cke', 'ge-ra-de-AUS'] },
      hoeren: { kind: 'dictation', lines: [1, 5] },
      sprechen: {
        readAloud: [0, 3],
        open: {
          teil: 'Sprechen Teil 3',
          promptDe: 'Bitten Sie eine fremde Person höflich um den Weg zur Apotheke.',
          promptEn: 'Politely ask a stranger the way to the pharmacy.',
          hintWords: ['der Weg', 'geradeaus', 'die Apotheke'],
          // Sie — mission 5 lässt eine fremde Passantin fragen; die Wegfrage ist eine Fremdansprache.
          anrede: 'Sie',
          missionOrder: 5,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a12-l01',
        taskDe: 'Ana Chakiri wohnt in Bremen am Platz 4. Sie fährt mit der Straßenbahn zum Kurs. Ihre Haltestelle heißt Rathaus. Füllen Sie die Anmeldung für die Stadtbibliothek aus.',
        taskEn: 'Ana Chakiri lives in Bremen, am Platz 4. She takes the tram to her course; her stop is called Rathaus. Fill in the registration form for the city library.',
        fields: ['Familienname', 'Vorname', 'Stadt', 'Haltestelle', 'Unterschrift'],
        minWords: 5,
        maxWords: 40,
        sample: 'Familienname: Chakiri / Vorname: Ana / Stadt: Bremen / Haltestelle: Rathaus / Unterschrift: A. Chakiri',
      },
      links: { listeningExercise: 2, readingOrder: null },
      practiceRule: { topics: ['basic-sentence-structure'], typedMin: 3 },
    },
    {
      nr: 2,
      id: 'a1.2-l02',
      flow: "guided",
      guided: {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 17,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "die Anzeige",
              "8e26fe11-dd8b-459c-8a66-72adb820b1d4",
              "996c3f03-04ad-4d68-8987-edf5b13fb254",
              "3d647194-b864-43ec-9964-243fd7d3b31d",
              "2f38f72f-b9c2-4508-97e6-150ae81ad7e2",
              "55609a80-dda1-4f19-81b1-fa5fc7e07229",
              "8de2953e-6d0e-42ba-b873-2f1df61e705f",
              "a6a76ec8-dcba-4777-934a-ad5bd4abf4d2",
              "d8a4170e-a7c9-47c3-9819-54ddc644ae91",
              "9e3614a0-7ea8-4b4c-9c5b-0c8b826c9c6b",
              "8b05b898-ee1e-49a3-a0c7-5eb0d6db36ea",
              "582d88d5-aadf-446a-b39d-89f16591d0e3",
              "467e1cf5-1284-447e-9073-c582edf604ce",
              "abf29b90-6d9b-4a82-92a0-ee32101f5d31",
              "92b88dbd-471d-46f8-91c5-b328d6e2b592",
              "464e78df-75ee-4ecf-89a8-f661a9c9f8f1",
              "die Zahlen 20–100"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "1a7fd7e5",
            "meaning": {
              "promptDe": "Ist die Wohnung noch frei? Wählen Sie die Bedeutung.",
              "promptEn": "Is the flat still available? Choose the meaning.",
              "options": [
                "Yes.",
                "No.",
                "Only the garden."
              ],
              "optionsDe": [
                "Ja.",
                "Nein.",
                "Nur der Garten."
              ],
              "answer": "Yes."
            },
            "say": {
              "line": 0
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "1c1486c0",
            "meaning": {
              "promptDe": "Was kostet die Wohnung im Monat? Wählen Sie die Bedeutung.",
              "promptEn": "What does the flat cost per month? Choose the meaning.",
              "options": [
                "480 euros.",
                "20 euros.",
                "21 euros."
              ],
              "optionsDe": [
                "480 Euro.",
                "20 Euro.",
                "21 Euro."
              ],
              "answer": "480 euros."
            },
            "say": {
              "line": 2
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "909b3429",
            "meaning": {
              "promptDe": "Welche zwei Zimmer hat die Wohnung? Wählen Sie die Bedeutung.",
              "promptEn": "Which two rooms does the flat have? Choose the meaning.",
              "options": [
                "A living room and a bedroom.",
                "Two bedrooms.",
                "A kitchen and a cellar."
              ],
              "optionsDe": [
                "Wohnzimmer und Schlafzimmer.",
                "Zwei Schlafzimmer.",
                "Küche und Keller."
              ],
              "answer": "A living room and a bedroom."
            },
            "say": {
              "line": 4
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "0d8cd745",
            "meaning": {
              "promptDe": "In welchem Stock ist die Wohnung? Wählen Sie die Bedeutung.",
              "promptEn": "What floor is the flat on? Choose the meaning.",
              "options": [
                "On the third floor.",
                "On the first floor.",
                "On the ground floor."
              ],
              "optionsDe": [
                "Im dritten Stock.",
                "Im ersten Stock.",
                "Im Erdgeschoss."
              ],
              "answer": "On the third floor."
            },
            "say": {
              "line": 6
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "8b83873d",
            "meaning": {
              "promptDe": "Wo wohnt Ana jetzt? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Ana live now? Choose the meaning.",
              "options": [
                "On the ground floor.",
                "On the first floor.",
                "On the third floor."
              ],
              "optionsDe": [
                "Im Erdgeschoss.",
                "Im ersten Stock.",
                "Im dritten Stock."
              ],
              "answer": "On the ground floor."
            },
            "say": {
              "line": 8
            }
          }
        ],
        "read": {
          "titleDe": "Eine andere Wohnung in Bremen",
          "titleEn": "Another flat in Bremen",
          "instructionDe": "Lesen Sie die neue Anzeige. Beantworten Sie die zwei Fragen.",
          "instructionEn": "Read the new advertisement. Answer the two questions.",
          "text": "Wohnung in Bremen: 2 Zimmer, 54 Quadratmeter. Wohnzimmer, Schlafzimmer, Küche und Badezimmer. Im ersten Stock, mit Balkon. Miete: 650 Euro im Monat. Mit Keller und Garten. Die Wohnung ist ab Montag frei. Vermieter: Herr Berg.",
          "questions": [
            {
              "promptDe": "Wie groß ist die Wohnung? Wählen Sie die Antwort.",
              "promptEn": "How big is the flat? Choose the answer.",
              "options": [
                "54 square metres.",
                "65 square metres.",
                "21 square metres."
              ],
              "optionsDe": [
                "54 Quadratmeter.",
                "65 Quadratmeter.",
                "21 Quadratmeter."
              ],
              "answer": "54 square metres.",
              "explanationDe": "In der Anzeige steht: 54 Quadratmeter. Das ist die Größe der Wohnung.",
              "explanationEn": "The advertisement says 54 square metres. That is the size of the flat."
            },
            {
              "promptDe": "Welche Angaben passen zur Anzeige? Wählen Sie die Antwort.",
              "promptEn": "Which facts match the advertisement? Choose the answer.",
              "options": [
                "650 euros; first floor.",
                "480 euros; third floor.",
                "650 euros; ground floor."
              ],
              "optionsDe": [
                "650 Euro; erster Stock.",
                "480 Euro; dritter Stock.",
                "650 Euro; Erdgeschoss."
              ],
              "answer": "650 euros; first floor.",
              "explanationDe": "Die Miete ist 650 Euro im Monat. Die Wohnung ist im ersten Stock.",
              "explanationEn": "The rent is 650 euros a month. The flat is on the first floor."
            }
          ]
        },
        "check": {
          "partner": "Herr Berg",
          "open": {
            "de": "Sie rufen Herrn Berg an. Lesen Sie die Angaben bei jeder Aufgabe. Fragen und antworten Sie mit eigenen Worten. Sie können sprechen oder tippen.",
            "en": "You call Mr Berg. Read the facts for each task. Ask and answer in your own words. You can speak or type."
          },
          "passed": {
            "de": "Sie haben Angaben aus einer Anzeige verstanden, nach der Miete gefragt, Räume genannt und Ihren Stock und den Stock einer Nachbarin angegeben.",
            "en": "You understood facts in an advertisement, asked about rent, named rooms and gave your floor and a neighbour’s floor."
          },
          "shown": [
            {
              "de": "Ich kann Miete, Zimmerzahl und Größe in einer kurzen Anzeige verstehen.",
              "en": "I can understand rent, room count and size in a short advertisement."
            },
            null,
            {
              "de": "Ich kann mit vorgegebenen Angaben nennen, welche Räume ich brauche.",
              "en": "I can use given facts to name the rooms I need."
            },
            {
              "de": "Ich kann mit vorgegebenen Angaben meinen Stock und den Stock einer Nachbarin nennen.",
              "en": "I can use given facts to state my floor and confirm a neighbour’s floor."
            }
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag. Ich habe zwei Wohnungen. Was kostet die Wohnung in Ihrer Anzeige?",
                "en": "Hello. I have two flats. What does the flat in your advertisement cost?"
              },
              "taskDe": "Anzeige A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
              "taskEn": "Advertisement A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Answer Mr Berg in German.",
              "meaning": {
                "domain": "housing",
                "act": "number",
                "subject": "Wohnung",
                "measure": "rent",
                "value": 650
              },
              "accepted": [
                "650 Euro."
              ],
              "slot": "number",
              "example": "650 Euro.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag. Ich habe zwei Wohnungen. Was kostet die Wohnung in Ihrer Anzeige?",
                    "en": "Hello. I have two flats. What does the flat in your advertisement cost?"
                  },
                  "taskDe": "Anzeige B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
                  "taskEn": "Advertisement B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Answer Mr Berg in German.",
                  "meaning": {
                    "domain": "housing",
                    "act": "number",
                    "subject": "Wohnung",
                    "measure": "rent",
                    "value": 720
                  },
                  "accepted": [
                    "720 Euro."
                  ],
                  "slot": "number",
                  "example": "720 Euro."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Und wie viele Zimmer hat sie?",
                "en": "And how many rooms does it have?"
              },
              "taskDe": "Anzeige A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
              "taskEn": "Advertisement A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Answer Mr Berg in German.",
              "meaning": {
                "domain": "housing",
                "act": "number",
                "subject": "Wohnung",
                "measure": "rooms",
                "value": 2
              },
              "accepted": [
                "Zwei Zimmer."
              ],
              "slot": "number",
              "example": "Zwei Zimmer.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Und wie viele Zimmer hat sie?",
                    "en": "And how many rooms does it have?"
                  },
                  "taskDe": "Anzeige B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
                  "taskEn": "Advertisement B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Answer Mr Berg in German.",
                  "meaning": {
                    "domain": "housing",
                    "act": "number",
                    "subject": "Wohnung",
                    "measure": "rooms",
                    "value": 3
                  },
                  "accepted": [
                    "Drei Zimmer."
                  ],
                  "slot": "number",
                  "example": "Drei Zimmer."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Wie groß ist die Wohnung?",
                "en": "How big is the flat?"
              },
              "taskDe": "Anzeige A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
              "taskEn": "Advertisement A: 2 Zimmer · 54 Quadratmeter · 650 Euro im Monat. Answer Mr Berg in German.",
              "meaning": {
                "domain": "housing",
                "act": "number",
                "subject": "Wohnung",
                "measure": "size",
                "value": 54
              },
              "accepted": [
                "54 Quadratmeter."
              ],
              "slot": "number",
              "example": "54 Quadratmeter.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Wie groß ist die Wohnung?",
                    "en": "How big is the flat?"
                  },
                  "taskDe": "Anzeige B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Antworten Sie Herrn Berg auf Deutsch.",
                  "taskEn": "Advertisement B: 3 Zimmer · 68 Quadratmeter · 720 Euro im Monat. Answer Mr Berg in German.",
                  "meaning": {
                    "domain": "housing",
                    "act": "number",
                    "subject": "Wohnung",
                    "measure": "size",
                    "value": 68
                  },
                  "accepted": [
                    "68 Quadratmeter."
                  ],
                  "slot": "number",
                  "example": "68 Quadratmeter."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Ich habe noch eine Wohnung.",
                "en": "I have another flat."
              },
              "taskDe": "Fragen Sie Herrn Berg nach der Miete für die andere Wohnung.",
              "taskEn": "Ask Mr Berg about the rent for the other flat.",
              "meaning": {
                "domain": "housing",
                "act": "askRent",
                "subject": "Wohnung"
              },
              "accepted": [
                "Was kostet die Wohnung?",
                "Wie hoch ist die Miete?"
              ],
              "slot": "askRent",
              "example": "Was kostet die Wohnung?",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Ich habe auch ein Haus.",
                    "en": "I also have a house."
                  },
                  "taskDe": "Sie suchen ein Haus. Fragen Sie Herrn Berg nach der Miete für das Haus.",
                  "taskEn": "You are looking for a house. Ask Mr Berg about the rent for the house.",
                  "meaning": {
                    "domain": "housing",
                    "act": "askRent",
                    "subject": "Haus"
                  },
                  "accepted": [
                    "Was kostet das Haus?",
                    "Wie hoch ist die Miete?"
                  ],
                  "slot": "askRent",
                  "example": "Was kostet das Haus?"
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Die Miete ist 480 Euro im Monat. Was brauchen Sie?",
                "en": "The rent is 480 euros per month. What do you need?"
              },
              "taskDe": "Sie brauchen: Küche, Badezimmer, Wohnzimmer, Schlafzimmer. Nennen Sie die Räume.",
              "taskEn": "You need: kitchen, bathroom, living room, bedroom. Name the rooms.",
              "meaning": {
                "domain": "housing",
                "act": "rooms",
                "subject": "Wohnung",
                "rooms": [
                  "Küche",
                  "Badezimmer",
                  "Wohnzimmer",
                  "Schlafzimmer"
                ]
              },
              "accepted": [
                "Küche, Badezimmer, Wohnzimmer und Schlafzimmer."
              ],
              "slot": "rooms",
              "example": "Küche, Badezimmer, Wohnzimmer und Schlafzimmer.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Die Miete ist 900 Euro im Monat. Was brauchen Sie?",
                    "en": "The rent is 900 euros per month. What do you need?"
                  },
                  "taskDe": "Sie brauchen: Küche, Badezimmer, Schlafzimmer. Nennen Sie die Räume.",
                  "taskEn": "You need: kitchen, bathroom, bedroom. Name the rooms.",
                  "meaning": {
                    "domain": "housing",
                    "act": "rooms",
                    "subject": "Wohnung",
                    "rooms": [
                      "Küche",
                      "Badezimmer",
                      "Schlafzimmer"
                    ]
                  },
                  "accepted": [
                    "Küche, Badezimmer und Schlafzimmer."
                  ],
                  "slot": "rooms",
                  "example": "Küche, Badezimmer und Schlafzimmer."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Die Wohnung ist im dritten Stock. In welchem Stock wohnen Sie?",
                "en": "The flat is on the third floor. What floor do you live on?"
              },
              "taskDe": "Ihre Angabe: Erdgeschoss. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: ground floor. Answer in one sentence.",
              "meaning": {
                "domain": "housing",
                "act": "floor",
                "subject": "ich",
                "floor": 0,
                "oneSentence": true
              },
              "accepted": [
                "Ich wohne im Erdgeschoss."
              ],
              "slot": "floor",
              "example": "Ich wohne im Erdgeschoss.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Das Haus hat eine Treppe. In welchem Stock wohnen Sie?",
                    "en": "The house has stairs. What floor do you live on?"
                  },
                  "taskDe": "Ihre Angabe: 1. Stock. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: first floor. Answer in one sentence.",
                  "meaning": {
                    "domain": "housing",
                    "act": "floor",
                    "subject": "ich",
                    "floor": 1,
                    "oneSentence": true
                  },
                  "accepted": [
                    "Ich wohne im ersten Stock."
                  ],
                  "slot": "floor",
                  "example": "Ich wohne im ersten Stock."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Sie können am Montag zu meiner Nachbarin kommen. Sie wohnt im ersten Stock.",
                "en": "You can visit my neighbour on Monday. She lives on the first floor."
              },
              "taskDe": "Nachbarin: 1. Stock. Sagen Sie, wo sie wohnt.",
              "taskEn": "Neighbour: first floor. Say where she lives.",
              "meaning": {
                "domain": "housing",
                "act": "floor",
                "subject": "sie",
                "resident": "Nachbarin",
                "floor": 1
              },
              "accepted": [
                "Im ersten Stock."
              ],
              "slot": "floor",
              "example": "Im ersten Stock.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Sie können am Montag zu meiner Nachbarin kommen. Sie wohnt im Erdgeschoss.",
                    "en": "You can visit my neighbour on Monday. She lives on the ground floor."
                  },
                  "taskDe": "Nachbarin: Erdgeschoss. Sagen Sie, wo sie wohnt.",
                  "taskEn": "Neighbour: ground floor. Say where she lives.",
                  "meaning": {
                    "domain": "housing",
                    "act": "floor",
                    "subject": "sie",
                    "resident": "Nachbarin",
                    "floor": 0
                  },
                  "accepted": [
                    "Im Erdgeschoss."
                  ],
                  "slot": "floor",
                  "example": "Im Erdgeschoss."
                }
              ]
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: die Anzeige",
                "en": "Part 1: the advertisement"
              }
            ],
            [
              {
                "de": "Teil 1: der Anruf",
                "en": "Part 1: the phone call"
              }
            ],
            [
              {
                "de": "Teil 1: die Räume",
                "en": "Part 1: the rooms"
              }
            ],
            [
              {
                "de": "Teil 2: die Ordnungszahlen",
                "en": "Part 2: ordinal numbers"
              }
            ]
          ]
        }
      },
      nextHook: {
        "de": "In Lektion 3 geht Ana mit Lena in die Stadt: Wo bekommt sie Brot und eine Quittung?",
        "en": "In Lektion 3 Ana goes into town with Lena: where can she get bread and a receipt?"
      },
      slug: 'die-wohnungsanzeige',
      title: 'Die Wohnungsanzeige',
      situation: 'Wohnen und Wohnungsanzeigen lesen',
      handlungsfeld: 'Wohnen: eine Wohnung suchen und Angaben verstehen',
      canDo: [
        'Ich kann eine Wohnungsanzeige mit Zahlen verstehen.',
        'Ich kann nach der Miete fragen.',
        'Ich kann die Zimmer einer Wohnung nennen.',
        'Ich kann sagen, in welchem Stockwerk ich wohne.',
      ],
      examTeile: ['Hören Teil 2', 'Lesen Teil 2', 'Sprechen Teil 2'],
      grammarSlugs: ['numbers-counting', 'basic-sentence-structure'],
      primarySlug: 'numbers-counting',
      minutes: 15,
      wortfeld: [
        { de: 'der Stock', word: 'Stock', article: 'der', plural: 'Stockwerke', en: 'floor, storey', wordId: null },
        { de: 'das Erdgeschoss', word: 'Erdgeschoss', article: 'das', plural: 'Erdgeschosse', en: 'ground floor', wordId: null },
        { de: 'der Quadratmeter', word: 'Quadratmeter', article: 'der', plural: 'Quadratmeter', en: 'square metre', wordId: null },
        { de: 'die Anzeige', word: 'Anzeige', article: 'die', plural: 'Anzeigen', en: 'advertisement, listing', wordId: null },
        { de: 'das Haus', word: 'Haus', article: 'das', plural: 'Häuser', en: 'house', wordId: '8e26fe11-dd8b-459c-8a66-72adb820b1d4' },
        { de: 'die Küche', word: 'Küche', article: 'die', plural: 'Küchen', en: 'kitchen', wordId: '996c3f03-04ad-4d68-8987-edf5b13fb254' },
        { de: 'das Badezimmer', word: 'Badezimmer', article: 'das', plural: 'Badezimmer', en: 'bathroom', wordId: '3d647194-b864-43ec-9964-243fd7d3b31d' },
        { de: 'das Schlafzimmer', word: 'Schlafzimmer', article: 'das', plural: 'Schlafzimmer', en: 'bedroom', wordId: '2f38f72f-b9c2-4508-97e6-150ae81ad7e2' },
        { de: 'das Wohnzimmer', word: 'Wohnzimmer', article: 'das', plural: 'Wohnzimmer', en: 'living room', wordId: '55609a80-dda1-4f19-81b1-fa5fc7e07229' },
        { de: 'der Balkon', word: 'Balkon', article: 'der', plural: 'Balkone', en: 'balcony', wordId: '8de2953e-6d0e-42ba-b873-2f1df61e705f' },
        { de: 'der Keller', word: 'Keller', article: 'der', plural: 'Keller', en: 'basement', wordId: 'a6a76ec8-dcba-4777-934a-ad5bd4abf4d2' },
        { de: 'der Garten', word: 'Garten', article: 'der', plural: 'Gärten', en: 'garden', wordId: 'd8a4170e-a7c9-47c3-9819-54ddc644ae91' },
        { de: 'das Stockwerk', word: 'Stockwerk', article: 'das', plural: 'Stockwerke', en: 'floor, storey', wordId: '9e3614a0-7ea8-4b4c-9c5b-0c8b826c9c6b' },
        { de: 'die Treppe', word: 'Treppe', exampleDe: 'Die Treppe ist rechts.', article: 'die', plural: 'Treppen', en: 'stairs', wordId: '8b05b898-ee1e-49a3-a0c7-5eb0d6db36ea' },
        { de: 'die Miete', word: 'Miete', article: 'die', plural: '—', en: 'rent', wordId: '582d88d5-aadf-446a-b39d-89f16591d0e3' },
        { de: 'der Vermieter', word: 'Vermieter', article: 'der', plural: 'Vermieter', en: 'landlord', wordId: '467e1cf5-1284-447e-9073-c582edf604ce' },
        { de: 'die Nachbarin', word: 'Nachbarin', article: 'die', plural: 'Nachbarinnen', en: 'neighbour (f)', wordId: 'abf29b90-6d9b-4a82-92a0-ee32101f5d31' },
        { de: 'erste', word: 'erste', article: null, plural: null, en: 'first', wordId: '92b88dbd-471d-46f8-91c5-b328d6e2b592' },
        { de: 'dritte', word: 'dritte', article: null, plural: null, en: 'third', wordId: '464e78df-75ee-4ecf-89a8-f661a9c9f8f1' },
        // Eine MENGE, kein Wort: „die Zahlen 20–100" kann in keinem Input wörtlich vorkommen.
        // Wie in A1.1 („die Zahlen 0–10") als Meta-Eintrag geführt und von RULE 10 ausgenommen.
        { de: 'die Zahlen 20–100', word: 'Zahlen 20–100', article: 'die', plural: '—', en: 'the numbers 20–100 (zwanzig … hundert)', meta: true, wordId: null },
      ],
      dialog: {
        title: 'Ein Anruf beim Vermieter',
        setting: 'Ana ruft den Vermieter Herrn Berg an.',
        settingEn: 'Ana calls the landlord, Mr Berg.',
        lines: [
        {
          "speaker": "Ana",
          "de": "Guten Tag, Herr Berg. Ist die Wohnung aus der Anzeige noch frei?",
          "en": "Hello, Mr Berg. Is the flat in the advertisement still available?"
        },
        {
          "speaker": "Herr Berg",
          "de": "Ja. Die Wohnung hat die Nummer einundzwanzig. Das Haus hat einen Garten.",
          "en": "Yes. The flat is number twenty-one. The building has a garden."
        },
        {
          "speaker": "Ana",
          "de": "Was kostet die Wohnung? Und der Keller?",
          "en": "What does the flat cost? And the cellar?"
        },
        {
          "speaker": "Herr Berg",
          "de": "Die Miete ist vierhundertachtzig Euro im Monat. Der Keller kostet zwanzig Euro.",
          "en": "The rent is four hundred and eighty euros a month. The cellar costs twenty euros."
        },
        {
          "speaker": "Ana",
          "de": "Wie viele Zimmer hat die Wohnung? Ich brauche zwei Zimmer.",
          "en": "How many rooms does the flat have? I need two rooms."
        },
        {
          "speaker": "Herr Berg",
          "de": "Zwei: Wohnzimmer und Schlafzimmer. Küche und Badezimmer sind auch da.",
          "en": "Two: a living room and a bedroom. There is also a kitchen and a bathroom."
        },
        {
          "speaker": "Ana",
          "de": "Hat die Wohnung einen Balkon? In welchem Stockwerk ist sie?",
          "en": "Does the flat have a balcony? What floor is it on?"
        },
        {
          "speaker": "Herr Berg",
          "de": "Ja. Im dritten Stock. Die Treppe ist rechts.",
          "en": "Yes. On the third floor. The stairs are on the right."
        },
        {
          "speaker": "Ana",
          "de": "Ich wohne im Erdgeschoss. Wann kann ich kommen?",
          "en": "I live on the ground floor. When can I come?"
        },
        {
          "speaker": "Herr Berg",
          "de": "Am Montag. Meine Nachbarin im ersten Stock zeigt Ihnen die Wohnung.",
          "en": "On Monday. My neighbour on the first floor will show you the flat."
        }
      ],
      },
      pretest: {
        promptDe: 'Sagen Sie, wie viele Zimmer Ihre Wohnung hat.',
        promptEn: 'Say how many rooms your flat has.',
        model: 'Meine Wohnung hat drei Zimmer.',
        accepted: ['Meine Wohnung hat', 'Ich habe', 'Das Haus hat'],
      },
      notice: {
        title: 'Zahlen ab 20 und die Ordnungszahlen',
        readingExample: {
          type: 'ad', title: 'Eine Wohnungsanzeige',
          text: 'Wohnung in Bremen: zwei Zimmer, Küche, Badezimmer. Drittes Stockwerk, mit Balkon. Miete: 480 Euro. Keller: 20 Euro.',
          questionDe: 'Was kostet die Wohnung? Lesen Sie die Anzeige. Achten Sie auf „Miete“ und „Keller“.',
          questionEn: 'What does the flat cost? Read the listing. Look for “Miete” (rent) and “Keller” (cellar).',
          answer: '480 Euro',
          explanationDe: 'Die Miete ist 480 Euro. Der Keller kostet 20 Euro. Eine Anzeige nennt die Wohnung und die Preise kurz.',
          explanationEn: 'The rent is 480 euros. The cellar costs 20 euros. A listing gives a short description and prices.',
        },
        bodyDe: "21 heißt **einundzwanzig**: Einer + und + Zehner. 480 heißt **vierhundertachtzig**: Hunderter zuerst. Ordnungszahl: meist -te bis 19, ab 20 -ste: zwanzigste. Unregelmäßig: erste, dritte. Ort: im **ersten** Stock, im **dritten** Stock; Erdgeschoss unten, erster Stock darüber. Größe: 54 Quadratmeter. Räume: Es gibt eine Küche. Miete: Was kostet die Wohnung? Wie viel kostet sie? Wie hoch ist die Miete?",
        bodyEn: "21 is **einundzwanzig**: units + und + tens. 480 is **vierhundertachtzig**: hundreds come first. Ordinals mostly end in -te up to 19 and -ste from 20: zwanzigste. Irregular here: erste, dritte. Fixed locations: im **ersten** Stock, im **dritten** Stock. The ground floor is below the first floor. Size: 54 Quadratmeter. Rooms: Es gibt eine Küche. Ask about rent: Was kostet die Wohnung? Wie viel kostet sie? Wie hoch ist die Miete?",
        bodyAr: "21 تُكتب einundzwanzig: الآحاد ثم und ثم العشرات. و480 تُكتب vierhundertachtzig: المئات أولًا. تنتهي الأعداد الترتيبية غالبًا بـ -te حتى 19، وبـ -ste ابتداءً من 20: zwanzigste. من الأشكال غير المنتظمة هنا: erste وdritte. عبارات مكان ثابتة: im ersten Stock وim dritten Stock. الطابق الأرضي أسفل الطابق الأول. المساحة: 54 مترًا مربعًا. الغرف: Es gibt eine Küche. للسؤال عن الإيجار: Was kostet die Wohnung? وWie viel kostet sie? وWie hoch ist die Miete?",
        examples: ["Die Miete ist vierhundertachtzig Euro im Monat. Der Keller kostet zwanzig Euro.","Ja. Im dritten Stock. Die Treppe ist rechts."],
        ruleSlug: 'numbers-counting',
      },
      phonetik: { focus: 'Wortakzent bei zusammengesetzten Zahlen', items: ['EIN-und-zwan-zig', 'VIER-hun-dert', 'das DRIT-te'] },
      hoeren: { kind: 'dictation', lines: [3, 7] },
      sprechen: {
        readAloud: [2, 5],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Wohnen: Zimmer? Stockwerk? Miete?',
          promptEn: 'Ask and answer questions about housing: rooms? floor? rent?',
          hintWords: ['das Stockwerk', 'die Miete', 'die Küche'],
          // Sie — der Gegenüber ist der Vermieter bzw. der Schalterbeamte aus Mission 4.
          anrede: 'Sie',
          // Mission 4 „Zugzeiten am Bahnhof“ trägt „numbers up to 100, clock times, prices“ —
          // die Zielstruktur dieser Lektion. Vorher hing hier Mission 11 (W-Fragen), die zu L5 gehört.
          missionOrder: 4,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a12-l02',
        taskDe: 'Sie möchten die Wohnung aus der Anzeige besichtigen. Schreiben Sie dem Vermieter eine kurze Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'You would like to view the flat from the advert. Write the landlord a short message. Open with a greeting and close with a sign-off. Cover three points: why you are writing; when you would like to come; your question about the rent.',
        leitpunkte: ['Warum Sie schreiben', 'Wann Sie kommen möchten', 'Ihre Frage zur Miete'],
        minWords: 25,
        maxWords: 45,
        sample: 'Sehr geehrter Herr Berg, ich möchte die Wohnung gern besichtigen. Geht es am Montag um 17 Uhr? Was kostet die Wohnung? Viele Grüße, Ana Chakiri',
      },
      links: { listeningExercise: 5, readingOrder: 10 },
      practiceRule: { topics: ['numbers-counting', 'basic-sentence-structure'], typedMin: 3 },
    },
    {
      "nr": 3,
      "id": "a1.2-l03",
      "slug": "in-der-stadt-unterwegs",
      "title": "In der Stadt unterwegs",
      "situation": "In der Stadt: Wege erledigen und einkaufen",
      "handlungsfeld": "Einkaufen und Dienstleistungen: Erledigungen in der Stadt machen",
      "canDo": [
        "Ich kann sagen, was ich in der Stadt brauche.",
        "Ich kann an der Kasse bezahlen und nach der Quittung fragen.",
        "Ich kann nennen, welche Geschäfte es in der Stadt gibt.",
        "Ich kann eine Menge angeben: ein Kilo, ein Stück."
      ],
      "examTeile": [
        "Lesen Teil 3",
        "Sprechen Teil 2",
        "Schreiben Teil 1"
      ],
      "grammarSlugs": [
        "accusative-intro",
        "basic-sentence-structure"
      ],
      "primarySlug": "accusative-intro",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "der Supermarkt",
          "word": "Supermarkt",
          "article": "der",
          "plural": "Supermärkte",
          "en": "supermarket",
          "wordId": "0e507c5f-9057-4202-b753-a266af2c0845"
        },
        {
          "de": "das Kaufhaus",
          "word": "Kaufhaus",
          "exampleDe": "Das Kaufhaus ist am Markt.",
          "article": "das",
          "plural": "Kaufhäuser",
          "en": "department store",
          "wordId": "fc1826c4-09d4-48b0-8973-34eea007a845"
        },
        {
          "de": "das Geschäft",
          "word": "Geschäft",
          "exampleDe": "Das Geschäft ist neben der Bank.",
          "article": "das",
          "plural": "Geschäfte",
          "en": "shop, store",
          "wordId": "ee7de14f-c44a-48b3-9a3a-df80dc49094e"
        },
        {
          "de": "der Markt",
          "word": "Markt",
          "article": "der",
          "plural": "Märkte",
          "en": "market",
          "wordId": "e9e7158e-da91-4113-9fc0-0a6d835bfeec"
        },
        {
          "de": "die Bibliothek",
          "word": "Bibliothek",
          "exampleDe": "Die Bibliothek ist neben der Schule.",
          "article": "die",
          "plural": "Bibliotheken",
          "en": "library",
          "wordId": "a902212b-82bb-44f3-beca-1013d6001d13"
        },
        {
          "de": "das Museum",
          "word": "Museum",
          "article": "das",
          "plural": "Museen",
          "en": "museum",
          "wordId": "2a9d1fd1-7930-4010-954d-108c77e4005c"
        },
        {
          "de": "der Park",
          "word": "Park",
          "article": "der",
          "plural": "Parks",
          "en": "park",
          "wordId": "98c38429-2843-41c4-952a-5a13a8ca5cad"
        },
        {
          "de": "das Restaurant",
          "word": "Restaurant",
          "article": "das",
          "plural": "Restaurants",
          "en": "restaurant",
          "wordId": "52e90e80-5aaa-4e64-a587-451295dfe8a4"
        },
        {
          "de": "das Krankenhaus",
          "word": "Krankenhaus",
          "article": "das",
          "plural": "Krankenhäuser",
          "en": "hospital",
          "wordId": "b7c2b223-9854-4b28-b09d-496dca4d8415",
          "exampleDe": "Das Krankenhaus ist neben der Schule."
        },
        {
          "de": "die Schule",
          "word": "Schule",
          "article": "die",
          "plural": "Schulen",
          "en": "school",
          "wordId": "60094c99-4e45-4c20-84e9-d512865c3d59",
          "exampleDe": "Die Schule ist neben dem Krankenhaus."
        },
        {
          "de": "die Kasse",
          "word": "Kasse",
          "article": "die",
          "plural": "Kassen",
          "en": "checkout, cash desk",
          "wordId": "7dc7fef3-0e10-4ee0-8b2d-7b1494839873"
        },
        {
          "de": "die Quittung",
          "word": "Quittung",
          "article": "die",
          "plural": "Quittungen",
          "en": "receipt",
          "wordId": "346be142-ee35-4acc-afb0-385aa8e7ff5e"
        },
        {
          "de": "bezahlen",
          "word": "bezahlen",
          "article": null,
          "plural": null,
          "en": "to pay",
          "wordId": "e98a75ce-591d-4672-a789-2851e2989a5b"
        },
        {
          "de": "das Geld",
          "word": "Geld",
          "article": "das",
          "plural": "—",
          "en": "money",
          "wordId": "a2a37658-f0f4-4778-8ea0-68344661d168",
          "exampleDe": "Hier ist das Geld."
        },
        {
          "de": "geben", "word": "geben", "article": null, "plural": null,
          "en": "to give", "wordId": null,
          "exampleDe": "Ich gebe Ihnen zwanzig Euro.",
          "exampleEn": "I give you twenty euros."
        },
        {
          "de": "bekommen", "word": "bekommen", "article": null, "plural": null,
          "en": "to receive", "wordId": null,
          "exampleDe": "Sie bekommen acht Euro zurück.",
          "exampleEn": "You receive eight euros in change."
        },
        {
          "de": "zurück", "word": "zurück", "article": null, "plural": null,
          "en": "back", "wordId": null,
          "exampleDe": "Das kostet zwölf Euro. Ich gebe Ihnen zwanzig Euro. Ich bekomme acht Euro zurück.",
          "exampleEn": "That costs twelve euros. I give you twenty euros. I receive eight euros in change."
        },
        {
          "de": "das Kilo",
          "word": "Kilo",
          "article": "das",
          "plural": "Kilo",
          "en": "kilo(gram)",
          "wordId": "6969abbd-5859-4552-83c2-140cf5ebb7a5"
        },
        {
          "de": "das Stück",
          "word": "Stück",
          "article": "das",
          "plural": "Stück",
          "en": "piece",
          "wordId": "0cc9de6f-ba21-49b0-948e-1ce70e45ae02"
        },
        {
          "de": "lieber",
          "word": "lieber",
          "article": null,
          "plural": null,
          "en": "rather (gern → lieber)"
        },
        {
          "de": "besser",
          "word": "besser",
          "article": null,
          "plural": null,
          "en": "better (gut → besser)"
        }
      ],
      "dialog": {
        "title": "Erledigungen am Nachmittag",
        "setting": "Lena und Ana gehen am Nachmittag zusammen in die Stadt.",
        "settingEn": "Lena and Ana go into town together in the afternoon.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Ana, was machst du heute in der Stadt?",
            "en": "Ana, what are you doing in town today?"
          },
          {
            "speaker": "Ana",
            "de": "Ich brauche einen Supermarkt und einen Markt.",
            "en": "I need a supermarket and a market."
          },
          {
            "speaker": "Lena",
            "de": "Der Markt am Park hat auch Brot. Was brauchst du?",
            "en": "The market by the park has bread too. What do you need?"
          },
          {
            "speaker": "Ana",
            "de": "Ein Kilo Brot und drei Stück Kuchen.",
            "en": "One kilo of bread and three pieces of cake."
          },
          {
            "speaker": "Lena",
            "de": "Hier ist die Kasse. Bezahlst du?",
            "en": "Here is the till. Are you paying?"
          },
          {
            "speaker": "Ana",
            "de": "Ja. Ich bezahle zwölf Euro für das Brot und den Kuchen.",
            "en": "Yes. I pay twelve euros for the bread and the cake."
          },
          {
            "speaker": "Lena",
            "de": "Und danach? Gehst du lieber in das Museum oder das Restaurant?",
            "en": "And then? Would you rather go to the museum or the restaurant?"
          },
          {
            "speaker": "Ana",
            "de": "Lieber das Museum. Das Restaurant ist am Abend besser.",
            "en": "The museum. The restaurant is better in the evening."
          },
          {
            "speaker": "Lena",
            "de": "Die Quittung ist hier. Brauchst du sie?",
            "en": "The receipt is here. Do you need it?"
          },
          {
            "speaker": "Ana",
            "de": "Ja. Ich brauche die Quittung, bitte.",
            "en": "Yes. I need the receipt, please."
          }
        ]
      },
      "pretest": {
        "promptDe": "Sagen Sie, was Sie heute in der Stadt brauchen.",
        "promptEn": "Say what you need in town today.",
        "model": "Ich brauche einen Supermarkt.",
        "accepted": [
          "Ich brauche",
          "Ich kaufe",
          "Ich gehe"
        ]
      },
      "notice": {
        "title": "Der Akkusativ: den und einen",
        "bodyDe": "Nach brauchen, kaufen und bezahlen steht das Objekt im Akkusativ. Maskulin: der Kuchen → **den** Kuchen, ein Supermarkt → **einen** Supermarkt. Feminin, Neutrum und Plural bleiben gleich. Mengen: ein Kilo Brot, drei Stück Kuchen. An der Kasse: „Kann ich bitte die Quittung haben?“ Vorlieben: gern → **lieber**, gut → **besser**.",
        "bodyEn": "After brauchen (need), kaufen (buy) and bezahlen (pay for), the object is accusative. Masculine: der Kuchen → **den** Kuchen, ein Supermarkt → **einen** Supermarkt. Feminine, neuter and plural stay the same. Quantities: ein Kilo Brot, drei Stück Kuchen. At the till: “Kann ich bitte die Quittung haben?” Preferences: gern → **lieber** (rather), gut → **besser** (better).",
        "examples": [
          "Ich brauche einen Supermarkt und einen Markt.",
          "Ja. Ich bezahle zwölf Euro für das Brot und den Kuchen."
        ],
        "ruleSlug": "accusative-intro",
        "bodyAr": "بعد الأفعال brauchen (يحتاج) وkaufen (يشتري) وbezahlen (يدفع ثمن) يأتي المفعول به في حالة النصب. في المذكر: der Kuchen تصبح **den** Kuchen، وein Supermarkt تصبح **einen** Supermarkt. لا تتغير صيغة المؤنث والمحايد والجمع. للكميات: ein Kilo Brot (كيلو من الخبز)، drei Stück Kuchen (ثلاث قطع من الكعك). عند الدفع: «Kann ich bitte die Quittung haben?» (هل يمكنني الحصول على الإيصال من فضلك؟). للتفضيل: gern تصبح **lieber**، وgut تصبح **besser**."
      },
      "phonetik": {
        "focus": "Die Endung -en klingt kurz: einen, den",
        "items": [
          "einen MARKT",
          "den KU-chen",
          "den SU-per-markt"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          5
        ]
      },
      "sprechen": {
        "readAloud": [
          4,
          7
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Sie sind in der Stadt. Sagen Sie, was Sie brauchen, und fragen Sie nach einem Geschäft.",
          "promptEn": "You are in town. Say what you need and ask for a shop.",
          "hintWords": [
            "das Kaufhaus",
            "das Geschäft",
            "brauchen"
          ],
          "anrede": "Sie",
          "missionOrder": 3
        }
      },
      "schreiben": {
        "kind": "formular",
        "taskKey": "a12-l03",
        "taskDe": "Ana Chakiri wohnt in Bremen und möchte Bücher lesen. Sie geht am Donnerstag in die Bibliothek. Füllen Sie die Anmeldung für die Bibliothek aus.",
        "taskEn": "Ana Chakiri lives in Bremen and wants to read books. She is going to the library on Thursday. Fill in the library registration form.",
        "fields": [
          "Familienname",
          "Vorname",
          "Stadt",
          "Tag",
          "Unterschrift"
        ],
        "minWords": 5,
        "maxWords": 40,
        "sample": "Familienname: Chakiri / Vorname: Ana / Stadt: Bremen / Tag: Donnerstag / Unterschrift: A. Chakiri"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 8
      },
      "practiceRule": {
        "topics": [
          "accusative-intro"
        ],
        "typedMin": 4
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 18,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "0e507c5f-9057-4202-b753-a266af2c0845",
              "fc1826c4-09d4-48b0-8973-34eea007a845",
              "ee7de14f-c44a-48b3-9a3a-df80dc49094e",
              "e9e7158e-da91-4113-9fc0-0a6d835bfeec",
              "a902212b-82bb-44f3-beca-1013d6001d13",
              "2a9d1fd1-7930-4010-954d-108c77e4005c",
              "98c38429-2843-41c4-952a-5a13a8ca5cad",
              "52e90e80-5aaa-4e64-a587-451295dfe8a4",
              "b7c2b223-9854-4b28-b09d-496dca4d8415",
              "60094c99-4e45-4c20-84e9-d512865c3d59",
              "7dc7fef3-0e10-4ee0-8b2d-7b1494839873",
              "346be142-ee35-4acc-afb0-385aa8e7ff5e",
              "e98a75ce-591d-4672-a789-2851e2989a5b",
              "a2a37658-f0f4-4778-8ea0-68344661d168",
              "6969abbd-5859-4552-83c2-140cf5ebb7a5",
              "0cc9de6f-ba21-49b0-948e-1ce70e45ae02",
              "lieber",
              "besser"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "ee7d40e4",
            "meaning": {
              "promptDe": "Was braucht Ana in der Stadt? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana need in town? Choose the meaning.",
              "options": [
                "A supermarket and a market.",
                "A hotel and a bank.",
                "A school and a hospital."
              ],
              "optionsDe": [
                "Einen Supermarkt und einen Markt.",
                "Ein Hotel und eine Bank.",
                "Eine Schule und ein Krankenhaus."
              ],
              "answer": "A supermarket and a market."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "e28e471f",
            "meaning": {
              "promptDe": "Was möchte Ana kaufen? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana want to buy? Choose the meaning.",
              "options": [
                "A kilo of bread and three pieces of cake.",
                "Three kilos of bread and one piece of cake.",
                "Only a kilo of bread."
              ],
              "optionsDe": [
                "Ein Kilo Brot und drei Stück Kuchen.",
                "Drei Kilo Brot und ein Stück Kuchen.",
                "Nur ein Kilo Brot."
              ],
              "answer": "A kilo of bread and three pieces of cake."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "3bd6d6cc",
            "meaning": {
              "promptDe": "Wer bezahlt das Brot und den Kuchen? Wählen Sie die Bedeutung.",
              "promptEn": "Who pays for the bread and cake? Choose the meaning.",
              "options": [
                "Ana.",
                "Lena.",
                "Both pay six euros."
              ],
              "optionsDe": [
                "Ana.",
                "Lena.",
                "Beide bezahlen sechs Euro."
              ],
              "answer": "Ana."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "94914659",
            "meaning": {
              "promptDe": "Wohin geht Ana danach? Wählen Sie die Bedeutung.",
              "promptEn": "Where is Ana going after that? Choose the meaning.",
              "options": [
                "To the museum.",
                "To the restaurant.",
                "To the hospital."
              ],
              "optionsDe": [
                "Ins Museum.",
                "Ins Restaurant.",
                "Ins Krankenhaus."
              ],
              "answer": "To the museum."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "5becaee9",
            "meaning": {
              "promptDe": "Was möchte Ana von Lena haben? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana want from Lena? Choose the meaning.",
              "options": [
                "The receipt.",
                "The money.",
                "The bread."
              ],
              "optionsDe": [
                "Die Quittung.",
                "Das Geld.",
                "Das Brot."
              ],
              "answer": "The receipt."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Lenas Nachricht vor dem Einkauf",
          "titleEn": "Lena’s message before shopping",
          "instructionDe": "Lesen Sie die neue Nachricht von Lena. Beantworten Sie die zwei Fragen.",
          "instructionEn": "Read the new message from Lena. Answer the two questions.",
          "text": "Hallo Ana! Heute brauche ich zwei Kilo Brot und ein Stück Kuchen. In der Stadt gibt es einen Supermarkt und ein Kaufhaus. Am Park ist auch ein Geschäft. Die Bibliothek ist neben der Schule, das Krankenhaus am Markt. Hier ist das Geld: zwanzig Euro. Bis gleich! Lena\nAna ist an der Kasse.\nVerkäuferin: „Das kostet zwölf Euro.“\nAna: „Ich gebe Ihnen zwanzig Euro.“\nVerkäuferin: „Sie bekommen acht Euro zurück.“\nAna: „Kann ich bitte eine Quittung für das Brot haben?“",
          "questions": [
            {
              "promptDe": "Wie viel Brot braucht Lena? Wählen Sie die Antwort.",
              "promptEn": "How much bread does Lena need? Choose the answer.",
              "options": [
                "Two kilos.",
                "One kilo.",
                "Three pieces."
              ],
              "optionsDe": [
                "Zwei Kilo.",
                "Ein Kilo.",
                "Drei Stück."
              ],
              "answer": "Two kilos.",
              "explanationDe": "Lena schreibt: Heute brauche ich zwei Kilo Brot und ein Stück Kuchen.",
              "explanationEn": "Lena writes that she needs two kilos of bread and one piece of cake."
            },
            {
              "promptDe": "Welche Geschäfte gibt es in der Stadt? Wählen Sie die Antwort.",
              "promptEn": "What shops are there in town? Choose the answer.",
              "options": [
                "A supermarket and a department store.",
                "A school and a hospital.",
                "A museum and a library."
              ],
              "optionsDe": [
                "Ein Supermarkt und ein Kaufhaus.",
                "Eine Schule und ein Krankenhaus.",
                "Ein Museum und eine Bibliothek."
              ],
              "answer": "A supermarket and a department store.",
              "explanationDe": "In der Nachricht steht: In der Stadt gibt es einen Supermarkt und ein Kaufhaus.",
              "explanationEn": "The message says there is a supermarket and a department store in town."
            }
          ]
        },
        "check": {
          "partner": "An der Kasse",
          "open": {
            "de": "Sie kaufen am Markt Brot und Kuchen. Lesen Sie Ihre Angaben. Antworten und fragen Sie mit eigenen Worten. Sie können sprechen oder tippen.",
            "en": "You buy bread and cake at the market. Read your facts. Answer and ask in your own words. You can speak or type."
          },
          "passed": {
            "de": "Sie haben einen Einkauf besprochen, Mengen angegeben, Geld gegeben, nach einer Quittung gefragt und Geschäfte genannt.",
            "en": "You discussed a purchase, gave quantities, offered money, asked for a receipt and named shops."
          },
          "shown": [
            {
              "de": "Ich kann mit vorgegebenen Angaben sagen, was ich einkaufen möchte.",
              "en": "I can use given facts to say what I want to buy."
            },
            {
              "de": "Ich kann mit einem vorgegebenen Betrag bezahlen und nach einer Quittung fragen.",
              "en": "I can offer a given amount in payment and ask for a receipt."
            },
            {
              "de": "Ich kann mit vorgegebenen Angaben nennen, welche Geschäfte es gibt.",
              "en": "I can name the shops using supplied facts."
            },
            {
              "de": "Ich kann vorgegebene Mengen mit Kilo und Stück angeben.",
              "en": "I can give supplied quantities in kilos and pieces."
            }
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag! Was brauchen Sie?",
                "en": "Hello! What do you need?"
              },
              "taskDe": "Ihr Einkauf: Brot. Antworten Sie in einem Satz.",
              "taskEn": "Your purchase: bread. Answer in one sentence.",
              "meaning": {
                "domain": "shopping",
                "act": "need",
                "goods": [
                  "Brot"
                ],
                "oneSentence": true
              },
              "accepted": [
                "Ich brauche Brot."
              ],
              "slot": "need",
              "example": "Ich brauche Brot.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag! Was brauchen Sie?",
                    "en": "Hello! What do you need?"
                  },
                  "taskDe": "Ihr Einkauf: Kuchen. Antworten Sie in einem Satz.",
                  "taskEn": "Your purchase: cake. Answer in one sentence.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "need",
                    "goods": [
                      "Kuchen"
                    ],
                    "oneSentence": true
                  },
                  "accepted": [
                    "Ich brauche Kuchen."
                  ],
                  "slot": "need",
                  "example": "Ich brauche Kuchen."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Wie viel Brot möchten Sie?",
                "en": "How much bread would you like?"
              },
              "taskDe": "Ihre Menge: 1 Kilo Brot. Antworten Sie.",
              "taskEn": "Your quantity: 1 kilo of bread. Answer.",
              "meaning": {
                "domain": "shopping",
                "act": "quantity",
                "goods": "Brot",
                "unit": "Kilo",
                "value": 1
              },
              "accepted": [
                "Ein Kilo Brot."
              ],
              "slot": "quantity",
              "example": "Ein Kilo Brot.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Wie viel Kuchen möchten Sie?",
                    "en": "How much cake would you like?"
                  },
                  "taskDe": "Ihre Menge: 2 Stück Kuchen. Antworten Sie.",
                  "taskEn": "Your quantity: 2 pieces of cake. Answer.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "quantity",
                    "goods": "Kuchen",
                    "unit": "Stück",
                    "value": 2
                  },
                  "accepted": [
                    "Zwei Stück Kuchen."
                  ],
                  "slot": "quantity",
                  "example": "Zwei Stück Kuchen."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Und möchten Sie auch Kuchen?",
                "en": "And would you like some cake too?"
              },
              "taskDe": "Ihr Einkauf: auch Kuchen. Antworten Sie in einem Satz.",
              "taskEn": "Your purchase: cake too. Answer in one sentence.",
              "meaning": {
                "domain": "shopping",
                "act": "need",
                "goods": [
                  "Kuchen"
                ],
                "oneSentence": true
              },
              "accepted": [
                "Ich möchte auch Kuchen."
              ],
              "slot": "need",
              "example": "Ich möchte auch Kuchen.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Und möchten Sie auch Brot?",
                    "en": "And would you like some bread too?"
                  },
                  "taskDe": "Ihr Einkauf: auch Brot. Antworten Sie in einem Satz.",
                  "taskEn": "Your purchase: bread too. Answer in one sentence.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "need",
                    "goods": [
                      "Brot"
                    ],
                    "oneSentence": true
                  },
                  "accepted": [
                    "Ich möchte auch Brot."
                  ],
                  "slot": "need",
                  "example": "Ich möchte auch Brot."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Wie viel Kuchen möchten Sie?",
                "en": "How much cake would you like?"
              },
              "taskDe": "Ihre Menge: 3 Stück Kuchen. Antworten Sie.",
              "taskEn": "Your quantity: 3 pieces of cake. Answer.",
              "meaning": {
                "domain": "shopping",
                "act": "quantity",
                "goods": "Kuchen",
                "unit": "Stück",
                "value": 3
              },
              "accepted": [
                "Drei Stück Kuchen."
              ],
              "slot": "quantity",
              "example": "Drei Stück Kuchen.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Wie viel Brot möchten Sie?",
                    "en": "How much bread would you like?"
                  },
                  "taskDe": "Ihre Menge: 1 Kilo Brot. Antworten Sie.",
                  "taskEn": "Your quantity: 1 kilo of bread. Answer.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "quantity",
                    "goods": "Brot",
                    "unit": "Kilo",
                    "value": 1
                  },
                  "accepted": [
                    "Ein Kilo Brot."
                  ],
                  "slot": "quantity",
                  "example": "Ein Kilo Brot."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Das macht zwölf Euro.",
                "en": "That is twelve euros."
              },
              "taskDe": "Ihr Geld: 20 Euro. Sagen Sie, wie viel Sie geben.",
              "taskEn": "Your money: 20 euros. Say how much you give.",
              "meaning": {
                "domain": "shopping",
                "act": "payment",
                "value": 20
              },
              "accepted": [
                "Hier sind zwanzig Euro."
              ],
              "slot": "payment",
              "example": "Hier sind zwanzig Euro.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Das macht neun Euro.",
                    "en": "That is nine euros."
                  },
                  "taskDe": "Ihr Geld: 10 Euro. Sagen Sie, wie viel Sie geben.",
                  "taskEn": "Your money: 10 euros. Say how much you give.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "payment",
                    "value": 10
                  },
                  "accepted": [
                    "Hier sind zehn Euro."
                  ],
                  "slot": "payment",
                  "example": "Hier sind zehn Euro."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Danke. Hier sind acht Euro.",
                "en": "Thank you. Here are eight euros."
              },
              "taskDe": "Sie brauchen eine Quittung für das Brot. Fragen Sie danach.",
              "taskEn": "You need a receipt for the bread. Ask for it.",
              "meaning": {
                "domain": "shopping",
                "act": "receipt",
                "goods": [
                  "Brot"
                ],
                "subject": "Quittung"
              },
              "accepted": [
                "Kann ich bitte eine Quittung für das Brot haben?"
              ],
              "slot": "receipt",
              "example": "Kann ich bitte eine Quittung für das Brot haben?",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Danke. Hier ist ein Euro.",
                    "en": "Thank you. Here is one euro."
                  },
                  "taskDe": "Sie brauchen eine Quittung für den Kuchen. Fragen Sie danach.",
                  "taskEn": "You need a receipt for the cake. Ask for it.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "receipt",
                    "goods": [
                      "Kuchen"
                    ],
                    "subject": "Quittung"
                  },
                  "accepted": [
                    "Kann ich bitte eine Quittung für den Kuchen haben?"
                  ],
                  "slot": "receipt",
                  "example": "Kann ich bitte eine Quittung für den Kuchen haben?"
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Ja. Ich bin neu hier. Welche Geschäfte gibt es hier?",
                "en": "Yes. I am new here. What shops are there here?"
              },
              "taskDe": "Hier: Supermarkt, Kaufhaus. Nennen Sie beide Geschäfte.",
              "taskEn": "Here: supermarket, department store. Name both shops.",
              "meaning": {
                "domain": "shopping",
                "act": "inventory",
                "members": [
                  "Supermarkt",
                  "Kaufhaus"
                ],
                "subject": "Stadt"
              },
              "accepted": [
                "Es gibt einen Supermarkt und ein Kaufhaus."
              ],
              "slot": "inventory",
              "example": "Es gibt einen Supermarkt und ein Kaufhaus.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Ja. Ich bin neu hier. Welche Geschäfte gibt es hier?",
                    "en": "Yes. I am new here. What shops are there here?"
                  },
                  "taskDe": "Hier: Supermarkt, Geschäft. Nennen Sie beide Geschäfte.",
                  "taskEn": "Here: supermarket, shop. Name both shops.",
                  "meaning": {
                    "domain": "shopping",
                    "act": "inventory",
                    "members": [
                      "Supermarkt",
                      "Geschäft"
                    ],
                    "subject": "Stadt"
                  },
                  "accepted": [
                    "Es gibt einen Supermarkt und ein Geschäft."
                  ],
                  "slot": "inventory",
                  "example": "Es gibt einen Supermarkt und ein Geschäft."
                }
              ]
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: der Einkauf",
                "en": "Part 1: the purchase"
              }
            ],
            [
              {
                "de": "Teil 1: die Kasse und die Quittung",
                "en": "Part 1: the till and the receipt"
              }
            ],
            [
              {
                "de": "Teil 1: die Nachricht",
                "en": "Part 1: the message"
              }
            ],
            [
              {
                "de": "Teil 2: die Mengen",
                "en": "Part 2: quantities"
              }
            ]
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 4 übernachtet Ana vor dem Umzug im Hotel: Was sagt sie, wenn die Steckdose nicht funktioniert?",
        "en": "In Lesson 4 Ana stays at a hotel before moving: what does she say when the socket does not work?"
      }
    },
    {
      "nr": 4,
      "id": "a1.2-l04",
      "slug": "im-hotel-reklamieren",
      "title": "Im Hotel reklamieren",
      "situation": "Hotel, Termine und Reklamation",
      "handlungsfeld": "Dienstleistungen: eine Reklamation vorbringen",
      "canDo": [
        "Ich kann sagen, dass etwas nicht funktioniert.",
        "Ich kann sagen, dass etwas im Zimmer nicht da ist.",
        "Ich kann höflich nach einer neuen Rechnung fragen.",
        "Ich kann mit kein und nicht verneinen."
      ],
      "examTeile": [
        "Lesen Teil 1",
        "Schreiben Teil 2",
        "Sprechen Teil 3"
      ],
      "grammarSlugs": [
        "negation",
        "accusative-intro"
      ],
      "primarySlug": "negation",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "das Hotel",
          "word": "Hotel",
          "article": "das",
          "plural": "Hotels",
          "en": "hotel",
          "wordId": "dcd12df5-ed28-48cf-ac98-c9dc6f9b6e45"
        },
        {
          "de": "der Eingang",
          "word": "Eingang",
          "article": "der",
          "plural": "Eingänge",
          "en": "entrance",
          "wordId": "2ae922cc-8b4c-4488-b51a-656fa22275a0"
        },
        {
          "de": "der Flur",
          "word": "Flur",
          "article": "der",
          "plural": "Flure",
          "en": "hallway",
          "wordId": "38d7c958-c092-480e-932d-9b0d5dd6d48b"
        },
        {
          "de": "die Toilette",
          "word": "Toilette",
          "article": "die",
          "plural": "Toiletten",
          "en": "toilet",
          "wordId": "db86c2ed-1690-4272-bdbe-bfdaa219c362"
        },
        {
          "de": "die Bettdecke",
          "word": "Bettdecke",
          "article": "die",
          "plural": "Bettdecken",
          "en": "duvet, blanket",
          "wordId": "dff15507-4d53-4e47-9457-2f74677920a0"
        },
        {
          "de": "das Kissen",
          "word": "Kissen",
          "article": "das",
          "plural": "Kissen",
          "en": "pillow",
          "wordId": "8164a329-85a2-4db4-98d0-cc3b81242485"
        },
        {
          "de": "die Steckdose",
          "word": "Steckdose",
          "article": "die",
          "plural": "Steckdosen",
          "en": "power socket",
          "wordId": "660e96a4-476f-4220-85cd-fd13afa16933"
        },
        {
          "de": "der Spiegel",
          "word": "Spiegel",
          "article": "der",
          "plural": "Spiegel",
          "en": "mirror",
          "wordId": "81e1ed22-daee-4c9b-913e-19aa19b01e62"
        },
        {
          "de": "der Vorhang",
          "word": "Vorhang",
          "article": "der",
          "plural": "Vorhänge",
          "en": "curtain",
          "wordId": "65781e6c-dba2-4557-a894-4b84ace840d2"
        },
        {
          "de": "die Wand",
          "word": "Wand",
          "article": "die",
          "plural": "Wände",
          "en": "wall",
          "wordId": "35a36571-e600-4077-9591-50d97a266bd5"
        },
        {
          "de": "die Decke",
          "word": "Decke",
          "article": "die",
          "plural": "Decken",
          "en": "ceiling",
          "wordId": "c55f9792-c0e3-47e7-8a5e-2fc32ab39a9c"
        },
        {
          "de": "der Boden",
          "word": "Boden",
          "article": "der",
          "plural": "Böden",
          "en": "floor",
          "wordId": "4e639868-e973-4960-b3db-27577296d3bb"
        },
        {
          "de": "die Rechnung",
          "word": "Rechnung",
          "article": "die",
          "plural": "Rechnungen",
          "en": "bill, invoice",
          "wordId": "9964166d-1c8d-46ca-b25d-ee064c6ebf36"
        },
        {
          "de": "der Rabatt",
          "word": "Rabatt",
          "article": "der",
          "plural": "Rabatte",
          "en": "discount",
          "wordId": "d1f454c9-742f-4da4-8a5d-9899c4d7d5d7"
        },
        {
          "de": "das Angebot",
          "word": "Angebot",
          "article": "das",
          "plural": "Angebote",
          "en": "offer, deal",
          "wordId": "5ef9ab3c-a1bd-42b5-8feb-75de1a60860a"
        },
        {
          "de": "wechseln",
          "word": "wechseln",
          "article": null,
          "plural": null,
          "en": "to change, to swap",
          "wordId": "6fa716be-64cf-4015-8e62-a9c22afe81b5"
        },
        {
          "de": "funktionieren",
          "word": "funktionieren",
          "article": null,
          "plural": null,
          "en": "to work, to function",
          "wordId": null
        },
        {
          "de": "ruhig",
          "word": "ruhig",
          "article": null,
          "plural": null,
          "en": "quiet",
          "wordId": null
        },
        {
          "de": "eine neue Rechnung",
          "word": "eine neue Rechnung",
          "article": null,
          "plural": null,
          "en": "a new bill",
          "wordId": null
        }
      ],
      "dialog": {
        "title": "An der Rezeption, am Abend",
        "setting": "Ana übernachtet vor dem Umzug im Hotel. Frau Kaya arbeitet an der Rezeption.",
        "settingEn": "Ana is staying at the hotel before moving. Ms Kaya works at reception.",
        "lines": [
          {
            "speaker": "Ana",
            "de": "Guten Abend. Ich bin in Zimmer zwölf. Im Zimmer ist keine Bettdecke.",
            "en": "Good evening. I’m in room twelve. There is no duvet in the room."
          },
          {
            "speaker": "Frau Kaya",
            "de": "Entschuldigung! Ist das Kissen da?",
            "en": "Sorry! Is the pillow there?"
          },
          {
            "speaker": "Ana",
            "de": "Ja, das Kissen ist da, aber die Steckdose funktioniert nicht.",
            "en": "Yes, the pillow is there, but the socket doesn’t work."
          },
          {
            "speaker": "Frau Kaya",
            "de": "Funktioniert die Lampe an der Decke?",
            "en": "Does the lamp on the ceiling work?"
          },
          {
            "speaker": "Ana",
            "de": "Ja, die Lampe funktioniert. Es gibt aber keinen Spiegel an der Wand.",
            "en": "Yes, the lamp works. But there is no mirror on the wall."
          },
          {
            "speaker": "Frau Kaya",
            "de": "Wir wechseln das Zimmer. Zimmer fünfzehn ist frei.",
            "en": "We'll move you to another room. Room fifteen is available."
          },
          {
            "speaker": "Ana",
            "de": "Gut, danke. Ist die Toilette im Flur frei?",
            "en": "Good, thank you. Is the toilet in the corridor free?"
          },
          {
            "speaker": "Frau Kaya",
            "de": "Ja. Sie bekommen auch einen Rabatt.",
            "en": "Yes. You also get a discount."
          },
          {
            "speaker": "Ana",
            "de": "Bekomme ich bitte eine neue Rechnung?",
            "en": "May I have a new bill, please?"
          },
          {
            "speaker": "Frau Kaya",
            "de": "Ja. Sie bezahlen die erste Nacht nicht.",
            "en": "Yes. You won't pay for the first night."
          }
        ]
      },
      "pretest": {
        "promptDe": "Sagen Sie, was im Zimmer nicht funktioniert.",
        "promptEn": "Say what is not working in the room.",
        "model": "Die Steckdose funktioniert nicht.",
        "accepted": [
          "Die Steckdose funktioniert nicht",
          "Die Lampe ist nicht",
          "Das ist nicht",
          "Das ist kein"
        ]
      },
      "notice": {
        "title": "nicht oder kein?",
        "bodyDe": "kein verneint Nomen mit unbestimmtem Artikel oder ohne Artikel: **keine** Bettdecke, Akkusativ **keinen** Spiegel. **nicht** verneint alles andere: funktioniert **nicht**, **nicht** ruhig. Satznegation steht meist spät, vor dem letzten Verbteil des Satzes (Vorsilbe/Infinitiv/Partizip): Ich kaufe heute nicht ein. Ohne Verbteil auch am Satzende. Wortnegation steht direkt vor dem Wort: nicht heute, sondern morgen.",
        "bodyEn": "Use kein for nouns with an indefinite article or with no article: **keine** Bettdecke, accusative **keinen** Spiegel. Otherwise use **nicht**: funktioniert nicht, nicht ruhig. Sentence negation usually comes late, before the final verb part (prefix/infinitive/participle): Ich kaufe heute nicht ein. Without a final verb part it can end the sentence. Contrastive word negation precedes the contrast: nicht heute, sondern morgen (not today, but tomorrow).",
        "bodyAr": "تُستعمل kein مع الاسم الذي تسبقه أداة تنكير أو لا تسبقه أداة: لا يوجد لحاف، أو لا توجد مرآة في حالة المفعول به. وتُستعمل nicht فيما عدا ذلك: لا يعمل، أو ليس هادئًا. لنفي الجملة، تقع nicht عادةً قبل الجزء الأخير من الفعل (السابقة المنفصلة أو المصدر أو صيغة التصريف الثالث للفعل): لن أتسوّق اليوم. وإذا لم يكن للفعل جزء أخير، يمكن أن تأتي في آخر الجملة. وعند المقابلة بين شيئين تأتي nicht قبل الكلمة المنفيّة مباشرةً: ليس اليوم، بل غدًا.",
        "examples": [
          "Guten Abend. Ich bin in Zimmer zwölf. Im Zimmer ist keine Bettdecke.",
          "Ja, das Kissen ist da, aber die Steckdose funktioniert nicht."
        ],
        "ruleSlug": "negation"
      },
      "phonetik": {
        "focus": "Betonung in Fragen und bei Zimmerwörtern",
        "items": [
          "Funktioniert die LAMPE?↗",
          "keine BETT-de-cke",
          "kein SPIE-gel"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          2,
          6
        ]
      },
      "sprechen": {
        "readAloud": [
          4,
          9
        ],
        "open": {
          "teil": "Sprechen Teil 3",
          "promptDe": "Reklamieren Sie höflich an der Rezeption: Im Zimmer fehlt etwas.",
          "promptEn": "Make a polite complaint at reception: something is missing from your room.",
          "hintWords": [
            "nicht",
            "kein",
            "die Rechnung"
          ],
          "anrede": "Sie",
          "missionOrder": 6
        }
      },
      "schreiben": {
        "kind": "mitteilung",
        "taskKey": "a12-l04",
        "taskDe": "Sie wohnen im Hotel. Im Zimmer funktioniert etwas nicht. Schreiben Sie dem Hotel eine kurze Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.",
        "taskEn": "You are staying in a hotel and something in your room does not work. Write the hotel a short message. Open with a greeting and close with a sign-off. Cover three points: your room number and the day; what in the room does not work; your question about the toilet in the corridor.",
        "leitpunkte": [
          "Ihre Zimmernummer und der Tag",
          "Was im Zimmer nicht funktioniert",
          "Ihre Frage zur Toilette im Flur"
        ],
        "minWords": 25,
        "maxWords": 45,
        "sample": "Sehr geehrte Damen und Herren, ich bin bis Freitag in Zimmer 12. Die Steckdose funktioniert nicht. Ist die Toilette im Flur frei? Viele Grüße, Ana Chakiri"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 9
      },
      "practiceRule": {
        "topics": [
          "negation",
          "accusative-intro"
        ],
        "typedMin": 3
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 17,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "dcd12df5-ed28-48cf-ac98-c9dc6f9b6e45",
              "2ae922cc-8b4c-4488-b51a-656fa22275a0",
              "38d7c958-c092-480e-932d-9b0d5dd6d48b",
              "db86c2ed-1690-4272-bdbe-bfdaa219c362",
              "dff15507-4d53-4e47-9457-2f74677920a0",
              "8164a329-85a2-4db4-98d0-cc3b81242485",
              "660e96a4-476f-4220-85cd-fd13afa16933",
              "81e1ed22-daee-4c9b-913e-19aa19b01e62",
              "65781e6c-dba2-4557-a894-4b84ace840d2",
              "35a36571-e600-4077-9591-50d97a266bd5",
              "c55f9792-c0e3-47e7-8a5e-2fc32ab39a9c",
              "4e639868-e973-4960-b3db-27577296d3bb",
              "9964166d-1c8d-46ca-b25d-ee064c6ebf36",
              "d1f454c9-742f-4da4-8a5d-9899c4d7d5d7",
              "5ef9ab3c-a1bd-42b5-8feb-75de1a60860a",
              "6fa716be-64cf-4015-8e62-a9c22afe81b5",
              "funktionieren"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "41dacf2e",
            "meaning": {
              "promptDe": "Was fehlt im Zimmer? Wählen Sie die Bedeutung.",
              "promptEn": "What is missing from the room? Choose the meaning.",
              "options": [
                "A duvet.",
                "A lamp.",
                "A pillow."
              ],
              "optionsDe": [
                "Eine Bettdecke.",
                "Eine Lampe.",
                "Ein Kissen."
              ],
              "answer": "A duvet."
            },
            "say": {
              "line": 0
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "a017ccff",
            "meaning": {
              "promptDe": "Was funktioniert nicht? Wählen Sie die Bedeutung.",
              "promptEn": "What does not work? Choose the meaning.",
              "options": [
                "The socket.",
                "The lamp.",
                "The door."
              ],
              "optionsDe": [
                "Die Steckdose.",
                "Die Lampe.",
                "Die Tür."
              ],
              "answer": "The socket."
            },
            "say": {
              "line": 2
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "1a3b2e51",
            "meaning": {
              "promptDe": "Was macht Frau Kaya? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ms Kaya do? Choose the meaning.",
              "options": [
                "She changes Ana’s room.",
                "She checks the lamp.",
                "She asks for a bill."
              ],
              "optionsDe": [
                "Sie wechselt Anas Zimmer.",
                "Sie prüft die Lampe.",
                "Sie fragt nach einer Rechnung."
              ],
              "answer": "She changes Ana’s room."
            },
            "say": {
              "line": 4
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "5b1fa602",
            "meaning": {
              "promptDe": "Was bekommt Ana? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana get? Choose the meaning.",
              "options": [
                "A discount.",
                "A new pillow.",
                "A room key."
              ],
              "optionsDe": [
                "Einen Rabatt.",
                "Ein neues Kissen.",
                "Einen Zimmerschlüssel."
              ],
              "answer": "A discount."
            },
            "say": {
              "line": 6
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "9bcc118c",
            "meaning": {
              "promptDe": "Wonach fragt Ana? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana ask for? Choose the meaning.",
              "options": [
                "A new bill.",
                "A new duvet.",
                "A new lamp."
              ],
              "optionsDe": [
                "Eine neue Rechnung.",
                "Eine neue Bettdecke.",
                "Eine neue Lampe."
              ],
              "answer": "A new bill."
            },
            "say": {
              "line": 8
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht aus dem Hotel",
          "titleEn": "Ana's message from the hotel",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie die zwei Fragen.",
          "instructionEn": "Read Ana's message. Answer the two questions.",
          "text": "Hallo Lena! Ich bin im Hotel, in Zimmer fünfzehn. Im Hotel ist es ruhig. Die Steckdose funktioniert. Es gibt eine Bettdecke und einen Spiegel. Der Vorhang ist am Fenster. Die Wand ist weiß, die Decke auch. Der Boden am Eingang ist alt. Die Toilette im Flur ist neu. Das Angebot ist gut: Ich bezahle die erste Nacht nicht. Bis morgen! Ana",
          "questions": [
            {
              "promptDe": "Was gibt es in Zimmer fünfzehn? Wählen Sie die Antwort.",
              "promptEn": "What is in room fifteen? Choose the answer.",
              "options": [
                "A duvet and a mirror.",
                "A lamp and a table.",
                "A toilet and a chair."
              ],
              "optionsDe": [
                "Eine Bettdecke und einen Spiegel.",
                "Eine Lampe und einen Tisch.",
                "Eine Toilette und einen Stuhl."
              ],
              "answer": "A duvet and a mirror.",
              "explanationDe": "Ana schreibt: Es gibt eine Bettdecke und einen Spiegel.",
              "explanationEn": "Ana writes that there is a duvet and a mirror."
            },
            {
              "promptDe": "Bezahlt Ana die erste Nacht? Wählen Sie die Antwort.",
              "promptEn": "Does Ana pay for the first night? Choose the answer.",
              "options": [
                "No, she doesn't pay for the first night.",
                "Yes, she pays for the first night.",
                "She doesn't say."
              ],
              "optionsDe": [
                "Nein, sie bezahlt die erste Nacht nicht.",
                "Ja, sie bezahlt die erste Nacht.",
                "Das sagt sie nicht."
              ],
              "answer": "No, she doesn't pay for the first night.",
              "explanationDe": "In der Nachricht steht: Ich bezahle die erste Nacht nicht.",
              "explanationEn": "In her message Ana says she won't pay for the first night."
            }
          ]
        },
        "check": {
          "partner": "Frau Kaya",
          "open": {
            "de": "Sie sind im Hotel. Sprechen Sie mit Frau Kaya an der Rezeption. Lesen Sie Ihre Angaben und antworten Sie mit eigenen Worten.",
            "en": "You are at a hotel. Speak with Ms Kaya at reception. Read your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben ein Problem und fehlende Sachen beschrieben, mit kein und nicht verneint und nach einer neuen Rechnung gefragt.",
            "en": "You described a problem and missing things, used kein and nicht, and asked for a new bill."
          },
          "shown": [
            {
              "de": "Ich kann sagen, was im Hotelzimmer nicht funktioniert.",
              "en": "I can say what does not work in a hotel room."
            },
            {
              "de": "Ich kann mit vorgegebenen Angaben sagen, was fehlt.",
              "en": "I can use given facts to say what is missing."
            },
            {
              "de": "Ich kann höflich nach einer neuen Rechnung fragen.",
              "en": "I can politely ask for a new bill."
            },
            {
              "de": "Ich kann mit kein und nicht verneinen.",
              "en": "I can use kein and nicht to express a negative."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: das Problem im Zimmer",
                "en": "Part 1: the problem in the room"
              }
            ],
            [
              {
                "de": "Teil 1: was im Zimmer fehlt",
                "en": "Part 1: what is missing from the room"
              }
            ],
            [
              {
                "de": "Teil 1: die neue Rechnung",
                "en": "Part 1: the new bill"
              }
            ],
            [
              {
                "de": "Teil 2: kein und nicht",
                "en": "Part 2: kein and nicht"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Abend. Ist alles gut im Zimmer?",
                "en": "Good evening. Is everything all right in your room?"
              },
              "taskDe": "Ihr Zimmer: Problem mit der Steckdose. Antworten Sie in einem Satz.",
              "taskEn": "Your room: a problem with the socket. Answer in one sentence.",
              "meaning": {
                "domain": "hotel",
                "act": "fault",
                "subject": "Steckdose",
                "oneSentence": true
              },
              "accepted": [
                "Die Steckdose funktioniert nicht."
              ],
              "example": "Die Steckdose funktioniert nicht.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Abend. Ist alles gut im Zimmer?",
                    "en": "Good evening. Is everything all right in your room?"
                  },
                  "taskDe": "Ihr Zimmer: Problem mit der Lampe. Antworten Sie in einem Satz.",
                  "taskEn": "Your room: a problem with the lamp. Answer in one sentence.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "fault",
                    "subject": "Lampe",
                    "oneSentence": true
                  },
                  "accepted": [
                    "Die Lampe funktioniert nicht."
                  ],
                  "example": "Die Lampe funktioniert nicht."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Entschuldigung! Ist die Bettdecke da?",
                "en": "Sorry! Is the duvet there?"
              },
              "taskDe": "Ihre Angabe: Bettdecke fehlt. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: the duvet is missing. Answer in one sentence.",
              "meaning": {
                "domain": "hotel",
                "act": "absent",
                "subject": "Bettdecke",
                "replyToPresence": true,
                "oneSentence": true
              },
              "accepted": [
                "Im Zimmer ist keine Bettdecke."
              ],
              "example": "Im Zimmer ist keine Bettdecke.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Entschuldigung! Ist das Kissen da?",
                    "en": "Sorry! Is the pillow there?"
                  },
                  "taskDe": "Ihre Angabe: Kissen fehlt. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: the pillow is missing. Answer in one sentence.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "absent",
                    "subject": "Kissen",
                    "replyToPresence": true,
                    "oneSentence": true
                  },
                  "accepted": [
                    "Im Zimmer ist kein Kissen."
                  ],
                  "example": "Im Zimmer ist kein Kissen."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Ich bringe Ihnen eine Bettdecke. Und der Spiegel?",
                "en": "I’ll bring you a duvet. And the mirror?"
              },
              "taskDe": "Ihre Angabe: Spiegel fehlt. Verwenden Sie „kein“.",
              "taskEn": "Your fact: the mirror is missing. Use “kein”.",
              "meaning": {
                "domain": "hotel",
                "act": "absent",
                "subject": "Spiegel",
                "mustUseKein": true
              },
              "accepted": [
                "Es gibt keinen Spiegel."
              ],
              "example": "Es gibt keinen Spiegel.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Ich bringe Ihnen ein Kissen. Und der Vorhang?",
                    "en": "I’ll bring you a pillow. And the curtain?"
                  },
                  "taskDe": "Ihre Angabe: Vorhang fehlt. Verwenden Sie „kein“.",
                  "taskEn": "Your fact: the curtain is missing. Use “kein”.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "absent",
                    "subject": "Vorhang",
                    "mustUseKein": true
                  },
                  "accepted": [
                    "Es gibt keinen Vorhang."
                  ],
                  "example": "Es gibt keinen Vorhang."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Ist es in Ihrem Zimmer ruhig?",
                "en": "Is it quiet in your room?"
              },
              "taskDe": "Im Zimmer: laut. Verwenden Sie „nicht“.",
              "taskEn": "In the room: noisy. Use “nicht”.",
              "meaning": {
                "domain": "hotel",
                "act": "condition",
                "subject": "Zimmer",
                "location": "Zimmer",
                "predicate": "ruhig"
              },
              "accepted": [
                "Im Zimmer ist es nicht ruhig."
              ],
              "example": "Im Zimmer ist es nicht ruhig.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Ist es im Flur ruhig?",
                    "en": "Is it quiet in the corridor?"
                  },
                  "taskDe": "Im Flur: laut. Verwenden Sie „nicht“.",
                  "taskEn": "In the corridor: noisy. Use “nicht”.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "condition",
                    "subject": "Flur",
                    "location": "Flur",
                    "predicate": "ruhig"
                  },
                  "accepted": [
                    "Im Flur ist es nicht ruhig."
                  ],
                  "example": "Im Flur ist es nicht ruhig."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Wir wechseln das Zimmer. Sie bekommen einen Rabatt.",
                "en": "We’ll move you to another room. You’ll get a discount."
              },
              "taskDe": "Stellen Sie eine höfliche Frage nach einer neuen Rechnung.",
              "taskEn": "Ask a polite question to get a new bill.",
              "meaning": {
                "domain": "hotel",
                "act": "invoice"
              },
              "accepted": [
                "Bekomme ich bitte eine neue Rechnung?"
              ],
              "example": "Bekomme ich bitte eine neue Rechnung?",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Zimmer fünfzehn ist frei. Sie bekommen auch einen Rabatt.",
                    "en": "Room fifteen is available. You’ll also get a discount."
                  },
                  "taskDe": "Fragen Sie höflich: eine neue Rechnung für das Zimmer.",
                  "taskEn": "Ask politely for a new bill for the room.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "invoice",
                    "billFor": "Zimmer",
                    "billGiven": true,
                    "billRoom": 15
                  },
                  "accepted": [
                    "Bekomme ich bitte eine neue Rechnung für das Zimmer?"
                  ],
                  "example": "Bekomme ich bitte eine neue Rechnung für das Zimmer?"
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Gern. Brauchen Sie noch etwas für Ihr Zimmer?",
                "en": "Of course. Do you need anything else for your room?"
              },
              "taskDe": "Kissen: im Zimmer schon da. Sagen Sie mit „kein“, was Sie nicht brauchen.",
              "taskEn": "Pillow: already in your room. Use “kein” to say what you do not need.",
              "meaning": {
                "domain": "hotel",
                "act": "decline",
                "subject": "Kissen"
              },
              "accepted": [
                "Ich brauche kein Kissen."
              ],
              "example": "Ich brauche kein Kissen.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Gern. Brauchen Sie noch etwas für Ihr Zimmer?",
                    "en": "Of course. Do you need anything else for your room?"
                  },
                  "taskDe": "Bettdecke: im Zimmer schon da. Sagen Sie mit „kein“, was Sie nicht brauchen.",
                  "taskEn": "Duvet: already in your room. Use “kein” to say what you do not need.",
                  "meaning": {
                    "domain": "hotel",
                    "act": "decline",
                    "subject": "Bettdecke"
                  },
                  "accepted": [
                    "Ich brauche keine Bettdecke."
                  ],
                  "example": "Ich brauche keine Bettdecke."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "Tim und Lena planen einen Ausflug nach Köln. In Lektion 5 suchen sie die Abfahrt im Fahrplan.",
        "en": "Tim and Lena are planning a trip to Cologne. In Lesson 5 they look up the departure in the timetable."
      }
    },
    {
      "nr": 5,
      "id": "a1.2-l05",
      "slug": "plaene-fuer-das-wochenende",
      "title": "Pläne für das Wochenende",
      "situation": "Pläne und Wünsche: einen Ausflug verabreden",
      "handlungsfeld": "Freizeit: Verabredungen treffen und Pläne machen",
      "canDo": [
        "Ich kann mit W-Fragen nach der Abfahrt fragen.",
        "Ich kann sagen, wann ein Zug oder ein Bus fährt.",
        "Ich kann sagen, wie oft ich etwas mache.",
        "Ich kann einen Ausflug oder ein Konzert verabreden."
      ],
      "examTeile": [
        "Hören Teil 1",
        "Sprechen Teil 2",
        "Schreiben Teil 1"
      ],
      "grammarSlugs": [
        "question-words",
        "basic-sentence-structure"
      ],
      "primarySlug": "question-words",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "jetzt",
          "word": "jetzt",
          "article": null,
          "plural": null,
          "en": "now",
          "wordId": "f83cc466-8786-4551-9503-76694340a72c"
        },
        {
          "de": "ich würde gern",
          "word": "würde",
          "article": null,
          "plural": null,
          "en": "I would like to (polite wish)"
        },
        {
          "de": "bald",
          "word": "bald",
          "article": null,
          "plural": null,
          "en": "soon",
          "wordId": "c4e66eae-5ae1-4e92-94fe-7dba0a1c6269"
        },
        {
          "de": "oft",
          "word": "oft",
          "article": null,
          "plural": null,
          "en": "often",
          "wordId": "4416d7a3-6e8f-47c2-b5f0-28a377bd507f"
        },
        {
          "de": "manchmal",
          "word": "manchmal",
          "article": null,
          "plural": null,
          "en": "sometimes",
          "wordId": "f53ef92d-3fb0-4776-ad6e-f5596eb510a0"
        },
        {
          "de": "nie",
          "word": "nie",
          "article": null,
          "plural": null,
          "en": "never",
          "wordId": "654ab276-e58b-4ef1-a4fc-fa7d716a8039"
        },
        {
          "de": "wieder",
          "word": "wieder",
          "article": null,
          "plural": null,
          "en": "again",
          "wordId": "d7e01d71-6baf-425e-9b6c-8c9f0071dfc2"
        },
        {
          "de": "früh",
          "word": "früh",
          "article": null,
          "plural": null,
          "en": "early",
          "wordId": "925e1016-9fb3-42f6-99b5-2e1b82c771c9"
        },
        {
          "de": "spät",
          "word": "spät",
          "article": null,
          "plural": null,
          "en": "late",
          "wordId": "b36c2b8c-7a0e-4542-8df9-8be83aab3195"
        },
        {
          "de": "die Stunde",
          "word": "Stunde",
          "article": "die",
          "plural": "Stunden",
          "en": "hour",
          "wordId": "ad917256-a010-4a24-9fe2-8854985fb7eb"
        },
        {
          "de": "die Minute",
          "word": "Minute",
          "article": "die",
          "plural": "Minuten",
          "en": "minute",
          "wordId": "e3333a7e-6372-4006-a260-05f356b95ed0"
        },
        {
          "de": "der Fahrplan",
          "word": "Fahrplan",
          "article": "der",
          "plural": "Fahrpläne",
          "en": "timetable",
          "wordId": "345bd31e-1077-4cdf-8845-c1ecaab2de03"
        },
        {
          "de": "der Ausflug",
          "word": "Ausflug",
          "article": "der",
          "plural": "Ausflüge",
          "en": "outing, excursion",
          "wordId": "3f6463b5-cb47-4ed2-882b-50eb2c80bdd9"
        },
        {
          "de": "das Konzert",
          "word": "Konzert",
          "article": "das",
          "plural": "Konzerte",
          "en": "concert",
          "wordId": "95721d1b-ebbc-48a5-982c-254c78293732"
        },
        {
          "de": "der Urlaub",
          "word": "Urlaub",
          "article": "der",
          "plural": "—",
          "en": "holiday, vacation",
          "wordId": "52f2ad78-3002-412f-ac0d-42616c8c573f"
        },
        {
          "de": "die Ferien",
          "word": "Ferien",
          "article": "die",
          "plural": "—",
          "en": "school holidays (pl.)",
          "wordId": "9510b1b9-49cd-4235-9c0e-9c49e6cb7fd2"
        },
        {
          "de": "der Film",
          "word": "Film",
          "article": "der",
          "plural": "Filme",
          "en": "film, movie",
          "wordId": "1689cbe4-dc7d-4a43-9cd3-b19c5a1874be"
        }
      ],
      "dialog": {
        "title": "Zwei Pläne und ein Fahrplan",
        "setting": "Tim und Lena sehen sich einen Fahrplan für ihren Ausflug nach Köln an.",
        "settingEn": "Tim and Lena are looking at a timetable for their trip to Cologne.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Tim, was machst du am Wochenende? Gehst du ins Konzert?",
            "en": "Tim, what are you doing this weekend? Are you going to the concert?"
          },
          {
            "speaker": "Tim",
            "de": "Ja. Samstag fahre ich nach Köln. Jetzt habe ich den Fahrplan.",
            "en": "Yes. I am going to Cologne on Saturday. Now I have the timetable."
          },
          {
            "speaker": "Lena",
            "de": "Ich würde gern mitkommen. Wann fährt der Zug ab?",
            "en": "I would like to come along. When does the train leave?"
          },
          {
            "speaker": "Tim",
            "de": "Die Abfahrt ist um acht Uhr.",
            "en": "The train leaves at eight."
          },
          {
            "speaker": "Lena",
            "de": "Acht Uhr ist früh! Ich stehe nie früh auf.",
            "en": "Eight is early! I never get up early."
          },
          {
            "speaker": "Tim",
            "de": "Ich fahre oft so früh. Wie oft fährt der Bus?",
            "en": "I often travel that early. How often does the bus run?"
          },
          {
            "speaker": "Lena",
            "de": "Jede Stunde. Jetzt die Abfahrt: Der Bus fährt um halb acht.",
            "en": "Every hour. Now the departure time: the bus leaves at half past seven."
          },
          {
            "speaker": "Tim",
            "de": "Der Bus braucht zehn Minuten. Ich bin manchmal zehn Minuten zu spät.",
            "en": "The bus takes ten minutes. Sometimes I am ten minutes late."
          },
          {
            "speaker": "Lena",
            "de": "Dann sind wir früh am Bahnhof. Wohin fahren wir in den Ferien?",
            "en": "Then we’ll be at the station early. Where are we going in the holidays?"
          },
          {
            "speaker": "Tim",
            "de": "Bald nach Italien. Ich fahre im Urlaub wieder mit dem Zug.",
            "en": "To Italy soon. I’m taking the train again on holiday."
          }
        ]
      },
      "pretest": {
        "promptDe": "Fragen Sie nach der Abfahrt des Zuges.",
        "promptEn": "Ask when the train leaves.",
        "model": "Wann fährt der Zug ab?",
        "accepted": [
          "Wann",
          "Um wie viel Uhr"
        ]
      },
      "notice": {
        "title": "W-Fragen: das Fragewort steht vorn",
        "bodyDe": "W-Frage: Das Fragewort steht vorn. Das Verb folgt direkt: **Wann** fährt der Zug ab? Wer fragt nach der Person, **was** nach der Sache, wo nach dem Ort, **wohin** nach der Richtung, warum nach dem Grund, wie viel nach der Menge, wie lange nach der Dauer. **Wie oft** fragt nach der Häufigkeit. Höflich: **Ich würde gern** mitkommen.",
        "bodyEn": "In a W-question, the question word comes first and the verb follows: **Wann** fährt der Zug ab? Wer asks about a person, **was** about a thing, wo about a place, **wohin** about a direction, warum about a reason, wie viel about a quantity and wie lange about duration. **Wie oft** asks about frequency. Politely: **Ich würde gern** mitkommen (I would like to come along).",
        "examples": [
          "Ich würde gern mitkommen. Wann fährt der Zug ab?",
          "Ich fahre oft so früh. Wie oft fährt der Bus?"
        ],
        "ruleSlug": "question-words",
        "bodyAr": "تأتي أداة الاستفهام في أول الجملة، ثم يأتي الفعل مباشرةً: Wann fährt der Zug ab? نسأل عن الشخص بـ wer، وعن الشيء بـ was، وعن المكان بـ wo، وعن الاتجاه بـ wohin، وعن السبب بـ warum، وعن الكمية بـ wie viel، وعن المدة بـ wie lange، وعن التكرار بـ wie oft. وللتعبير عن رغبة بأدب: Ich würde gern mitkommen، أي أود أن أرافقكم."
      },
      "phonetik": {
        "focus": "Fallende Melodie in diesen W-Fragen",
        "items": [
          "WANN fährt der Zug ab?↘",
          "Um wie viel UHR fährt der Zug?↘",
          "Wie OFT fährt der Bus?↘"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          2,
          5
        ]
      },
      "sprechen": {
        "readAloud": [
          1,
          4
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Fragen Sie am Schalter nach dem Zug: Wann? Wohin? Wie lange?",
          "promptEn": "Ask at the ticket desk about the train: when? where to? how long?",
          "hintWords": [
            "wann",
            "wohin",
            "der Fahrplan"
          ],
          "anrede": "Sie",
          "missionOrder": 11
        }
      },
      "schreiben": {
        "kind": "formular",
        "taskKey": "a12-l05",
        "taskDe": "Tim Berger fährt am Samstag zum Konzert nach Köln. Der Zug fährt um 8 Uhr. Er bleibt zwei Tage. Füllen Sie die Anmeldung für die Fahrt zum Konzert aus.",
        "taskEn": "Tim Berger is going to a concert in Cologne on Saturday. The train leaves at 8 and he is staying two days. Fill in the registration form for the trip to the concert.",
        "fields": [
          "Familienname",
          "Vorname",
          "Tag",
          "Uhrzeit",
          "Unterschrift"
        ],
        "minWords": 5,
        "maxWords": 40,
        "sample": "Familienname: Berger / Vorname: Tim / Tag: Samstag / Uhrzeit: 8 Uhr / Unterschrift: T. Berger"
      },
      "links": {
        "listeningExercise": 4,
        "readingOrder": 6
      },
      "practiceRule": {
        "topics": [
          "question-words",
          "basic-sentence-structure"
        ],
        "typedMin": 3
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 17,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "f83cc466-8786-4551-9503-76694340a72c",
              "ich würde gern",
              "c4e66eae-5ae1-4e92-94fe-7dba0a1c6269",
              "4416d7a3-6e8f-47c2-b5f0-28a377bd507f",
              "f53ef92d-3fb0-4776-ad6e-f5596eb510a0",
              "654ab276-e58b-4ef1-a4fc-fa7d716a8039",
              "d7e01d71-6baf-425e-9b6c-8c9f0071dfc2",
              "925e1016-9fb3-42f6-99b5-2e1b82c771c9",
              "b36c2b8c-7a0e-4542-8df9-8be83aab3195",
              "ad917256-a010-4a24-9fe2-8854985fb7eb",
              "e3333a7e-6372-4006-a260-05f356b95ed0",
              "345bd31e-1077-4cdf-8845-c1ecaab2de03",
              "3f6463b5-cb47-4ed2-882b-50eb2c80bdd9",
              "95721d1b-ebbc-48a5-982c-254c78293732",
              "52f2ad78-3002-412f-ac0d-42616c8c573f",
              "9510b1b9-49cd-4235-9c0e-9c49e6cb7fd2",
              "1689cbe4-dc7d-4a43-9cd3-b19c5a1874be"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "5f448337",
            "meaning": {
              "promptDe": "Wohin möchte Tim am Samstag? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Tim want to go on Saturday? Choose the meaning.",
              "options": [
                "To the concert in Cologne.",
                "To the cinema in Bremen.",
                "To the station in Bremen."
              ],
              "optionsDe": [
                "Zum Konzert nach Köln.",
                "Ins Kino nach Bremen.",
                "Zum Bahnhof in Bremen."
              ],
              "answer": "To the concert in Cologne."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "9869ab2e",
            "meaning": {
              "promptDe": "Wann fährt der Zug ab? Wählen Sie die Bedeutung.",
              "promptEn": "When does the train leave? Choose the meaning.",
              "options": [
                "At seven.",
                "At eight.",
                "At ten."
              ],
              "optionsDe": [
                "Um sieben Uhr.",
                "Um acht Uhr.",
                "Um zehn Uhr."
              ],
              "answer": "At eight."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "db1104f6",
            "meaning": {
              "promptDe": "Wie oft steht Lena früh auf? Wählen Sie die Bedeutung.",
              "promptEn": "How often does Lena get up early? Choose the meaning.",
              "options": [
                "Every day.",
                "Often.",
                "Never."
              ],
              "optionsDe": [
                "Jeden Tag.",
                "Oft.",
                "Nie."
              ],
              "answer": "Never."
            },
            "say": {
              "line": 4
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "942f011e",
            "meaning": {
              "promptDe": "Wie lange braucht der Bus? Wählen Sie die Bedeutung.",
              "promptEn": "How long does the bus take? Choose the meaning.",
              "options": [
                "Ten minutes.",
                "An hour.",
                "Two days."
              ],
              "optionsDe": [
                "Zehn Minuten.",
                "Eine Stunde.",
                "Zwei Tage."
              ],
              "answer": "Ten minutes."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "a141b237",
            "meaning": {
              "promptDe": "Wohin fahren sie in den Ferien? Wählen Sie die Bedeutung.",
              "promptEn": "Where are they going in the holidays? Choose the meaning.",
              "options": [
                "To Italy.",
                "To Cologne.",
                "To Bremen."
              ],
              "optionsDe": [
                "Nach Italien.",
                "Nach Köln.",
                "Nach Bremen."
              ],
              "answer": "To Italy."
            },
            "say": {
              "line": 8
            }
          }
        ],
        "read": {
          "titleDe": "Lenas Nachricht an Tim",
          "titleEn": "Lena’s message to Tim",
          "instructionDe": "Lesen Sie Lenas Nachricht. Beantworten Sie die zwei Fragen.",
          "instructionEn": "Read Lena's message. Answer the two questions.",
          "text": "Hallo Tim! Bald sind Ferien. Ich habe jetzt Urlaub. In den Ferien mache ich wieder einen Ausflug nach Köln. Am Sonntag gehe ich ins Kino. Der Bus fährt um vier Uhr. Der Film ist um fünf Uhr. Ich fahre manchmal mit dem Zug. Am Sonntag fahre ich mit dem Bus. Möchtest du mitkommen? Lena",
          "questions": [
            {
              "promptDe": "Wann fährt der Bus in Lenas Nachricht? Wählen Sie die Antwort.",
              "promptEn": "When does the bus leave in Lena’s message? Choose the answer.",
              "options": [
                "At five.",
                "At four.",
                "At seven."
              ],
              "optionsDe": [
                "Um fünf Uhr.",
                "Um vier Uhr.",
                "Um sieben Uhr."
              ],
              "answer": "At four.",
              "explanationDe": "Lena schreibt: Der Bus fährt um vier Uhr. Der Film ist um fünf Uhr.",
              "explanationEn": "Lena writes that the bus leaves at four. The film is at five."
            },
            {
              "promptDe": "Wie fährt Lena manchmal? Wählen Sie die Antwort.",
              "promptEn": "How does Lena sometimes travel? Choose the answer.",
              "options": [
                "By train.",
                "By bus.",
                "On foot."
              ],
              "optionsDe": [
                "Mit dem Zug.",
                "Mit dem Bus.",
                "Zu Fuß."
              ],
              "answer": "By train.",
              "explanationDe": "In der Nachricht steht: Ich fahre manchmal mit dem Zug.",
              "explanationEn": "Lena writes that she sometimes goes by train."
            }
          ]
        },
        "check": {
          "partner": "Frau Fischer",
          "open": {
            "de": "Sie planen mit Frau Fischer einen Ausflug. Lesen Sie Ihre Angaben und antworten Sie mit eigenen Worten.",
            "en": "You are planning an outing with Ms Fischer. Read your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben nach der Abfahrt gefragt, die Uhrzeiten genannt, über Ihre Gewohnheiten gesprochen und einen Vorschlag für beide gemacht.",
            "en": "You asked about departures, gave the times, described your travel habits and made a suggestion for both of you."
          },
          "shown": [
            {
              "de": "Ich kann mit einer W-Frage nach der Abfahrt fragen.",
              "en": "I can use a W-question to ask when a service leaves."
            },
            {
              "de": "Ich kann mit einer vorgegebenen Uhrzeit sagen, wann ein Zug oder ein Bus fährt.",
              "en": "I can use a given time to say when a train or bus leaves."
            },
            {
              "de": "Ich kann sagen, wie oft ich mit einem Verkehrsmittel fahre.",
              "en": "I can say how often I use a means of transport."
            },
            {
              "de": "Ich kann einen Vorschlag für eine gemeinsame Unternehmung an einem bestimmten Tag machen.",
              "en": "I can suggest an activity to do together on a given day."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Wann und um wie viel Uhr",
                "en": "Part 1: when and at what time"
              }
            ],
            [
              {
                "de": "Teil 1: die Abfahrt und die Uhrzeit",
                "en": "Part 1: departures and times"
              }
            ],
            [
              {
                "de": "Teil 1: wie oft, oft und nie",
                "en": "Part 1: how often, often and never"
              }
            ],
            [
              {
                "de": "Teil 2: einen Vorschlag machen",
                "en": "Part 2: making a suggestion"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag! Wir fahren mit dem Zug nach Köln. Ich habe den Fahrplan.",
                "en": "Good day. We are taking the train to Cologne. I have the timetable."
              },
              "taskDe": "Fragen Sie mit einem Fragewort nach der Abfahrt. Zug nach Köln.",
              "taskEn": "Use a W-question to ask when the train to Cologne leaves.",
              "meaning": {
                "domain": "weekend",
                "act": "askDeparture",
                "vehicle": "Zug",
                "destination": "Köln",
                "prep": "nach"
              },
              "accepted": [
                "Wann fährt der Zug nach Köln ab?"
              ],
              "example": "Wann fährt der Zug nach Köln ab?",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag! Wir fahren mit dem Zug nach Bremen. Ich habe den Fahrplan.",
                    "en": "Good day. We are taking the train to Bremen. I have the timetable."
                  },
                  "taskDe": "Fragen Sie mit einem Fragewort nach der Abfahrt. Zug nach Bremen.",
                  "taskEn": "Use a W-question to ask when the train to Bremen leaves.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "askDeparture",
                    "vehicle": "Zug",
                    "destination": "Bremen",
                    "prep": "nach"
                  },
                  "accepted": [
                    "Um wie viel Uhr fährt der Zug nach Bremen?"
                  ],
                  "example": "Um wie viel Uhr fährt der Zug nach Bremen?"
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Hier steht die Abfahrt. Wann fährt der Zug?",
                "en": "Here is the departure time. When does the train leave?"
              },
              "taskDe": "Ihre Angabe: Zug nach Köln, 08:00 Uhr. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: train to Cologne, 08:00. Answer in one sentence.",
              "meaning": {
                "domain": "weekend",
                "act": "departure",
                "vehicle": "Zug",
                "destination": "Köln",
                "prep": "nach",
                "minutes": 480,
                "oneSentence": true
              },
              "accepted": [
                "Der Zug fährt um acht Uhr ab."
              ],
              "example": "Der Zug fährt um acht Uhr ab.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Hier steht die Abfahrt. Wann fährt der Zug?",
                    "en": "Here is the departure time. When does the train leave?"
                  },
                  "taskDe": "Ihre Angabe: Zug nach Bremen, 10:00 Uhr. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: train to Bremen, 10:00. Answer in one sentence.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "departure",
                    "vehicle": "Zug",
                    "destination": "Bremen",
                    "prep": "nach",
                    "minutes": 600,
                    "oneSentence": true
                  },
                  "accepted": [
                    "Der Zug fährt um zehn Uhr."
                  ],
                  "example": "Der Zug fährt um zehn Uhr."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Wir fahren mit dem Bus zum Bahnhof. Die Abfahrt steht auch hier.",
                "en": "We take the bus to the station. Its departure time is here as well."
              },
              "taskDe": "Fragen Sie mit einem Fragewort nach der Abfahrt. Bus zum Bahnhof.",
              "taskEn": "Use a W-question to ask when the bus to the station leaves.",
              "meaning": {
                "domain": "weekend",
                "act": "askDeparture",
                "vehicle": "Bus",
                "destination": "Bahnhof",
                "prep": "zu"
              },
              "accepted": [
                "Wann fährt der Bus zum Bahnhof?"
              ],
              "example": "Wann fährt der Bus zum Bahnhof?",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Wir fahren mit dem Bus zum Museum. Die Abfahrt steht auch hier.",
                    "en": "We take the bus to the museum. Its departure time is here as well."
                  },
                  "taskDe": "Fragen Sie mit einem Fragewort nach der Abfahrt. Bus zum Museum.",
                  "taskEn": "Use a W-question to ask when the bus to the museum leaves.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "askDeparture",
                    "vehicle": "Bus",
                    "destination": "Museum",
                    "prep": "zu"
                  },
                  "accepted": [
                    "Um wie viel Uhr fährt der Bus zum Museum?"
                  ],
                  "example": "Um wie viel Uhr fährt der Bus zum Museum?"
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Hier ist die Abfahrt. Wann fährt der Bus?",
                "en": "Here is the departure time. When does the bus leave?"
              },
              "taskDe": "Ihre Angabe: Bus zum Bahnhof, 07:30 Uhr. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: bus to the station, 07:30. Answer in one sentence.",
              "meaning": {
                "domain": "weekend",
                "act": "departure",
                "vehicle": "Bus",
                "destination": "Bahnhof",
                "prep": "zu",
                "minutes": 450,
                "oneSentence": true
              },
              "accepted": [
                "Der Bus fährt um halb acht."
              ],
              "example": "Der Bus fährt um halb acht.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Hier ist die Abfahrt. Wann fährt der Bus?",
                    "en": "Here is the departure time. When does the bus leave?"
                  },
                  "taskDe": "Ihre Angabe: Bus zum Museum, 11:00 Uhr. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: bus to the museum, 11:00. Answer in one sentence.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "departure",
                    "vehicle": "Bus",
                    "destination": "Museum",
                    "prep": "zu",
                    "minutes": 660,
                    "oneSentence": true
                  },
                  "accepted": [
                    "Der Bus fährt um elf Uhr."
                  ],
                  "example": "Der Bus fährt um elf Uhr."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Wie oft fahren Sie mit dem Zug?",
                "en": "How often do you take the train?"
              },
              "taskDe": "Ihre Angabe: Zug, oft. Sagen Sie, wie oft Sie mit dem Zug fahren.",
              "taskEn": "Your fact: train, often. Say how often you take the train.",
              "meaning": {
                "domain": "weekend",
                "act": "habit",
                "vehicle": "Zug",
                "frequency": "oft"
              },
              "accepted": [
                "Ich fahre oft mit dem Zug."
              ],
              "example": "Ich fahre oft mit dem Zug.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Wie oft fahren Sie mit dem Bus?",
                    "en": "How often do you take the bus?"
                  },
                  "taskDe": "Ihre Angabe: Bus, manchmal. Sagen Sie, wie oft Sie mit dem Bus fahren.",
                  "taskEn": "Your fact: bus, sometimes. Say how often you take the bus.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "habit",
                    "vehicle": "Bus",
                    "frequency": "manchmal"
                  },
                  "accepted": [
                    "Manchmal fahre ich mit dem Bus."
                  ],
                  "example": "Manchmal fahre ich mit dem Bus."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Gut, jetzt haben wir die Zeiten. Was machen wir am Samstag?",
                "en": "Good, now we have the times. What shall we do on Saturday?"
              },
              "taskDe": "Machen Sie einen Vorschlag für Sie beide. Ihre Angaben: Samstag, Konzert.",
              "taskEn": "Make a suggestion for both of you. Your facts: Saturday, concert.",
              "meaning": {
                "domain": "weekend",
                "act": "propose",
                "day": "Samstag",
                "activity": "Konzert"
              },
              "accepted": [
                "Gehen wir am Samstag zusammen zum Konzert?"
              ],
              "example": "Gehen wir am Samstag zusammen zum Konzert?",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Gut, jetzt haben wir die Zeiten. Was machen wir am Sonntag?",
                    "en": "Good, now we have the times. What shall we do on Sunday?"
                  },
                  "taskDe": "Machen Sie einen Vorschlag für Sie beide. Ihre Angaben: Sonntag, Ausflug.",
                  "taskEn": "Make a suggestion for both of you. Your facts: Sunday, outing.",
                  "meaning": {
                    "domain": "weekend",
                    "act": "propose",
                    "day": "Sonntag",
                    "activity": "Ausflug"
                  },
                  "accepted": [
                    "Wollen wir am Sonntag zusammen einen Ausflug machen?"
                  ],
                  "example": "Wollen wir am Sonntag zusammen einen Ausflug machen?"
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 6 geht Ana in die Praxis. Ihr Hals tut weh.",
        "en": "In Lektion 6, Ana goes to the doctor. Her throat hurts."
      }
    },
    {
      "nr": 6,
      "id": "a1.2-l06",
      "slug": "in-der-arztpraxis",
      "title": "In der Arztpraxis",
      "situation": "Gesundheit, Körper und der Arzt",
      "handlungsfeld": "Gesundheit: Beschwerden nennen und Rat verstehen",
      "canDo": [
        "Ich kann sagen, was mir wehtut.",
        "Ich kann Körperteile wie Kopf und Hals nennen.",
        "Ich kann in der Praxis nach einem Termin fragen.",
        "Ich kann verstehen, wann ich eine Tablette nehmen soll."
      ],
      "examTeile": [
        "Sprechen Teil 3",
        "Schreiben Teil 2"
      ],
      "grammarSlugs": [
        "stem-changing-verbs",
        "basic-sentence-structure"
      ],
      "primarySlug": "stem-changing-verbs",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "der Kopf",
          "word": "Kopf",
          "article": "der",
          "plural": "Köpfe",
          "en": "head",
          "wordId": "21f8773e-1d39-445f-9d7e-b00f8efc6e0d"
        },
        {
          "de": "der Hals",
          "word": "Hals",
          "article": "der",
          "plural": "Hälse",
          "en": "neck, throat",
          "wordId": "08422dbf-347a-47c1-b3d6-7d565b49362e"
        },
        {
          "de": "der Bauch",
          "word": "Bauch",
          "article": "der",
          "plural": "Bäuche",
          "en": "belly, stomach",
          "wordId": "24c34d7f-beaf-4d7b-b1ef-bdcec5250b78"
        },
        {
          "de": "der Rücken",
          "word": "Rücken",
          "article": "der",
          "plural": "Rücken",
          "en": "back",
          "wordId": "338bc35e-06c7-4614-98d7-f2fbcb6369ee"
        },
        {
          "de": "die Hand",
          "word": "Hand",
          "article": "die",
          "plural": "Hände",
          "en": "hand",
          "wordId": "e20f412a-587a-4894-9320-62db71b0f88a"
        },
        {
          "de": "der Fuß",
          "word": "Fuß",
          "article": "der",
          "plural": "Füße",
          "en": "foot",
          "wordId": "dbc2e7fd-17a2-4ff3-b589-a4cb6f8ee65d"
        },
        {
          "de": "das Auge",
          "word": "Auge",
          "article": "das",
          "plural": "Augen",
          "en": "eye",
          "wordId": "eaf9c7c0-45d1-464c-a1c6-1ac2ac77731b"
        },
        {
          "de": "der Zahn",
          "word": "Zahn",
          "article": "der",
          "plural": "Zähne",
          "en": "tooth",
          "wordId": "3f4c6a8d-ed4d-46f2-aac9-ec4260e084d2"
        },
        {
          "de": "die Kopfschmerzen",
          "word": "Kopfschmerzen",
          "article": "die",
          "plural": "—",
          "en": "headache (pl.)",
          "wordId": "574ced72-4355-4245-bde7-b4dff61318fd"
        },
        {
          "de": "das Fieber",
          "word": "Fieber",
          "article": "das",
          "plural": "—",
          "en": "fever",
          "wordId": "1cc46ae8-3a05-48d4-8436-b3d6d488d8de"
        },
        {
          "de": "die Erkältung",
          "word": "Erkältung",
          "article": "die",
          "plural": "Erkältungen",
          "en": "cold (illness)",
          "wordId": "a1f9804e-af57-4bdf-a829-6fa560f1948d"
        },
        {
          "de": "die Tablette",
          "word": "Tablette",
          "article": "die",
          "plural": "Tabletten",
          "en": "tablet, pill",
          "wordId": "380367a8-d8b8-40e5-a6c4-889fff19337b"
        },
        {
          "de": "die Praxis",
          "word": "Praxis",
          "article": "die",
          "plural": "Praxen",
          "en": "doctor’s practice",
          "wordId": "11395bb1-1b3b-4684-8302-f8d125e9666c"
        },
        {
          "de": "die Versichertenkarte",
          "word": "Versichertenkarte",
          "article": "die",
          "plural": "Versichertenkarten",
          "en": "health insurance card",
          "wordId": "87bb8fdf-2d08-4177-8695-38949bd4fd43"
        },
        {
          "de": "gesund",
          "word": "gesund",
          "article": null,
          "plural": null,
          "en": "healthy",
          "wordId": "9d6b775f-c800-4635-a927-84d396e4588e"
        },
        {
          "de": "wehtun",
          "word": "wehtun",
          "article": null,
          "plural": null,
          "en": "to hurt",
          "wordId": "79a1905a-16c7-4928-a094-6ff4b97b5a3d"
        },
        {
          "de": "nehmen",
          "word": "nehmen",
          "article": null,
          "plural": null,
          "en": "to take (er nimmt)",
          "wordId": "49f9ed42-7512-49bf-9606-2186311f04c0"
        },
        {
          "de": "helfen",
          "word": "helfen",
          "article": null,
          "plural": null,
          "en": "to help (er hilft)",
          "wordId": "6b6abaa2-a1ac-40e7-a07d-a583f403067f"
        },
        {
          "de": "sehen",
          "word": "sehen",
          "article": null,
          "plural": null,
          "en": "to see (er sieht)",
          "wordId": "549cdf79-b797-4410-b3b7-eb0fe90cc476"
        }
      ],
      "dialog": {
        "title": "Der Hals tut weh",
        "setting": "Ana ist in der Praxis. Frau Berger ist Ärztin.",
        "lines": [
          {
            "speaker": "Frau Berger",
            "de": "Guten Tag, Frau Chakiri. Was tut Ihnen weh?",
            "en": "Good day, Ms Chakiri. What hurts?"
          },
          {
            "speaker": "Ana",
            "de": "Mein Hals tut weh, der Kopf und der Bauch auch.",
            "en": "My throat hurts, my head and my stomach too."
          },
          {
            "speaker": "Frau Berger",
            "de": "Haben Sie Fieber oder eine Erkältung?",
            "en": "Do you have a fever or a cold?"
          },
          {
            "speaker": "Ana",
            "de": "Nein. Ich schlafe nicht gut, denn mein Hals tut weh.",
            "en": "No. I am not sleeping well, because my throat hurts."
          },
          {
            "speaker": "Frau Berger",
            "de": "Sie nehmen eine Tablette. Die Tablette hilft gegen Kopfschmerzen.",
            "en": "You take a tablet. The tablet helps against headaches."
          },
          {
            "speaker": "Ana",
            "de": "Isst man zuerst? Und wie oft nimmt man die Tablette?",
            "en": "Does one eat first? And how often does one take the tablet?"
          },
          {
            "speaker": "Frau Berger",
            "de": "Ja. Jeden Morgen und jeden Abend. Wer krank ist, schläft viel.",
            "en": "Yes. Every morning and every evening. Whoever is ill sleeps a lot."
          },
          {
            "speaker": "Ana",
            "de": "Und mein Auge? Der Zahn und der Rücken tun nicht weh.",
            "en": "And my eye? My tooth and my back do not hurt."
          },
          {
            "speaker": "Frau Berger",
            "de": "Ihr Auge ist gesund. Die Hand und der Fuß sehen gut aus.",
            "formalAddress": true,
            "en": "Your eye is healthy. The hand and the foot look fine."
          },
          {
            "speaker": "Ana",
            "de": "Danke. Ich bin krank. Hier ist meine Versichertenkarte für die Praxis.",
            "en": "Thank you. I am ill. Here is my health insurance card for the practice."
          }
        ],
        "settingEn": "Ana is at the medical practice. Ms Berger is the doctor."
      },
      "pretest": {
        "promptDe": "Sagen Sie in einem Satz, was Ihnen wehtut.",
        "promptEn": "Say in one sentence what hurts.",
        "model": "Mein Kopf tut weh.",
        "accepted": [
          "Mein Kopf tut weh",
          "Mein Hals tut weh",
          "Ich habe Fieber",
          "Ich habe Kopfschmerzen"
        ]
      },
      "notice": {
        "title": "Verben mit Vokalwechsel",
        "bodyDe": "Einige Verben ändern im Präsens den Stammvokal, aber nur in der 2. und 3. Person Singular: nehmen → man **nimmt**, helfen → sie **hilft**, essen → man **isst**, schlafen → wer **schläft**. Bei ich, wir, ihr und Sie bleibt der Vokal: ich **schlafe**, Sie **nehmen**. Den Grund nennt **denn**, das Verb bleibt auf Position 2.",
        "bodyEn": "Some verbs change their stem vowel in the present tense, but only in the second and third person singular (du and er/sie/es): nehmen → man **nimmt**, helfen → sie **hilft**, essen → man **isst**, schlafen → wer **schläft**. With ich, wir, ihr and Sie the vowel stays: ich **schlafe**, Sie **nehmen**. **denn** (because) gives the reason, and the verb stays in position 2.",
        "examples": [
          "Sie nehmen eine Tablette. Die Tablette hilft gegen Kopfschmerzen.",
          "Ihr Auge ist gesund. Die Hand und der Fuß sehen gut aus."
        ],
        "ruleSlug": "stem-changing-verbs",
        "bodyAr": "تتغير حركة جذر بعض الأفعال في المضارع مع du وer/sie/es: من nehmen نقول man nimmt، ومن helfen نقول sie hilft، ومن essen نقول man isst، ومن schlafen نقول wer schläft. تبقى حركة الجذر مع ich وwir وihr وSie: ich schlafe وSie nehmen. بعد denn يأتي ترتيب الجملة الرئيسية، والفعل في الموقع الثاني."
      },
      "phonetik": {
        "focus": "Der Umlaut ä in schlafen – schläft",
        "items": [
          "ich SCHLA-fe",
          "er SCHLÄFT",
          "er NIMMT"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          3
        ]
      },
      "sprechen": {
        "readAloud": [
          4,
          8
        ],
        "open": {
          "teil": "Sprechen Teil 3",
          "promptDe": "Melden Sie sich in der Praxis an und bitten Sie um einen Termin.",
          "promptEn": "Register at the doctor's practice and ask for an appointment.",
          "hintWords": [
            "die Praxis",
            "wehtun",
            "die Versichertenkarte"
          ],
          "anrede": "Sie",
          "missionOrder": 1
        }
      },
      "schreiben": {
        "kind": "mitteilung",
        "taskKey": "a12-l06",
        "taskDe": "Sie sind krank. Sie kommen heute nicht in die Praxis. Schreiben Sie der Praxis eine kurze Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.",
        "taskEn": "You are ill and cannot come to the practice today. Write the practice a short message. Open with a greeting and close with a sign-off. Cover three points: why you are writing; what hurts; your question about a new appointment.",
        "leitpunkte": [
          "Warum Sie schreiben",
          "Was Ihnen wehtut",
          "Ihre Frage nach einem neuen Termin"
        ],
        "minWords": 25,
        "maxWords": 45,
        "sample": "Sehr geehrte Damen und Herren, ich bin krank. Ich komme heute nicht. Mein Hals tut weh und ich habe Fieber. Wann ist ein Termin frei? Viele Grüße, Ana Chakiri"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": null
      },
      "practiceRule": {
        "topics": [
          "stem-changing-verbs"
        ],
        "typedMin": 4,
        "mustCover": [
          "denn"
        ]
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 19,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "21f8773e-1d39-445f-9d7e-b00f8efc6e0d",
              "08422dbf-347a-47c1-b3d6-7d565b49362e",
              "24c34d7f-beaf-4d7b-b1ef-bdcec5250b78",
              "338bc35e-06c7-4614-98d7-f2fbcb6369ee",
              "e20f412a-587a-4894-9320-62db71b0f88a",
              "dbc2e7fd-17a2-4ff3-b589-a4cb6f8ee65d",
              "eaf9c7c0-45d1-464c-a1c6-1ac2ac77731b",
              "3f4c6a8d-ed4d-46f2-aac9-ec4260e084d2",
              "574ced72-4355-4245-bde7-b4dff61318fd",
              "1cc46ae8-3a05-48d4-8436-b3d6d488d8de",
              "a1f9804e-af57-4bdf-a829-6fa560f1948d",
              "380367a8-d8b8-40e5-a6c4-889fff19337b",
              "11395bb1-1b3b-4684-8302-f8d125e9666c",
              "87bb8fdf-2d08-4177-8695-38949bd4fd43",
              "9d6b775f-c800-4635-a927-84d396e4588e",
              "79a1905a-16c7-4928-a094-6ff4b97b5a3d",
              "49f9ed42-7512-49bf-9606-2186311f04c0",
              "6b6abaa2-a1ac-40e7-a07d-a583f403067f",
              "549cdf79-b797-4410-b3b7-eb0fe90cc476"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "cd02dcee",
            "meaning": {
              "promptDe": "Was tut Ana weh? Wählen Sie die Bedeutung.",
              "promptEn": "What hurts Ana? Choose the meaning.",
              "options": [
                "Her back, foot and hand.",
                "Her throat, head and stomach.",
                "Her eye and tooth."
              ],
              "optionsDe": [
                "Der Rücken, der Fuß und die Hand.",
                "Der Hals, der Kopf und der Bauch.",
                "Das Auge und der Zahn."
              ],
              "answer": "Her throat, head and stomach."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "74e441d8",
            "meaning": {
              "promptDe": "Warum schläft Ana nicht gut? Wählen Sie die Bedeutung.",
              "promptEn": "Why is Ana not sleeping well? Choose the meaning.",
              "options": [
                "Her throat hurts.",
                "She has a fever.",
                "Her back hurts."
              ],
              "optionsDe": [
                "Ihr Hals tut weh.",
                "Sie hat Fieber.",
                "Ihr Rücken tut weh."
              ],
              "answer": "Her throat hurts."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "54172aeb",
            "meaning": {
              "promptDe": "Wogegen hilft die Tablette im Dialog? Wählen Sie die Bedeutung.",
              "promptEn": "What does the tablet help with in the dialogue? Choose the meaning.",
              "options": [
                "A cold.",
                "A stomach ache.",
                "A headache."
              ],
              "optionsDe": [
                "Gegen eine Erkältung.",
                "Gegen Bauchschmerzen.",
                "Gegen Kopfschmerzen."
              ],
              "answer": "A headache."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "b5aff8af",
            "meaning": {
              "promptDe": "Wann nimmt Ana die Tablette im Dialog? Wählen Sie die Bedeutung.",
              "promptEn": "When does Ana take the tablet in the dialogue? Choose the meaning.",
              "options": [
                "Every morning and every evening.",
                "Every morning only.",
                "Every evening only."
              ],
              "optionsDe": [
                "Jeden Morgen und jeden Abend.",
                "Nur jeden Morgen.",
                "Nur jeden Abend."
              ],
              "answer": "Every morning and every evening."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "6931be8a",
            "meaning": {
              "promptDe": "Was hat Ana für die Praxis? Wählen Sie die Bedeutung.",
              "promptEn": "What does Ana have for the practice? Choose the meaning.",
              "options": [
                "Her ticket.",
                "Her health insurance card.",
                "Her bill."
              ],
              "optionsDe": [
                "Ihre Fahrkarte.",
                "Ihre Versichertenkarte.",
                "Ihre Rechnung."
              ],
              "answer": "Her health insurance card."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht an Lena",
          "titleEn": "Ana’s message to Lena",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message. Answer two questions.",
          "text": "Hallo Lena! Mein Rücken tut weh. Ich bin heute in der Praxis. Ich lerne viel am Computer. Da kann der Rücken wehtun. Ich habe kein Fieber. Frau Berger kann mir helfen. Ich habe einen Termin um zehn Uhr. Viele Grüße, Ana",
          "questions": [
            {
              "promptDe": "Was tut Ana heute weh? Wählen Sie die Antwort.",
              "promptEn": "What hurts Ana today? Choose the answer.",
              "options": [
                "Her foot.",
                "Her back.",
                "Her hand."
              ],
              "optionsDe": [
                "Der Fuß.",
                "Der Rücken.",
                "Die Hand."
              ],
              "answer": "Her back.",
              "explanationDe": "Ana schreibt: Mein Rücken tut weh.",
              "explanationEn": "Ana writes that her back hurts."
            },
            {
              "promptDe": "Wann ist Anas Termin? Wählen Sie die Antwort.",
              "promptEn": "When is Ana’s appointment? Choose the answer.",
              "options": [
                "At nine.",
                "At ten.",
                "At eleven."
              ],
              "optionsDe": [
                "Um neun Uhr.",
                "Um zehn Uhr.",
                "Um elf Uhr."
              ],
              "answer": "At ten.",
              "explanationDe": "Ana schreibt: Ich habe einen Termin um zehn Uhr.",
              "explanationEn": "Ana writes that her appointment is at ten."
            }
          ]
        },
        "check": {
          "partner": "Frau Berger",
          "open": {
            "de": "Sie sind in der Praxis. Sprechen Sie mit Frau Berger. Lesen Sie Ihre Angaben und antworten Sie mit eigenen Worten.",
            "en": "You are at the medical practice. Speak to Ms Berger. Read your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben Beschwerden beschrieben, auf die Frage nach der Versichertenkarte geantwortet, nach einem Termin gefragt und die angegebenen Zeiten für die Tablette genannt.",
            "en": "You described symptoms, responded when asked for your health insurance card, asked for an appointment and repeated the given times for the tablet."
          },
          "shown": [
            {
              "de": "Ich kann sagen, was mir wehtut und welches Symptom ich nicht habe.",
              "en": "I can say what hurts and which symptom I do not have."
            },
            {
              "de": "Ich kann ein Körperteil in einem Satz nennen.",
              "en": "I can name a body part in a sentence."
            },
            {
              "de": "Ich kann auf die Bitte um meine Versichertenkarte reagieren und nach einem Termin fragen.",
              "en": "I can respond when asked for my health insurance card and ask for an appointment."
            },
            {
              "de": "Ich kann die angegebenen Zeiten für die Tablette wiedergeben.",
              "en": "I can repeat the given times for the tablet."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Was tut weh?",
                "en": "Part 1: what hurts?"
              },
              {
                "de": "Teil 2: Kein Fieber",
                "en": "Part 2: no fever"
              }
            ],
            [
              {
                "de": "Teil 1: Was tut weh?",
                "en": "Part 1: what hurts?"
              }
            ],
            [
              {
                "de": "Teil 1: Die Versichertenkarte",
                "en": "Part 1: the health insurance card"
              },
              {
                "de": "Teil 3: Fragen in der Praxis",
                "en": "Part 3: questions at the practice"
              }
            ],
            [
              {
                "de": "Teil 1: Jeden Morgen und jeden Abend",
                "en": "Part 1: every morning and evening"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag. Was tut Ihnen weh?",
                "en": "Good day. What hurts?"
              },
              "taskDe": "Ihre Angabe: Kopf. Sagen Sie in einem Satz, was Ihnen wehtut.",
              "taskEn": "Your fact: head. Say what hurts in one sentence.",
              "meaning": {
                "domain": "practice",
                "act": "pain",
                "part": "Kopf",
                "oneSentence": true
              },
              "accepted": [
                "Mein Kopf tut weh."
              ],
              "example": "Mein Kopf tut weh.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag. Was tut Ihnen weh?",
                    "en": "Good day. What hurts?"
                  },
                  "taskDe": "Ihre Angabe: Hals. Sagen Sie in einem Satz, was Ihnen wehtut.",
                  "taskEn": "Your fact: throat. Say what hurts in one sentence.",
                  "meaning": {
                    "domain": "practice",
                    "act": "pain",
                    "part": "Hals",
                    "oneSentence": true
                  },
                  "accepted": [
                    "Mein Hals tut weh."
                  ],
                  "example": "Mein Hals tut weh."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Haben Sie Fieber?",
                "en": "Do you have a fever?"
              },
              "taskDe": "Ihre Angabe: kein Fieber. Antworten Sie auf die Frage.",
              "taskEn": "Your fact: no fever. Say that you do not have it.",
              "meaning": {
                "domain": "practice",
                "act": "absence",
                "symptom": "Fieber"
              },
              "accepted": [
                "Nein, ich habe kein Fieber."
              ],
              "example": "Nein, ich habe kein Fieber.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Haben Sie eine Erkältung?",
                    "en": "Do you have a cold?"
                  },
                  "taskDe": "Ihre Angabe: keine Erkältung. Antworten Sie auf die Frage.",
                  "taskEn": "Your fact: no cold. Say that you do not have it.",
                  "meaning": {
                    "domain": "practice",
                    "act": "absence",
                    "symptom": "Erkältung"
                  },
                  "accepted": [
                    "Nein, ich habe keine Erkältung."
                  ],
                  "example": "Nein, ich habe keine Erkältung."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Haben Sie Ihre Versichertenkarte?",
                "en": "Do you have your health insurance card?"
              },
              "taskDe": "Sagen Sie, dass Sie Ihre Versichertenkarte haben.",
              "taskEn": "Say that you have your health insurance card.",
              "meaning": {
                "domain": "practice",
                "act": "card",
                "confirm": true
              },
              "accepted": [
                "Ja, ich habe meine Versichertenkarte."
              ],
              "example": "Ja, ich habe meine Versichertenkarte.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Ihre Versichertenkarte, bitte.",
                    "en": "Your health insurance card, please."
                  },
                  "taskDe": "Zeigen Sie Ihre Versichertenkarte. Sagen Sie etwas dazu.",
                  "taskEn": "Show your health insurance card. Say something as you hand it over.",
                  "meaning": {
                    "domain": "practice",
                    "act": "card",
                    "confirm": false
                  },
                  "accepted": [
                    "Hier ist meine Versichertenkarte."
                  ],
                  "example": "Hier ist meine Versichertenkarte."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Sie brauchen einen Termin.",
                "en": "You need an appointment."
              },
              "taskDe": "Bitten Sie höflich um einen Termin.",
              "taskEn": "Ask politely for an appointment.",
              "meaning": {
                "domain": "practice",
                "act": "appointment"
              },
              "accepted": [
                "Wann ist ein Termin frei?"
              ],
              "example": "Wann ist ein Termin frei?",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Heute ist kein Termin frei.",
                    "en": "There are no appointments today."
                  },
                  "taskDe": "Bitten Sie höflich um einen Termin für morgen.",
                  "taskEn": "Ask politely for an appointment tomorrow.",
                  "meaning": {
                    "domain": "practice",
                    "act": "appointment",
                    "day": "morgen"
                  },
                  "accepted": [
                    "Ist morgen ein Termin frei?"
                  ],
                  "example": "Ist morgen ein Termin frei?"
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Für Ana: Die Tablette. Jeden Morgen und jeden Abend.",
                "en": "For Ana: the tablet. Every morning and every evening."
              },
              "taskDe": "Sagen Sie, wann Ana die Tablette nimmt.",
              "taskEn": "Say when Ana takes the tablet.",
              "meaning": {
                "domain": "practice",
                "act": "schedule",
                "parts": [
                  "morgen",
                  "abend"
                ]
              },
              "accepted": [
                "Ana nimmt die Tablette jeden Morgen und jeden Abend."
              ],
              "example": "Ana nimmt die Tablette jeden Morgen und jeden Abend.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Für Ana: Die Tablette. Jeden Abend.",
                    "en": "For Ana: the tablet. Every evening."
                  },
                  "taskDe": "Sagen Sie, wann Ana die Tablette nimmt.",
                  "taskEn": "Say when Ana takes the tablet.",
                  "meaning": {
                    "domain": "practice",
                    "act": "schedule",
                    "parts": [
                      "abend"
                    ]
                  },
                  "accepted": [
                    "Ana nimmt die Tablette jeden Abend."
                  ],
                  "example": "Ana nimmt die Tablette jeden Abend."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Was tut Ihnen noch weh?",
                "en": "What else hurts?"
              },
              "taskDe": "Ihre Angabe: Fuß. Sagen Sie in einem Satz, was Ihnen wehtut.",
              "taskEn": "Your fact: foot. Say what hurts in one sentence.",
              "meaning": {
                "domain": "practice",
                "act": "pain",
                "part": "Fuß",
                "oneSentence": true
              },
              "accepted": [
                "Mein Fuß tut weh."
              ],
              "example": "Mein Fuß tut weh.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Was tut Ihnen noch weh?",
                    "en": "What else hurts?"
                  },
                  "taskDe": "Ihre Angabe: Hände. Sagen Sie in einem Satz, was Ihnen wehtut.",
                  "taskEn": "Your fact: hands. Say what hurts in one sentence.",
                  "meaning": {
                    "domain": "practice",
                    "act": "pain",
                    "part": "Hände",
                    "oneSentence": true
                  },
                  "accepted": [
                    "Meine Hände tun weh."
                  ],
                  "example": "Meine Hände tun weh."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 7 zeigt Ana ihrer Freundin Lena Fotos von ihrer Familie.",
        "en": "In Lektion 7, Ana shows her friend Lena pictures of her family."
      }
    },
    {
      "nr": 7,
      "id": "a1.2-l07",
      "slug": "wer-ist-das",
      "title": "Wer ist das?",
      "situation": "Aussehen und Charakter beschreiben",
      "handlungsfeld": "Soziale Kontakte: Personen beschreiben",
      "canDo": [
        "Ich kann fragen, wer die Frau auf dem Foto ist.",
        "Ich kann sagen, ob eine Person groß oder klein ist.",
        "Ich kann Personen in meiner Familie nennen.",
        "Ich kann sagen, ob jemand glücklich oder traurig ist."
      ],
      "examTeile": [
        "Lesen Teil 2",
        "Sprechen Teil 1",
        "Schreiben Teil 1"
      ],
      "grammarSlugs": [
        "nominative-case",
        "basic-sentence-structure"
      ],
      "primarySlug": "nominative-case",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "das Gesicht",
          "word": "Gesicht",
          "article": "das",
          "plural": "Gesichter",
          "en": "face",
          "wordId": "24489dc0-e403-403b-b8eb-3b8b0775e78e"
        },
        {
          "de": "das Haar",
          "word": "Haar",
          "article": "das",
          "plural": "Haare",
          "en": "hair",
          "wordId": "b3f6bdcb-9821-47ca-b13d-e0ed422218b7"
        },
        {
          "de": "die Nase",
          "word": "Nase",
          "article": "die",
          "plural": "Nasen",
          "en": "nose",
          "wordId": "a20c544d-e311-45b8-a0fe-f57256868541"
        },
        {
          "de": "der Mund",
          "word": "Mund",
          "article": "der",
          "plural": "Münder",
          "en": "mouth",
          "wordId": "e67b8ff5-f67a-4aa5-adb0-60fd351d81e2"
        },
        {
          "de": "der Arm",
          "word": "Arm",
          "article": "der",
          "plural": "Arme",
          "en": "arm",
          "wordId": "5266caa4-5ae6-4977-ac95-9931b3e43dbf"
        },
        {
          "de": "das Bein",
          "word": "Bein",
          "article": "das",
          "plural": "Beine",
          "en": "leg",
          "wordId": "3a5e6c5a-98fd-415f-9fff-4c12f5c7fed1"
        },
        {
          "de": "der Körper",
          "word": "Körper",
          "exampleDe": "Mein Körper ist gesund.",
          "article": "der",
          "plural": "Körper",
          "en": "body",
          "wordId": "8e5396ef-78c1-4c98-97a6-6e9fe9242a35"
        },
        {
          "de": "groß",
          "word": "groß",
          "article": null,
          "plural": null,
          "en": "big, tall",
          "wordId": "fdb3c007-c2a6-492a-998d-70d2e2581a3f"
        },
        {
          "de": "klein",
          "word": "klein",
          "article": null,
          "plural": null,
          "en": "small, short",
          "wordId": "7f113edd-414b-4112-a130-5d8da4beb50b"
        },
        {
          "de": "lang",
          "word": "lang",
          "article": null,
          "plural": null,
          "en": "long",
          "wordId": "cfb065d9-d0ac-4a05-82f2-817c1bb97974"
        },
        {
          "de": "kurz",
          "word": "kurz",
          "article": null,
          "plural": null,
          "en": "short",
          "wordId": "fb6a41a3-4393-40be-b24b-fad2f05945e6"
        },
        {
          "de": "glücklich",
          "word": "glücklich",
          "article": null,
          "plural": null,
          "en": "happy",
          "wordId": "9226e1d8-d6a7-488b-b054-84737b11c654"
        },
        {
          "de": "traurig",
          "word": "traurig",
          "article": null,
          "plural": null,
          "en": "sad",
          "wordId": "b4cede8e-35c4-46ed-b555-da3f3074a1b3"
        },
        {
          "de": "die Oma",
          "word": "Oma",
          "article": "die",
          "plural": "Omas",
          "en": "grandma",
          "wordId": "5d8320e0-eddf-46ec-a151-b2ca754924d0"
        },
        {
          "de": "der Opa",
          "word": "Opa",
          "article": "der",
          "plural": "Opas",
          "en": "grandpa",
          "wordId": "504d525a-403b-484d-aef8-8c022e35695e"
        },
        {
          "de": "der Onkel",
          "word": "Onkel",
          "article": "der",
          "plural": "Onkel",
          "en": "uncle",
          "wordId": "06e0961f-5fc3-4097-a8eb-e4c179c3f8d3"
        },
        {
          "de": "die Tante",
          "word": "Tante",
          "article": "die",
          "plural": "Tanten",
          "en": "aunt",
          "wordId": "a9f1d4e3-7beb-4ba2-a3bb-4577d0f7e007"
        },
        {
          "de": "das Foto",
          "word": "Foto",
          "article": "das",
          "plural": "Fotos",
          "en": "photo"
        }
      ],
      "dialog": {
        "title": "Fotos aus Marokko",
        "setting": "Lena sieht Fotos von Anas Familie.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Wer ist die Frau da? Ihr Haar ist lang.",
            "en": "Who is the woman there? Her hair is long."
          },
          {
            "speaker": "Ana",
            "de": "Das ist meine Tante. Ihr Gesicht ist schön.",
            "formalAddress": false,
            "en": "That is my aunt. Her face is beautiful."
          },
          {
            "speaker": "Lena",
            "de": "Und der Mann? Wer ist das? Dein Onkel?",
            "en": "And the man? Who is that? Your uncle?"
          },
          {
            "speaker": "Ana",
            "de": "Ja. Mein Onkel ist groß und immer glücklich.",
            "en": "Yes. My uncle is tall and always happy."
          },
          {
            "speaker": "Lena",
            "de": "Und das Kind da? Der Mund ist klein.",
            "en": "And the child there? The mouth is small."
          },
          {
            "speaker": "Ana",
            "de": "Das ist meine Schwester. Und da sind meine Oma und mein Opa.",
            "en": "That is my sister. And there are my grandma and my grandpa."
          },
          {
            "speaker": "Lena",
            "de": "Deine Oma ist traurig? Ihre Nase ist wie deine.",
            "en": "Is your grandma sad? Her nose is like yours."
          },
          {
            "speaker": "Ana",
            "de": "Nein, sie war nur müde. Sie hatte keine Zeit.",
            "en": "No, she was just tired. She had no time."
          },
          {
            "speaker": "Lena",
            "de": "Und der Mann da? Sein Haar ist kurz.",
            "en": "And the man there? His hair is short."
          },
          {
            "speaker": "Ana",
            "de": "Das ist mein Bruder. Sein Bein und sein Arm sind lang.",
            "en": "That is my brother. His leg and his arm are long."
          }
        ],
        "settingEn": "Lena is looking at photos of Ana’s family."
      },
      "pretest": {
        "promptDe": "Beschreiben Sie eine Person: Gesicht, Haare und Körper.",
        "promptEn": "Describe a person: face, hair and body.",
        "model": "Mein Onkel ist groß.",
        "accepted": [
          "Mein Onkel ist",
          "Meine Tante ist",
          "Das ist mein",
          "Er ist groß",
          "Sie ist klein"
        ]
      },
      "notice": {
        "title": "Der Nominativ: wer oder was?",
        "bodyDe": "Lektion 3: der Kuchen → den Kuchen (Objekt im Akkusativ). Das Subjekt steht im Nominativ: Der Kuchen ist gut. Bei Personen fragen Sie mit **wer**: **Wer** ist das? — **Mein Onkel** ist groß. Auch nach sein steht der Nominativ: **Das ist** mein Bruder. Artikel: **der** Opa, **die** Oma. Präteritum (früher): ich/er/sie **war**, ich/er/sie **hatte**.",
        "bodyEn": "Lektion 3: der Kuchen → den Kuchen (object in the accusative). The subject is nominative: Der Kuchen ist gut (The cake is good). Use **wer** (who) to ask about a person: **Wer** ist das? — **Mein Onkel** ist groß. After sein, the second noun is nominative too: **Das ist** mein Bruder. Articles: **der** Opa, **die** Oma. Simple past: ich/er/sie **war** (was), ich/er/sie **hatte** (had).",
        "examples": [
          "Wer ist die Frau da? Ihr Haar ist lang.",
          "Das ist mein Bruder. Sein Bein und sein Arm sind lang."
        ],
        "ruleSlug": "nominative-case",
        "bodyAr": "رأيتم في الدرس الثالث اسم الكعكة مفعولًا به في حالة النصب: Ich bezahle den Kuchen (أدفع ثمن الكعكة). وعندما يكون الاسم فاعلًا يأتي في حالة الرفع: Der Kuchen ist gut (الكعكة جيدة). وإذا كان الفاعل شخصًا، نسأل عنه بـ wer: Wer ist das? Mein Onkel ist groß. وبعد sein يأتي الاسم الثاني أيضًا في حالة الرفع: Das ist mein Bruder. من أدوات التعريف في الرفع: der Opa وdie Oma. ومن صيغ الماضي البسيط: ich/er/sie war وich/er/sie hatte."
      },
      "phonetik": {
        "focus": "Langer und kurzer Vokal: Haar – Arm",
        "items": [
          "das HAAR",
          "der ARM",
          "der MUND"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          5
        ]
      },
      "sprechen": {
        "readAloud": [
          0,
          9
        ],
        "open": {
          "teil": "Sprechen Teil 1",
          "promptDe": "Stellen Sie sich vollständig vor: Name, Alter, Land, Wohnort, Sprachen, Beruf und Familie.",
          "promptEn": "Introduce yourself fully: name, age, country, home town, languages, job and family.",
          "hintWords": [
            "der Name",
            "das Land",
            "die Familie"
          ],
          "anrede": "Sie",
          "missionOrder": 9
        }
      },
      "schreiben": {
        "kind": "formular",
        "taskKey": "a12-l07",
        "taskDe": "Lena Brandt ist 24 Jahre alt und wohnt in der Kölner Straße 12 in Köln. Sie ist am 3. März 2002 geboren. Füllen Sie die Anmeldung für den Sportverein aus.",
        "taskEn": "Lena Brandt is 24 and lives at Kölner Straße 12 in Cologne. She was born on 3 March 2002. Fill in the registration form for the sports club.",
        "fields": [
          "Familienname",
          "Vorname",
          "Geburtsdatum",
          "Straße",
          "Unterschrift"
        ],
        "minWords": 5,
        "maxWords": 40,
        "sample": "Familienname: Brandt / Vorname: Lena / Geburtsdatum: 3. März 2002 / Straße: Kölner Straße 12 / Unterschrift: L. Brandt"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 1
      },
      "practiceRule": {
        "topics": [
          "nominative-case"
        ],
        "typedMin": 3,
        "mustCover": [
          "hatte",
          "war"
        ]
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 17,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "24489dc0-e403-403b-b8eb-3b8b0775e78e",
              "b3f6bdcb-9821-47ca-b13d-e0ed422218b7",
              "a20c544d-e311-45b8-a0fe-f57256868541",
              "e67b8ff5-f67a-4aa5-adb0-60fd351d81e2",
              "5266caa4-5ae6-4977-ac95-9931b3e43dbf",
              "3a5e6c5a-98fd-415f-9fff-4c12f5c7fed1",
              "8e5396ef-78c1-4c98-97a6-6e9fe9242a35",
              "fdb3c007-c2a6-492a-998d-70d2e2581a3f",
              "7f113edd-414b-4112-a130-5d8da4beb50b",
              "cfb065d9-d0ac-4a05-82f2-817c1bb97974",
              "fb6a41a3-4393-40be-b24b-fad2f05945e6",
              "9226e1d8-d6a7-488b-b054-84737b11c654",
              "b4cede8e-35c4-46ed-b555-da3f3074a1b3",
              "5d8320e0-eddf-46ec-a151-b2ca754924d0",
              "504d525a-403b-484d-aef8-8c022e35695e",
              "06e0961f-5fc3-4097-a8eb-e4c179c3f8d3",
              "a9f1d4e3-7beb-4ba2-a3bb-4577d0f7e007"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "27454162",
            "meaning": {
              "promptDe": "Wer ist die Frau? Wählen Sie die Bedeutung.",
              "promptEn": "Who is the woman? Choose the meaning.",
              "options": [
                "Ana’s sister.",
                "Ana’s aunt.",
                "Ana’s grandma."
              ],
              "optionsDe": [
                "Anas Schwester.",
                "Anas Tante.",
                "Anas Oma."
              ],
              "answer": "Ana’s aunt."
            },
            "say": {
              "line": 0
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "9b7d3a55",
            "meaning": {
              "promptDe": "Wie ist Anas Onkel? Wählen Sie die Bedeutung.",
              "promptEn": "What is Ana’s uncle like? Choose the meaning.",
              "options": [
                "He is short and tired.",
                "He is tall and sad.",
                "He is tall and always happy."
              ],
              "optionsDe": [
                "Er ist klein und müde.",
                "Er ist groß und traurig.",
                "Er ist groß und immer glücklich."
              ],
              "answer": "He is tall and always happy."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "f32c0e08",
            "meaning": {
              "promptDe": "Wer ist das Kind? Wählen Sie die Bedeutung.",
              "promptEn": "Who is the child? Choose the meaning.",
              "options": [
                "Ana’s sister.",
                "Ana’s aunt.",
                "Ana’s brother."
              ],
              "optionsDe": [
                "Anas Schwester.",
                "Anas Tante.",
                "Anas Bruder."
              ],
              "answer": "Ana’s sister."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "d95f075f",
            "meaning": {
              "promptDe": "Wie war Anas Oma? Wählen Sie die Bedeutung.",
              "promptEn": "How was Ana’s grandma feeling? Choose the meaning.",
              "options": [
                "She was happy.",
                "She was sad.",
                "She was tired."
              ],
              "optionsDe": [
                "Sie war glücklich.",
                "Sie war traurig.",
                "Sie war müde."
              ],
              "answer": "She was tired."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "3058d4ce",
            "meaning": {
              "promptDe": "Wie ist das Haar von Anas Bruder? Wählen Sie die Bedeutung.",
              "promptEn": "What is Ana’s brother’s hair like? Choose the meaning.",
              "options": [
                "Short.",
                "Long.",
                "His hair is not visible in the photo."
              ],
              "optionsDe": [
                "Kurz.",
                "Lang.",
                "Sein Haar ist auf dem Foto nicht zu sehen."
              ],
              "answer": "Short."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Fotos für Lena",
          "titleEn": "Ana’s photos for Lena",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message. Answer two questions.",
          "text": "Hallo Lena! Hier ist ein Foto. Das ist meine Oma. Ihr Haar ist kurz. Ihr Gesicht ist klein. Der Mann da ist mein Opa. Er ist groß. Sein Körper ist gesund. Meine Tante ist hier glücklich. Gestern war sie traurig. Viele Grüße, Ana",
          "questions": [
            {
              "promptDe": "Wer ist der Mann auf dem Foto? Wählen Sie die Antwort.",
              "promptEn": "Who is the man in the photo? Choose the answer.",
              "options": [
                "Ana’s grandpa.",
                "Ana’s brother.",
                "Ana’s uncle."
              ],
              "optionsDe": [
                "Anas Opa.",
                "Anas Bruder.",
                "Anas Onkel."
              ],
              "answer": "Ana’s grandpa.",
              "explanationDe": "Ana schreibt: Der Mann da ist mein Opa.",
              "explanationEn": "Ana writes that the man is her grandpa."
            },
            {
              "promptDe": "Wie war Anas Tante gestern? Wählen Sie die Antwort.",
              "promptEn": "How was Ana’s aunt feeling yesterday? Choose the answer.",
              "options": [
                "Tired.",
                "Happy.",
                "Sad."
              ],
              "optionsDe": [
                "Müde.",
                "Glücklich.",
                "Traurig."
              ],
              "answer": "Sad.",
              "explanationDe": "Ana schreibt: Gestern war sie traurig.",
              "explanationEn": "Ana writes that her aunt was sad yesterday."
            }
          ]
        },
        "check": {
          "partner": "Frau Klein",
          "open": {
            "de": "Sie sehen sich mit Frau Klein Familienfotos an. Lesen Sie Ihre Angaben und antworten Sie mit eigenen Worten.",
            "en": "You and Ms Klein are looking at family photos. Read your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben nach einer Person gefragt, Familienmitglieder genannt und Personen beschrieben.",
            "en": "You asked about a person, named family members and described people."
          },
          "shown": [
            {
              "de": "Ich kann fragen, wer eine Person auf einem Foto ist.",
              "en": "I can ask who someone in a photo is."
            },
            {
              "de": "Ich kann die Größe einer Person und die Länge ihres Haars beschreiben.",
              "en": "I can describe someone’s height and hair length."
            },
            {
              "de": "Ich kann sagen, wer auf meinem Familienfoto ist.",
              "en": "I can say who is in my family photo."
            },
            {
              "de": "Ich kann sagen, ob jemand glücklich oder traurig ist.",
              "en": "I can say whether someone is happy or sad."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Wer ist das?",
                "en": "Part 1: who is that?"
              }
            ],
            [
              {
                "de": "Teil 1: Aussehen",
                "en": "Part 1: appearance"
              }
            ],
            [
              {
                "de": "Teil 1: Die Fotos der Familie",
                "en": "Part 1: the family photos"
              }
            ],
            [
              {
                "de": "Teil 1: Glücklich oder traurig?",
                "en": "Part 1: happy or sad?"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Hier ist ein Foto. Da ist eine Frau.",
                "en": "Here is a photo. There is a woman."
              },
              "taskDe": "Fragen Sie mit „wer“ nach der Frau auf dem Foto.",
              "taskEn": "Ask who the woman in the photo is. Use your own words.",
              "meaning": {
                "domain": "family",
                "act": "askWho",
                "person": "Frau"
              },
              "accepted": [
                "Wer ist die Frau da?"
              ],
              "example": "Wer ist die Frau da?",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Hier ist ein Foto. Da ist ein Mann.",
                    "en": "Here is a photo. There is a man."
                  },
                  "taskDe": "Fragen Sie mit „wer“ nach dem Mann auf dem Foto.",
                  "taskEn": "Ask who the man in the photo is. Use your own words.",
                  "meaning": {
                    "domain": "family",
                    "act": "askWho",
                    "person": "Mann"
                  },
                  "accepted": [
                    "Wer ist der Mann da?"
                  ],
                  "example": "Wer ist der Mann da?"
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Das ist meine Schwester. Wer ist die Frau auf Ihrem Foto?",
                "en": "That is my sister. Who is the woman in your photo?"
              },
              "taskDe": "Ihre Angabe: Ihre Tante. Sagen Sie, wer die Frau ist.",
              "taskEn": "Your fact: your aunt. Say who the woman is.",
              "meaning": {
                "domain": "family",
                "act": "identify",
                "person": "Tante"
              },
              "accepted": [
                "Das ist meine Tante."
              ],
              "example": "Das ist meine Tante.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Das ist mein Onkel. Wer ist der Mann auf Ihrem Foto?",
                    "en": "That is my uncle. Who is the man in your photo?"
                  },
                  "taskDe": "Ihre Angabe: Ihr Bruder. Sagen Sie, wer der Mann ist.",
                  "taskEn": "Your fact: your brother. Say who the man is.",
                  "meaning": {
                    "domain": "family",
                    "act": "identify",
                    "person": "Bruder"
                  },
                  "accepted": [
                    "Das ist mein Bruder."
                  ],
                  "example": "Das ist mein Bruder."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Ist Ihre Tante groß oder klein?",
                "en": "Is your aunt tall or short?"
              },
              "taskDe": "Ihre Angaben: Tante, klein. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: your aunt is short. Answer in one sentence.",
              "meaning": {
                "domain": "family",
                "act": "describe",
                "oneSentence": true,
                "person": "Tante",
                "pronoun": "sie",
                "trait": "klein"
              },
              "accepted": [
                "Meine Tante ist klein."
              ],
              "example": "Meine Tante ist klein.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Ist Ihr Bruder groß oder klein?",
                    "en": "Is your brother tall or short?"
                  },
                  "taskDe": "Ihre Angaben: Bruder, groß. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: your brother is tall. Answer in one sentence.",
                  "meaning": {
                    "domain": "family",
                    "act": "describe",
                    "oneSentence": true,
                    "person": "Bruder",
                    "pronoun": "er",
                    "trait": "groß"
                  },
                  "accepted": [
                    "Mein Bruder ist groß."
                  ],
                  "example": "Mein Bruder ist groß."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Ist Ihre Tante glücklich oder traurig?",
                "en": "Is your aunt happy or sad?"
              },
              "taskDe": "Ihre Angabe: glücklich. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: happy. Answer in one sentence.",
              "meaning": {
                "domain": "family",
                "act": "describe",
                "oneSentence": true,
                "person": "Tante",
                "pronoun": "sie",
                "trait": "glücklich"
              },
              "accepted": [
                "Sie ist glücklich."
              ],
              "example": "Sie ist glücklich.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Ist Ihr Bruder glücklich oder traurig?",
                    "en": "Is your brother happy or sad?"
                  },
                  "taskDe": "Ihre Angabe: traurig. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: sad. Answer in one sentence.",
                  "meaning": {
                    "domain": "family",
                    "act": "describe",
                    "oneSentence": true,
                    "person": "Bruder",
                    "pronoun": "er",
                    "trait": "traurig"
                  },
                  "accepted": [
                    "Er ist traurig."
                  ],
                  "example": "Er ist traurig."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Und ihr Haar? Ist es lang oder kurz?",
                "en": "What about her hair? Is it long or short?"
              },
              "taskDe": "Ihre Angabe: langes Haar. Beschreiben Sie das Haar in einem Satz.",
              "taskEn": "Your fact: your aunt has long hair. Describe it in one sentence.",
              "meaning": {
                "domain": "family",
                "act": "hair",
                "oneSentence": true,
                "person": "Tante",
                "pronoun": "sie",
                "trait": "lang"
              },
              "accepted": [
                "Ihr Haar ist lang."
              ],
              "example": "Ihr Haar ist lang.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Und sein Haar? Ist es lang oder kurz?",
                    "en": "What about his hair? Is it long or short?"
                  },
                  "taskDe": "Ihre Angabe: kurzes Haar. Beschreiben Sie das Haar in einem Satz.",
                  "taskEn": "Your fact: your brother has short hair. Describe it in one sentence.",
                  "meaning": {
                    "domain": "family",
                    "act": "hair",
                    "oneSentence": true,
                    "person": "Bruder",
                    "pronoun": "er",
                    "trait": "kurz"
                  },
                  "accepted": [
                    "Sein Haar ist kurz."
                  ],
                  "example": "Sein Haar ist kurz."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Wer ist noch auf Ihrem Foto?",
                "en": "Who else is in your photo?"
              },
              "taskDe": "Ihre Angaben: Ihre Oma und Ihr Opa. Nennen Sie beide Personen.",
              "taskEn": "Your facts: your grandma and your grandpa. Name both people.",
              "meaning": {
                "domain": "family",
                "act": "pair",
                "people": [
                  "Oma",
                  "Opa"
                ]
              },
              "accepted": [
                "Das sind meine Oma und mein Opa."
              ],
              "example": "Das sind meine Oma und mein Opa.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Wer ist noch auf Ihrem Foto?",
                    "en": "Who else is in your photo?"
                  },
                  "taskDe": "Ihre Angaben: Ihre Mutter und Ihr Vater. Nennen Sie beide Personen.",
                  "taskEn": "Your facts: your mother and your father. Name both people.",
                  "meaning": {
                    "domain": "family",
                    "act": "pair",
                    "people": [
                      "Mutter",
                      "Vater"
                    ]
                  },
                  "accepted": [
                    "Das sind meine Mutter und mein Vater."
                  ],
                  "example": "Das sind meine Mutter und mein Vater."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 8 braucht Lena zu Hause Hilfe.",
        "en": "In Lektion 8, Lena needs help at home."
      }
    },
    {
      "nr": 8,
      "id": "a1.2-l08",
      "slug": "im-haushalt-helfen",
      "title": "Im Haushalt helfen",
      "situation": "Haushalt: Aufgaben in der Wohnung",
      "handlungsfeld": "Wohnen: Aufgaben im Haushalt verteilen",
      "canDo": [
        "Ich kann jemanden höflich um Hilfe bitten.",
        "Ich kann die Geräte im Haushalt nennen.",
        "Ich kann sagen, wo ein Möbelstück steht.",
        "Ich kann auf eine Bitte reagieren."
      ],
      "examTeile": [
        "Sprechen Teil 3",
        "Schreiben Teil 2"
      ],
      "grammarSlugs": [
        "imperative",
        "basic-sentence-structure"
      ],
      "primarySlug": "imperative",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "die Waschmaschine",
          "word": "Waschmaschine",
          "article": "die",
          "plural": "Waschmaschinen",
          "en": "washing machine",
          "wordId": "1afe6215-47d4-4e6e-904c-e3cd9c52ce04"
        },
        {
          "de": "der Kühlschrank",
          "word": "Kühlschrank",
          "article": "der",
          "plural": "Kühlschränke",
          "en": "fridge",
          "wordId": "dc6a02cd-527c-4b8b-bfff-9e7a6483983c"
        },
        {
          "de": "der Herd",
          "word": "Herd",
          "article": "der",
          "plural": "Herde",
          "en": "stove",
          "wordId": "eed546a1-8361-424d-97fc-3c10412f56e7"
        },
        {
          "de": "der Fernseher",
          "word": "Fernseher",
          "article": "der",
          "plural": "Fernseher",
          "en": "television set",
          "wordId": "f1a1e033-5019-43b7-bd4b-04a8540328a0"
        },
        {
          "de": "der Teppich",
          "word": "Teppich",
          "article": "der",
          "plural": "Teppiche",
          "en": "carpet, rug",
          "wordId": "a8ae5ff7-ce59-4a47-8f99-f2b031497eec"
        },
        {
          "de": "das Sofa",
          "word": "Sofa",
          "article": "das",
          "plural": "Sofas",
          "en": "sofa",
          "wordId": "e56efd3f-2f78-4735-90fe-3df01a4f0ef1"
        },
        {
          "de": "der Schrank",
          "word": "Schrank",
          "article": "der",
          "plural": "Schränke",
          "en": "wardrobe, cupboard",
          "wordId": "917632df-ecb9-4862-9a7b-68529421a9ce"
        },
        {
          "de": "das Bett",
          "word": "Bett",
          "article": "das",
          "plural": "Betten",
          "en": "bed",
          "wordId": "be670228-8583-41c1-89dc-73cf3237f683"
        },
        {
          "de": "die Möbel",
          "word": "Möbel",
          "article": "die",
          "plural": "—",
          "en": "furniture (pl.)",
          "wordId": "52176219-4783-468f-8f4b-2a4a96b10cdc"
        },
        {
          "de": "fernsehen",
          "word": "fernsehen",
          "article": null,
          "plural": null,
          "en": "to watch TV",
          "wordId": "c55cc22b-6962-41af-b67a-f9c4af7e80f9"
        },
        {
          "de": "der Nachbar",
          "word": "Nachbar",
          "article": "der",
          "plural": "Nachbarn",
          "en": "neighbour (m)",
          "wordId": "6d7e337f-8994-46b5-baa8-c7f68f23bb54"
        },
        {
          "de": "die Garage",
          "word": "Garage",
          "article": "die",
          "plural": "Garagen",
          "en": "garage",
          "wordId": "23767ce1-4250-4e3d-bba0-565901bb2c27"
        },
        {
          "de": "die Terrasse",
          "word": "Terrasse",
          "article": "die",
          "plural": "Terrassen",
          "en": "terrace",
          "wordId": "8a510115-80a1-4c50-962b-3af1ee01fef5"
        },
        {
          "de": "das Dach",
          "word": "Dach",
          "article": "das",
          "plural": "Dächer",
          "en": "roof",
          "wordId": "2f5bf08c-afb5-42fa-834d-d4766e4c2df1"
        },
        {
          "de": "warten",
          "word": "warten",
          "article": null,
          "plural": null,
          "en": "to wait",
          "wordId": "d120268f-1f3c-45d1-8f96-790720cd4e3c"
        },
        {
          "de": "das Kinderzimmer",
          "word": "Kinderzimmer",
          "article": "das",
          "plural": "Kinderzimmer",
          "en": "children’s room",
          "wordId": "f073f446-a844-446a-9df7-22f1517d37cc"
        },
        {
          "de": "die Hilfe",
          "word": "Hilfe",
          "article": "die",
          "plural": "—",
          "en": "help"
        }
      ],
      "dialog": {
        "title": "Samstag in der WG",
        "setting": "Lena und Tim brauchen Hilfe im Haushalt.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Tim, die Waschmaschine ist da. Hilf mir bitte!",
            "en": "Tim, the washing machine is here. Help me, please!"
          },
          {
            "speaker": "Tim",
            "de": "Ja, gleich. Ich sehe zehn Minuten fern.",
            "en": "Yes, in a moment. I am watching TV for ten minutes."
          },
          {
            "speaker": "Lena",
            "de": "Nein, komm jetzt! Der Kühlschrank hat kein Brot.",
            "en": "No, come now! The fridge has no bread."
          },
          {
            "speaker": "Tim",
            "de": "Gut. Wo hast du die Möbel für das Kinderzimmer?",
            "en": "Fine. Where do you have the furniture for the children’s room?"
          },
          {
            "speaker": "Lena",
            "de": "Das Sofa und der Schrank sind in der Garage.",
            "en": "The sofa and the wardrobe are in the garage."
          },
          {
            "speaker": "Tim",
            "de": "Und das Bett? Warte! Ich frage die Nachbarin.",
            "en": "And the bed? Wait! I will ask the neighbour."
          },
          {
            "speaker": "Lena",
            "de": "Gut. Der Teppich ist auf der Terrasse. Hol ihn!",
            "en": "Good. The carpet is on the terrace. Get it!"
          },
          {
            "speaker": "Tim",
            "de": "Und der Herd? Der Herd ist neu, das Dach ist alt.",
            "en": "And the stove? The stove is new, the roof is old."
          },
          {
            "speaker": "Lena",
            "de": "Mach den Fernseher aus und hilf mir bitte!",
            "en": "Turn off the television and help me, please!"
          },
          {
            "speaker": "Tim",
            "de": "Ja, ja. Ich komme jetzt. Der Nachbar wartet!",
            "en": "Yes, yes. I am coming now. The neighbour is waiting!"
          }
        ],
        "settingEn": "Lena and Tim need help around the house."
      },
      "pretest": {
        "promptDe": "Bitten Sie Ihre Mitbewohnerin höflich um Hilfe im Haushalt.",
        "promptEn": "Politely ask your flatmate for help with the housework.",
        "model": "Hilf mir bitte!",
        "accepted": [
          "Hilf mir",
          "Hilfst du",
          "Kannst du bitte",
          "Bitte hilf"
        ]
      },
      "notice": {
        "title": "Der Imperativ: bitten und auffordern",
        "bodyDe": "Imperativ: **du** ohne -st: du komm**st** → **Komm!**, du hilf**st** → **Hilf!** Aus ä wird a: du fähr**st** → **Fahr!** Endet der Stamm auf s, fällt nur -t weg: du iss**t** → **Iss!** Bei ihr fällt nur das ihr weg: **Kommt!** Beide normalerweise ohne Pronomen; zur Betonung möglich (betont). Bei Sie bleibt das Pronomen: Helfen Sie **bitte**!",
        "bodyEn": "The imperative comes first: **du** without -st: du kommst → **Komm!**, du hilfst → **Hilf!** An ä becomes a: du fährst → **Fahr!** If the stem ends in s, drop only -t: du isst → **Iss!** With ihr only the pronoun is dropped: **Kommt!** Both normally omit the pronoun; it is possible for emphasis. With Sie the pronoun stays: Helfen Sie **bitte**!",
        "examples": [
          "Tim, die Waschmaschine ist da. Hilf mir bitte!",
          "Mach den Fernseher aus und hilf mir bitte!"
        ],
        "ruleSlug": "imperative",
        "bodyAr": "في صيغة الأمر مع du تُحذف النهاية -st والضمير عادةً. نقول Komm! وHilf! وتعود ä إلى a في Fahr! وإذا انتهى الجذر بـ s نحذف -t فقط، مثل Iss! مع ihr يُحذف الضمير عادةً وتبقى صيغة الفعل، مثل Kommt! ويمكن ذكر du أو ihr للتأكيد. أمّا في صيغة الاحترام فتبقى Sie، مثل Helfen Sie bitte!"
      },
      "phonetik": {
        "focus": "Der Imperativ endet fallend",
        "items": [
          "KOMM",
          "WAR-te",
          "HILF"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          2,
          5
        ]
      },
      "sprechen": {
        "readAloud": [
          0,
          8
        ],
        "open": {
          "teil": "Sprechen Teil 3",
          "promptDe": "Formulieren Sie drei höfliche Bitten in der Sie-Form und reagieren Sie auf eine Bitte.",
          "promptEn": "Make three polite requests in the Sie-form and respond to a request.",
          "hintWords": [
            "bitte",
            "helfen",
            "die Waschmaschine"
          ],
          "anrede": "Sie",
          "missionOrder": 12
        }
      },
      "schreiben": {
        "kind": "mitteilung",
        "taskKey": "a12-l08",
        "taskDe": "Sie sind heute nicht zu Hause. Schreiben Sie Tim eine kurze Nachricht mit zwei Bitten für den Haushalt. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.",
        "taskEn": "You are not at home today. Write Tim a short message with two requests about the housework. Open with a greeting and close with a sign-off. Cover three points: what needs doing in the kitchen; where the rug should go; when you will be home.",
        "leitpunkte": [
          "Was in der Küche zu tun ist",
          "Wohin der Teppich soll",
          "Wann Sie nach Hause kommen"
        ],
        "minWords": 25,
        "maxWords": 45,
        "sample": "Hallo Tim, ich bin heute nicht zu Hause. Mach bitte in der Küche den Herd aus. Bring bitte den Teppich ins Kinderzimmer. Ich komme um sechs Uhr nach Hause. Bis später, Lena"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 4
      },
      "practiceRule": {
        "topics": [
          "imperative"
        ],
        "typedMin": 4
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 16,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "1afe6215-47d4-4e6e-904c-e3cd9c52ce04",
              "dc6a02cd-527c-4b8b-bfff-9e7a6483983c",
              "eed546a1-8361-424d-97fc-3c10412f56e7",
              "f1a1e033-5019-43b7-bd4b-04a8540328a0",
              "a8ae5ff7-ce59-4a47-8f99-f2b031497eec",
              "e56efd3f-2f78-4735-90fe-3df01a4f0ef1",
              "917632df-ecb9-4862-9a7b-68529421a9ce",
              "be670228-8583-41c1-89dc-73cf3237f683",
              "52176219-4783-468f-8f4b-2a4a96b10cdc",
              "c55cc22b-6962-41af-b67a-f9c4af7e80f9",
              "6d7e337f-8994-46b5-baa8-c7f68f23bb54",
              "23767ce1-4250-4e3d-bba0-565901bb2c27",
              "8a510115-80a1-4c50-962b-3af1ee01fef5",
              "2f5bf08c-afb5-42fa-834d-d4766e4c2df1",
              "d120268f-1f3c-45d1-8f96-790720cd4e3c",
              "f073f446-a844-446a-9df7-22f1517d37cc"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "f3abe538",
            "meaning": {
              "promptDe": "Was möchte Lena? Wählen Sie die Bedeutung.",
              "promptEn": "What does Lena want? Choose the meaning.",
              "options": [
                "Help.",
                "To watch television for ten minutes.",
                "Bread."
              ],
              "optionsDe": [
                "Hilfe.",
                "Zehn Minuten fernsehen.",
                "Brot."
              ],
              "answer": "Help."
            },
            "say": {
              "line": 0
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "62e507a5",
            "meaning": {
              "promptDe": "Was fehlt im Kühlschrank? Wählen Sie die Bedeutung.",
              "promptEn": "What is missing from the fridge? Choose the meaning.",
              "options": [
                "The cake.",
                "The bread.",
                "The milk."
              ],
              "optionsDe": [
                "Der Kuchen.",
                "Das Brot.",
                "Die Milch."
              ],
              "answer": "The bread."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "c470fa8a",
            "meaning": {
              "promptDe": "Wo sind das Sofa und der Schrank? Wählen Sie die Bedeutung.",
              "promptEn": "Where are the sofa and the wardrobe? Choose the meaning.",
              "options": [
                "On the terrace.",
                "In the children’s room.",
                "In the garage."
              ],
              "optionsDe": [
                "Auf der Terrasse.",
                "Im Kinderzimmer.",
                "In der Garage."
              ],
              "answer": "In the garage."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "4819bce2",
            "meaning": {
              "promptDe": "Wo liegt der Teppich? Wählen Sie die Bedeutung.",
              "promptEn": "Where is the rug? Choose the meaning.",
              "options": [
                "On the terrace.",
                "In the garage.",
                "In the children’s room."
              ],
              "optionsDe": [
                "Auf der Terrasse.",
                "In der Garage.",
                "Im Kinderzimmer."
              ],
              "answer": "On the terrace."
            },
            "say": {
              "line": 6
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "57c581bf",
            "meaning": {
              "promptDe": "Worum bittet Lena? Wählen Sie die Bedeutung.",
              "promptEn": "What does Lena ask Tim to do? Choose the meaning.",
              "options": [
                "Buy bread.",
                "Turn off the TV and help.",
                "Ask the neighbor."
              ],
              "optionsDe": [
                "Sie bittet ihn, Brot zu kaufen.",
                "Sie bittet ihn, den Fernseher auszumachen und zu helfen.",
                "Sie bittet ihn, die Nachbarin zu fragen."
              ],
              "answer": "Turn off the TV and help."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Tims Nachricht an Lena",
          "titleEn": "Tim’s message to Lena",
          "instructionDe": "Lesen Sie Tims Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Tim’s message. Answer two questions.",
          "text": "Hallo Lena! Ich brauche Hilfe. Das Bett ist jetzt im Kinderzimmer. Die Nachbarin hilft mir. Der Schrank steht in der Garage. Das Sofa ist auf der Terrasse. Der Herd ist neu, aber das Dach ist alt. Bitte mach den Fernseher aus! Bis bald, Tim",
          "questions": [
            {
              "promptDe": "Wo ist das Bett? Wählen Sie die Antwort.",
              "promptEn": "Where is the bed? Choose the answer.",
              "options": [
                "On the terrace.",
                "In the children’s room.",
                "In the garage."
              ],
              "optionsDe": [
                "Auf der Terrasse.",
                "Im Kinderzimmer.",
                "In der Garage."
              ],
              "answer": "In the children’s room.",
              "explanationDe": "Tim schreibt: Das Bett ist jetzt im Kinderzimmer.",
              "explanationEn": "Tim writes that the bed is now in the children’s room."
            },
            {
              "promptDe": "Wer hilft Tim? Wählen Sie die Antwort.",
              "promptEn": "Who helps Tim? Choose the answer.",
              "options": [
                "The neighbor.",
                "Ana’s grandma.",
                "Ana’s brother."
              ],
              "optionsDe": [
                "Die Nachbarin.",
                "Anas Oma.",
                "Anas Bruder."
              ],
              "answer": "The neighbor.",
              "explanationDe": "Tim schreibt: Die Nachbarin hilft mir.",
              "explanationEn": "Tim writes that the neighbor is helping him."
            }
          ]
        },
        "check": {
          "partner": "Frau Sturm",
          "open": {
            "de": "Sie sprechen mit Ihrer Nachbarin Frau Sturm. Lesen Sie Ihre Angaben und antworten Sie mit eigenen Worten.",
            "en": "You are speaking with your neighbor Ms Sturm. Read your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben höflich um Hilfe gebeten, ein Gerät benannt und erklärt, wo ein Möbelstück steht. Sie haben gesagt, ob Sie Zeit haben, und eine Uhrzeit genannt.",
            "en": "You asked politely for help, named an appliance and said where a piece of furniture was. You said whether you were available and gave a time.",
            "ar": "طلبتم المساعدة بأدب، وسمّيتم أحد أجهزة المنزل، وذكرتم مكان قطعة أثاث. قلتم إن كان لديكم وقت وذكرتم ساعةً محددة."
          },
          "shown": [
            {
              "de": "Ich kann höflich um Hilfe bitten und eine Aufgabe nennen.",
              "en": "I can ask politely for help and name a task.",
              "ar": "أستطيع أن أطلب المساعدة بأدب وأن أذكر المهمة المطلوبة."
            },
            {
              "de": "Ich kann ein Gerät im Haushalt benennen.",
              "en": "I can name a household appliance.",
              "ar": "أستطيع أن أسمّي أحد أجهزة المنزل."
            },
            {
              "de": "Ich kann sagen, wo ein Möbelstück steht.",
              "en": "I can say where a piece of furniture is.",
              "ar": "أستطيع أن أذكر مكان قطعة أثاث."
            },
            {
              "de": "Ich kann sagen, ob ich jetzt Zeit habe, und eine Uhrzeit nennen.",
              "en": "I can say whether I am available now and give a time.",
              "ar": "أستطيع أن أقول إن كان لديّ وقت الآن وأن أذكر ساعةً محددة."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Bitten im Haushalt",
                "en": "Part 1: requests at home",
                "ar": "الجزء الأول: طلب المساعدة في المنزل"
              }
            ],
            [
              {
                "de": "Teil 1: Geräte im Haushalt",
                "en": "Part 1: household appliances",
                "ar": "الجزء الأول: أجهزة المنزل"
              }
            ],
            [
              {
                "de": "Teil 1: Wo stehen die Möbel?",
                "en": "Part 1: where is the furniture?",
                "ar": "الجزء الأول: أين توجد قطع الأثاث؟"
              }
            ],
            [
              {
                "de": "Teil 1: Eine kurze Antwort",
                "en": "Part 1: a short reply",
                "ar": "الجزء الأول: إجابة قصيرة"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag. Sie brauchen Hilfe?",
                "en": "Good day. Do you need help?"
              },
              "taskDe": "Bitten Sie höflich um Hilfe in der Küche.",
              "taskEn": "Politely ask for help in the kitchen.",
              "meaning": {
                "domain": "household",
                "act": "help",
                "loc": "Küche",
                "prep": "in"
              },
              "accepted": [
                "Helfen Sie mir bitte in der Küche."
              ],
              "example": "Helfen Sie mir bitte in der Küche.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag. Sie brauchen Hilfe?",
                    "en": "Good day. Do you need help?"
                  },
                  "taskDe": "Bitten Sie höflich um Hilfe in der Garage.",
                  "taskEn": "Politely ask for help in the garage.",
                  "meaning": {
                    "domain": "household",
                    "act": "help",
                    "loc": "Garage",
                    "prep": "in"
                  },
                  "accepted": [
                    "Helfen Sie mir bitte in der Garage."
                  ],
                  "example": "Helfen Sie mir bitte in der Garage."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Was ist neu?",
                "en": "What is new?"
              },
              "taskDe": "Ihre Angabe: die Waschmaschine. Nennen Sie das Gerät.",
              "taskEn": "Your fact: the washing machine. Name the appliance.",
              "meaning": {
                "domain": "household",
                "act": "appliance",
                "thing": "Waschmaschine"
              },
              "accepted": [
                "Die Waschmaschine ist neu."
              ],
              "example": "Die Waschmaschine ist neu.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Was ist neu?",
                    "en": "What is new?"
                  },
                  "taskDe": "Ihre Angabe: der Kühlschrank. Nennen Sie das Gerät.",
                  "taskEn": "Your fact: the fridge. Name the appliance.",
                  "meaning": {
                    "domain": "household",
                    "act": "appliance",
                    "thing": "Kühlschrank"
                  },
                  "accepted": [
                    "Der Kühlschrank ist neu."
                  ],
                  "example": "Der Kühlschrank ist neu."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Wo ist der Teppich?",
                "en": "Where is the rug?"
              },
              "taskDe": "Ihre Angabe: der Teppich, die Terrasse. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: the rug is on the terrace. Answer in one sentence.",
              "meaning": {
                "domain": "household",
                "act": "position",
                "oneSentence": true,
                "thing": "Teppich",
                "loc": "Terrasse",
                "prep": "auf",
                "pronoun": "er"
              },
              "accepted": [
                "Der Teppich ist auf der Terrasse."
              ],
              "example": "Der Teppich ist auf der Terrasse.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Wo ist das Bett?",
                    "en": "Where is the bed?"
                  },
                  "taskDe": "Ihre Angabe: das Bett, die Garage. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: the bed is in the garage. Answer in one sentence.",
                  "meaning": {
                    "domain": "household",
                    "act": "position",
                    "oneSentence": true,
                    "thing": "Bett",
                    "loc": "Garage",
                    "prep": "in",
                    "pronoun": "es"
                  },
                  "accepted": [
                    "Das Bett ist in der Garage."
                  ],
                  "example": "Das Bett ist in der Garage."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Was soll ich holen?",
                "en": "What should I fetch?"
              },
              "taskDe": "Bitten Sie höflich darum, den Teppich zu holen.",
              "taskEn": "Politely ask the neighbor to fetch the rug.",
              "meaning": {
                "domain": "household",
                "act": "fetch",
                "thing": "Teppich",
                "pronoun": "ihn",
                "origin": {
                  "place": "Terrasse",
                  "prep": "von"
                }
              },
              "accepted": [
                "Holen Sie bitte den Teppich."
              ],
              "example": "Holen Sie bitte den Teppich.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Was soll ich holen?",
                    "en": "What should I fetch?"
                  },
                  "taskDe": "Bitten Sie höflich darum, das Bett zu holen.",
                  "taskEn": "Politely ask the neighbor to fetch the bed.",
                  "meaning": {
                    "domain": "household",
                    "act": "fetch",
                    "thing": "Bett",
                    "pronoun": "es",
                    "origin": {
                      "place": "Garage",
                      "prep": "aus"
                    }
                  },
                  "accepted": [
                    "Holen Sie bitte das Bett."
                  ],
                  "example": "Holen Sie bitte das Bett."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Haben Sie jetzt Zeit?",
                "en": "Do you have time now?"
              },
              "taskDe": "Ihre Angabe: keine Zeit. Antworten Sie höflich.",
              "taskEn": "Your fact: you have no time now. Reply politely.",
              "meaning": {
                "domain": "household",
                "act": "available",
                "yes": false
              },
              "accepted": [
                "Nein, ich habe jetzt keine Zeit."
              ],
              "example": "Nein, ich habe jetzt keine Zeit.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Haben Sie jetzt Zeit?",
                    "en": "Do you have time now?"
                  },
                  "taskDe": "Ihre Angabe: Sie haben jetzt Zeit. Antworten Sie höflich.",
                  "taskEn": "Your fact: you have time now. Reply politely.",
                  "meaning": {
                    "domain": "household",
                    "act": "available",
                    "yes": true
                  },
                  "accepted": [
                    "Ja, ich habe jetzt Zeit."
                  ],
                  "example": "Ja, ich habe jetzt Zeit."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Morgen habe ich Zeit. Um wie viel Uhr?",
                "en": "I am free tomorrow. At what time?"
              },
              "taskDe": "Ihre Angabe für morgen: 10:00 Uhr. Antworten Sie.",
              "taskEn": "Your fact for tomorrow: 10:00. Reply.",
              "meaning": {
                "domain": "household",
                "act": "appointment",
                "minutes": 600,
                "day": "morgen"
              },
              "accepted": [
                "Um zehn Uhr."
              ],
              "example": "Um zehn Uhr.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Gut. Um wie viel Uhr?",
                    "en": "Good. At what time?"
                  },
                  "taskDe": "Ihre Angabe: 11:00 Uhr. Antworten Sie.",
                  "taskEn": "Your fact: 11:00. Reply.",
                  "meaning": {
                    "domain": "household",
                    "act": "appointment",
                    "minutes": 660,
                    "day": "heute"
                  },
                  "accepted": [
                    "Um elf Uhr."
                  ],
                  "example": "Um elf Uhr."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 9 ist Ana unterwegs und fragt nach den Regeln und dem Bus.",
        "en": "In Lektion 9, Ana is out and asks about the rules and the bus."
      }
    },
    {
      "nr": 9,
      "id": "a1.2-l09",
      "slug": "regeln-unterwegs",
      "title": "Regeln unterwegs",
      "situation": "Regeln im Verkehr und für die Umwelt",
      "handlungsfeld": "Mobilität und Umwelt: Regeln verstehen und erfragen",
      "canDo": [
        "Ich kann fragen, was ich darf und was nicht.",
        "Ich kann sagen, was ich machen muss.",
        "Ich kann eine Regel im Verkehr verstehen.",
        "Ich kann sagen, wohin der Müll kommt."
      ],
      "examTeile": [
        "Lesen Teil 3",
        "Sprechen Teil 2",
        "Schreiben Teil 1"
      ],
      "grammarSlugs": [
        "modal-verbs-intro",
        "basic-sentence-structure"
      ],
      "primarySlug": "modal-verbs-intro",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "das Ticket",
          "word": "Ticket",
          "article": "das",
          "plural": "Tickets",
          "en": "ticket",
          "wordId": "1c7dea4c-000f-40d3-a8db-56522ccd2db1"
        },
        {
          "de": "einsteigen",
          "word": "einsteigen",
          "article": null,
          "plural": null,
          "en": "to get on, to board",
          "wordId": "1b893628-7139-44fc-9320-cb9b9c1934ad"
        },
        {
          "de": "aussteigen",
          "word": "aussteigen",
          "article": null,
          "plural": null,
          "en": "to get off",
          "wordId": "6eb82871-60b9-43f9-9bd3-16c41abff4b2"
        },
        {
          "de": "abfahren",
          "word": "abfahren",
          "article": null,
          "plural": null,
          "en": "to depart",
          "wordId": "49fbe306-6da9-4576-aa23-0c905db08bef"
        },
        {
          "de": "ankommen",
          "word": "ankommen",
          "article": null,
          "plural": null,
          "en": "to arrive",
          "wordId": "b7050b8c-8005-4501-b7c9-8e558c4d6c3b"
        },
        {
          "de": "das Fahrrad",
          "word": "Fahrrad",
          "article": "das",
          "plural": "Fahrräder",
          "en": "bicycle",
          "wordId": "4fafefeb-d11d-46e0-805d-bb88fad20d27"
        },
        {
          "de": "das Taxi",
          "word": "Taxi",
          "article": "das",
          "plural": "Taxis",
          "en": "taxi",
          "wordId": "00f9b10e-a8f0-4959-9f09-8056be46f066"
        },
        {
          "de": "der Koffer",
          "word": "Koffer",
          "article": "der",
          "plural": "Koffer",
          "en": "suitcase",
          "wordId": "19b9bb08-6dc3-4723-9830-af363fdb48e3"
        },
        {
          "de": "die Reise",
          "word": "Reise",
          "article": "die",
          "plural": "Reisen",
          "en": "trip, journey",
          "wordId": "9ab444e1-f9ce-46ab-bec9-d3f51d6dcc98"
        },
        {
          "de": "das Flugzeug",
          "word": "Flugzeug",
          "article": "das",
          "plural": "Flugzeuge",
          "en": "aeroplane",
          "wordId": "cb17abc8-2bb2-4fad-9d59-171db582ce8b"
        },
        {
          "de": "der Flughafen",
          "word": "Flughafen",
          "article": "der",
          "plural": "Flughäfen",
          "en": "airport",
          "wordId": "bc1169cf-dfdf-42a0-9071-b0a320d0393d"
        },
        {
          "de": "fliegen",
          "word": "fliegen",
          "article": null,
          "plural": null,
          "en": "to fly",
          "wordId": "efcb7b1c-2664-4e5e-8d21-c94ac2ede328"
        },
        {
          "de": "laufen",
          "word": "laufen",
          "article": null,
          "plural": null,
          "en": "to run, to walk (er läuft)",
          "wordId": "40591236-9146-4b9c-8c74-5700492dcfa9"
        },
        {
          "de": "langsam",
          "word": "langsam",
          "article": null,
          "plural": null,
          "en": "slow",
          "wordId": "a66e49c4-82bd-4f11-8c4a-6707fd323b4a"
        },
        {
          "de": "schnell",
          "word": "schnell",
          "article": null,
          "plural": null,
          "en": "fast, quick",
          "wordId": "45358979-cee8-40e2-a2cd-d17729ac377a"
        },
        {
          "de": "der Müll",
          "word": "Müll",
          "article": "der",
          "plural": "—",
          "en": "rubbish, waste",
          "wordId": null
        }
      ],
      "dialog": {
        "title": "Am Eingang zum Bahnhof",
        "setting": "Herr Schmidt arbeitet am Bahnhof. Ana kommt mit dem Fahrrad.",
        "lines": [
          {
            "speaker": "Herr Schmidt",
            "de": "Guten Tag. Hier dürfen Sie nicht mit dem Fahrrad fahren.",
            "en": "Good day. You may not cycle here."
          },
          {
            "speaker": "Ana",
            "de": "Entschuldigung. Wo darf ich langsam fahren?",
            "en": "Sorry. Where may I ride slowly?"
          },
          {
            "speaker": "Herr Schmidt",
            "de": "Am Platz. Den Müll müssen Sie nach Hause nehmen.",
            "en": "At the square. You must take the rubbish home."
          },
          {
            "speaker": "Ana",
            "de": "Gut. Ich will zum Flughafen. Ich habe zwei Koffer.",
            "en": "Fine. I want to go to the airport. I have two suitcases."
          },
          {
            "speaker": "Herr Schmidt",
            "de": "Der Bus fährt von sieben bis zehn Uhr. Das Taxi ist schnell.",
            "en": "The bus runs from seven to ten o'clock. The taxi is fast."
          },
          {
            "speaker": "Ana",
            "de": "Ich möchte ein Ticket. Wo soll ich einsteigen?",
            "en": "I would like a ticket. Where should I get on?"
          },
          {
            "speaker": "Herr Schmidt",
            "de": "Hier, ab acht Uhr. Sie dürfen langsam laufen, aber nicht schnell.",
            "en": "Here, from eight o'clock. You may walk slowly, but not fast."
          },
          {
            "speaker": "Ana",
            "de": "Und wo muss ich aussteigen? Wann fährt der Bus ab?",
            "en": "And where do I have to get off? When does the bus leave?"
          },
          {
            "speaker": "Herr Schmidt",
            "de": "Am Flughafen. Der Bus fährt jetzt ab. Gute Reise!",
            "en": "At the airport. The bus is leaving now. Have a good trip!"
          },
          {
            "speaker": "Ana",
            "de": "Danke! Ich komme um neun Uhr an. Das Flugzeug fliegt um zehn.",
            "en": "Thank you! I arrive at nine o'clock. The plane leaves at ten."
          }
        ],
        "settingEn": "Mr Schmidt works at the station. Ana comes by bicycle."
      },
      "pretest": {
        "promptDe": "Sagen Sie, was man hier nicht machen darf.",
        "promptEn": "Say what one may not do here.",
        "model": "Hier darf man nicht fahren.",
        "accepted": [
          "Hier darf",
          "Man darf",
          "Hier muss"
        ]
      },
      "notice": {
        "title": "Modalverben: können, müssen, dürfen, wollen, sollen",
        "readingExample": {
          "type": "notice",
          "title": "Ein Hinweis am Bahnhof",
          "text": "Bus zum Flughafen: Abfahrt um 9 Uhr. Einsteigen ab 8 Uhr. Mit Ticket dürfen Sie einsteigen. Hier dürfen Sie nicht mit dem Fahrrad fahren.",
          "questionDe": "Wann dürfen Sie einsteigen? Lesen Sie den Hinweis. Achten Sie auf „ab“ und „um“.",
          "questionEn": "When can you board? Read the notice. Look for “ab” (from) and “um” (at).",
          "answer": "ab 8 Uhr",
          "explanationDe": "Sie dürfen ab 8 Uhr einsteigen. Der Bus fährt um 9 Uhr ab. Der Hinweis nennt Zeiten und Regeln.",
          "explanationEn": "You can board from eight. The bus leaves at nine. The notice gives times and rules."
        },
        "bodyDe": "In Aussagen steht das Modalverb auf Position 2: Hier **dürfen** Sie nicht **fahren**. In Ja/Nein-Fragen steht es zuerst: Darf ich hier fahren? Der Infinitiv steht am Ende. dürfen: Erlaubnis, **müssen**: Notwendigkeit, wollen: Absicht, sollen: Auftrag, können: Fähigkeit. ich-/er-Form ohne Endung: ich **will**, ich **muss**, sie **darf**. Zeiten: **von sieben bis zehn Uhr**, **ab acht Uhr**.",
        "bodyEn": "In statements, the modal verb comes second: Hier **dürfen** Sie nicht **fahren**. In yes-no questions, it comes first: Darf ich hier fahren? The infinitive stays at the end. dürfen means permission, **müssen** necessity, wollen intention, sollen an instruction, können ability. The ich- and er-forms have no ending: ich **will**, ich **muss**, sie **darf**. Times: **von sieben bis zehn Uhr** (from seven to ten), **ab acht Uhr** (from eight on).",
        "examples": [
          "Guten Tag. Hier dürfen Sie nicht mit dem Fahrrad fahren.",
          "Am Platz. Den Müll müssen Sie nach Hause nehmen."
        ],
        "formExamples": [
          "Ich kann fahren. Oma kann auch fahren.",
          "Ihr könnt hier einsteigen. Ihr müsst am Bahnhof aussteigen."
        ],
        "ruleSlug": "modal-verbs-intro",
        "bodyAr": "في الجملة الخبرية يأتي الفعل الناقص في الموقع الثاني: Hier dürfen Sie nicht fahren. وفي سؤال نعم أو لا يأتي في أول الجملة: Darf ich hier fahren? ويبقى الفعل الآخر بصيغة المصدر في النهاية. يدلّ dürfen على السماح، وmüssen على الضرورة، وwollen على النية، وsollen على التوجيه، وkönnen على القدرة. لا تأتي النهاية المعتادة مع ich أو er/sie/es: ich will، ich muss، sie darf. للوقت نقول von sieben bis zehn Uhr أو ab acht Uhr."
      },
      "phonetik": {
        "focus": "Kurze Vokale in kann, muss, darf",
        "items": [
          "ich KANN",
          "ich MUSS",
          "ich DARF"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          7
        ]
      },
      "sprechen": {
        "readAloud": [
          5,
          6
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Fragen Sie nach den Regeln im Haus: Was ist erlaubt, was nicht?",
          "promptEn": "Ask about the house rules: what is allowed and what is not?",
          "hintWords": [
            "dürfen",
            "müssen",
            "der Müll"
          ],
          "anrede": "Sie",
          "missionOrder": 7
        }
      },
      "schreiben": {
        "kind": "formular",
        "taskKey": "a12-l09",
        "taskDe": "Ana Chakiri fliegt am 14. Juli nach Marokko. Sie wohnt in Bremen und fährt mit dem Taxi zum Flughafen. Füllen Sie die Anmeldung für die Reise aus.",
        "taskEn": "Ana Chakiri is flying to Morocco on 14 July. She lives in Bremen and takes a taxi to the airport. Fill in the registration form for the trip.",
        "fields": [
          "Familienname",
          "Vorname",
          "Datum",
          "Land",
          "Unterschrift"
        ],
        "minWords": 5,
        "maxWords": 40,
        "sample": "Familienname: Chakiri / Vorname: Ana / Datum: 14. Juli / Land: Marokko / Unterschrift: A. Chakiri"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 7
      },
      "practiceRule": {
        "topics": [
          "modal-verbs-intro"
        ],
        "typedMin": 4,
        "mustCover": [
          "bis",
          "ab"
        ]
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 16,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "1c7dea4c-000f-40d3-a8db-56522ccd2db1",
              "1b893628-7139-44fc-9320-cb9b9c1934ad",
              "6eb82871-60b9-43f9-9bd3-16c41abff4b2",
              "49fbe306-6da9-4576-aa23-0c905db08bef",
              "b7050b8c-8005-4501-b7c9-8e558c4d6c3b",
              "4fafefeb-d11d-46e0-805d-bb88fad20d27",
              "00f9b10e-a8f0-4959-9f09-8056be46f066",
              "19b9bb08-6dc3-4723-9830-af363fdb48e3",
              "9ab444e1-f9ce-46ab-bec9-d3f51d6dcc98",
              "cb17abc8-2bb2-4fad-9d59-171db582ce8b",
              "bc1169cf-dfdf-42a0-9071-b0a320d0393d",
              "efcb7b1c-2664-4e5e-8d21-c94ac2ede328",
              "40591236-9146-4b9c-8c74-5700492dcfa9",
              "a66e49c4-82bd-4f11-8c4a-6707fd323b4a",
              "45358979-cee8-40e2-a2cd-d17729ac377a",
              "der Müll"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "1047e185",
            "meaning": {
              "promptDe": "Was darf Ana hier nicht? Wählen Sie die Bedeutung.",
              "promptEn": "What is Ana not allowed to do here? Choose the meaning.",
              "options": [
                "Take a taxi.",
                "Ride a bicycle.",
                "Walk slowly."
              ],
              "optionsDe": [
                "Mit dem Taxi fahren.",
                "Mit dem Fahrrad fahren.",
                "Langsam laufen."
              ],
              "answer": "Ride a bicycle."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "581d6411",
            "meaning": {
              "promptDe": "Wohin möchte Ana? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Ana want to go? Choose the meaning.",
              "options": [
                "To the railway station.",
                "To the church.",
                "To the airport."
              ],
              "optionsDe": [
                "Zum Bahnhof.",
                "Zur Kirche.",
                "Zum Flughafen."
              ],
              "answer": "To the airport."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "46f81845",
            "meaning": {
              "promptDe": "Wann fährt der Bus? Wählen Sie die Bedeutung.",
              "promptEn": "When does the bus run? Choose the meaning.",
              "options": [
                "From seven to ten.",
                "From eight to eleven.",
                "From nine to twelve."
              ],
              "optionsDe": [
                "Von sieben bis zehn Uhr.",
                "Von acht bis elf Uhr.",
                "Von neun bis zwölf Uhr."
              ],
              "answer": "From seven to ten."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "3557ce25",
            "meaning": {
              "promptDe": "Ab wann kann Ana einsteigen? Wählen Sie die Bedeutung.",
              "promptEn": "From what time can Ana get on? Choose the meaning.",
              "options": [
                "From ten.",
                "From eight.",
                "From nine."
              ],
              "optionsDe": [
                "Ab zehn Uhr.",
                "Ab acht Uhr.",
                "Ab neun Uhr."
              ],
              "answer": "From eight."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "d6def10e",
            "meaning": {
              "promptDe": "Wann fliegt das Flugzeug? Wählen Sie die Bedeutung.",
              "promptEn": "When does the plane leave? Choose the meaning.",
              "options": [
                "At seven.",
                "At nine.",
                "At ten."
              ],
              "optionsDe": [
                "Um sieben Uhr.",
                "Um neun Uhr.",
                "Um zehn Uhr."
              ],
              "answer": "At ten."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht vor dem Flug",
          "titleEn": "Ana’s message before the flight",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message. Answer two questions.",
          "text": "Hallo Lena! Mein Flugzeug fliegt morgen um elf Uhr. Ich habe einen Koffer. Ich möchte mit dem Bus um acht Uhr abfahren und um neun Uhr am Flughafen ankommen. Am Bahnhof darf ich ab halb acht einsteigen. Hier darf ich nicht mit dem Fahrrad fahren. Den Müll nehme ich nach Hause. Bis bald, Ana",
          "questions": [
            {
              "promptDe": "Wann fliegt das Flugzeug? Wählen Sie die Antwort.",
              "promptEn": "When does the plane leave? Choose the answer.",
              "options": [
                "At eleven.",
                "At eight.",
                "At ten."
              ],
              "optionsDe": [
                "Um elf Uhr.",
                "Um acht Uhr.",
                "Um zehn Uhr."
              ],
              "answer": "At eleven.",
              "explanationDe": "Ana schreibt: Mein Flugzeug fliegt morgen um elf Uhr.",
              "explanationEn": "Ana writes that her plane leaves tomorrow at eleven."
            },
            {
              "promptDe": "Wohin nimmt Ana den Müll? Wählen Sie die Antwort.",
              "promptEn": "Where does Ana take the rubbish? Choose the answer.",
              "options": [
                "To the airport.",
                "To the railway station.",
                "Home."
              ],
              "optionsDe": [
                "Zum Flughafen.",
                "Zum Bahnhof.",
                "Nach Hause."
              ],
              "answer": "Home.",
              "explanationDe": "Ana schreibt: Den Müll nehme ich nach Hause.",
              "explanationEn": "Ana writes that she takes the rubbish home."
            }
          ]
        },
        "check": {
          "partner": "Herr Schmidt",
          "open": {
            "de": "Sie sind unterwegs und sprechen mit Herrn Schmidt. Antworten Sie mit eigenen Worten.",
            "en": "You are out and about, speaking with Mr Schmidt. Answer in your own words."
          },
          "passed": {
            "de": "Sie haben nach einer Erlaubnis gefragt, Regeln erklärt, nach einer Haltestelle gefragt und Fahrzeiten genannt.",
            "en": "You asked about permission, explained rules, asked about a stop and gave service times.",
            "ar": "سألتم عمّا يُسمح لكم بفعله، وشرحتم القواعد، وسألتم عن محطة وذكرتم أوقات سير الحافلة."
          },
          "shown": [
            {
              "de": "Ich kann fragen, was ich darf.",
              "en": "I can ask what I am allowed to do.",
              "ar": "أستطيع أن أسأل عمّا يُسمح لي بفعله."
            },
            {
              "de": "Ich kann sagen, was nicht erlaubt ist und was ich machen muss.",
              "en": "I can say what is forbidden and what I must do.",
              "ar": "أستطيع أن أقول ما هو ممنوع وما يجب عليّ فعله."
            },
            {
              "de": "Ich kann nach einem Ein- oder Ausstieg fragen und Fahrzeiten nennen.",
              "en": "I can ask where to get on or off and give service times.",
              "ar": "أستطيع أن أسأل أين أصعد أو أنزل وأن أذكر أوقات سير الحافلة."
            },
            {
              "de": "Ich kann sagen, was ich mit dem Müll machen muss.",
              "en": "I can say what I have to do with the rubbish.",
              "ar": "أستطيع أن أقول ما الذي يجب أن أفعله بالنفايات."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Darf ich?",
                "en": "Part 1: am I allowed?",
                "ar": "الجزء الأول: هل يُسمح لي؟"
              }
            ],
            [
              {
                "de": "Teil 1: Dürfen und müssen",
                "en": "Part 1: may and must",
                "ar": "الجزء الأول: ما هو مسموح وما هو واجب"
              }
            ],
            [
              {
                "de": "Teil 1: Einsteigen und aussteigen",
                "en": "Part 1: getting on and off",
                "ar": "الجزء الأول: الصعود والنزول"
              }
            ],
            [
              {
                "de": "Teil 1: Wohin?",
                "en": "Part 1: where to?",
                "ar": "الجزء الأول: إلى أين؟"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag. Hier ist der Platz.",
                "en": "Good day. This is the square."
              },
              "taskDe": "Fragen Sie, ob Sie hier mit dem Fahrrad fahren dürfen.",
              "taskEn": "Ask whether you may ride a bicycle here.",
              "meaning": {
                "domain": "street",
                "act": "mayAsk",
                "activity": "fahren",
                "vehicle": "Fahrrad",
                "loc": "Platz"
              },
              "accepted": [
                "Darf ich hier mit dem Fahrrad fahren?"
              ],
              "example": "Darf ich hier mit dem Fahrrad fahren?",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag. Hier ist die Haltestelle.",
                    "en": "Good day. This is the bus stop."
                  },
                  "taskDe": "Fragen Sie, ob Sie hier langsam laufen dürfen.",
                  "taskEn": "Ask whether you may walk slowly here.",
                  "meaning": {
                    "domain": "street",
                    "act": "mayAsk",
                    "activity": "laufen",
                    "speed": "langsam",
                    "loc": "Haltestelle"
                  },
                  "accepted": [
                    "Darf ich hier langsam laufen?"
                  ],
                  "example": "Darf ich hier langsam laufen?"
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Hier dürfen Sie nicht mit dem Fahrrad fahren.",
                "en": "You may not ride a bicycle here."
              },
              "taskDe": "Sagen Sie in einem Satz, was hier nicht erlaubt ist.",
              "taskEn": "Say in one sentence what is not allowed here.",
              "meaning": {
                "domain": "street",
                "act": "rule",
                "oneSentence": true,
                "modal": "dürfen",
                "negative": true,
                "activity": "fahren",
                "vehicle": "Fahrrad",
                "loc": "Platz"
              },
              "accepted": [
                "Hier darf man nicht mit dem Fahrrad fahren."
              ],
              "example": "Hier darf man nicht mit dem Fahrrad fahren.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Hier dürfen Sie nicht schnell laufen.",
                    "en": "You may not run fast here."
                  },
                  "taskDe": "Sagen Sie in einem Satz, was hier nicht erlaubt ist.",
                  "taskEn": "Say in one sentence what is not allowed here.",
                  "meaning": {
                    "domain": "street",
                    "act": "rule",
                    "oneSentence": true,
                    "modal": "dürfen",
                    "negative": true,
                    "activity": "laufen",
                    "speed": "schnell",
                    "loc": "Haltestelle"
                  },
                  "accepted": [
                    "Hier darf man nicht schnell laufen."
                  ],
                  "example": "Hier darf man nicht schnell laufen."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Am Platz müssen Sie langsam laufen.",
                "en": "At the square you must walk slowly."
              },
              "taskDe": "Sagen Sie, was Sie dort machen müssen.",
              "taskEn": "Say what you must do there.",
              "meaning": {
                "domain": "street",
                "act": "rule",
                "modal": "müssen",
                "activity": "laufen",
                "speed": "langsam",
                "loc": "Platz",
                "self": true
              },
              "accepted": [
                "Ich muss langsam laufen."
              ],
              "example": "Ich muss langsam laufen.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Sie müssen am Bahnhof aussteigen.",
                    "en": "You must get off at the station."
                  },
                  "taskDe": "Sagen Sie, was Sie dort machen müssen.",
                  "taskEn": "Say what you must do there.",
                  "meaning": {
                    "domain": "street",
                    "act": "rule",
                    "modal": "müssen",
                    "activity": "aussteigen",
                    "loc": "Bahnhof",
                    "self": true
                  },
                  "accepted": [
                    "Ich muss am Bahnhof aussteigen."
                  ],
                  "example": "Ich muss am Bahnhof aussteigen."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Sie haben ein Ticket. Der Bus fährt zum Flughafen.",
                "en": "You have a ticket. The bus goes to the airport."
              },
              "taskDe": "Fragen Sie, wo Sie einsteigen sollen.",
              "taskEn": "Ask where you should get on.",
              "meaning": {
                "domain": "street",
                "act": "board",
                "verb": "einsteigen"
              },
              "accepted": [
                "Wo soll ich einsteigen?"
              ],
              "example": "Wo soll ich einsteigen?",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Sie haben ein Ticket. Der Bus fährt zum Bahnhof.",
                    "en": "You have a ticket. The bus goes to the station."
                  },
                  "taskDe": "Fragen Sie, wo Sie aussteigen sollen.",
                  "taskEn": "Ask where you should get off.",
                  "meaning": {
                    "domain": "street",
                    "act": "board",
                    "verb": "aussteigen"
                  },
                  "accepted": [
                    "Wo soll ich aussteigen?"
                  ],
                  "example": "Wo soll ich aussteigen?"
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Den Müll müssen Sie mit nach Hause nehmen.",
                "en": "You must take the rubbish home."
              },
              "taskDe": "Sagen Sie, wohin Sie den Müll nehmen müssen.",
              "taskEn": "Say where you must take the rubbish.",
              "meaning": {
                "domain": "street",
                "act": "waste",
                "goal": "nach Hause"
              },
              "accepted": [
                "Ich muss den Müll mit nach Hause nehmen."
              ],
              "example": "Ich muss den Müll mit nach Hause nehmen.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Nehmen Sie den Müll bitte mit.",
                    "en": "You must take the rubbish with you."
                  },
                  "taskDe": "Sagen Sie, was Sie mit dem Müll machen müssen.",
                  "taskEn": "Say what you must do with the rubbish.",
                  "meaning": {
                    "domain": "street",
                    "act": "waste",
                    "goal": "mitnehmen"
                  },
                  "accepted": [
                    "Ich nehme den Müll mit."
                  ],
                  "example": "Ich nehme den Müll mit."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Der Bus fährt von sieben bis zehn Uhr.",
                "en": "The bus runs from seven to ten."
              },
              "taskDe": "Sagen Sie, von wann bis wann der Bus fährt.",
              "taskEn": "Say when the bus service starts and ends.",
              "meaning": {
                "domain": "street",
                "act": "window",
                "vehicle": "Bus",
                "start": 420,
                "end": 600
              },
              "accepted": [
                "Der Bus fährt von sieben bis zehn Uhr."
              ],
              "example": "Der Bus fährt von sieben bis zehn Uhr.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Ab acht Uhr können Sie einsteigen.",
                    "en": "You can get on from eight."
                  },
                  "taskDe": "Sagen Sie, ab wann Sie einsteigen können.",
                  "taskEn": "Say from what time you can get on.",
                  "meaning": {
                    "domain": "street",
                    "act": "start",
                    "verb": "einsteigen",
                    "start": 480
                  },
                  "accepted": [
                    "Ich kann ab acht Uhr einsteigen."
                  ],
                  "example": "Ich kann ab acht Uhr einsteigen."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 10 sucht Ana Kleidung für sich und ihre Familie.",
        "en": "In Lektion 10, Ana looks for clothes for herself and her family."
      }
    },
    {
      "nr": 10,
      "id": "a1.2-l10",
      "slug": "kleidung-kaufen",
      "title": "Kleidung kaufen",
      "situation": "Kleidung kaufen und Vergleiche ziehen",
      "handlungsfeld": "Einkaufen: Kleidung auswählen und vergleichen",
      "canDo": [
        "Ich kann sagen, für wen ich etwas kaufe.",
        "Ich kann nach der Größe fragen.",
        "Ich kann sagen, welche Jacke mir passt.",
        "Ich kann zwei Sachen vergleichen: billiger als."
      ],
      "examTeile": [
        "Hören Teil 1",
        "Sprechen Teil 2",
        "Schreiben Teil 2"
      ],
      "grammarSlugs": [
        "prepositions-accusative",
        "accusative-intro"
      ],
      "primarySlug": "prepositions-accusative",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "die Hose",
          "word": "Hose",
          "article": "die",
          "plural": "Hosen",
          "en": "trousers",
          "wordId": "636e69c5-0948-43a5-8602-8e2a0eda9ae1"
        },
        {
          "de": "das Hemd",
          "word": "Hemd",
          "article": "das",
          "plural": "Hemden",
          "en": "shirt",
          "wordId": "84f8218f-6655-4f36-8f8b-12010d211318"
        },
        {
          "de": "die Jacke",
          "word": "Jacke",
          "article": "die",
          "plural": "Jacken",
          "en": "jacket",
          "wordId": "cdc34efe-228a-4f92-860a-41e0a1805a9b"
        },
        {
          "de": "der Mantel",
          "word": "Mantel",
          "article": "der",
          "plural": "Mäntel",
          "en": "coat",
          "wordId": "4b602571-d3b7-477e-8598-8cd1c4290684"
        },
        {
          "de": "der Schuh",
          "word": "Schuh",
          "article": "der",
          "plural": "Schuhe",
          "en": "shoe",
          "wordId": "5af4dd5a-7956-4dac-96e1-77b10efd976e"
        },
        {
          "de": "die Socke",
          "word": "Socke",
          "article": "die",
          "plural": "Socken",
          "en": "sock",
          "wordId": "718a698f-879c-4e5b-973e-04338846c883"
        },
        {
          "de": "der Pullover",
          "word": "Pullover",
          "article": "der",
          "plural": "Pullover",
          "en": "pullover",
          "wordId": "79225b71-9462-4839-9f6a-de9d7c8b5026"
        },
        {
          "de": "das Kleid",
          "word": "Kleid",
          "article": "das",
          "plural": "Kleider",
          "en": "dress",
          "wordId": "f4bd3e60-96a3-4f29-9bf9-a3fe581f3fb9"
        },
        {
          "de": "der Rock",
          "word": "Rock",
          "article": "der",
          "plural": "Röcke",
          "en": "skirt",
          "wordId": "15695b2f-0465-4e9d-b07d-127b67ef94cd"
        },
        {
          "de": "die Mütze",
          "word": "Mütze",
          "article": "die",
          "plural": "Mützen",
          "en": "cap",
          "wordId": "8af6ff9b-ba55-448d-9bc6-01dbd255aad4"
        },
        {
          "de": "der Schal",
          "word": "Schal",
          "article": "der",
          "plural": "Schals",
          "en": "scarf",
          "wordId": "8bdc3b8e-d118-4f49-a22b-e4c13cf93128"
        },
        {
          "de": "die Größe",
          "word": "Größe",
          "article": "die",
          "plural": "Größen",
          "en": "size",
          "wordId": "e7bb95a2-51f8-4603-8c63-9f5adae6584b"
        },
        {
          "de": "tragen",
          "word": "tragen",
          "article": null,
          "plural": null,
          "en": "to wear (er trägt)",
          "wordId": "753a4cc5-087a-424f-8b35-c7eedff05a4d"
        },
        {
          "de": "anziehen",
          "word": "anziehen",
          "article": null,
          "plural": null,
          "en": "to put on",
          "wordId": "c5a3a2ce-5066-4e81-9ec0-e62a4b3020d6"
        },
        {
          "de": "passen",
          "word": "passen",
          "article": null,
          "plural": null,
          "en": "to fit",
          "wordId": "28162199-b453-48cb-9b78-455fdfd9ec39"
        },
        {
          "de": "billig",
          "word": "billig",
          "article": null,
          "plural": null,
          "en": "cheap",
          "wordId": "1f291da6-52ee-438c-9e70-9e9e212a301a"
        },
        {
          "de": "gefallen",
          "word": "gefallen",
          "article": null,
          "plural": null,
          "en": "to please (es gefällt mir: I like it)"
        },
        {
          "de": "gehören",
          "word": "gehören",
          "article": null,
          "plural": null,
          "en": "to belong to"
        }
      ],
      "dialog": {
        "title": "Im Kaufhaus",
        "setting": "Ana und Lena kaufen Kleidung im Kaufhaus.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Gehört die Jacke dir? Sie ist für dich zu groß.",
            "en": "Is the jacket yours? It is too big for you."
          },
          {
            "speaker": "Ana",
            "de": "Ja. Welche Größe hat der Mantel für meinen Bruder?",
            "en": "Yes. What size is the coat for my brother?"
          },
          {
            "speaker": "Lena",
            "de": "Größe 50. Ohne den Schal ist er billig.",
            "en": "Size 50. Without the scarf it is cheap."
          },
          {
            "speaker": "Ana",
            "de": "Ich trage gern eine Hose, ein Hemd und ein Kleid.",
            "en": "I like wearing trousers, a shirt and a dress."
          },
          {
            "speaker": "Lena",
            "de": "Der Rock ist zu kurz. Der Pullover passt dir gut.",
            "en": "The skirt is too short. The pullover fits you well."
          },
          {
            "speaker": "Ana",
            "de": "Er gefällt mir. Den Pullover ziehe ich morgen an.",
            "en": "I like it. I will put the pullover on tomorrow."
          },
          {
            "speaker": "Lena",
            "de": "Die Schuhe passen. Ohne Socken gehe ich nicht.",
            "en": "The shoes fit. I do not go without socks."
          },
          {
            "speaker": "Ana",
            "de": "Ich kaufe die Mütze für meine Oma. Ich habe zehn Euro.",
            "en": "I am buying the cap for my grandma. I have ten euros."
          },
          {
            "speaker": "Lena",
            "de": "Die Mütze ist billiger als der Schal.",
            "en": "The cap is cheaper than the scarf."
          },
          {
            "speaker": "Ana",
            "de": "Gut. Ich gehe durch das Kaufhaus und bezahle.",
            "en": "Good. I will walk through the store and pay."
          }
        ],
        "settingEn": "Ana and Lena are buying clothes in the department store."
      },
      "pretest": {
        "promptDe": "Sagen Sie, für wen Sie etwas kaufen.",
        "promptEn": "Say who you are buying something for.",
        "model": "Ich kaufe eine Mütze für meine Oma.",
        "accepted": [
          "Ich kaufe",
          "Für",
          "Ich brauche"
        ]
      },
      "notice": {
        "title": "Präpositionen mit Akkusativ",
        "bodyDe": "Nach **für**, **ohne** und **durch** steht der Akkusativ: **für den** Bruder, **ohne den** Schal, **durch das** Kaufhaus. Nur das Maskulinum ändert die Form; feminin, neutrum und Plural bleiben gleich: für **die** Oma, für **das** Kind. Vergleich mit **als**: Die Mütze ist **billiger als** der Schal. Dativ bei gefallen, passen, gehören: Er **gefällt mir**. Er **passt dir**. Die Jacke **gehört dir**.",
        "bodyEn": "After **für** (for), **ohne** (without) and **durch** (through) comes the accusative: **für den** Bruder, **ohne den** Schal, **durch das** Kaufhaus. Only masculine nouns change; feminine, neuter and plural stay the same: für **die** Oma, für **das** Kind. Comparison with **als** (than): Die Mütze ist **billiger als** der Schal. gefallen (please), passen (fit) and gehören (belong) take the dative: Er **gefällt mir** (I like it). Er **passt dir** (it fits you). Die Jacke **gehört dir** (the jacket is yours).",
        "examples": [
          "Die Mütze ist billiger als der Schal.",
          "Ich kaufe die Mütze für meine Oma. Ich habe zehn Euro."
        ],
        "ruleSlug": "prepositions-accusative",
        "bodyAr": "تأتي حالة النصب Akkusativ بعد für وohne وdurch. مثل für den Bruder وohne den Schal وdurch das Kaufhaus. يتغيّر شكل المذكر وحده، وتبقى صيغة المؤنث والمحايد والجمع كما هي. نقول für die Oma وfür das Kind. نستخدم als للمقارنة مثل Die Mütze ist billiger als der Schal. ويأتي المفعول في حالة الجرّ Dativ مع gefallen وpassen وgehören مثل Er gefällt mir وEr passt dir وDie Jacke gehört dir."
      },
      "phonetik": {
        "focus": "Die Endung -er im Vergleich",
        "items": [
          "BIL-lig",
          "BIL-li-ger",
          "GRÖ-ßer"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          2,
          6
        ]
      },
      "sprechen": {
        "readAloud": [
          0,
          8
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Fragen und antworten Sie im Geschäft: Für wen? Welche Größe? Mit oder ohne Schal?",
          "promptEn": "Ask and answer in the shop: for whom? which size? with or without a scarf?",
          "hintWords": [
            "die Jacke",
            "die Größe",
            "passen"
          ],
          "anrede": "Sie",
          "missionOrder": 8
        }
      },
      "schreiben": {
        "kind": "mitteilung",
        "taskKey": "a12-l10",
        "taskDe": "Sie kaufen Kleidung für eine Freundin. Schreiben Sie ihr eine kurze Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.",
        "taskEn": "You are buying clothes for a friend. Write her a short message. Open with a greeting and close with a sign-off. Cover three points: what you are buying; what size the jacket is; when you will bring the things.",
        "leitpunkte": [
          "Was Sie kaufen",
          "Welche Größe die Jacke hat",
          "Wann Sie die Sachen bringen"
        ],
        "minWords": 25,
        "maxWords": 45,
        "sample": "Hallo Lena, ich kaufe eine Jacke und einen Pullover für dich. Die Jacke hat Größe 38. Der Pullover ist billiger. Ich bringe alles am Montag. Viele Grüße, Ana"
      },
      "links": {
        "listeningExercise": 1,
        "readingOrder": 3
      },
      "practiceRule": {
        "topics": [
          "prepositions-accusative",
          "accusative-intro"
        ],
        "typedMin": 3
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 18,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "636e69c5-0948-43a5-8602-8e2a0eda9ae1",
              "84f8218f-6655-4f36-8f8b-12010d211318",
              "cdc34efe-228a-4f92-860a-41e0a1805a9b",
              "4b602571-d3b7-477e-8598-8cd1c4290684",
              "5af4dd5a-7956-4dac-96e1-77b10efd976e",
              "718a698f-879c-4e5b-973e-04338846c883",
              "79225b71-9462-4839-9f6a-de9d7c8b5026",
              "f4bd3e60-96a3-4f29-9bf9-a3fe581f3fb9",
              "15695b2f-0465-4e9d-b07d-127b67ef94cd",
              "8af6ff9b-ba55-448d-9bc6-01dbd255aad4",
              "8bdc3b8e-d118-4f49-a22b-e4c13cf93128",
              "e7bb95a2-51f8-4603-8c63-9f5adae6584b",
              "753a4cc5-087a-424f-8b35-c7eedff05a4d",
              "c5a3a2ce-5066-4e81-9ec0-e62a4b3020d6",
              "28162199-b453-48cb-9b78-455fdfd9ec39",
              "1f291da6-52ee-438c-9e70-9e9e212a301a",
              "gefallen",
              "gehören"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "506af2c7",
            "meaning": {
              "promptDe": "Für wen sucht Ana einen Mantel? Wählen Sie die Bedeutung.",
              "promptEn": "Who is Ana looking for a coat for? Choose the meaning.",
              "options": [
                "For her grandma.",
                "For her brother.",
                "For Lena."
              ],
              "optionsDe": [
                "Für ihre Oma.",
                "Für ihren Bruder.",
                "Für Lena."
              ],
              "answer": "For her brother."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "f53e3ed8",
            "meaning": {
              "promptDe": "Welche Größe hat der Mantel? Wählen Sie die Bedeutung.",
              "promptEn": "What size is the coat? Choose the meaning.",
              "options": [
                "Size 38.",
                "Size 40.",
                "Size 50."
              ],
              "optionsDe": [
                "Größe 38.",
                "Größe 40.",
                "Größe 50."
              ],
              "answer": "Size 50."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "b0b030ea",
            "meaning": {
              "promptDe": "Was passt Ana gut? Wählen Sie die Bedeutung.",
              "promptEn": "What fits Ana well? Choose the meaning.",
              "options": [
                "The jumper.",
                "The skirt.",
                "The jacket."
              ],
              "optionsDe": [
                "Der Pullover.",
                "Der Rock.",
                "Die Jacke."
              ],
              "answer": "The jumper."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "c9e19f52",
            "meaning": {
              "promptDe": "Für wen kauft Ana die Mütze? Wählen Sie die Bedeutung.",
              "promptEn": "Who is Ana buying the hat for? Choose the meaning.",
              "options": [
                "For herself.",
                "For her grandma.",
                "For her brother."
              ],
              "optionsDe": [
                "Für sich.",
                "Für ihre Oma.",
                "Für ihren Bruder."
              ],
              "answer": "For her grandma."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "ed71a603",
            "meaning": {
              "promptDe": "Was ist billiger? Wählen Sie die Bedeutung.",
              "promptEn": "Which item is cheaper? Choose the meaning.",
              "options": [
                "The scarf.",
                "The coat.",
                "The hat."
              ],
              "optionsDe": [
                "Der Schal.",
                "Der Mantel.",
                "Die Mütze."
              ],
              "answer": "The hat."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht nach dem Einkauf",
          "titleEn": "Ana’s message after shopping",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message. Answer two questions.",
          "text": "Hallo Lena! Der Pullover passt gut. Morgen möchte ich ihn anziehen. Der Pullover und der Schal gefallen mir. Mein Bruder hat jetzt einen Mantel. Ohne den Schal ist der Mantel billig. Ich kaufe die Mütze für meine Oma. Sie ist billiger als der Schal. Meine Jacke ist aber zu groß. Viele Grüße, Ana",
          "questions": [
            {
              "promptDe": "Was hat Anas Bruder jetzt? Wählen Sie die Antwort.",
              "promptEn": "What does Ana’s brother have now? Choose the answer.",
              "options": [
                "A jumper.",
                "A coat.",
                "A scarf."
              ],
              "optionsDe": [
                "Einen Pullover.",
                "Einen Mantel.",
                "Einen Schal."
              ],
              "answer": "A coat.",
              "explanationDe": "Ana schreibt: Mein Bruder hat jetzt einen Mantel.",
              "explanationEn": "Ana writes that her brother now has a coat."
            },
            {
              "promptDe": "Was ist zu groß? Wählen Sie die Antwort.",
              "promptEn": "What is too big? Choose the answer.",
              "options": [
                "The hat.",
                "The jumper.",
                "The jacket."
              ],
              "optionsDe": [
                "Die Mütze.",
                "Der Pullover.",
                "Die Jacke."
              ],
              "answer": "The jacket.",
              "explanationDe": "Ana schreibt: Meine Jacke ist aber zu groß.",
              "explanationEn": "Ana writes that her jacket is too big."
            }
          ]
        },
        "check": {
          "partner": "Frau Stein",
          "open": {
            "de": "Sie suchen Kleidung und sprechen mit Frau Stein. Antworten Sie mit Ihren Angaben in eigenen Worten.",
            "en": "You are looking for clothes and speaking with Ms Stein. Use your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben nach der Größe gefragt, die Kleidung verglichen und gesagt, wem sie passt und für wen sie ist.",
            "en": "You asked about size, compared clothes and said who they fit and who they are for.",
            "ar": "سألتم عن المقاس وقارنتم بين قطع الملابس، وقلتم من يناسبه مقاسها ولمن هي."
          },
          "shown": [
            {
              "de": "Ich kann sagen, für wen ich etwas nehme und was ich nicht dazu möchte.",
              "en": "I can say who I am getting something for and what I do not want with it.",
              "ar": "أستطيع أن أقول لمن آخذ شيئًا وما الذي لا أريده معه."
            },
            {
              "de": "Ich kann nach der Größe eines Kleidungsstücks fragen.",
              "en": "I can ask the size of a piece of clothing.",
              "ar": "أستطيع أن أسأل عن مقاس قطعة ملابس."
            },
            {
              "de": "Ich kann sagen, ob mir ein Kleidungsstück passt.",
              "en": "I can say whether a piece of clothing fits me.",
              "ar": "أستطيع أن أقول إن كان مقاس قطعة ملابس يناسبني."
            },
            {
              "de": "Ich kann mit „billiger als“ zwei Sachen vergleichen.",
              "en": "I can compare two things using billiger als.",
              "ar": "أستطيع أن أقارن بين شيئين باستخدام billiger als، أي أرخص من."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Für wen? Mit oder ohne?",
                "en": "Part 1: for whom? With or without?",
                "ar": "الجزء الأول: لمن؟ مع أم من دون؟"
              }
            ],
            [
              {
                "de": "Teil 1: Welche Größe?",
                "en": "Part 1: what size?",
                "ar": "الجزء الأول: ما المقاس؟"
              }
            ],
            [
              {
                "de": "Teil 1: Passt es?",
                "en": "Part 1: does it fit?",
                "ar": "الجزء الأول: هل المقاس مناسب؟"
              }
            ],
            [
              {
                "de": "Teil 1: Billiger als",
                "en": "Part 1: cheaper than",
                "ar": "الجزء الأول: أرخص من"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 1,
              "cue": {
                "de": "Guten Tag. Hier sind die Jacke und der Mantel.",
                "en": "Good day. Here are the jacket and coat."
              },
              "taskDe": "Fragen Sie nach der Größe der Jacke.",
              "taskEn": "Ask what size the jacket is.",
              "meaning": {
                "domain": "clothes",
                "act": "size",
                "thing": "Jacke",
                "pronoun": "sie"
              },
              "accepted": [
                "Welche Größe hat die Jacke?"
              ],
              "example": "Welche Größe hat die Jacke?",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Guten Tag. Hier sind der Mantel und der Pullover.",
                    "en": "Good day. Here are the coat and jumper."
                  },
                  "taskDe": "Fragen Sie nach der Größe des Mantels.",
                  "taskEn": "Ask what size the coat is.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "size",
                    "thing": "Mantel",
                    "pronoun": "er"
                  },
                  "accepted": [
                    "Welche Größe hat der Mantel?"
                  ],
                  "example": "Welche Größe hat der Mantel?"
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Für wen ist der Mantel?",
                "en": "Who is the coat for?"
              },
              "taskDe": "Ihre Angabe: Ihr Bruder. Sagen Sie, für wen der Mantel ist.",
              "taskEn": "Your fact: your brother. Say who the coat is for.",
              "meaning": {
                "domain": "clothes",
                "act": "recipient",
                "thing": "Mantel",
                "person": "Bruder",
                "pronoun": "er"
              },
              "accepted": [
                "Der Mantel ist für meinen Bruder."
              ],
              "example": "Der Mantel ist für meinen Bruder.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Für wen ist der Schal?",
                    "en": "Who is the scarf for?"
                  },
                  "taskDe": "Ihre Angabe: Ihre Oma. Sagen Sie, für wen der Schal ist.",
                  "taskEn": "Your fact: your grandma. Say who the scarf is for.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "recipient",
                    "thing": "Schal",
                    "person": "Oma",
                    "pronoun": "er"
                  },
                  "accepted": [
                    "Der Schal ist für meine Oma."
                  ],
                  "example": "Der Schal ist für meine Oma."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Passt die Jacke?",
                "en": "Does the jacket fit?"
              },
              "taskDe": "Ihre Angaben: Jacke, zu groß. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: the jacket is too big. Answer in one sentence.",
              "meaning": {
                "domain": "clothes",
                "act": "fit",
                "oneSentence": true,
                "thing": "Jacke",
                "pronoun": "sie",
                "trait": "groß"
              },
              "accepted": [
                "Die Jacke ist zu groß."
              ],
              "example": "Die Jacke ist zu groß.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Passt der Pullover?",
                    "en": "Does the jumper fit?"
                  },
                  "taskDe": "Ihre Angaben: Pullover, zu klein. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: the jumper is too small. Answer in one sentence.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "fit",
                    "oneSentence": true,
                    "thing": "Pullover",
                    "pronoun": "er",
                    "trait": "klein"
                  },
                  "accepted": [
                    "Der Pullover ist zu klein."
                  ],
                  "example": "Der Pullover ist zu klein."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Hier sind die Mütze und der Schal.",
                "en": "Here are the hat and scarf."
              },
              "taskDe": "Ihre Angabe: Die Mütze kostet weniger. Vergleichen Sie beide mit „billiger als“.",
              "taskEn": "Your fact: the hat costs less. Compare both using billiger als.",
              "meaning": {
                "domain": "clothes",
                "act": "compare",
                "cheaper": "Mütze",
                "dearer": "Schal"
              },
              "accepted": [
                "Die Mütze ist billiger als der Schal."
              ],
              "example": "Die Mütze ist billiger als der Schal.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Hier sind der Schal und der Mantel.",
                    "en": "Here are the scarf and coat."
                  },
                  "taskDe": "Ihre Angabe: Der Schal kostet weniger. Vergleichen Sie beide mit „billiger als“.",
                  "taskEn": "Your fact: the scarf costs less. Compare both using billiger als.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "compare",
                    "cheaper": "Schal",
                    "dearer": "Mantel"
                  },
                  "accepted": [
                    "Der Schal ist billiger als der Mantel."
                  ],
                  "example": "Der Schal ist billiger als der Mantel."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Und der Mantel und der Schal?",
                "en": "What about the coat and scarf?"
              },
              "taskDe": "Ihre Angabe: nur der Mantel. Sagen Sie mit „ohne“, was Sie nehmen.",
              "taskEn": "Your fact: the coat only. Say what you’ll take using ohne.",
              "meaning": {
                "domain": "clothes",
                "act": "without",
                "thing": "Mantel",
                "pronoun": "ihn",
                "excluded": "Schal"
              },
              "accepted": [
                "Ich nehme den Mantel ohne den Schal."
              ],
              "example": "Ich nehme den Mantel ohne den Schal.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Und die Schuhe und die Socken?",
                    "en": "What about the shoes and socks?"
                  },
                  "taskDe": "Ihre Angabe: nur die Schuhe. Sagen Sie mit „ohne“, was Sie nehmen.",
                  "taskEn": "Your fact: the shoes only. Say what you’ll take using ohne.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "without",
                    "thing": "Schuhe",
                    "pronoun": "sie",
                    "excluded": "Socken"
                  },
                  "accepted": [
                    "Ich nehme die Schuhe ohne Socken."
                  ],
                  "example": "Ich nehme die Schuhe ohne Socken."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Und die Jacke, passt sie jetzt?",
                "en": "And the jacket, does it fit now?"
              },
              "taskDe": "Sie haben die Jacke jetzt in einer anderen Größe. Sagen Sie, dass sie gut passt.",
              "taskEn": "You now have the jacket in another size. Say that it fits well.",
              "meaning": {
                "domain": "clothes",
                "act": "fit",
                "thing": "Jacke",
                "pronoun": "sie",
                "trait": "gut"
              },
              "accepted": [
                "Die Jacke passt mir gut."
              ],
              "example": "Die Jacke passt mir gut.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Und der Pullover, passt er jetzt?",
                    "en": "And the jumper, does it fit now?"
                  },
                  "taskDe": "Sie haben den Pullover jetzt in einer anderen Größe. Sagen Sie, dass er gut passt.",
                  "taskEn": "You now have the jumper in another size. Say that it fits well.",
                  "meaning": {
                    "domain": "clothes",
                    "act": "fit",
                    "thing": "Pullover",
                    "pronoun": "er",
                    "trait": "gut"
                  },
                  "accepted": [
                    "Der Pullover passt mir gut."
                  ],
                  "example": "Der Pullover passt mir gut."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 11 sprechen Ana und Tim über das Wetter und die Jahreszeiten.",
        "en": "In Lektion 11, Ana and Tim talk about the weather and seasons."
      }
    },
    {
      "nr": 11,
      "id": "a1.2-l11",
      "slug": "wie-ist-das-wetter",
      "title": "Wie ist das Wetter?",
      "situation": "Wetter und Jahreszeiten",
      "handlungsfeld": "Alltag: über das Wetter sprechen",
      "canDo": [
        "Ich kann sagen, wie das Wetter heute ist.",
        "Ich kann die Temperatur in Grad nennen.",
        "Ich kann sagen, wie das Wetter im Sommer und im Winter ist.",
        "Ich kann sagen, seit wann es regnet."
      ],
      "examTeile": [
        "Hören Teil 3",
        "Sprechen Teil 2",
        "Schreiben Teil 1"
      ],
      "grammarSlugs": [
        "dative-prepositions-intro",
        "basic-sentence-structure"
      ],
      "primarySlug": "dative-prepositions-intro",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "das Wetter",
          "word": "Wetter",
          "article": "das",
          "plural": "—",
          "en": "weather",
          "wordId": "a0851ddb-2700-4c1b-8832-43509cf4e6cf"
        },
        {
          "de": "der Regen",
          "word": "Regen",
          "article": "der",
          "plural": "—",
          "en": "rain",
          "wordId": "6eae65fa-5294-4088-98fd-4a018b47a735"
        },
        {
          "de": "regnen",
          "word": "regnen",
          "article": null,
          "plural": null,
          "en": "to rain",
          "wordId": "a089c0f1-4e30-43bd-b431-42a362604ccd"
        },
        {
          "de": "der Schnee",
          "word": "Schnee",
          "article": "der",
          "plural": "—",
          "en": "snow",
          "wordId": "e36f1a51-1c06-440b-8cc7-a5d98834dd0f"
        },
        {
          "de": "schneien",
          "word": "schneien",
          "article": null,
          "plural": null,
          "en": "to snow",
          "wordId": "dd1fa1ef-9d1f-4739-8f18-908e3c1e180a"
        },
        {
          "de": "die Sonne",
          "word": "Sonne",
          "article": "die",
          "plural": "—",
          "en": "sun",
          "wordId": "20981a4e-fbac-4dd7-af79-39ab73d40e2b"
        },
        {
          "de": "sonnig",
          "word": "sonnig",
          "article": null,
          "plural": null,
          "en": "sunny",
          "wordId": "bb575dc6-c790-48f2-8c49-58cb073a21dc"
        },
        {
          "de": "die Wolke",
          "word": "Wolke",
          "article": "die",
          "plural": "Wolken",
          "en": "cloud",
          "wordId": "6e580815-beb6-418e-a0f4-cb2039c14941"
        },
        {
          "de": "wolkig",
          "word": "wolkig",
          "article": null,
          "plural": null,
          "en": "cloudy",
          "wordId": "576ed14b-6df3-4fac-b5cd-e9002691d01c"
        },
        {
          "de": "der Wind",
          "word": "Wind",
          "article": "der",
          "plural": "—",
          "en": "wind",
          "wordId": "6b40474c-7baf-41c9-a303-c92925fe6a9e"
        },
        {
          "de": "windig",
          "word": "windig",
          "article": null,
          "plural": null,
          "en": "windy",
          "wordId": "3672ec34-1f26-4ff5-b22e-7e9ae67fcfb7"
        },
        {
          "de": "das Gewitter",
          "word": "Gewitter",
          "article": "das",
          "plural": "Gewitter",
          "en": "thunderstorm",
          "wordId": "f5721c99-1ca7-4e74-971c-df81a4acf224"
        },
        {
          "de": "der Grad",
          "word": "Grad",
          "article": "der",
          "plural": "Grad",
          "en": "degree",
          "wordId": "74dcdbbc-5f88-45dc-b2bc-826b3a214ea8"
        },
        {
          "de": "die Temperatur",
          "word": "Temperatur",
          "article": "die",
          "plural": "Temperaturen",
          "en": "temperature",
          "wordId": "b51d1900-e5c9-4aca-9fea-c97e9b36f9f2"
        },
        {
          "de": "der Sommer",
          "word": "Sommer",
          "article": "der",
          "plural": "Sommer",
          "en": "summer",
          "wordId": "0492dd0c-3134-4adb-aa54-0d62babf5fd4"
        },
        {
          "de": "der Winter",
          "word": "Winter",
          "article": "der",
          "plural": "Winter",
          "en": "winter",
          "wordId": "035a2260-b7ee-4c97-8fa5-19c3fa33815f"
        },
        {
          "de": "die Jahreszeit",
          "word": "Jahreszeit",
          "article": "die",
          "plural": "Jahreszeiten",
          "en": "season",
          "wordId": "5ffa8aa3-7dce-48df-b325-54320b8901ff"
        },
        {
          "de": "kalt",
          "word": "kalt",
          "article": null,
          "plural": null,
          "en": "cold",
          "wordId": "ea1aa9b9-fc98-4a69-ba58-2ee5d362a77c"
        },
        {
          "de": "warm",
          "word": "warm",
          "article": null,
          "plural": null,
          "en": "warm",
          "wordId": "0f405621-8137-4e2c-a69b-205f0b41cf0a"
        }
      ],
      "dialog": {
        "title": "Seit einer Woche regnet es",
        "setting": "Tim fragt Ana nach dem Wetter in Marokko.",
        "lines": [
          {
            "speaker": "Tim",
            "de": "Wie ist das Wetter im Sommer bei dir?",
            "en": "What is the weather like in summer where you are?"
          },
          {
            "speaker": "Ana",
            "de": "Im Sommer ist es sonnig, bei dreißig Grad.",
            "en": "In summer it is sunny, around thirty degrees."
          },
          {
            "speaker": "Tim",
            "de": "Und im Winter? Bei uns schneit es oft.",
            "en": "And in winter? Where we live it often snows."
          },
          {
            "speaker": "Ana",
            "de": "Bei uns kommt der Schnee nie. Die Sonne ist immer warm.",
            "en": "Where I live, the snow never comes. The sun is always warm."
          },
          {
            "speaker": "Tim",
            "de": "Seit einer Woche regnet es. Es ist wolkig.",
            "en": "It has been raining for a week. It is cloudy."
          },
          {
            "speaker": "Ana",
            "de": "Die Wolke ist da und der Wind ist kalt.",
            "en": "The cloud is there and the wind is cold."
          },
          {
            "speaker": "Tim",
            "de": "Heute ist es windig. Am Abend kommt ein Gewitter.",
            "en": "Today it is windy. In the evening a thunderstorm is coming."
          },
          {
            "speaker": "Ana",
            "de": "Die Temperatur ist bei zehn Grad. Zum Bahnhof gehe ich nicht.",
            "en": "The temperature is around ten degrees. I am not walking to the station."
          },
          {
            "speaker": "Tim",
            "de": "Vor einer Woche war es warm. Welche Jahreszeit ist bei dir schön?",
            "en": "A week ago it was warm. Which season is nice where you are?"
          },
          {
            "speaker": "Ana",
            "de": "Der Sommer. Nach dem Regen gehe ich zur Brücke.",
            "en": "Summer. After the rain I walk to the bridge."
          }
        ],
        "settingEn": "Tim asks Ana about the weather in Morocco."
      },
      "pretest": {
        "promptDe": "Sagen Sie, wie das Wetter heute ist.",
        "promptEn": "Say what the weather is like today.",
        "model": "Heute ist es sonnig.",
        "accepted": [
          "Heute ist",
          "Es ist",
          "Das Wetter ist"
        ]
      },
      "notice": {
        "title": "Präpositionen mit Dativ",
        "bodyDe": "Nach mit, nach, bei, seit, von, zu und aus steht der Dativ: **nach dem** Regen, **bei** zehn Grad, **seit einer** Woche. Auch vor + Zeit: **vor einer** Woche. In dem wird **im** Sommer, an dem **am** Abend, zu der **zur** Brücke, zu dem **zum** Bahnhof — die Wendungen aus Lektion 1.",
        "bodyEn": "After mit, nach, bei, seit, von, zu and aus comes the dative: **nach dem** Regen, **bei** zehn Grad, **seit einer** Woche (for a week). Also vor with time: **vor einer** Woche (a week ago). in dem → **im** Sommer, an dem → **am** Abend, zu der → **zur** Brücke, zu dem → **zum** Bahnhof — the phrases from Lektion 1.",
        "examples": [
          "Seit einer Woche regnet es. Es ist wolkig.",
          "Der Sommer. Nach dem Regen gehe ich zur Brücke."
        ],
        "ruleSlug": "dative-prepositions-intro",
        "bodyAr": "تأتي حالة الجرّ Dativ بعد mit وnach وbei وseit وvon وzu وaus. مثل nach dem Regen وbei zehn Grad وseit einer Woche. إذا استمرّ الأمر حتى الآن، نقول seit einer Woche أي «منذ أسبوع». أما vor einer Woche فتعني «قبل أسبوع» وتحدّد وقتًا في الماضي. تندمج بعض حروف الجرّ مع الأداة. نقول im Sommer من in dem، وam Abend من an dem، وzur Brücke من zu der، وzum Bahnhof من zu dem. ظهرت هذه العبارات في الدرس الأول."
      },
      "phonetik": {
        "focus": "Langes e, kurzes o: Schnee – Sonne",
        "items": [
          "der SCHNEE",
          "die SON-ne",
          "das Ge-WIT-ter"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          4
        ]
      },
      "sprechen": {
        "readAloud": [
          0,
          9
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Fragen und antworten Sie zum Thema Wetter: Sommer? Winter? Temperatur?",
          "promptEn": "Ask and answer questions about the weather: summer? winter? temperature?",
          "hintWords": [
            "das Wetter",
            "sonnig",
            "die Temperatur"
          ],
          "anrede": "Sie",
          "missionOrder": null
        }
      },
      "schreiben": {
        "kind": "formular",
        "taskKey": "a12-l11",
        "taskDe": "Lena Brandt meldet sich für den Ausflug am Sonntag an. Sie wohnt in Köln und fährt mit dem Bus. Füllen Sie die Anmeldung für den Ausflug aus.",
        "taskEn": "Lena Brandt signs up for the outing on Sunday. She lives in Cologne and travels by bus. Fill in the registration form for the outing.",
        "fields": [
          "Familienname",
          "Vorname",
          "Stadt",
          "Verkehrsmittel",
          "Unterschrift"
        ],
        "minWords": 5,
        "maxWords": 40,
        "sample": "Familienname: Brandt / Vorname: Lena / Stadt: Köln / Verkehrsmittel: Bus / Unterschrift: L. Brandt"
      },
      "links": {
        "listeningExercise": 6,
        "readingOrder": null
      },
      "practiceRule": {
        "topics": [
          "dative-prepositions-intro"
        ],
        "typedMin": 4,
        "mustCover": [
          "vor"
        ]
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 19,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "a0851ddb-2700-4c1b-8832-43509cf4e6cf",
              "6eae65fa-5294-4088-98fd-4a018b47a735",
              "a089c0f1-4e30-43bd-b431-42a362604ccd",
              "e36f1a51-1c06-440b-8cc7-a5d98834dd0f",
              "dd1fa1ef-9d1f-4739-8f18-908e3c1e180a",
              "20981a4e-fbac-4dd7-af79-39ab73d40e2b",
              "bb575dc6-c790-48f2-8c49-58cb073a21dc",
              "6e580815-beb6-418e-a0f4-cb2039c14941",
              "576ed14b-6df3-4fac-b5cd-e9002691d01c",
              "6b40474c-7baf-41c9-a303-c92925fe6a9e",
              "3672ec34-1f26-4ff5-b22e-7e9ae67fcfb7",
              "f5721c99-1ca7-4e74-971c-df81a4acf224",
              "74dcdbbc-5f88-45dc-b2bc-826b3a214ea8",
              "b51d1900-e5c9-4aca-9fea-c97e9b36f9f2",
              "0492dd0c-3134-4adb-aa54-0d62babf5fd4",
              "035a2260-b7ee-4c97-8fa5-19c3fa33815f",
              "5ffa8aa3-7dce-48df-b325-54320b8901ff",
              "ea1aa9b9-fc98-4a69-ba58-2ee5d362a77c",
              "0f405621-8137-4e2c-a69b-205f0b41cf0a"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "878d0626",
            "meaning": {
              "promptDe": "Wie ist der Sommer bei Ana? Wählen Sie die Bedeutung.",
              "promptEn": "What is summer like where Ana lives? Choose the meaning.",
              "options": [
                "Sunny at thirty degrees.",
                "Cloudy at ten degrees.",
                "Windy at twenty degrees."
              ],
              "optionsDe": [
                "Sonnig bei dreißig Grad.",
                "Wolkig bei zehn Grad.",
                "Windig bei zwanzig Grad."
              ],
              "answer": "Sunny at thirty degrees."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "f9449653",
            "meaning": {
              "promptDe": "Schneit es oft bei Ana? Wählen Sie die Bedeutung.",
              "promptEn": "Does it often snow where Ana lives? Choose the meaning.",
              "options": [
                "Yes, often.",
                "Sometimes.",
                "No, never."
              ],
              "optionsDe": [
                "Ja, oft.",
                "Manchmal.",
                "Nein, nie."
              ],
              "answer": "No, never."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "2d3c9144",
            "meaning": {
              "promptDe": "Seit wann regnet es? Wählen Sie die Bedeutung.",
              "promptEn": "How long has it been raining? Choose the meaning.",
              "options": [
                "Since this morning.",
                "For a week.",
                "For a month."
              ],
              "optionsDe": [
                "Seit heute Morgen.",
                "Seit einer Woche.",
                "Seit einem Monat."
              ],
              "answer": "For a week."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "a4013cc0",
            "meaning": {
              "promptDe": "Was kommt am Abend? Wählen Sie die Bedeutung.",
              "promptEn": "What is coming this evening? Choose the meaning.",
              "options": [
                "A thunderstorm.",
                "Sun.",
                "Snow."
              ],
              "optionsDe": [
                "Ein Gewitter.",
                "Die Sonne.",
                "Schnee."
              ],
              "answer": "A thunderstorm."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "3209b22a",
            "meaning": {
              "promptDe": "Wohin geht Ana nach dem Regen? Wählen Sie die Bedeutung.",
              "promptEn": "Where does Ana go after the rain? Choose the meaning.",
              "options": [
                "To the railway station.",
                "To the church.",
                "To the bridge."
              ],
              "optionsDe": [
                "Zum Bahnhof.",
                "Zur Kirche.",
                "Zur Brücke."
              ],
              "answer": "To the bridge."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht nach dem Regen",
          "titleEn": "Ana’s message after the rain",
          "instructionDe": "Lesen Sie Anas Nachricht. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message. Answer two questions.",
          "text": "Hallo Tim! Heute ist es sonnig und warm. Es sind zwanzig Grad. Seit Montag regnet es nicht. Am Abend kommt ein Gewitter. Nach dem Gewitter gehe ich zur Brücke. Im Winter gehe ich gern zum Bahnhof. Im Sommer gehe ich gern zur Brücke. Viele Grüße, Ana",
          "questions": [
            {
              "promptDe": "Wie viel Grad sind es heute? Wählen Sie die Antwort.",
              "promptEn": "What is the temperature today? Choose the answer.",
              "options": [
                "Ten degrees.",
                "Twenty degrees.",
                "Thirty degrees."
              ],
              "optionsDe": [
                "Zehn Grad.",
                "Zwanzig Grad.",
                "Dreißig Grad."
              ],
              "answer": "Twenty degrees.",
              "explanationDe": "Ana schreibt: Es sind zwanzig Grad.",
              "explanationEn": "Ana writes that it is twenty degrees."
            },
            {
              "promptDe": "Wohin geht Ana nach dem Gewitter? Wählen Sie die Antwort.",
              "promptEn": "Where does Ana go after the thunderstorm? Choose the answer.",
              "options": [
                "To the railway station.",
                "To the square.",
                "To the bridge."
              ],
              "optionsDe": [
                "Zum Bahnhof.",
                "Zum Platz.",
                "Zur Brücke."
              ],
              "answer": "To the bridge.",
              "explanationDe": "Ana schreibt: Nach dem Gewitter gehe ich zur Brücke.",
              "explanationEn": "Ana writes that she goes to the bridge after the thunderstorm."
            }
          ]
        },
        "check": {
          "partner": "Herr Weber",
          "open": {
            "de": "Sie sprechen mit Herrn Weber über das Wetter. Antworten Sie mit Ihren Angaben in eigenen Worten.",
            "en": "You are talking with Mr Weber about the weather. Use your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben das Wetter beschrieben und gesagt, seit wann es regnet und wohin Sie danach gehen.",
            "en": "You described the weather and said how long it has been raining and where you are going afterward.",
            "ar": "وصفتم الطقس وقلتم منذ متى يهطل المطر وإلى أين ستذهبون بعده."
          },
          "shown": [
            {
              "de": "Ich kann das Wetter heute beschreiben.",
              "en": "I can describe today’s weather.",
              "ar": "أستطيع أن أصف طقس اليوم."
            },
            {
              "de": "Ich kann die Temperatur in Grad nennen.",
              "en": "I can give the temperature in degrees.",
              "ar": "أستطيع أن أذكر درجة الحرارة."
            },
            {
              "de": "Ich kann Wetter im Sommer und Winter beschreiben.",
              "en": "I can describe summer and winter weather.",
              "ar": "أستطيع أن أصف طقس الصيف والشتاء."
            },
            {
              "de": "Ich kann sagen, seit wann es regnet und was ich nach dem Regen mache.",
              "en": "I can say how long it has been raining and what I do after the rain.",
              "ar": "أستطيع أن أقول منذ متى يهطل المطر وماذا سأفعل بعد المطر."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Heute ist es ...",
                "en": "Part 1: today it is ...",
                "ar": "الجزء الأول: الطقس اليوم …"
              }
            ],
            [
              {
                "de": "Teil 1: Wie viel Grad?",
                "en": "Part 1: how many degrees?",
                "ar": "الجزء الأول: كم درجة الحرارة؟"
              }
            ],
            [
              {
                "de": "Teil 1: Sommer und Winter",
                "en": "Part 1: summer and winter",
                "ar": "الجزء الأول: الصيف والشتاء"
              }
            ],
            [
              {
                "de": "Teil 1: Seit wann und danach",
                "en": "Part 1: since when and afterward",
                "ar": "الجزء الأول: منذ متى وماذا بعد ذلك؟"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 0,
              "cue": {
                "de": "Guten Tag! Wie ist das Wetter heute?",
                "en": "Good day. What’s the weather like today?"
              },
              "taskDe": "Ihre Angabe: sonnig. Antworten Sie in einem Satz.",
              "taskEn": "Your fact: sunny. Answer in one sentence.",
              "meaning": {
                "domain": "weather",
                "act": "condition",
                "oneSentence": true,
                "trait": "sonnig"
              },
              "accepted": [
                "Heute ist es sonnig."
              ],
              "example": "Heute ist es sonnig.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Guten Tag! Wie ist das Wetter heute?",
                    "en": "Good day. What’s the weather like today?"
                  },
                  "taskDe": "Ihre Angabe: windig. Antworten Sie in einem Satz.",
                  "taskEn": "Your fact: windy. Answer in one sentence.",
                  "meaning": {
                    "domain": "weather",
                    "act": "condition",
                    "oneSentence": true,
                    "trait": "windig"
                  },
                  "accepted": [
                    "Heute ist es windig."
                  ],
                  "example": "Heute ist es windig."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Wie viel Grad sind es bei Ihnen?",
                "en": "What is the temperature where you are?"
              },
              "taskDe": "Ihre Angabe: 20 Grad. Nennen Sie die Temperatur.",
              "taskEn": "Your fact: 20 degrees. Say the temperature.",
              "meaning": {
                "domain": "weather",
                "act": "degrees",
                "amount": 20
              },
              "accepted": [
                "Es sind zwanzig Grad."
              ],
              "example": "Es sind zwanzig Grad.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Wie viel Grad sind es bei Ihnen?",
                    "en": "What is the temperature where you are?"
                  },
                  "taskDe": "Ihre Angabe: 10 Grad. Nennen Sie die Temperatur.",
                  "taskEn": "Your fact: 10 degrees. Say the temperature.",
                  "meaning": {
                    "domain": "weather",
                    "act": "degrees",
                    "amount": 10
                  },
                  "accepted": [
                    "Es sind zehn Grad."
                  ],
                  "example": "Es sind zehn Grad."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Und wie ist das Wetter bei Ihnen im Sommer?",
                "en": "And what is the weather like where you are in summer?"
              },
              "taskDe": "Ihre Angaben: Sommer, warm. Verwenden Sie beide Angaben in einem Satz.",
              "taskEn": "Your facts: summer, warm. Use both facts in one sentence.",
              "meaning": {
                "domain": "weather",
                "act": "season",
                "oneSentence": true,
                "period": "sommer",
                "trait": "warm"
              },
              "accepted": [
                "Im Sommer ist es warm."
              ],
              "example": "Im Sommer ist es warm.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Und wie ist das Wetter bei Ihnen im Sommer?",
                    "en": "And what is the weather like where you are in summer?"
                  },
                  "taskDe": "Ihre Angaben: Sommer, es regnet. Verwenden Sie beide Angaben in einem Satz.",
                  "taskEn": "Your facts: summer, rain. Use both facts in one sentence.",
                  "meaning": {
                    "domain": "weather",
                    "act": "season",
                    "oneSentence": true,
                    "period": "sommer",
                    "trait": "regnen"
                  },
                  "accepted": [
                    "Im Sommer regnet es."
                  ],
                  "example": "Im Sommer regnet es."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Und im Winter?",
                "en": "And in winter?"
              },
              "taskDe": "Ihre Angaben: Winter, es schneit. Verwenden Sie beide Angaben in einem Satz.",
              "taskEn": "Your facts: winter, snow. Use both facts in one sentence.",
              "meaning": {
                "domain": "weather",
                "act": "season",
                "oneSentence": true,
                "period": "winter",
                "trait": "schneien"
              },
              "accepted": [
                "Im Winter schneit es."
              ],
              "example": "Im Winter schneit es.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Und im Winter?",
                    "en": "And in winter?"
                  },
                  "taskDe": "Ihre Angaben: Winter, es ist kalt. Verwenden Sie beide Angaben in einem Satz.",
                  "taskEn": "Your facts: winter, cold. Use both facts in one sentence.",
                  "meaning": {
                    "domain": "weather",
                    "act": "season",
                    "oneSentence": true,
                    "period": "winter",
                    "trait": "kalt"
                  },
                  "accepted": [
                    "Im Winter ist es kalt."
                  ],
                  "example": "Im Winter ist es kalt."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Seit wann regnet es?",
                "en": "How long has it been raining?"
              },
              "taskDe": "Ihre Angabe: Regen von Montag bis heute. Antworten Sie mit „seit“.",
              "taskEn": "Your fact: rain from Monday until today. Answer using seit.",
              "meaning": {
                "domain": "weather",
                "act": "since",
                "period": "montag"
              },
              "accepted": [
                "Es regnet seit Montag."
              ],
              "example": "Es regnet seit Montag.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Seit wann regnet es?",
                    "en": "How long has it been raining?"
                  },
                  "taskDe": "Ihre Angabe: Der Regen dauert schon eine Woche. Antworten Sie mit „seit“.",
                  "taskEn": "Your fact: it has been raining for one week. Answer using seit.",
                  "meaning": {
                    "domain": "weather",
                    "act": "since",
                    "period": "woche",
                    "amount": 1
                  },
                  "accepted": [
                    "Seit einer Woche regnet es."
                  ],
                  "example": "Seit einer Woche regnet es."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Wohin gehen Sie nach dem Regen?",
                "en": "Where will you go after the rain?"
              },
              "taskDe": "Ihre Angabe: die Brücke. Sagen Sie, wohin Sie nach dem Regen gehen.",
              "taskEn": "Your fact: the bridge. Say where you will go after the rain.",
              "meaning": {
                "domain": "weather",
                "act": "go",
                "place": "Brücke"
              },
              "accepted": [
                "Nach dem Regen gehe ich zur Brücke."
              ],
              "example": "Nach dem Regen gehe ich zur Brücke.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Wohin gehen Sie nach dem Regen?",
                    "en": "Where will you go after the rain?"
                  },
                  "taskDe": "Ihre Angabe: der Bahnhof. Sagen Sie, wohin Sie nach dem Regen gehen.",
                  "taskEn": "Your fact: the railway station. Say where you will go after the rain.",
                  "meaning": {
                    "domain": "weather",
                    "act": "go",
                    "place": "Bahnhof"
                  },
                  "accepted": [
                    "Nach dem Regen gehe ich zum Bahnhof."
                  ],
                  "example": "Nach dem Regen gehe ich zum Bahnhof."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "In Lektion 12 erzählen Ana und Lena, was sie auf einem Fest gemacht haben.",
        "en": "In Lektion 12, Ana and Lena talk about what they did at a party."
      }
    },
    {
      "nr": 12,
      "id": "a1.2-l12",
      "slug": "das-fest-war-schoen",
      "title": "Das Fest war schön",
      "situation": "Feste und Feiern: über das Fest von gestern sprechen",
      "handlungsfeld": "Freizeit und soziale Kontakte: von einem Fest erzählen",
      "canDo": [
        "Ich kann mit dem Perfekt sagen, was ich gemacht habe.",
        "Ich kann sagen, was ich auf dem Fest gegessen habe.",
        "Ich kann Lebensmittel für ein Fest nennen.",
        "Ich kann sagen, ob etwas lecker war."
      ],
      "examTeile": [
        "Lesen Teil 1",
        "Sprechen Teil 2",
        "Schreiben Teil 2"
      ],
      "grammarSlugs": [
        "perfekt-intro",
        "accusative-intro",
        "basic-sentence-structure"
      ],
      "primarySlug": "perfekt-intro",
      "minutes": 15,
      "wortfeld": [
        {
          "de": "das Getränk",
          "word": "Getränk",
          "article": "das",
          "plural": "Getränke",
          "en": "drink, beverage",
          "wordId": "989548a3-32aa-4a2f-8da0-e866461d9403"
        },
        {
          "de": "der Saft",
          "word": "Saft",
          "article": "der",
          "plural": "Säfte",
          "en": "juice",
          "wordId": "521b5ca3-895c-4ebb-8c44-68d377ee6869"
        },
        {
          "de": "die Milch",
          "word": "Milch",
          "article": "die",
          "plural": "—",
          "en": "milk",
          "wordId": "e375caea-4bd4-46f9-95b5-dd52bc001a18"
        },
        {
          "de": "der Käse",
          "word": "Käse",
          "article": "der",
          "plural": "Käse",
          "en": "cheese",
          "wordId": "dc6aabfa-77d5-4d70-a56b-0035ccda6d8d"
        },
        {
          "de": "die Wurst",
          "word": "Wurst",
          "article": "die",
          "plural": "Würste",
          "en": "sausage",
          "wordId": "5f23590d-738b-47a6-a09a-9d23bbb54ba1"
        },
        {
          "de": "das Fleisch",
          "word": "Fleisch",
          "article": "das",
          "plural": "—",
          "en": "meat",
          "wordId": "926c21fe-7efe-4643-bc04-f9971202b5bd"
        },
        {
          "de": "der Fisch",
          "word": "Fisch",
          "article": "der",
          "plural": "Fische",
          "en": "fish",
          "wordId": "c354428f-316c-4038-990d-8c817c18b125"
        },
        {
          "de": "das Ei",
          "word": "Ei",
          "article": "das",
          "plural": "Eier",
          "en": "egg",
          "wordId": "f6988f4f-ab42-422e-b658-41bf38ebbf84"
        },
        {
          "de": "das Gemüse",
          "word": "Gemüse",
          "article": "das",
          "plural": "—",
          "en": "vegetables",
          "wordId": "d98a2b8c-d860-45d6-9f48-96754c44a124"
        },
        {
          "de": "das Obst",
          "word": "Obst",
          "article": "das",
          "plural": "—",
          "en": "fruit",
          "wordId": "5daed8d9-a6ba-4be5-90e7-6da8ffa2c0d0"
        },
        {
          "de": "die Kartoffel",
          "word": "Kartoffel",
          "article": "die",
          "plural": "Kartoffeln",
          "en": "potato",
          "wordId": "9ccb38ce-b999-438b-a782-fe7dfa69645b"
        },
        {
          "de": "die Nudel",
          "word": "Nudel",
          "article": "die",
          "plural": "Nudeln",
          "en": "noodle, pasta",
          "wordId": "c62272dd-a182-432d-adb0-da9e5579bff7"
        },
        {
          "de": "der Reis",
          "word": "Reis",
          "article": "der",
          "plural": "—",
          "en": "rice",
          "wordId": "b09e72f3-0f09-4ef4-ba0c-72949f852061"
        },
        {
          "de": "die Schokolade",
          "word": "Schokolade",
          "article": "die",
          "plural": "—",
          "en": "chocolate",
          "wordId": "9de2f04c-1958-45a5-9915-8fc00038f3eb"
        },
        {
          "de": "der Zucker",
          "word": "Zucker",
          "article": "der",
          "plural": "—",
          "en": "sugar",
          "wordId": "e14cd229-6a6c-4b37-ac46-7af3cc053272"
        },
        {
          "de": "lecker",
          "word": "lecker",
          "article": null,
          "plural": null,
          "en": "tasty, delicious",
          "wordId": "668ae9e2-9e26-4181-a520-98a002ef2557"
        }
      ],
      "dialog": {
        "title": "Der Tag nach dem Fest",
        "setting": "Ana und Lena sprechen über das Fest von gestern.",
        "lines": [
          {
            "speaker": "Lena",
            "de": "Ana, wir haben gestern schön gefeiert!",
            "en": "Ana, we celebrated nicely yesterday!"
          },
          {
            "speaker": "Ana",
            "de": "Ja! Ich habe Kuchen und Schokolade gegessen.",
            "en": "Yes! I ate cake and chocolate."
          },
          {
            "speaker": "Lena",
            "de": "Und das Getränk? Hast du den Saft getrunken?",
            "en": "And the drink? Did you drink the juice?"
          },
          {
            "speaker": "Ana",
            "de": "Nein, ich habe Milch getrunken. Der Käse war lecker. Ich bin glücklich.",
            "en": "No, I drank milk. The cheese was delicious. I am happy."
          },
          {
            "speaker": "Lena",
            "de": "Die Wurst und das Fleisch haben wir gekauft. Und den Fisch?",
            "en": "We bought the sausage and the meat. And the fish?"
          },
          {
            "speaker": "Ana",
            "de": "Tim hat ihn gekocht. Ich habe die Getränke bezahlt.",
            "en": "Tim cooked it. I paid for the drinks."
          },
          {
            "speaker": "Lena",
            "de": "Das Ei und das Gemüse hat meine Oma gemacht. Gut, oder?",
            "en": "My grandma made the egg and the vegetables. Good, isn't it?"
          },
          {
            "speaker": "Ana",
            "de": "Ja! Das Obst und die Kartoffeln habe ich gekauft.",
            "en": "Yes! I bought the fruit and the potatoes."
          },
          {
            "speaker": "Lena",
            "de": "Die Nudeln und den Reis hat Tim gekocht.",
            "en": "Tim cooked the noodles and the rice."
          },
          {
            "speaker": "Ana",
            "de": "Im Kuchen war zu viel Zucker. Tim ist früh gegangen.",
            "en": "There was too much sugar in the cake. Tim left early."
          }
        ],
        "settingEn": "Ana and Lena are talking about yesterday’s party."
      },
      "pretest": {
        "promptDe": "Sagen Sie, was Sie gestern gegessen haben.",
        "promptEn": "Say what you ate yesterday.",
        "model": "Ich habe Käse gegessen.",
        "accepted": [
          "Ich habe",
          "Gestern habe ich"
        ]
      },
      "notice": {
        "title": "Das Perfekt: haben oder sein und Partizip II",
        "bodyDe": "Über Vergangenes spricht man im Perfekt: **haben** oder sein auf Position 2, das Partizip II am Ende. Regelmäßig mit ge-: **gekauft**, **gefeiert**. Viele unregelmäßige auf -en: **gegessen**. Ohne ge- bei be-, ver- und -ieren: **bezahlt**, verstanden, telefoniert. sein steht bei gehen, fahren, kommen, bleiben, passieren: Tim **ist** früh **gegangen**.",
        "bodyEn": "To talk about the past, use the Perfekt: **haben** or sein in position 2, the participle at the end. Regular verbs take ge-: **gekauft**, **gefeiert**. Many irregular ones end in -en: **gegessen**. No ge- with be-, ver- and -ieren: **bezahlt**, verstanden, telefoniert. sein goes with gehen, fahren, kommen, bleiben and passieren: Tim **ist** früh **gegangen** (Tim left early).",
        "examples": [
          "Ana, wir haben gestern schön gefeiert!",
          "Im Kuchen war zu viel Zucker. Tim ist früh gegangen."
        ],
        "ruleSlug": "perfekt-intro",
        "bodyAr": "نستخدم Perfekt للحديث عن الماضي. يأتي haben أو sein في الموقع الثاني وتأتي صيغة Partizip II في نهاية الجملة. من الصيغ المنتظمة gekauft وgefeiert، ومن غير المنتظمة gegessen. لا نضيف ge- مع البادئات مثل be- وver- أو مع الأفعال التي تنتهي بـ -ieren، مثل bezahlt وverstanden وtelefoniert. نستخدم sein مع gehen وfahren وkommen وbleiben وpassieren. مثل Tim ist früh gegangen."
      },
      "phonetik": {
        "focus": "Die Vorsilbe ge- ist unbetont",
        "items": [
          "ge-FEI-ert",
          "ge-GES-sen",
          "ge-KAUFT"
        ]
      },
      "hoeren": {
        "kind": "dictation",
        "lines": [
          1,
          4
        ]
      },
      "sprechen": {
        "readAloud": [
          0,
          8
        ],
        "open": {
          "teil": "Sprechen Teil 2",
          "promptDe": "Thema: Essen und Trinken. Ihre Wortkarte: „Fest“. Fragen Sie und antworten Sie.",
          "promptEn": "Topic: food and drink. Your word card: “Fest” (party). Ask a question and answer it.",
          "hintWords": [
            "das Fest",
            "lecker",
            "gefeiert"
          ],
          "anrede": "Sie",
          "missionOrder": 10
        }
      },
      "schreiben": {
        "kind": "mitteilung",
        "taskKey": "a12-l12",
        "taskDe": "Sie haben ein Fest gefeiert. Schreiben Sie einer Freundin eine kurze Nachricht über das Fest. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.",
        "taskEn": "You have had a party. Write a friend a short message about it. Open with a greeting and close with a sign-off. Cover three points: when you celebrated; what you ate and drank; who you celebrated with.",
        "leitpunkte": [
          "Wann Sie gefeiert haben",
          "Was Sie gegessen und getrunken haben",
          "Mit wem Sie gefeiert haben"
        ],
        "minWords": 25,
        "maxWords": 45,
        "sample": "Hallo Lena, ich habe am Samstag mit Tim und Paul gefeiert. Wir haben Fisch und Kartoffeln gegessen und Saft getrunken. Paul hat auch getanzt. Viele Grüße, Ana"
      },
      "links": {
        "listeningExercise": null,
        "readingOrder": 2
      },
      "practiceRule": {
        "topics": [
          "perfekt-intro",
          "accusative-intro"
        ],
        "typedMin": 4,
        "mustCover": [
          "ist",
          "bezahlt"
        ]
      },
      "flow": "guided",
      "guided": {
        "previousFlow": {
          "flow": "legacy",
          "stageCounts": {
            "pretest": 1,
            "dialog": 10,
            "wortfeld": 16,
            "notice": 1,
            "phonetik": 3,
            "practice": 7,
            "derived": 3,
            "dictation": 2,
            "speaking": 3,
            "writing": 1,
            "requeue": null,
            "recap": null
          },
          "items": {
            "wortfeld": [
              "989548a3-32aa-4a2f-8da0-e866461d9403",
              "521b5ca3-895c-4ebb-8c44-68d377ee6869",
              "e375caea-4bd4-46f9-95b5-dd52bc001a18",
              "dc6aabfa-77d5-4d70-a56b-0035ccda6d8d",
              "5f23590d-738b-47a6-a09a-9d23bbb54ba1",
              "926c21fe-7efe-4643-bc04-f9971202b5bd",
              "c354428f-316c-4038-990d-8c817c18b125",
              "f6988f4f-ab42-422e-b658-41bf38ebbf84",
              "d98a2b8c-d860-45d6-9f48-96754c44a124",
              "5daed8d9-a6ba-4be5-90e7-6da8ffa2c0d0",
              "9ccb38ce-b999-438b-a782-fe7dfa69645b",
              "c62272dd-a182-432d-adb0-da9e5579bff7",
              "b09e72f3-0f09-4ef4-ba0c-72949f852061",
              "9de2f04c-1958-45a5-9915-8fc00038f3eb",
              "e14cd229-6a6c-4b37-ac46-7af3cc053272",
              "668ae9e2-9e26-4181-a520-98a002ef2557"
            ]
          }
        },
        "chunks": [
          {
            "from": 0,
            "to": 2,
            "meaningLines": "64dbc1ef",
            "meaning": {
              "promptDe": "Was hat Ana gegessen? Wählen Sie die Bedeutung.",
              "promptEn": "What did Ana eat? Choose the meaning.",
              "options": [
                "Cake and chocolate.",
                "Cheese and bread.",
                "Fish and potatoes."
              ],
              "optionsDe": [
                "Kuchen und Schokolade.",
                "Käse und Brot.",
                "Fisch und Kartoffeln."
              ],
              "answer": "Cake and chocolate."
            },
            "say": {
              "line": 1
            }
          },
          {
            "from": 2,
            "to": 4,
            "meaningLines": "37e4b352",
            "meaning": {
              "promptDe": "Was hat Ana getrunken? Wählen Sie die Bedeutung.",
              "promptEn": "What did Ana drink? Choose the meaning.",
              "options": [
                "Juice.",
                "Milk.",
                "Water."
              ],
              "optionsDe": [
                "Saft.",
                "Milch.",
                "Wasser."
              ],
              "answer": "Milk."
            },
            "say": {
              "line": 3
            }
          },
          {
            "from": 4,
            "to": 6,
            "meaningLines": "ac3f28d0",
            "meaning": {
              "promptDe": "Wer hat den Fisch gekocht? Wählen Sie die Bedeutung.",
              "promptEn": "Who cooked the fish? Choose the meaning.",
              "options": [
                "Ana.",
                "Lena.",
                "Tim."
              ],
              "optionsDe": [
                "Ana.",
                "Lena.",
                "Tim."
              ],
              "answer": "Tim."
            },
            "say": {
              "line": 5
            }
          },
          {
            "from": 6,
            "to": 8,
            "meaningLines": "6bd2e1ea",
            "meaning": {
              "promptDe": "Was hat Ana gekauft? Wählen Sie die Bedeutung.",
              "promptEn": "What did Ana buy? Choose the meaning.",
              "options": [
                "Fruit and potatoes.",
                "Meat and sausage.",
                "Rice and pasta."
              ],
              "optionsDe": [
                "Obst und Kartoffeln.",
                "Fleisch und Wurst.",
                "Reis und Nudeln."
              ],
              "answer": "Fruit and potatoes."
            },
            "say": {
              "line": 7
            }
          },
          {
            "from": 8,
            "to": 10,
            "meaningLines": "31e8f38f",
            "meaning": {
              "promptDe": "Wer ist früh gegangen? Wählen Sie die Bedeutung.",
              "promptEn": "Who left early? Choose the meaning.",
              "options": [
                "Ana.",
                "Tim.",
                "Lena."
              ],
              "optionsDe": [
                "Ana.",
                "Tim.",
                "Lena."
              ],
              "answer": "Tim."
            },
            "say": {
              "line": 9
            }
          }
        ],
        "read": {
          "titleDe": "Anas Nachricht nach einem anderen Fest",
          "titleEn": "Ana’s message after a different party",
          "instructionDe": "Lesen Sie Anas Nachricht über ein anderes Fest. Beantworten Sie zwei Fragen.",
          "instructionEn": "Read Ana’s message about a different party. Answer two questions.",
          "text": "Hallo Lena! Heute habe ich mit Tim gefeiert. Es war schön. Ich habe Käse und Brot gegessen und Wasser getrunken. Tim hat das Gemüse gekocht. Es war lecker. Ich habe den Reis und den Saft gekauft. Meine Oma hat das Ei gekocht und einen Kuchen gemacht. Tim ist früh gegangen. Viele Grüße, Ana",
          "questions": [
            {
              "promptDe": "Wer hat das Gemüse gekocht? Wählen Sie die Antwort.",
              "promptEn": "Who cooked the vegetables? Choose the answer.",
              "options": [
                "Ana.",
                "Tim.",
                "Ana’s grandma."
              ],
              "optionsDe": [
                "Ana.",
                "Tim.",
                "Anas Oma."
              ],
              "answer": "Tim.",
              "explanationDe": "Ana schreibt: Tim hat das Gemüse gekocht.",
              "explanationEn": "Ana writes that Tim cooked the vegetables."
            },
            {
              "promptDe": "Was hat Ana für das Fest gekauft? Wählen Sie die Antwort.",
              "promptEn": "What did Ana buy for the party? Choose the answer.",
              "options": [
                "Bread and vegetables.",
                "Cheese and water.",
                "Rice and juice."
              ],
              "optionsDe": [
                "Brot und Gemüse.",
                "Käse und Wasser.",
                "Reis und Saft."
              ],
              "answer": "Rice and juice.",
              "explanationDe": "Ana schreibt: Ich habe den Reis und den Saft gekauft.",
              "explanationEn": "Ana writes that she bought the rice and juice."
            }
          ]
        },
        "check": {
          "partner": "Frau Schmitt",
          "open": {
            "de": "Sie sprechen mit Frau Schmitt über ein Fest. Antworten Sie mit Ihren Angaben in eigenen Worten.",
            "en": "You are talking with Ms Schmitt about a party. Use your facts and answer in your own words."
          },
          "passed": {
            "de": "Sie haben die Fragen zu Essen, Getränken und zum Fest beantwortet. Mit dem Perfekt haben Sie beschrieben, was jemand gemacht hat.",
            "en": "You answered questions about food, drinks and the party. You used Perfekt to describe what someone did.",
            "ar": "أجبتم عن أسئلة حول الطعام والشراب والحفلة. واستعملتم صيغة الماضي Perfekt لوصف ما فعله أحد الأشخاص."
          },
          "shown": [
            {
              "de": "Ich kann im Perfekt sagen, wer etwas gekocht hat und wer gegangen ist.",
              "en": "I can use Perfekt to say who cooked something and who left.",
              "ar": "أستطيع أن أقول بصيغة Perfekt من طبخ شيئًا ومن غادر."
            },
            {
              "de": "Ich kann im Perfekt sagen, was ich gegessen und getrunken habe.",
              "en": "I can use Perfekt to say what I ate and drank.",
              "ar": "أستطيع أن أقول بصيغة Perfekt ماذا أكلت وماذا شربت."
            },
            {
              "de": "Ich kann Lebensmittel nennen, die ich für ein Fest gekauft habe.",
              "en": "I can name food I bought for a party.",
              "ar": "أستطيع أن أذكر الأطعمة التي اشتريتها للحفلة."
            },
            {
              "de": "Ich kann sagen, ob mir etwas geschmeckt hat.",
              "en": "I can say whether I liked the taste of something.",
              "ar": "أستطيع أن أقول إن أعجبني طعم شيء ما."
            }
          ],
          "repeat": [
            [
              {
                "de": "Teil 1: Was ist auf dem Fest passiert?",
                "en": "Part 1: what happened at the party?",
                "ar": "الجزء الأول: ماذا حدث في الحفلة؟"
              }
            ],
            [
              {
                "de": "Teil 1: Essen und Getränke",
                "en": "Part 1: food and drinks",
                "ar": "الجزء الأول: الطعام والشراب"
              }
            ],
            [
              {
                "de": "Teil 1: Was haben Sie für das Fest gekauft?",
                "en": "Part 1: what did you buy for the party?",
                "ar": "الجزء الأول: ماذا اشتريتم للحفلة؟"
              }
            ],
            [
              {
                "de": "Teil 1: War es lecker?",
                "en": "Part 1: was it tasty?",
                "ar": "الجزء الأول: هل كان لذيذًا؟"
              }
            ]
          ],
          "turns": [
            {
              "canDo": 1,
              "cue": {
                "de": "Guten Tag! Was haben Sie auf dem Fest gegessen?",
                "en": "Good day. What did you eat at the party?"
              },
              "taskDe": "Ihre Angaben: Kuchen und Schokolade. Sagen Sie beides im Perfekt.",
              "taskEn": "Your facts: cake and chocolate. Say both using Perfekt.",
              "meaning": {
                "domain": "party",
                "act": "past",
                "verb": "essen",
                "person": "ich",
                "things": [
                  "Kuchen",
                  "Schokolade"
                ]
              },
              "accepted": [
                "Ich habe Kuchen und Schokolade gegessen."
              ],
              "example": "Ich habe Kuchen und Schokolade gegessen.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Guten Tag! Was haben Sie auf dem Fest gegessen?",
                    "en": "Good day. What did you eat at the party?"
                  },
                  "taskDe": "Ihre Angaben: Nudeln und Gemüse. Sagen Sie beides im Perfekt.",
                  "taskEn": "Your facts: pasta and vegetables. Say both using Perfekt.",
                  "meaning": {
                    "domain": "party",
                    "act": "past",
                    "verb": "essen",
                    "person": "ich",
                    "things": [
                      "Nudeln",
                      "Gemüse"
                    ]
                  },
                  "accepted": [
                    "Ich habe Nudeln und Gemüse gegessen."
                  ],
                  "example": "Ich habe Nudeln und Gemüse gegessen."
                }
              ]
            },
            {
              "canDo": 1,
              "cue": {
                "de": "Und was haben Sie getrunken?",
                "en": "And what did you drink?"
              },
              "taskDe": "Ihre Angabe: Milch. Antworten Sie im Perfekt.",
              "taskEn": "Your fact: milk. Answer using Perfekt.",
              "meaning": {
                "domain": "party",
                "act": "past",
                "verb": "trinken",
                "person": "ich",
                "things": [
                  "Milch"
                ]
              },
              "accepted": [
                "Ich habe Milch getrunken."
              ],
              "example": "Ich habe Milch getrunken.",
              "variants": [
                {},
                {
                  "canDo": 1,
                  "cue": {
                    "de": "Und was haben Sie getrunken?",
                    "en": "And what did you drink?"
                  },
                  "taskDe": "Ihre Angabe: Saft. Antworten Sie im Perfekt.",
                  "taskEn": "Your fact: juice. Answer using Perfekt.",
                  "meaning": {
                    "domain": "party",
                    "act": "past",
                    "verb": "trinken",
                    "person": "ich",
                    "things": [
                      "Saft"
                    ]
                  },
                  "accepted": [
                    "Ich habe Saft getrunken."
                  ],
                  "example": "Ich habe Saft getrunken."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Wer hat den Fisch gekocht?",
                "en": "Who cooked the fish?"
              },
              "taskDe": "Ihre Angabe: Tim. Sagen Sie im Perfekt, wer den Fisch gekocht hat.",
              "taskEn": "Your fact: Tim. Say who cooked the fish using Perfekt.",
              "meaning": {
                "domain": "party",
                "act": "past",
                "verb": "kochen",
                "person": "Tim",
                "actorPronoun": "er",
                "things": [
                  "Fisch"
                ],
                "context": true
              },
              "accepted": [
                "Tim hat den Fisch gekocht."
              ],
              "example": "Tim hat den Fisch gekocht.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Wer hat den Reis gekocht?",
                    "en": "Who cooked the rice?"
                  },
                  "taskDe": "Ihre Angabe: Lena. Sagen Sie im Perfekt, wer den Reis gekocht hat.",
                  "taskEn": "Your fact: Lena. Say who cooked the rice using Perfekt.",
                  "meaning": {
                    "domain": "party",
                    "act": "past",
                    "verb": "kochen",
                    "person": "Lena",
                    "actorPronoun": "sie",
                    "things": [
                      "Reis"
                    ],
                    "context": true
                  },
                  "accepted": [
                    "Lena hat den Reis gekocht."
                  ],
                  "example": "Lena hat den Reis gekocht."
                }
              ]
            },
            {
              "canDo": 3,
              "cue": {
                "de": "Und wie war der Käse?",
                "en": "And how was the cheese?"
              },
              "taskDe": "Ihre Angabe: lecker. Sagen Sie, wie der Käse war.",
              "taskEn": "Your fact: tasty. Say how the cheese was.",
              "meaning": {
                "domain": "party",
                "act": "taste",
                "thing": "Käse",
                "pronoun": "er",
                "trait": "lecker"
              },
              "accepted": [
                "Der Käse war lecker."
              ],
              "example": "Der Käse war lecker.",
              "variants": [
                {},
                {
                  "canDo": 3,
                  "cue": {
                    "de": "Und wie war die Wurst?",
                    "en": "And how was the sausage?"
                  },
                  "taskDe": "Ihre Angabe: nicht lecker. Sagen Sie, wie die Wurst war.",
                  "taskEn": "Your fact: not tasty. Say how the sausage was.",
                  "meaning": {
                    "domain": "party",
                    "act": "taste",
                    "thing": "Wurst",
                    "pronoun": "sie",
                    "trait": "lecker",
                    "negative": true
                  },
                  "accepted": [
                    "Die Wurst war nicht lecker."
                  ],
                  "example": "Die Wurst war nicht lecker."
                }
              ]
            },
            {
              "canDo": 2,
              "cue": {
                "de": "Was haben Sie für das Fest gekauft?",
                "en": "What did you buy for the party?"
              },
              "taskDe": "Ihre Angaben: Obst und Kartoffeln. Sagen Sie beides im Perfekt.",
              "taskEn": "Your facts: fruit and potatoes. Say both using Perfekt.",
              "meaning": {
                "domain": "party",
                "act": "past",
                "verb": "kaufen",
                "person": "ich",
                "things": [
                  "Obst",
                  "Kartoffeln"
                ]
              },
              "accepted": [
                "Ich habe Obst und Kartoffeln gekauft."
              ],
              "example": "Ich habe Obst und Kartoffeln gekauft.",
              "variants": [
                {},
                {
                  "canDo": 2,
                  "cue": {
                    "de": "Was haben Sie für das Fest gekauft?",
                    "en": "What did you buy for the party?"
                  },
                  "taskDe": "Ihre Angaben: Eier und Milch. Sagen Sie beides im Perfekt.",
                  "taskEn": "Your facts: eggs and milk. Say both using Perfekt.",
                  "meaning": {
                    "domain": "party",
                    "act": "past",
                    "verb": "kaufen",
                    "person": "ich",
                    "things": [
                      "Eier",
                      "Milch"
                    ]
                  },
                  "accepted": [
                    "Ich habe Eier und Milch gekauft."
                  ],
                  "example": "Ich habe Eier und Milch gekauft."
                }
              ]
            },
            {
              "canDo": 0,
              "cue": {
                "de": "Wer ist früh gegangen?",
                "en": "Who left early?"
              },
              "taskDe": "Ihre Angabe: Tim. Antworten Sie im Perfekt.",
              "taskEn": "Your fact: Tim. Answer using Perfekt.",
              "meaning": {
                "domain": "party",
                "act": "leave",
                "person": "Tim",
                "actorPronoun": "er"
              },
              "accepted": [
                "Tim ist früh gegangen."
              ],
              "example": "Tim ist früh gegangen.",
              "variants": [
                {},
                {
                  "canDo": 0,
                  "cue": {
                    "de": "Wer ist früh gegangen?",
                    "en": "Who left early?"
                  },
                  "taskDe": "Ihre Angabe: Ana. Antworten Sie im Perfekt.",
                  "taskEn": "Your fact: Ana. Answer using Perfekt.",
                  "meaning": {
                    "domain": "party",
                    "act": "leave",
                    "person": "Ana",
                    "actorPronoun": "sie"
                  },
                  "accepted": [
                    "Ana ist früh gegangen."
                  ],
                  "example": "Ana ist früh gegangen."
                }
              ]
            }
          ]
        }
      },
      "nextHook": {
        "de": "Wiederholen Sie die Lektionen und probieren Sie den Abschlusstest.",
        "en": "Review the lessons and try the final course test."
      }
    },
  ],
  checkpoints: [
    // Each checkpoint writes its own task (`a12-cpN`, src/data/writingTasks.js), not the chapter's
    // last Lektion's again (DaF review #3, MAJOR 3).
    { nr: 1, id: 'a1.2-cp1', afterLektion: 3, writingTaskKey: 'a12-cp1', title: 'Checkpoint 1: Lektion 1–3', assessmentPapers: 4, lesen: LESEN_A12['a1.2-cp1'] },
    { nr: 2, id: 'a1.2-cp2', afterLektion: 6, writingTaskKey: 'a12-cp2', title: 'Checkpoint 2: Lektion 4–6', assessmentPapers: 4, lesen: LESEN_A12['a1.2-cp2'] },
    { nr: 3, id: 'a1.2-cp3', afterLektion: 9, writingTaskKey: 'a12-cp3', title: 'Checkpoint 3: Lektion 7–9', assessmentPapers: 4, lesen: LESEN_A12['a1.2-cp3'] },
    { nr: 4, id: 'a1.2-cp4', afterLektion: 12, writingTaskKey: 'a12-cp4', title: 'Checkpoint 4: Lektion 10–12', assessmentPapers: 4, lesen: LESEN_A12['a1.2-cp4'] },
  ],
};
