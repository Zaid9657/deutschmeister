// Brief schreiben B1 — keyword-led guide (traffic lever, 2026-09-02).
//
// Why this exists: DataForSEO 2026-09-02 measured "brief schreiben b1" at
// 1,900 searches/month (competition LOW) plus a long tail ("b1 brief
// schreiben beispiel" 320, "telc b1 brief schreiben" 140, "dtz brief
// schreiben" 140) — and the site had no page for any of it, while the AI
// writing trainer is precisely the product feature for this searcher.
//
// FACT DISCIPLINE: exam-format statements (which letter type, which part of
// which exam) were checked on 2026-12-24 against the documents in `sources`; they match the telc-b1/goethe-b1/dtz
// guide modules on 2026-08-22 — factsCheckedOn carries THAT date, because
// that is when the facts were checked. The letter teaching itself (structure,
// Redemittel, the example letter) is our own original material.

export const briefSchreibenB1 = {
  slug: 'brief-schreiben-b1',
  // The letter this guide explains, opened by its first button (src/data/writingTasks.js, telc_b1).
  letterTask: 'beschwerde-lieferung',
  title: 'Brief schreiben B1: Aufbau, Beispiel & Redemittel',
  h1: 'Brief schreiben auf B1: der Aufbau, der in jeder Prüfung funktioniert',
  description:
    'Brief schreiben für die B1-Prüfung: ein Aufbau für telc, Goethe und DTZ, ein komplettes Beispiel, die wichtigsten Redemittel und die 5 teuersten Fehler.',
  keywords:
    'Brief schreiben B1, B1 Brief schreiben Beispiel, telc B1 Brief schreiben, DTZ Brief schreiben, halbformeller Brief B1, E-Mail B1 Prüfung',
  badge: 'Leitfaden',
  lead:
    'Über den Schreibteil entscheidet nicht die perfekte Grammatik — sondern ob Sie die <strong>Leitpunkte</strong> treffen und den <strong>richtigen Ton</strong> wählen. Genau das können Sie lernen. Dieser Leitfaden gibt Ihnen einen Aufbau, der in telc B1, Goethe B1 und DTZ gleich gut funktioniert, ein komplettes Beispiel und die Redemittel, die Sie wirklich brauchen.',
  datePublished: '2026-09-02',
  answer:
    'Ein B1-Prüfungsbrief folgt immer demselben Aufbau: passende Anrede, ein Einleitungssatz zum Anlass, ein Absatz pro Leitpunkt aus der Aufgabe, Schlusssatz und Grußformel. Bewertet wird vor allem, ob alle Leitpunkte behandelt sind und ob Anrede und Ton zur Situation passen — halbformell an den Kundenservice, informell an Freunde. Bei telc Deutsch B1 und im DTZ schreiben Sie einen Text zu vier Leitpunkten in 30 Minuten; das Goethe-Zertifikat B1 verlangt in 60 Minuten drei Texte von circa 80, 80 und 40 Wörtern. Wie viele Leitpunkte Sie bearbeitet haben, ist bei telc und im DTZ ein eigenes Bewertungskriterium.',
  factsCheckedOn: '2026-12-24',
  sources: [
    { label: 'telc — Übungstest 1 telc Deutsch B1 (PDF)', url: 'https://shop.telc.net/media/catalog/product/file/telc_deutsch_b1_zd_uebungstest_1.pdf' },
    { label: 'Goethe-Institut — Modellsatz Zertifikat B1 (PDF)', url: 'https://www.goethe.de/pro/relaunch/prf/materialien/B1/b1_modellsatz_erwachsene.pdf' },
    { label: 'g.a.s.t. — DTZ-Übungssatz 1, Oktober 2026 (PDF)', url: 'https://www.gast.de/fileadmin/gast.de/GAST/5_DTZ/PDF/DTZ_UEbungssatz_1_Erwachsene.pdf' },
    { label: 'g.a.s.t. — Der DTZ auf einen Blick', url: 'https://www.gast.de/de/forschung-entwicklung/entwicklung/auftraege/deutsch-test-fuer-zuwanderer-dtz/der-dtz-auf-einen-blick' },
  ],

  sections: [
    {
      id: 'welcher-brief',
      heading: 'Welcher Brief kommt in welcher Prüfung dran?',
      blocks: [
        {
          type: 'p',
          text: 'Alle drei großen B1-Prüfungen testen das Schreiben mit einem Brief oder einer E-Mail zu einer Alltagssituation — mit Leitpunkten, die Sie abarbeiten müssen. Die Unterschiede liegen im Detail:',
        },
        {
          type: 'table',
          head: ['Prüfung', 'Aufgabe', 'Typischer Ton'],
          rows: [
            ['telc Deutsch B1', 'Ein Text zu vier Leitpunkten in 30 Minuten — im offiziellen Übungstest die Antwort auf eine persönliche E-Mail', 'halbformell oder informell'],
            ['Goethe-Zertifikat B1', 'Drei Texte in 60 Minuten: eine E-Mail (circa 80 Wörter), ein Meinungstext zu einem Thema (circa 80 Wörter) und eine zweite E-Mail (circa 40 Wörter)', 'wechselt je nach Aufgabe'],
            ['DTZ', 'Ein Brief oder eine E-Mail zu vier Leitpunkten in 30 Minuten — Sie wählen eine von zwei Aufgaben', 'halbformell oder formell (Sie-Form)'],
          ],
        },
        {
          type: 'p',
          text: 'Die gute Nachricht: Der Aufbau unten funktioniert in allen drei Prüfungen. Was sich ändert, ist nur der Ton — und den bestimmen Sie über Anrede und Grußformel. Details zu den Prüfungen selbst finden Sie in den Leitfäden zu <a href="/leitfaden/telc-b1/">telc B1</a>, <a href="/leitfaden/goethe-b1/">Goethe B1</a> und <a href="/leitfaden/dtz/">DTZ</a>.',
        },
        {
          type: 'callout',
          text: 'Lesen Sie die Aufgabe zweimal, bevor Sie schreiben. Die Leitpunkte sind Ihre Checkliste — jeder einzelne muss im Brief vorkommen, sonst kostet er Punkte, die kein schöner Satz zurückholt.',
        },
      ],
    },
    {
      id: 'aufbau',
      heading: 'Der Aufbau, der immer funktioniert',
      blocks: [
        {
          type: 'p',
          text: 'Ein Prüfungsbrief ist kein Kunstwerk. Er ist ein Formular mit Sätzen. Fünf Bausteine, immer in dieser Reihenfolge:',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Baustein 1',
              title: 'Anrede',
              tasks: [
                'Halbformell: „Sehr geehrte Damen und Herren," oder „Sehr geehrte Frau Müller,"',
                'Informell: „Liebe Anna," / „Lieber Tom,"',
                'Nach der Anrede: Komma, dann klein weiterschreiben',
              ],
              tip: 'Steht in der Aufgabe ein Name, benutzen Sie ihn. „Sehr geehrte Damen und Herren" an eine namentlich bekannte Person wirkt unpersönlich — und die Prüfer sehen das.',
            },
            {
              label: 'Baustein 2',
              title: 'Einleitung — ein Satz zum Anlass',
              tasks: [
                'Warum schreiben Sie? Ein Satz reicht.',
                'Halbformell: „ich schreibe Ihnen, weil …" / „vielen Dank für Ihre E-Mail vom …"',
                'Informell: „danke für deine Einladung!" / „schön, von dir zu hören!"',
              ],
            },
            {
              label: 'Baustein 3',
              title: 'Hauptteil — ein Absatz pro Leitpunkt',
              tasks: [
                'Nehmen Sie die Leitpunkte in der Reihenfolge der Aufgabe',
                'Pro Leitpunkt zwei bis drei Sätze — mehr braucht niemand',
                'Verbinden Sie die Absätze mit Konnektoren: weil, deshalb, trotzdem, außerdem',
              ],
              tip: 'Haken Sie nach jedem Absatz die Aufgabenstellung ab. Am Ende müssen alle Leitpunkte einen Haken haben.',
            },
            {
              label: 'Baustein 4',
              title: 'Schlusssatz',
              tasks: [
                'Halbformell: „Ich hoffe auf eine schnelle Antwort." / „Vielen Dank im Voraus."',
                'Informell: „Ich freue mich auf deine Antwort!" / „Bis bald!"',
              ],
            },
            {
              label: 'Baustein 5',
              title: 'Grußformel + Name',
              tasks: [
                'Halbformell: „Mit freundlichen Grüßen" — ohne Komma danach, dann Ihr Name',
                'Informell: „Viele Grüße" / „Liebe Grüße"',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'beispiel',
      heading: 'Ein komplettes Beispiel: die Beschwerde',
      blocks: [
        {
          type: 'p',
          text: 'Die Aufgabe (typischer Prüfungsstil): Sie haben online einen Rucksack bestellt und bezahlt. Nach zwei Wochen ist er nicht angekommen. Schreiben Sie an den Kundenservice: Beschreiben Sie das Problem, sagen Sie, was Sie schon versucht haben, und fordern Sie eine Lösung.',
        },
        { type: 'h3', text: 'Der Brief (ca. 100 Wörter)' },
        {
          type: 'callout',
          text: 'Sehr geehrte Damen und Herren, ich schreibe Ihnen, weil meine Bestellung vom 3. Mai bis heute nicht angekommen ist. Ich habe einen Rucksack bestellt und sofort bezahlt. Vor einer Woche habe ich Ihre Hotline angerufen, aber niemand konnte mir helfen. Auch auf meine E-Mail habe ich keine Antwort bekommen. Deshalb bitte ich Sie jetzt, mir den Rucksack bis Ende des Monats zu schicken oder mir das Geld zurückzuzahlen. Ich hoffe auf eine schnelle Antwort. Mit freundlichen Grüßen — Anna Beispiel',
        },
        { type: 'h3', text: 'Warum dieser Brief Punkte holt' },
        {
          type: 'list',
          items: [
            'Alle drei Leitpunkte sind da: Problem (nicht angekommen), Versuche (Hotline, E-Mail), Forderung (schicken oder Geld zurück — mit Frist)',
            'Der Ton passt: Sie-Form, sachlich, höflich — eine Beschwerde, kein Wutbrief',
            'Konnektoren verbinden die Sätze: weil, aber, auch, deshalb',
            'Anrede, Schlusssatz und Grußformel sitzen — die einfachsten Punkte der ganzen Prüfung',
          ],
        },
        {
          type: 'p',
          text: 'Merken Sie sich: Kein Satz in diesem Brief ist kompliziert. B1 verlangt keine Schachtelsätze — es verlangt, dass Sie die Aufgabe erfüllen, verständlich und im richtigen Ton.',
        },
      ],
    },
    {
      id: 'redemittel',
      heading: 'Redemittel: die Sätze, die Sie wirklich brauchen',
      blocks: [
        {
          type: 'p',
          text: 'Lernen Sie keine fünfzig Redemittel — lernen Sie fünfzehn, die Sie sicher schreiben können. Diese Auswahl deckt fast jede Aufgabe ab:',
        },
        { type: 'h3', text: 'Anlass nennen' },
        {
          type: 'list',
          items: [
            'Ich schreibe Ihnen, weil …',
            'Vielen Dank für Ihre E-Mail / Ihren Brief vom …',
            'Ich habe Ihre Anzeige gelesen und interessiere mich für …',
          ],
        },
        { type: 'h3', text: 'Ein Problem beschreiben' },
        {
          type: 'list',
          items: [
            'Leider funktioniert … nicht. / Leider ist … noch nicht angekommen.',
            'Ich habe schon …, aber das hat nicht geholfen.',
            'Das Problem besteht seit …',
          ],
        },
        { type: 'h3', text: 'Bitten und fordern' },
        {
          type: 'list',
          items: [
            'Könnten Sie bitte …? / Ich bitte Sie, … zu …',
            'Ich möchte Sie bitten, mir bis … zu antworten.',
            'Bitte schicken Sie mir … oder zahlen Sie das Geld zurück.',
          ],
        },
        { type: 'h3', text: 'Vorschlagen und absagen (informell)' },
        {
          type: 'list',
          items: [
            'Wie wäre es, wenn wir …? / Hast du Lust, …?',
            'Leider kann ich nicht kommen, weil …',
            'Können wir den Termin auf … verschieben?',
          ],
        },
        {
          type: 'callout',
          text: 'Schreiben Sie jedes Redemittel dreimal in einem eigenen Satz, nicht zehnmal als leere Formel. In der Prüfung muss es zu IHRER Aufgabe passen — auswendig gelernte Blöcke, die nicht zur Aufgabe passen, erkennen Prüfer sofort.',
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die 5 teuersten Fehler im Schreibteil',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: 'Einen Leitpunkt auslassen',
              body: 'Die Leitpunkte sind die Aufgabe. Bei telc Deutsch B1 und im DTZ wird eigens bewertet, wie viele der vier Leitpunkte Sie bearbeitet haben. Machen Sie aus der Aufgabenstellung eine Checkliste und haken Sie nach jedem Absatz ab.',
            },
            {
              title: 'Das falsche Register',
              body: 'Eine Beschwerde an den Kundenservice mit „Hallo Leute" — oder eine Nachricht an die beste Freundin mit „Sehr geehrte Damen und Herren". Ob Ihr Text zur Situation und zum Empfänger passt, fließt in die Bewertung ein. Entscheiden Sie VOR dem ersten Wort: Sie oder du?',
            },
            {
              title: 'Auswendig gelernte Briefe abschreiben',
              body: 'Es gibt Kandidaten, die einen kompletten Musterbrief auswendig lernen und ihn auf jede Aufgabe pressen. Das Ergebnis: Der Brief behandelt die falschen Leitpunkte. Lernen Sie Bausteine und Redemittel — nie ganze Briefe.',
            },
            {
              title: 'Ohne Plan drauflosschreiben',
              body: 'Drei Minuten Planung sparen zehn Minuten Chaos: Register festlegen, Leitpunkte nummerieren, pro Leitpunkt ein Stichwort. Erst dann schreiben. Wer ohne Plan startet, merkt in Minute 25, dass Leitpunkt 3 fehlt — und hat keine Zeit mehr.',
            },
            {
              title: 'Keine Konnektoren',
              body: 'Zehn Hauptsätze hintereinander lesen sich wie eine Einkaufsliste. Schon vier Konnektoren — weil, deshalb, aber, außerdem — machen aus einer Satzsammlung einen Text. Genau das unterscheidet auf B1 den mittleren vom guten Schreibteil.',
            },
          ],
        },
      ],
    },
    {
      id: 'ueben',
      heading: 'So üben Sie das Schreiben — mit Feedback statt ins Leere',
      blocks: [
        {
          type: 'p',
          text: 'Das Problem beim Schreibtraining im Selbststudium: Niemand korrigiert Sie. Sie schreiben zehn Briefe und machen zehnmal denselben Fehler, ohne es zu merken.',
        },
        {
          type: 'p',
          text: 'Genau dafür gibt es das <a href="/schreiben/telc-b1?task=beschwerde-lieferung">KI-Schreibtraining von DeutschMeister</a>: Sie bekommen eine Prüfungsaufgabe im Stil Ihrer Prüfung, schreiben Ihren Brief, und die KI bewertet ihn nach den Kriterien, auf die auch Prüfer achten — Aufgabenerfüllung, Aufbau, Korrektheit, Wortschatz — mit konkreten Korrekturen an Ihren eigenen Sätzen.',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Schritt 1',
              title: 'Einstufungstest',
              body: 'Finden Sie in etwa 20 Minuten heraus, wo Sie wirklich stehen — der <a href="/level-test/">Test ist kostenlos</a>.',
            },
            {
              eyebrow: 'Schritt 2',
              title: 'Zwei Briefe pro Woche',
              body: 'Beschwerde, Einladungsantwort, Anfrage — mit Zeitlimit, wie in der Prüfung. Immer mit Checkliste: alle Leitpunkte drin?',
            },
            {
              eyebrow: 'Schritt 3',
              title: 'Fehler verstehen, nicht sammeln',
              body: 'Sätze, die korrigiert wurden, ins <a href="/analyze/">Sentence X-Ray</a> geben: Es zeigt Ihnen, WARUM der Kasus oder die Wortstellung falsch war.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Ein Übungstest im Stil der Prüfung — inklusive Schreibaufgabe mit Selbstcheck — gehört ebenfalls dazu; wie Sie damit umgehen, zeigt der <a href="/leitfaden/modelltest-deutsch-b1/">Modelltest-Leitfaden</a>.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Wie viele Wörter muss ein B1-Brief haben?',
      a: 'Das hängt von der Prüfung ab. Das Goethe-Zertifikat B1 nennt in der Aufgabe circa 80 Wörter für die erste E-Mail, circa 80 Wörter für den Meinungstext und circa 40 Wörter für die zweite E-Mail. Der offizielle telc-Übungstest und der offizielle DTZ-Übungssatz nennen in der Schreibaufgabe keine Wortzahl — dort zählt, dass alle vier Leitpunkte bearbeitet sind. Deutlich zu kurz heißt meist: Leitpunkte fehlen.',
    },
    {
      q: 'Was ist ein halbformeller Brief?',
      a: 'Ein Brief in der Sie-Form an Personen oder Stellen, die Sie nicht privat kennen — Kundenservice, Vermieter, Ämter, Kursleitung. Anrede „Sehr geehrte/r …", sachlicher Ton, Grußformel „Mit freundlichen Grüßen". Er ist die häufigste Textsorte in B1-Prüfungen.',
    },
    {
      q: 'Zählen Grammatikfehler im B1-Brief viel?',
      a: 'Sie zählen, aber sie sind nur ein Teil der Bewertung: Formale Richtigkeit ist bei telc Deutsch B1 eines von drei Kriterien, im DTZ ist Korrektheit eines von vier. Ein Text, der mit dem Schreibanlass kaum etwas zu tun hat, bekommt bei telc dagegen in allen Kriterien die niedrigste Stufe. Ein verständlicher Brief mit ein paar Fehlern schneidet deshalb besser ab als ein fehlerfreier Brief, der die Aufgabe verfehlt.',
    },
    {
      q: 'Darf ich im Brief Sätze aus der Aufgabe übernehmen?',
      a: 'Einzelne Wörter ja, ganze Sätze nein. Prüfer erkennen abgeschriebene Aufgabensätze, und sie zählen nicht als eigene Sprachleistung. Formulieren Sie die Leitpunkte mit eigenen Worten — genau das ist die Prüfungsleistung.',
    },
    {
      q: 'Ist der DTZ-Brief anders als der telc-Brief?',
      a: 'Der Aufbau ist derselbe: vier Leitpunkte, 30 Minuten, Anrede und Gruß. Im DTZ wählen Sie eine von zwei Aufgaben und schreiben eine halbformelle oder formelle Mitteilung — im offiziellen Übungssatz zum Beispiel eine E-Mail an ein Weiterbildungszentrum oder einen Brief an den Vermieter. Im offiziellen telc-Übungstest ist es die Antwort auf eine persönliche E-Mail. Details zu beiden Prüfungen stehen in den jeweiligen Leitfäden.',
    },
    {
      q: 'Wie übe ich Briefe schreiben ohne Lehrer?',
      a: 'Mit Aufgaben im Prüfungsstil, einem Zeitlimit und Feedback. Das KI-Schreibtraining von DeutschMeister bewertet Ihre Briefe nach den vier Kriterien, auf die auch Prüfer achten, und korrigiert konkrete Sätze — so sehen Sie Ihre Fehlermuster, statt sie zu wiederholen.',
    },
  ],

  cta: {
    heading: 'Schreiben Sie Ihren ersten Prüfungsbrief — mit Feedback',
    body: 'Eine Aufgabe im telc-Stil. Schreiben können Sie ohne Konto, für die KI-Bewertung brauchen Sie ein kostenloses Konto.',
  },
};
