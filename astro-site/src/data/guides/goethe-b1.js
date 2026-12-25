// Goethe-Zertifikat B1 — written 2026-08-22.
//
// FACT SOURCING (re-checked 2026-12-23). Every exam fact was read in the
// Goethe-Institut's own documents, all listed in `sources`: the exam page,
// the Durchführungsbestimmungen B1 and the Prüfungsordnung (both Stand
// 1.9.2025), the Modellsatz for adults and the exam FAQ (validity). The first
// version was written without access to goethe.de and cited an exam-page
// address that returns "page not found"; the address in `sources` is the one
// that answers. Corrected on that day: Lesen is 65 and Schreiben 60 minutes
// (not "ca."), Schreiben is two e-mails and a forum post, Sprechen has a
// third part (questions on the presentation), and the Gesamtzeugnis rule is
// the Goethe-Institut's own (all four modules within one year, Prüfungs-
// ordnung § 14.7), not something each exam centre decides.
//
// What is deliberately NOT stated: exam fees (set per centre, change without
// notice) and pass rates.

export const goetheB1 = {
  slug: 'goethe-b1',
  title: 'Goethe-Zertifikat B1: Leitfaden 2027 | DeutschMeister',
  h1: 'Goethe-Zertifikat B1: Module, Punkte und Vorbereitung',
  description:
    'Goethe-Zertifikat B1 verstehen: vier Module einzeln ablegbar, 60 Punkte zum Bestehen, 8-Wochen-Lernplan und die häufigsten Fehler.',
  keywords:
    'Goethe Zertifikat B1, Goethe B1 Prüfung, Goethe B1 Module, Goethe B1 bestehen, Goethe B1 Vorbereitung, Deutsch B1 Prüfung',
  badge: 'Leitfaden',
  lead:
    'Das <strong>Goethe-Zertifikat B1</strong> hat eine Eigenschaft, die keine andere große B1-Prüfung so bietet: Sie können die vier Module einzeln ablegen und einzeln wiederholen. Das ändert die Vorbereitung grundlegend — richtig genutzt, ist es der größte strategische Vorteil dieser Prüfung. Dieser Leitfaden zeigt Ihnen den Aufbau, die Punktegrenzen und einen Lernplan, der die Modulstruktur ausnutzt.',
  datePublished: '2026-08-22',
  answer:
    'Das Goethe-Zertifikat B1 besteht aus vier Modulen: Lesen, Hören, Schreiben und Sprechen. In jedem Modul sind maximal 100 Punkte erreichbar, bestanden ist ein Modul ab 60 Punkten, also 60 %. Die Module lassen sich einzeln ablegen und einzeln wiederholen, und zwischen ihnen wird nicht verrechnet: 95 Punkte im Lesen retten kein Schreiben mit 55 Punkten.',
  factsCheckedOn: '2026-12-23',
  sources: [
    { label: 'Goethe-Institut — Goethe-Zertifikat B1', url: 'https://www.goethe.de/ins/de/de/prf/gzb1.cfm' },
    { label: 'Goethe-Institut — Durchführungsbestimmungen B1 (PDF)', url: 'https://www.goethe.de/pro/relaunch/prf/de/Durchfuehrungsbestimmungen_B1.pdf' },
    { label: 'Goethe-Institut — Prüfungsordnung (PDF)', url: 'https://www.goethe.de/pro/relaunch/prf/de/Pruefungsordnung.pdf' },
    { label: 'Goethe-Institut — Modellsatz Zertifikat B1 (PDF)', url: 'https://www.goethe.de/pro/relaunch/prf/materialien/B1/b1_modellsatz_erwachsene.pdf' },
    { label: 'Goethe-Institut — Häufig gestellte Fragen zu den Prüfungen', url: 'https://www.goethe.de/ins/de/de/prf/ogf.html' },
  ],

  sections: [
    {
      id: 'ueberblick',
      heading: 'Was ist das Goethe-Zertifikat B1?',
      blocks: [
        {
          type: 'p',
          text: 'Das Goethe-Zertifikat B1 ist die B1-Prüfung des Goethe-Instituts und weist Deutschkenntnisse auf der dritten Stufe des Gemeinsamen Europäischen Referenzrahmens (GER) nach. Es gibt die Prüfung für Erwachsene und für Jugendliche — inhaltlich gleich aufgebaut, aber mit unterschiedlichen Themen.',
        },
        {
          type: 'p',
          text: 'B1 heißt: Sie kommen in vertrauten Alltagssituationen zurecht, verstehen die Hauptpunkte, wenn klar und in Standardsprache gesprochen wird, können über Erlebnisse berichten und Ihre Meinung begründen. Für die Niederlassungserlaubnis und die Einbürgerung ist B1 der übliche Sprachnachweis.',
        },
        {
          type: 'p',
          text: 'Das Zertifikat ist zeitlich unbegrenzt gültig. Ob eine Behörde oder ein Arbeitgeber einen Nachweis akzeptiert, der älter als ein oder zwei Jahre ist, entscheidet allerdings die jeweilige Stelle — fragen Sie dort nach, bevor Sie sich auf ein altes Zertifikat verlassen.',
        },
      ],
    },
    {
      id: 'module',
      heading: 'Die vier Module — und warum das wichtig ist',
      blocks: [
        {
          type: 'p',
          text: 'Das Goethe-Zertifikat B1 besteht aus vier Modulen: Lesen, Hören, Schreiben und Sprechen. Sie können sie <strong>alle an einem Termin ablegen oder einzeln</strong>. Jedes Modul wird separat bewertet und separat bescheinigt.',
        },
        {
          type: 'table',
          head: ['Modul', 'Was wird geprüft?', 'Dauer'],
          rows: [
            ['Lesen', 'Anzeigen, E-Mails, Meinungstexte, Anleitungen verstehen', '65 Min.'],
            ['Hören', 'Alltagsgespräche, Durchsagen, Radiobeiträge verstehen', 'ca. 40 Min.'],
            ['Schreiben', 'Zwei E-Mails und einen Forumsbeitrag mit Ihrer Meinung schreiben', '60 Min.'],
            ['Sprechen', 'Paarprüfung: gemeinsam planen, ein Thema präsentieren, Fragen dazu beantworten', 'ca. 15 Min. (plus 15 Min. Vorbereitung)'],
          ],
        },
        {
          type: 'p',
          text: 'Die Modulstruktur ist der eigentliche Unterschied zu <a href="/leitfaden/telc-b1/">telc Deutsch B1</a>, wo schriftlicher und mündlicher Teil als Blöcke geprüft werden und telc zusätzlich „Sprachbausteine" als eigenen Teil hat.',
        },
        {
          type: 'callout',
          text: 'Nutzen Sie die Module strategisch: Wenn ein Fertigkeitsbereich klar schwächer ist, legen Sie die drei starken Module zuerst ab und nehmen Sie sich für das vierte mehr Zeit. Sie wiederholen dann nur dieses eine — nicht die ganze Prüfung.',
        },
      ],
    },
    {
      id: 'punkte',
      heading: 'Wie viele Punkte braucht man zum Bestehen?',
      blocks: [
        {
          type: 'p',
          text: 'In jedem Modul können Sie maximal <strong>100 Punkte</strong> erreichen. Bestanden ist ein Modul ab <strong>60 Punkten</strong>, also 60 %. Diese Grenze gilt für jedes Modul einzeln.',
        },
        {
          type: 'p',
          text: 'Entscheidend und oft missverstanden: <strong>Zwischen den Modulen wird nicht verrechnet.</strong> 95 Punkte im Lesen retten kein Schreiben mit 55 Punkten. Vier Module heißen vier eigenständige Hürden — jede zählt für sich.',
        },
        {
          type: 'p',
          text: 'Praktisch bedeutet das für die Vorbereitung: Es lohnt sich nicht, Ihr stärkstes Modul von 85 auf 95 Punkte zu polieren. Diese zehn Punkte helfen Ihnen nirgends. Die gleiche Lernzeit im schwächsten Modul entscheidet dagegen über Bestehen oder Nichtbestehen.',
        },
        {
          type: 'callout',
          text: 'Planen Sie mit 70–75 Punkten pro Modul, nicht mit 60. Am Prüfungstag kostet Nervosität Punkte, und beim Schreiben und Sprechen bewerten zwei Personen unabhängig voneinander nach festen Kriterien — das Ergebnis lässt sich schlechter vorhersagen als beim Ankreuzen.',
        },
      ],
    },
    {
      id: 'lernplan',
      heading: 'Ein 8-Wochen-Lernplan für die Modulstruktur',
      blocks: [
        {
          type: 'p',
          text: 'Dieser Plan setzt solides A2-Niveau und 30–60 Minuten täglich voraus. Er ist bewusst um die Module herum gebaut: erst messen, dann das schwächste Modul bevorzugt behandeln.',
        },
        {
          type: 'p',
          text: 'Starten Sie mit dem <a href="/level-test/">kostenlosen Einstufungstest</a>, damit Sie Ihre Ausgangslage kennen statt sie zu schätzen.',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Woche 1',
              title: 'Messen statt raten',
              tasks: [
                'Einstufungstest machen und das Ergebnis notieren',
                'Von jedem Modul eine Übungsaufgabe unter Zeitdruck bearbeiten',
                'Die vier Ergebnisse vergleichen: Welches Modul ist am schwächsten?',
                'Lernzeit danach aufteilen — das schwächste Modul bekommt den größten Anteil',
              ],
              tip: 'Diese Woche fühlt sich unproduktiv an und ist die wichtigste. Ohne Messung optimieren Sie acht Wochen lang das, was Sie ohnehin schon können.',
            },
            {
              label: 'Woche 2–3',
              title: 'B1-Grammatik aufbauen',
              tasks: [
                'Konjunktiv II für höfliche Bitten und Hypothesen (würde, hätte, wäre)',
                'Relativsätze — sie heben Schreiben und Sprechen sichtbar über A2',
                'Passiv im Präsens und Präteritum',
                'Konnektoren: obwohl, trotzdem, deshalb, während',
                'Täglich eine Hörübung auf B1-Niveau',
              ],
              tip: 'Die Grammatik-Lektionen erklären auf Englisch, warum eine Struktur so funktioniert. Das Sentence X-Ray zeigt Ihnen an Ihren eigenen Sätzen, was passiert.',
            },
            {
              label: 'Woche 4–5',
              title: 'Schreiben und Sprechen — die teuren Module',
              tasks: [
                'Pro Woche zwei vollständige Schreibaufgaben unter Zeitlimit',
                'Textsorten trennen üben: persönliche E-Mail, Forumsbeitrag, kurze formelle E-Mail',
                'Täglich 10 Minuten frei sprechen, ohne Skript',
                'Die Präsentationsform üben: Thema vorstellen, Meinung begründen, Beispiel geben',
              ],
              tip: 'Schreiben und Sprechen kosten die meiste Lernzeit und werden am häufigsten aufgeschoben. Wer sie in Woche 7 anfängt, hat sie nicht geübt.',
            },
            {
              label: 'Woche 6',
              title: 'Lesen und Hören unter Zeitdruck',
              tasks: [
                'Leseaufgaben mit Stoppuhr: erst die Fragen, dann den Text',
                'Hörverstehen täglich, auch nebenbei — Durchsagen, Nachrichten, Dialoge',
                'Gezielt üben, Details zuzuordnen statt jedes Wort zu verstehen',
                'Wortschatz aus den Übungstexten aktiv sammeln',
              ],
              tip: 'Beim Hören verlieren die meisten Punkte, weil sie an einem unbekannten Wort hängen bleiben und den nächsten Satz verpassen. Weiterhören ist eine Technik, die man üben kann.',
            },
            {
              label: 'Woche 7',
              title: 'Das schwächste Modul',
              tasks: [
                'Die Messung aus Woche 1 wiederholen — was hat sich bewegt?',
                'Die verbleibende Lernzeit fast vollständig ins schwächste Modul stecken',
                'Eigene Fehler durchgehen statt neue Themen anzufangen',
                'Falls Sie modular antreten: Termine für die starken Module fest buchen',
              ],
              tip: 'Nutzen Sie das Sentence X-Ray für Sätze, die Ihnen korrigiert wurden. Es zeigt Kasus, Wortstellung und Verbform an Ihrem eigenen Fehler.',
            },
            {
              label: 'Woche 8',
              title: 'Generalprobe',
              tasks: [
                'Alle vier Module einmal komplett unter Prüfungsbedingungen',
                'Mündliche Prüfung mit Partner oder KI durchspielen',
                'Keine neuen Themen mehr — nur festigen',
                'Am Vortag früh aufhören und schlafen',
              ],
              tip: 'Qualität vor Quantität: drei konzentrierte Sprechübungen bringen mehr als zehn hastige.',
            },
          ],
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die häufigsten Fehler beim Goethe-Zertifikat B1',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: 'Die Modulstruktur nicht nutzen',
              body: 'Alle vier Module an einem Tag abzulegen ist bequem, aber selten optimal. Wenn ein Modul deutlich schwächer ist, verschenken Sie den größten Vorteil dieser Prüfung: Sie könnten die starken Module früher abhaken und sich für das schwache Wochen mehr Zeit nehmen.',
            },
            {
              title: 'Das starke Modul weiter polieren',
              body: 'Weil es sich gut anfühlt. Da zwischen den Modulen nicht verrechnet wird, sind Punkte oberhalb von 60 in einem Modul für das Bestehen wertlos. Lernzeit gehört dorthin, wo Sie unter der Grenze liegen.',
            },
            {
              title: 'Sprechen nur im Kopf üben',
              body: 'Sätze still zu formulieren trainiert nicht dasselbe wie Sprechen. In der Paarprüfung fehlen dann Tempo und Reaktion. Zehn Minuten laut sprechen pro Tag verändern das Modul Sprechen mehr als jede zusätzliche Grammatikübung.',
            },
            {
              title: 'Beim Schreiben die Textsorte verfehlen',
              body: 'Das Modul Schreiben verlangt unterschiedliche Textsorten mit unterschiedlichem Ton. Eine formelle Anfrage im Chat-Stil verliert Punkte, auch wenn kein einziger Grammatikfehler darin steht. Anrede, Aufbau und Schluss gehören zur Aufgabe.',
            },
            {
              title: 'In der Paarprüfung den Partner ignorieren',
              body: 'Im gemeinsamen Planungsteil wird bewertet, ob ihr miteinander sprecht. Wer seinen vorbereiteten Text abspult, ohne auf Vorschläge einzugehen, wirkt wie ein Monolog neben einem zweiten Monolog. Rückfragen und Zustimmung sind Teil der Leistung.',
            },
          ],
        },
      ],
    },
    {
      id: 'deutschmeister',
      heading: 'Wie DeutschMeister zur Modulstruktur passt',
      blocks: [
        {
          type: 'p',
          text: 'Weil die Module einzeln bestanden werden müssen, braucht die Vorbereitung eine Diagnose und dann gezieltes Training pro Fertigkeit. Genau so ist DeutschMeister aufgebaut — von einem Team von Ärzten in Deutschland, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind:',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Modul Sprechen',
              title: 'KI-Sprechtraining',
              body: 'Freies Gespräch zu Prüfungsthemen, danach eine Auswertung zu Grammatik, Wortschatz und Ausdruck. Kein Termin, kein Partner nötig.',
            },
            {
              eyebrow: 'Modul Hören',
              title: 'Hörübungen A1–B2',
              body: 'Dialoge und Monologe, nach Niveau sortiert — für das tägliche Training, das dieses Modul verlangt.',
            },
            {
              eyebrow: 'Modul Lesen',
              title: 'Lesetexte A1–B2',
              body: 'Texte mit steigender Länge und Komplexität, damit Lesen unter Zeitdruck zur Gewohnheit wird statt zur Überraschung.',
            },
            {
              eyebrow: 'Modul Schreiben',
              title: 'Grammatik + Sentence X-Ray',
              body: 'Grammatik auf Englisch erklärt, plus ein Werkzeug, das Ihre eigenen Sätze in Fälle und Satzglieder zerlegt — dort entstehen die Fehler, die im Schreiben Punkte kosten.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Der <a href="/level-test/">Einstufungstest</a> ist der Startpunkt für Woche 1, die <a href="/grammar/b1.1/">B1-Grammatik</a> deckt die Strukturen ab, die in allen vier Modulen auftauchen. Wie sich das gegen andere Plattformen schlägt, steht im <a href="/vergleich/">Vergleich</a>.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Kann ich die Module des Goethe-Zertifikats B1 einzeln ablegen?',
      a: 'Ja. Lesen, Hören, Schreiben und Sprechen können einzeln oder gemeinsam an einem Termin abgelegt werden, und jedes Modul wird separat bewertet und bescheinigt. Einzeln erworbene Modulzeugnisse lassen sich kombinieren. Ein Gesamtzeugnis über alle vier Module gibt es nur, wenn Sie sie innerhalb eines Jahres bestehen — an Goethe-Zentren und bei Prüfungspartnern außerdem nur, wenn Sie alle vier am selben Prüfungszentrum ablegen. Fragen Sie dort nach, bevor Sie die Prüfung aufteilen.',
    },
    {
      q: 'Wie viele Punkte braucht man beim Goethe-Zertifikat B1?',
      a: 'In jedem Modul sind maximal 100 Punkte erreichbar, bestanden ist ab 60 Punkten, also 60 %. Diese Grenze gilt für jedes Modul einzeln, und zwischen den Modulen wird nicht verrechnet.',
    },
    {
      q: 'Muss ich bei nicht bestandenem Modul die ganze Prüfung wiederholen?',
      a: 'Nein. Sie wiederholen nur das Modul, das Sie nicht bestanden haben. Das ist der wesentliche Vorteil der Modulstruktur gegenüber Prüfungen, die schriftlich und mündlich als Blöcke bewerten.',
    },
    {
      q: 'Goethe B1 oder telc B1 — was ist besser?',
      a: 'Beide weisen dasselbe GER-Niveau nach und werden für Aufenthalt und Einbürgerung anerkannt. Goethe ist modular, telc prüft in zwei Blöcken und hat zusätzlich Sprachbausteine als eigenen Teil. Wenn ein Fertigkeitsbereich bei Ihnen deutlich schwächer ist, spricht die Modulstruktur für Goethe. Ansonsten entscheidet meist, welche Prüfung in Ihrer Nähe angeboten wird.',
    },
    {
      q: 'Wie lange dauert die Vorbereitung auf B1?',
      a: 'Von solidem A2 aus rechnen die meisten mit etwa acht Wochen bei täglich 30–60 Minuten. Von A1 aus ist ein halbes Jahr realistischer. Entscheidend ist weniger die Gesamtdauer als die Regelmäßigkeit — und ob das Sprechen von Anfang an dabei ist.',
    },
    {
      q: 'Was kostet das Goethe-Zertifikat B1?',
      a: 'Die Gebühr setzt das jeweilige Prüfungszentrum fest und unterscheidet sich je nach Land und Ort; bei modularer Ablegung wird meist pro Modul abgerechnet. Die aktuellen Preise stehen beim Goethe-Institut oder Prüfungszentrum in Ihrer Nähe.',
    },
    {
      q: 'Ist das Goethe-Zertifikat B1 unbegrenzt gültig?',
      a: 'Das Zertifikat selbst hat kein Ablaufdatum. Behörden und Arbeitgeber verlangen aber teils einen aktuellen Nachweis — ob ein älteres Zertifikat akzeptiert wird, entscheidet die jeweilige Stelle.',
    },
    {
      q: 'Wie läuft die mündliche Prüfung ab?',
      a: 'Sprechen wird in der Regel als Paarprüfung abgenommen und dauert etwa 15 Minuten, mit 15 Minuten Vorbereitungszeit davor. Ihr plant gemeinsam etwas, präsentiert jeweils ein Thema und beantwortet danach Fragen zur Präsentation. Bewertet wird auch, wie ihr aufeinander eingeht.',
    },
  ],

  cta: {
    heading: 'Finden Sie heraus, welches Modul Sie aufhält',
    body: 'Der Einstufungstest zeigt Ihnen in etwa 20 Minuten, wo Sie stehen — danach wissen Sie, wohin Ihre Lernzeit gehört.',
  },
};
