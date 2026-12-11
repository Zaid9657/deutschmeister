// Deutsch-Test für Zuwanderer (DTZ) — written 2026-08-22.
//
// FACT SOURCING: checked on 2026-12-11 against four documents that were read in
// full: the BAMF page "Abschlussprüfung" (no date; section "Was erwartet mich im
// DTZ?"), the g.a.s.t. pages "Der DTZ auf einen Blick" and "DTZ FAQ", and the
// g.a.s.t. DTZ Übungssatz 1 Erwachsene (Oktober 2026). g.a.s.t. has run the DTZ
// since 2023. The 2009 BAMF Prüfungshandbuch was read only as history.
//
// WHERE THE SOURCES DISAGREE, THE GUIDE NAMES BOTH. Oral exam: g.a.s.t. says ca. 16
// minutes, the BAMF page says rund 15. Overall result: the level is needed in
// "Sprechen" and in at least one further part; for B1 g.a.s.t. also asks for at
// least A2 in the remaining part, the BAMF page does not say so. Below A2 there is
// no certificate but an Ergebnisbogen (g.a.s.t.), "nur eine Mitteilung" (BAMF).
//
// NOT VERIFIED and therefore not stated: whether the DTZ can be taken without a
// course (the guide defers to the Prüfstelle), and what the current certificate
// lists besides the overall result. A wrong claim here would affect somebody's
// residence paperwork.

export const dtz = {
  slug: 'dtz',
  title: 'DTZ Prüfung: Ablauf & Vorbereitung | DeutschMeister',
  h1: 'Deutsch-Test für Zuwanderer (DTZ): Ablauf und Vorbereitung',
  description:
    'DTZ verstehen: skalierte Prüfung auf A2 und B1 gleichzeitig, Ablauf der vier Teile, Lernplan und was das Ergebnis für dich bedeutet.',
  keywords:
    'DTZ Prüfung, Deutsch-Test für Zuwanderer, DTZ A2 B1, DTZ Ablauf, DTZ Vorbereitung, Integrationskurs Abschlussprüfung',
  badge: 'Leitfaden',
  lead:
    'Der <strong>Deutsch-Test für Zuwanderer</strong> ist die Abschlussprüfung des Integrationskurses — und funktioniert anders als telc oder Goethe. Er ist <strong>skaliert</strong>: Er prüft A2 und B1 in einer Prüfung. Du erhältst drei Teilergebnisse – „Hören und Lesen", „Schreiben" und „Sprechen" –, jeweils B1, A2 oder unter A2. Daraus ergibt sich ein Zertifikat A2 oder B1 oder, wenn die Voraussetzungen nicht erfüllt sind, kein Zertifikat. Dieser Leitfaden erklärt, was das praktisch heißt, wie die Prüfung abläuft und wie du dich gezielt vorbereitest.',
  datePublished: '2026-08-22',
  answer:
    'Der Deutsch-Test für Zuwanderer (DTZ) prüft A2 und B1 in einer Prüfung. Du erhältst drei Teilergebnisse (Hören und Lesen, Schreiben, Sprechen), jeweils B1, A2 oder unter A2. Daraus ergibt sich ein Zertifikat A2 oder B1. Liegt dein Gesamtergebnis unter A2, bekommst du kein Zertifikat, sondern einen Ergebnisbogen. Der schriftliche Teil dauert insgesamt rund 100 Minuten. Für die mündliche Paarprüfung nennt g.a.s.t., der Anbieter des DTZ, ca. 16 Minuten, das BAMF rund 15 Minuten.',
  factsCheckedOn: '2026-12-11',
  sources: [
    {
      label: 'BAMF: Seite „Abschlussprüfung“ (Abschnitt „Was erwartet mich im DTZ?“, ohne Datum)',
      url: 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html',
    },
    {
      label: 'g.a.s.t.: Der DTZ auf einen Blick',
      url: 'https://www.gast.de/de/forschung-entwicklung/entwicklung/auftraege/deutsch-test-fuer-zuwanderer-dtz/der-dtz-auf-einen-blick',
    },
    {
      label: 'g.a.s.t.: DTZ, häufige Fragen (FAQ)',
      url: 'https://www.gast.de/de/forschung-entwicklung/entwicklung/auftraege/deutsch-test-fuer-zuwanderer-dtz/faq',
    },
    {
      label: 'g.a.s.t.: DTZ Übungssatz 1 Erwachsene (Oktober 2026)',
      url: 'https://gast.de/fileadmin/gast.de/GAST/5_DTZ/PDF/DTZ_UEbungssatz_1_Erwachsene.pdf',
    },
  ],

  sections: [
    {
      id: 'was-ist-dtz',
      heading: 'Was ist der DTZ — und für wen?',
      blocks: [
        {
          type: 'p',
          text: 'Der Deutsch-Test für Zuwanderer (DTZ) ist die Sprachprüfung am Ende des Integrationskurses. Er richtet sich an Zugewanderte, die ihre Deutschkenntnisse für Aufenthalt, Einbürgerung oder den Abschluss des Kurses nachweisen müssen.',
        },
        {
          type: 'p',
          text: 'Wer einen Integrationskurs besucht, legt den DTZ üblicherweise am Kursende ab. Ob und wie du den DTZ ohne Kurs ablegen kannst, sagt dir die Prüfstelle, also ein vom BAMF zugelassener Kursträger.',
        },
        {
          type: 'p',
          text: 'Inhaltlich ist der DTZ auf den Alltag in Deutschland zugeschnitten: Wohnen, Arbeit, Ämter, Gesundheit, Kinderbetreuung. Die Aufgaben sind bewusst praxisnah — es geht um Situationen, die tatsächlich vorkommen.',
        },
      ],
    },
    {
      id: 'skaliert',
      heading: 'Zwei Niveaus in einer Prüfung: der entscheidende Unterschied',
      blocks: [
        {
          type: 'p',
          text: 'Bei <a href="/leitfaden/telc-b1/">telc B1</a> oder dem <a href="/leitfaden/goethe-b1/">Goethe-Zertifikat B1</a> gibt es eine Grenze: 60 % erreicht — bestanden. Der DTZ funktioniert anders. Er prüft <strong>A2 und B1 gleichzeitig</strong>. Die Teilergebnisse werden je Prüfungsteil ermittelt: „Hören und Lesen" zusammen, „Schreiben" und „Sprechen". Im Zertifikat steht das Gesamtergebnis, A2 oder B1.',
        },
        {
          type: 'p',
          text: 'Praktisch heißt das: Du kannst zum Beispiel in „Hören und Lesen" B1 erreichen und im „Schreiben" A2. Hören und Lesen werden zusammen gewertet (45 Aufgaben). Ein Ergebnis unter B1 ist nicht automatisch ein Misserfolg: Auch mit A2 bekommst du ein Zertifikat. Liegt dein Gesamtergebnis unter A2, bekommst du kein Zertifikat, sondern einen Ergebnisbogen. Das ist immer der Fall, wenn du im Prüfungsteil „Sprechen" unter A2 bleibst.',
        },
        {
          type: 'p',
          text: 'Für das Gesamtergebnis brauchst du die jeweilige Stufe (A2 oder B1) immer im Prüfungsteil „Sprechen" und in mindestens einem weiteren Teil. Für B1 verlangt g.a.s.t. außerdem mindestens A2 im verbleibenden Teil.',
        },
        {
          type: 'p',
          text: 'Welches Gesamtergebnis für deinen Zweck nötig ist — Einbürgerung, Aufenthaltstitel, Kursabschluss — hängt vom Einzelfall ab, und die Regeln dazu ändern sich. <strong>Kläre das vor der Prüfung mit deinem Prüfungszentrum, deinem Kursträger oder der zuständigen Behörde</strong>, nicht danach.',
        },
        {
          type: 'callout',
          text: 'Weil jeder Prüfungsteil ein eigenes Teilergebnis bekommt, lohnt sich die Vorbereitung dort am meisten, wo du knapp unter B1 liegst. Ein Teil, der sicher auf B1 ist, bringt durch weiteres Üben nichts Zusätzliches.',
        },
      ],
    },
    {
      id: 'ablauf',
      heading: 'Der Ablauf der DTZ Prüfung',
      blocks: [
        {
          type: 'p',
          text: 'Der DTZ besteht aus einem schriftlichen und einem mündlichen Teil. Der schriftliche Teil dauert insgesamt rund 100 Minuten, der mündliche wird in der Regel als Paarprüfung abgenommen.',
        },
        {
          type: 'table',
          head: ['Prüfungsteil', 'Was wird geprüft?', 'Dauer'],
          rows: [
            ['Hören', 'Ansagen, Telefonate, kurze Gespräche und Durchsagen aus dem Alltag', 'ca. 25 Min.'],
            ['Lesen', 'Anzeigen, Formulare, Briefe von Ämtern, kurze Zeitungstexte', '45 Min.'],
            ['Schreiben', 'Eine halbformelle oder formelle Mitteilung schreiben: eine von zwei Aufgaben mit vier Punkten wählen', '30 Min.'],
            ['Sprechen', 'Paarprüfung: sich vorstellen, über Erfahrungen sprechen, gemeinsam planen', 'ca. 16 Min. (BAMF: rund 15 Min.)'],
          ],
        },
        {
          type: 'p',
          text: 'Die Zeiten für Lesen (45 Minuten) und Schreiben (30 Minuten) sind fest vorgegeben, Hören dauert ca. 25 Minuten. Für den mündlichen Teil nennt g.a.s.t., der Anbieter des DTZ, ca. 16 Minuten, das BAMF rund 15 Minuten. Eine Vorbereitungszeit gibt es nicht.',
        },
        { type: 'h3', text: 'Der mündliche Teil im Detail' },
        {
          type: 'p',
          text: 'Die mündliche Prüfung hat drei Abschnitte: Du stellst dich vor und beantwortest Fragen zur Person. Danach sprichst du über ein Thema anhand eines Bildes oder einer Situation. Zum Schluss plant ihr zu zweit etwas gemeinsam — einen Ausflug, ein Fest, einen Termin.',
        },
        {
          type: 'p',
          text: 'Bewertet wird, ob du verständlich kommunizierst und auf deinen Partner eingehst — nicht, ob jeder Satz fehlerfrei ist. Das <a href="/speaking/">KI-Sprechtraining</a> hilft, genau diese Situationen zu üben, wenn im Alltag die Gelegenheit zum Sprechen fehlt.',
        },
      ],
    },
    {
      id: 'lernplan',
      heading: 'Ein 6-Wochen-Lernplan für den DTZ',
      blocks: [
        {
          type: 'p',
          text: 'Dieser Plan richtet sich an Teilnehmende gegen Ende eines Integrationskurses oder mit solidem A2. Er setzt 30–45 Minuten täglich voraus und legt den Schwerpunkt auf Alltagsthemen, weil der DTZ genau die prüft.',
        },
        {
          type: 'p',
          text: 'Vorab: Der <a href="/level-test/">kostenlose Einstufungstest</a> zeigt dir, wo du stehst — hilfreich, weil beim DTZ jeder Prüfungsteil ein eigenes Teilergebnis bekommt.',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Woche 1',
              title: 'Standort bestimmen',
              tasks: [
                'Einstufungstest machen und Ergebnis pro Fertigkeit notieren',
                'Je eine Übungsaufgabe zu Hören, Lesen und Schreiben bearbeiten',
                'Ehrlich einschätzen: Welcher Bereich liegt noch klar auf A2?',
                'Lernzeit auf die schwächsten Bereiche verteilen',
              ],
              tip: 'Weil jeder Prüfungsteil ein eigenes Teilergebnis bekommt, lohnt sich diese Aufteilung besonders.',
            },
            {
              label: 'Woche 2',
              title: 'Alltagswortschatz aufbauen',
              tasks: [
                'Themenfelder gezielt lernen: Wohnung, Arbeit, Behörde, Arzt, Schule',
                'Formulare und Amtsbriefe lesen üben — die Sprache ist eigen',
                'Wichtige Redemittel für Termine, Beschwerden und Nachfragen',
                'Täglich eine kurze Hörübung',
              ],
              tip: 'Der DTZ prüft Alltagssprache, nicht Literatur. Wortschatz aus dem echten Leben bringt hier mehr als Prüfungsvokabellisten.',
            },
            {
              label: 'Woche 3',
              title: 'Schreiben trainieren',
              tasks: [
                'Zwei Briefe pro Woche: Beschwerde, Terminanfrage, Entschuldigung',
                'Anrede und Schlussformel sicher beherrschen — halbformell und formell',
                'Auf klare Struktur achten: Anlass, Anliegen, Bitte',
                'Eigene Texte korrigieren lassen oder mit dem Sentence X-Ray prüfen',
              ],
              tip: 'Ein klar gegliederter Brief, der alle vier Leitpunkte mit Begründungen und Beispielen behandelt, schneidet besser ab als eine Liste kurzer Hauptsätze. Schreib möglichst viel, aber nur Sätze, die du sicher bilden kannst.',
            },
            {
              label: 'Woche 4',
              title: 'Hören und Lesen unter Zeit',
              tasks: [
                'Hörübungen mit Durchsagen, Telefonaten, Ansagen',
                'Lesen mit Stoppuhr: erst die Aufgabe, dann den Text',
                'Üben, gezielt Informationen zu finden statt alles zu verstehen',
                'Zahlen, Uhrzeiten und Daten im Hören sicher erfassen',
              ],
              tip: 'Beim Hören kommen Zahlen und Termine besonders oft vor. Sie gezielt zu üben lohnt sich messbar.',
            },
            {
              label: 'Woche 5',
              title: 'Sprechen, jeden Tag',
              tasks: [
                'Sich selbst vorstellen — flüssig, ohne nachzudenken',
                'Über ein Bild oder eine Situation sprechen üben',
                'Gemeinsames Planen üben: Vorschlag machen, zustimmen, ablehnen',
                'Täglich mindestens 10 Minuten laut sprechen',
              ],
              tip: 'Sprechen ist der Bereich, in dem Übung am schnellsten sichtbar wird — und der am häufigsten aufgeschoben wird.',
            },
            {
              label: 'Woche 6',
              title: 'Generalprobe',
              tasks: [
                'Kompletten schriftlichen Teil am Stück üben',
                'Mündliche Prüfung mit Partner oder KI durchspielen',
                'Nur wiederholen, keine neuen Themen',
                'Prüfungstag organisieren: Unterlagen, Anfahrt, Zeitpuffer',
              ],
              tip: 'Am Prüfungstag hilft Routine mehr als letztes Lernen. Wer weiß, wie der Ablauf ist, verliert weniger Konzentration an die Situation.',
            },
          ],
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die häufigsten Fehler beim DTZ',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: 'Nur auf B1 schauen und „Sprechen" vernachlässigen',
              body: 'Der DTZ ist skaliert. Für das Gesamtergebnis brauchst du die jeweilige Stufe (A2 oder B1) immer auch im Prüfungsteil „Sprechen". Bleibst du dort unter A2, gibt es kein Zertifikat. Verteile die Lernzeit deshalb nicht gleichmäßig, sondern investiere dort, wo ein Teilergebnis noch zwischen A2 und B1 kippen kann.',
            },
            {
              title: 'Erst nach der Prüfung klären, was verlangt wird',
              body: 'Welches Ergebnis für Einbürgerung, Aufenthalt oder Kursabschluss reicht, hängt vom Einzelfall ab. Diese Frage vor der Anmeldung mit der zuständigen Stelle zu klären, erspart im schlechtesten Fall eine zweite Prüfung.',
            },
            {
              title: 'Amtsdeutsch nicht üben',
              body: 'Der DTZ enthält Briefe von Behörden, Formulare und Anzeigen. Diese Sprache ist eigen und begegnet Lernenden im Kursbuch selten. Wer sie nie gelesen hat, verliert im Lesen Zeit und Punkte.',
            },
            {
              title: 'Sprechen nur im Kurs üben',
              body: 'Die Kursstunden reichen für den mündlichen Teil meist nicht aus, weil die Redezeit pro Person klein ist. Zehn Minuten tägliches freies Sprechen verändern diesen Bereich mehr als zusätzliche Grammatikübungen.',
            },
            {
              title: 'Beim Schreiben zu kompliziert werden',
              body: 'Manche versuchen, mit langen Nebensatzketten Niveau zu zeigen, und produzieren dabei Fehler. Bewertet wird, ob dein Anliegen klar ankommt. Korrekte Sätze mit passender Anrede, verbunden durch Konnektoren und einzelne Nebensätze (weil, dass, wenn), sind sicherer als lange Satzketten mit vielen Fehlern.',
            },
          ],
        },
      ],
    },
    {
      id: 'deutschmeister',
      heading: 'Wie DeutschMeister beim DTZ hilft',
      blocks: [
        {
          type: 'p',
          text: 'Der DTZ prüft Hören, Lesen, Schreiben und Sprechen. Daraus ergeben sich drei Teilergebnisse: „Hören und Lesen" (zusammen), „Schreiben" und „Sprechen". Genau dafür lässt sich gezielt üben — mit einer Plattform, die von einem Team von Ärzten in Deutschland gebaut wurde, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind:',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Sprechen',
              title: 'KI-Sprechtraining',
              body: 'Vorstellen, über eine Situation sprechen, gemeinsam planen — jeden Tag, ohne Termin und ohne Partner, mit einer Auswertung nach jedem Gespräch.',
            },
            {
              eyebrow: 'Hören',
              title: 'Hörübungen ab A1',
              body: 'Alltagsdialoge und Durchsagen von Muttersprachlern, nach Niveau geordnet — genau die Textsorten, die im DTZ vorkommen.',
            },
            {
              eyebrow: 'Schreiben',
              title: 'Grammatik + Sentence X-Ray',
              body: 'Grammatik auf Englisch erklärt, plus ein Werkzeug, das deine eigenen Sätze zerlegt und zeigt, wo der Fehler steckt.',
            },
            {
              eyebrow: 'Lesen',
              title: 'Lesetexte ab A1',
              body: 'Kurze Texte mit steigender Länge, damit Lesen unter Zeitdruck vertraut wird.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Für den Sprung auf sicheres B1 lohnt sich zusätzlich die <a href="/grammar/b1.1/">B1-Grammatik</a>. Wenn du nach dem DTZ gezielt ein B1-Zertifikat brauchst, findest du im <a href="/leitfaden/telc-b1/">telc-B1-Leitfaden</a> den nächsten Schritt.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Was ist der DTZ?',
      a: 'Der Deutsch-Test für Zuwanderer ist die Abschlussprüfung des Integrationskurses. Er prüft A2 und B1 in einer Prüfung. Du bekommst drei Teilergebnisse (Hören und Lesen, Schreiben, Sprechen) und daraus ein Zertifikat mit dem Gesamtergebnis A2 oder B1.',
    },
    {
      q: 'Kann man beim DTZ durchfallen?',
      a: 'Ein Ergebnis unter B1 ist nicht automatisch ein Misserfolg: Auch mit A2 bekommst du ein Zertifikat. Liegt dein Gesamtergebnis unter A2, bekommst du kein Zertifikat, sondern einen Ergebnisbogen; das ist immer der Fall, wenn du im Prüfungsteil „Sprechen" unter A2 bleibst. Ob dein Ergebnis für deinen Zweck ausreicht — Einbürgerung, Aufenthalt, Kursabschluss —, entscheidet die zuständige Stelle. Kläre das vorher.',
    },
    {
      q: 'Wie lange dauert die DTZ Prüfung?',
      a: 'Der schriftliche Teil dauert insgesamt rund 100 Minuten (Hören ca. 25, Lesen 45, Schreiben 30 Minuten). Für die mündliche Paarprüfung nennt g.a.s.t., der Anbieter des DTZ, ca. 16 Minuten, das BAMF rund 15 Minuten. Eine Vorbereitungszeit gibt es nicht.',
    },
    {
      q: 'Ist der DTZ leichter als telc B1?',
      a: 'Er ist anders. Der DTZ prüft A2 und B1 gleichzeitig, sodass ein Ergebnis unterhalb von B1 nicht automatisch ein Scheitern ist. telc B1 und Goethe B1 prüfen ausschließlich auf B1 mit einer festen Bestehensgrenze. Wenn du gezielt einen B1-Nachweis brauchst, ist eine reine B1-Prüfung der direktere Weg.',
    },
    {
      q: 'Kann ich den DTZ ohne Integrationskurs machen?',
      a: 'Ob und wie das geht, sagt dir die Prüfstelle, also ein vom BAMF zugelassener Kursträger. Ob und wie oft eine Wiederholung gefördert wird, hängt von deiner Kursberechtigung ab — das klärt dein Kursträger oder das BAMF.',
    },
    {
      q: 'Wie oft kann man den DTZ wiederholen?',
      a: 'Der DTZ kann beliebig oft wiederholt werden. Du legst dabei immer die komplette Prüfung ab; Teilergebnisse werden nicht übernommen. Bei geförderten Integrationskursen gelten für die Förderung einer Wiederholung eigene Regeln, die sich ändern können. Die für dich gültigen Bedingungen nennt dir dein Kursträger oder das BAMF.',
    },
    {
      q: 'Welche Themen kommen im DTZ vor?',
      a: 'Alltag in Deutschland: Wohnen, Arbeit und Bewerbung, Behörden und Formulare, Gesundheit und Arztbesuche, Schule und Kinderbetreuung, Einkaufen und Freizeit.',
    },
    {
      q: 'Was kostet der DTZ?',
      a: 'Für Teilnehmende an geförderten Integrationskursen ist die Prüfung in der Regel Teil des Kurses. Bei separater Anmeldung setzt das Prüfungszentrum die Gebühr fest — frag dort nach dem aktuellen Preis.',
    },
  ],

  cta: {
    heading: 'Finde heraus, wo du stehst',
    body: 'Der Einstufungstest zeigt dir dein Niveau pro Fertigkeit — beim DTZ zählt genau das.',
  },
};
