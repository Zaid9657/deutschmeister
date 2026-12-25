// Deutsch-Test für Zuwanderer (DTZ) — written 2026-08-22.
//
// FACT SOURCING: the durations below (Hören ca. 25, Lesen 45, Schreiben 30, in
// total 100 Minuten schriftlich; mündlich Paarprüfung ca. 16 Minuten) come from
// g.a.s.t.'s own documents, read on 2026-12-24 and listed in `sources`: the page
// "Der DTZ auf einen Blick" and DTZ-Übungssatz 1 (October 2026).
//
// THE RESULT RULE IS QUOTED FROM THE SOURCE, NOT PARAPHRASED FREELY. The first
// version of this guide avoided the rule because secondary sources disagreed.
// Übungssatz 1 states it (page 49, "Zertifikat A2 oder Zertifikat B1?"): three
// part results (Hören und Lesen together, Schreiben, Sprechen); certificate B1
// = Sprechen B1 + at least one written part B1 + the remaining part at least
// A2; certificate A2 = Sprechen and one other part at least A2; no certificate
// when Sprechen is below A2. What a given authority accepts is still the
// reader's question for that authority. A wrong claim here would affect
// somebody's residence paperwork.

export const dtz = {
  slug: 'dtz',
  title: 'DTZ Prüfung: Ablauf & Vorbereitung | DeutschMeister',
  h1: 'Deutsch-Test für Zuwanderer (DTZ): Ablauf und Vorbereitung',
  description:
    'DTZ verstehen: skalierte Prüfung auf A2 und B1 gleichzeitig, Ablauf der vier Teile, Lernplan und was das Ergebnis für Sie bedeutet.',
  keywords:
    'DTZ Prüfung, Deutsch-Test für Zuwanderer, DTZ A2 B1, DTZ Ablauf, DTZ Vorbereitung, Integrationskurs Abschlussprüfung',
  badge: 'Leitfaden',
  lead:
    'Der <strong>Deutsch-Test für Zuwanderer</strong> ist die Abschlussprüfung des Integrationskurses — und funktioniert anders als telc oder Goethe. Er ist <strong>skaliert</strong>: Sie bekommen drei Teilergebnisse — Hören und Lesen, Schreiben, Sprechen — und daraus ein Zertifikat B1, ein Zertifikat A2 oder kein Zertifikat. Dieser Leitfaden erklärt, was das praktisch heißt, wie die Prüfung abläuft und wie Sie sich gezielt vorbereiten.',
  datePublished: '2026-08-22',
  answer:
    'Der Deutsch-Test für Zuwanderer (DTZ) ist skaliert: Er prüft A2 und B1 gleichzeitig und weist drei Teilergebnisse aus — Hören und Lesen zusammen, Schreiben und Sprechen. Das Zertifikat B1 bekommen Sie, wenn Sie im Sprechen und in mindestens einem der beiden anderen Teile B1 erreichen und im dritten Teil mindestens A2. Wer im Sprechen unter A2 bleibt, erhält kein Zertifikat. Die schriftliche Prüfung dauert 100 Minuten, die mündliche Paarprüfung etwa 16 Minuten.',
  factsCheckedOn: '2026-12-24',
  sources: [
    { label: 'g.a.s.t. — Der DTZ auf einen Blick', url: 'https://www.gast.de/de/forschung-entwicklung/entwicklung/auftraege/deutsch-test-fuer-zuwanderer-dtz/der-dtz-auf-einen-blick' },
    { label: 'g.a.s.t. — DTZ-Übungssatz 1, Oktober 2026 (PDF)', url: 'https://www.gast.de/fileadmin/gast.de/GAST/5_DTZ/PDF/DTZ_UEbungssatz_1_Erwachsene.pdf' },
    { label: 'BAMF — Abschlussprüfung des Integrationskurses', url: 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html' },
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
          text: 'Wer einen Integrationskurs besucht, legt den DTZ üblicherweise am Kursende ab. Die Teilnahme ist auch ohne Kurs möglich, die Anmeldung läuft dann über ein Prüfungszentrum.',
        },
        {
          type: 'p',
          text: 'Inhaltlich ist der DTZ auf den Alltag in Deutschland zugeschnitten: Wohnen, Arbeit, Ämter, Gesundheit, Kinderbetreuung. Die Aufgaben sind bewusst praxisnah — es geht um Situationen, die tatsächlich vorkommen.',
        },
      ],
    },
    {
      id: 'skaliert',
      heading: 'Skaliert statt bestanden: der entscheidende Unterschied',
      blocks: [
        {
          type: 'p',
          text: 'Bei <a href="/leitfaden/telc-b1/">telc B1</a> oder dem <a href="/leitfaden/goethe-b1/">Goethe-Zertifikat B1</a> gibt es eine Grenze: 60 % erreicht — bestanden. Der DTZ funktioniert anders. Er prüft <strong>A2 und B1 gleichzeitig</strong> und bewertet drei Teile auf der Skala: Hören und Lesen zusammen, Schreiben und Sprechen. Für jeden Teil gibt es ein Teilergebnis: B1, A2 oder unter A2.',
        },
        {
          type: 'p',
          text: 'Praktisch heißt das: Sie können im Sprechen B1 erreichen und im Schreiben A2. Aus den drei Teilergebnissen ergibt sich, ob Sie ein Zertifikat B1, ein Zertifikat A2 oder kein Zertifikat bekommen.',
        },
        {
          type: 'table',
          head: ['Prüfungsteil', 'B1', 'A2', 'unter A2'],
          rows: [
            ['Hören und Lesen (45 Aufgaben)', '33–45 Punkte', '20–32 Punkte', '0–19 Punkte'],
            ['Schreiben (20 Punkte)', '15–20 Punkte', '7–14 Punkte', '0–6 Punkte'],
            ['Sprechen (100 Punkte)', '75–100 Punkte', '35–74,5 Punkte', '0–34,5 Punkte'],
          ],
        },
        { type: 'h3', text: 'Wann gibt es das Zertifikat B1?' },
        {
          type: 'p',
          text: 'Das Zertifikat B1 bekommen Sie, wenn Sie im Sprechen B1 erreichen, in mindestens einem der beiden anderen Teile (Hören und Lesen oder Schreiben) ebenfalls B1 und im dritten Teil mindestens A2. Drei Kombinationen führen also zu B1: überall B1, oder B1 im Sprechen und in Hören und Lesen mit A2 im Schreiben, oder B1 im Sprechen und im Schreiben mit A2 in Hören und Lesen.',
        },
        {
          type: 'p',
          text: 'Das Zertifikat A2 bekommen Sie, wenn Sie im Sprechen und in einem der beiden anderen Teile mindestens A2 erreichen. Wer im Sprechen unter A2 bleibt, erhält kein Zertifikat — das Sprechen entscheidet also immer mit.',
        },
        {
          type: 'p',
          text: 'Welches Gesamtergebnis für Ihren Zweck nötig ist — Einbürgerung, Aufenthaltstitel, Kursabschluss — hängt vom Einzelfall ab, und die Regeln dazu ändern sich. <strong>Klären Sie das vor der Prüfung mit Ihrem Prüfungszentrum, Ihrem Kursträger oder der zuständigen Behörde</strong>, nicht danach.',
        },
        {
          type: 'callout',
          text: 'Ohne B1 im Sprechen gibt es kein Zertifikat B1 — egal wie gut die schriftlichen Teile sind. Planen Sie deshalb Sprechen fest in jede Lernwoche ein und üben Sie danach dort, wo Sie knapp unter B1 liegen.',
        },
      ],
    },
    {
      id: 'ablauf',
      heading: 'Der Ablauf der DTZ Prüfung',
      blocks: [
        {
          type: 'p',
          text: 'Der DTZ besteht aus einer schriftlichen und einer mündlichen Prüfung. Die schriftliche Prüfung dauert 100 Minuten ohne Pause, die mündliche wird in der Regel als Paarprüfung abgenommen.',
        },
        {
          type: 'table',
          head: ['Prüfungsteil', 'Was wird geprüft?', 'Dauer'],
          rows: [
            ['Hören', '20 Aufgaben in vier Teilen: Ansagen, Durchsagen, Radiomeldungen und Gespräche aus dem Alltag — jeder Text wird einmal gehört', 'ca. 25 Min.'],
            ['Lesen', '25 Aufgaben in fünf Teilen: Anzeigen, Mitteilungen, Briefe und kurze Texte aus dem Alltag', '45 Min.'],
            ['Schreiben', 'Ein Brief oder eine E-Mail zu vier Leitpunkten, mit Anrede und Gruß — Sie wählen Aufgabe A oder Aufgabe B', '30 Min.'],
            ['Sprechen', 'Paarprüfung in drei Teilen: über sich sprechen, über Erfahrungen sprechen, gemeinsam etwas planen', 'ca. 16 Min.'],
          ],
        },
        {
          type: 'p',
          text: 'Die Angaben stammen aus dem offiziellen DTZ-Übungssatz 1 von g.a.s.t. (Oktober 2026). Hilfsmittel wie Wörterbücher und Mobiltelefone sind in der Prüfung nicht erlaubt.',
        },
        { type: 'h3', text: 'Der mündliche Teil im Detail' },
        {
          type: 'p',
          text: 'Die mündliche Prüfung hat drei Teile. In Teil 1 (ca. 4 Minuten) stellen Sie sich anhand von Stichpunkten vor und beantworten eine Zusatzfrage. In Teil 2 (ca. 6 Minuten) sprechen Sie über ein Bild zu einem Thema und über Ihre Erfahrungen dazu. In Teil 3 (ca. 6 Minuten) planen Sie zu zweit gemeinsam etwas. Zwei Prüfende führen und bewerten das Gespräch; eine Vorbereitungszeit gibt es nicht.',
        },
        {
          type: 'p',
          text: 'Bewertet werden Aufgabenbewältigung, Aussprache und Intonation, Flüssigkeit, Korrektheit und Wortschatz — die Aufgabenbewältigung macht die Hälfte der 100 Punkte aus. Das <a href="/speaking/">KI-Sprechtraining</a> hilft, genau diese Situationen zu üben, wenn im Alltag die Gelegenheit zum Sprechen fehlt.',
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
          text: 'Vorab: Der <a href="/level-test/">kostenlose Einstufungstest</a> zeigt Ihnen, wo Sie stehen — hilfreich, weil beim DTZ jeder Bereich einzeln zählt.',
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
              tip: 'Weil der DTZ drei Teilergebnisse ausweist, ist diese Aufteilung wichtiger, als oft angenommen wird.',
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
                'Anrede und Schlussformel sicher beherrschen — formell und informell',
                'Auf klare Struktur achten: Anlass, Anliegen, Bitte',
                'Eigene Texte korrigieren lassen oder mit dem Sentence X-Ray prüfen',
              ],
              tip: 'Ein kurzer, klar gegliederter Brief ohne Fehler ist besser bewertet als ein langer mit komplizierten Sätzen.',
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
              title: 'Denken, es gäbe nur bestanden oder nicht bestanden',
              body: 'Der DTZ ist skaliert. Wer das nicht weiß, bereitet sich vor wie auf eine Pass-or-fail-Prüfung und verteilt die Lernzeit gleichmäßig — statt dort zu investieren, wo das Ergebnis noch zwischen A2 und B1 kippen kann.',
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
              body: 'Manche versuchen, mit langen Nebensatzketten Niveau zu zeigen, und produzieren dabei Fehler. Bewertet wird, ob Ihr Anliegen klar ankommt. Einfache, korrekte Sätze mit passender Anrede schneiden besser ab.',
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
          text: 'Der DTZ prüft Alltagssprache in vier Bereichen, die einzeln bewertet werden. Genau dafür lässt sich gezielt üben — mit einer Plattform, die von einem Team von Ärzten in Deutschland gebaut wurde, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind:',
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
              body: 'Alltagsdialoge und Durchsagen, nach Niveau geordnet — genau die Textsorten, die im DTZ vorkommen.',
            },
            {
              eyebrow: 'Schreiben',
              title: 'Grammatik + Sentence X-Ray',
              body: 'Grammatik auf Englisch erklärt, plus ein Werkzeug, das Ihre eigenen Sätze zerlegt und zeigt, wo der Fehler steckt.',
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
          text: 'Für den Sprung auf sicheres B1 lohnt sich zusätzlich die <a href="/grammar/b1.1/">B1-Grammatik</a>. Wenn Sie nach dem DTZ gezielt ein B1-Zertifikat brauchen, finden Sie im <a href="/leitfaden/telc-b1/">telc-B1-Leitfaden</a> den nächsten Schritt.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Was ist der DTZ?',
      a: 'Der Deutsch-Test für Zuwanderer ist die Abschlussprüfung des Integrationskurses. Er prüft die Niveaus A2 und B1 gleichzeitig und weist drei Teilergebnisse aus: Hören und Lesen zusammen, Schreiben und Sprechen. Seit 2023 führt g.a.s.t. den Test durch.',
    },
    {
      q: 'Kann man beim DTZ durchfallen?',
      a: 'Der DTZ ist skaliert: Je nach Teilergebnissen bekommen Sie ein Zertifikat B1, ein Zertifikat A2 oder kein Zertifikat. Kein Zertifikat gibt es, wenn Sie im Sprechen unter A2 bleiben oder neben dem Sprechen in keinem weiteren Teil mindestens A2 erreichen. Ob Ihr Ergebnis für Ihren Zweck ausreicht — Einbürgerung, Aufenthalt, Kursabschluss —, entscheidet die zuständige Stelle. Klären Sie das vorher.',
    },
    {
      q: 'Wann habe ich im DTZ B1 erreicht?',
      a: 'Wenn Sie im Sprechen B1 erreichen (mindestens 75 von 100 Punkten), in mindestens einem der beiden anderen Teile ebenfalls B1 — Hören und Lesen ab 33 von 45 Aufgaben, Schreiben ab 15 von 20 Punkten — und im dritten Teil mindestens A2. So steht es im offiziellen DTZ-Übungssatz 1 von g.a.s.t. (Oktober 2026).',
    },
    {
      q: 'Wie lange dauert die DTZ Prüfung?',
      a: 'Die schriftliche Prüfung dauert 100 Minuten ohne Pause (Hören ca. 25, Lesen 45, Schreiben 30 Minuten). Die mündliche Prüfung wird als Paarprüfung abgenommen; das Gespräch dauert etwa 16 Minuten.',
    },
    {
      q: 'Ist der DTZ leichter als telc B1?',
      a: 'Er ist anders. Der DTZ prüft A2 und B1 gleichzeitig, sodass es unterhalb von B1 noch das Zertifikat A2 gibt. telc B1 und Goethe B1 prüfen ausschließlich auf B1 mit einer festen Bestehensgrenze. Wenn Sie gezielt einen B1-Nachweis brauchen, ist eine reine B1-Prüfung der direktere Weg.',
    },
    {
      q: 'Kann ich den DTZ ohne Integrationskurs machen?',
      a: 'Ja, eine Anmeldung ist auch ohne Kursteilnahme über ein Prüfungszentrum möglich. Ob und wie oft eine Wiederholung gefördert wird, hängt von Ihrer Kursberechtigung ab — das klärt Ihr Kursträger oder das BAMF.',
    },
    {
      q: 'Wie oft kann man den DTZ wiederholen?',
      a: 'Eine Wiederholung ist möglich; bei geförderten Integrationskursen gelten dafür eigene Regeln, die sich ändern können. Die für Sie gültigen Bedingungen nennt Ihnen Ihr Kursträger oder das BAMF.',
    },
    {
      q: 'Welche Themen kommen im DTZ vor?',
      a: 'Alltag in Deutschland: Wohnen, Arbeit und Bewerbung, Behörden und Formulare, Gesundheit und Arztbesuche, Schule und Kinderbetreuung, Einkaufen und Freizeit.',
    },
    {
      q: 'Was kostet der DTZ?',
      a: 'Für Teilnehmende an geförderten Integrationskursen ist die Prüfung in der Regel Teil des Kurses. Bei separater Anmeldung setzt das Prüfungszentrum die Gebühr fest — fragen Sie dort nach dem aktuellen Preis.',
    },
  ],

  cta: {
    heading: 'Finden Sie heraus, wo Sie stehen',
    body: 'Der Einstufungstest zeigt Ihnen Ihr Niveau pro Fertigkeit — beim DTZ zählt genau das.',
  },
};
