// Start Deutsch 1 / Goethe-Zertifikat A1 — written 2026-09-04.
//
// AUDIENCE: primarily spouse-visa candidates (Ehegattennachzug — Aufenthaltsgesetz
// § 28 for spouses of German citizens, § 30 for spouses of foreign residents)
// preparing outside Germany, plus au-pairs and absolute beginners. This is the
// exam most of them are actually sitting, so the slug and title use the exam's
// own name ("Start Deutsch 1") rather than only "Goethe A1" — telc's Start
// Deutsch 1 and Goethe's are the same jointly developed exam and this guide
// treats them as one, calling out the (rare) formal differences where they
// matter (registration, certificate name).
//
// FACT SOURCING. Format, timings, item counts and the scoring rule come from
// docs/research/research-market-2026-09-03.md §1 and
// docs/research/research-buyer-pedagogy-2026-09-03.md, both of which cite
// Goethe's own Durchführungsbestimmungen and Prüfungsziele/Testbeschreibung
// PDFs for A1 Start Deutsch 1. The Ehegattennachzug A1 requirement and the
// 2023/2024 exam/pass-rate figures come from Bundestag Drucksache 21/175,
// cited in the same research file and now also listed directly in `sources`
// below (previously only in this comment). factsCheckedOn reflects the date
// those documents were read.
//
// URL VERIFICATION (2026-09-05, via unrestricted egress — goethe.de is
// blocked by this sandbox's own proxy): re-checked every goethe.de URL with
// `curl -I`. The original `/de/spr/prf/gzsd1.html` (exam overview) and the
// reviewer-suggested stable `/de/spr/prf/mos.html` (Modellsätze) both 404 —
// neither exists on the live site, so neither is used. The original
// Übungsmaterial link used a Portugal-institute path (`/ins/pt/de/...`),
// flagged for review; replaced with the equivalent Germany-institute path,
// which returns 200: `/ins/de/de/prf/prf/gzsd1.html` (exam page) and
// `/ins/de/de/prf/prf/gzsd1/ueb.html` (Modellsätze/Übungsmaterial). The three
// PDFs under `/pro/relaunch/prf/de/` all verified 200. The Bundestag PDF
// (dserver.bundestag.de) verified 200.
//
// RE-CHECK 2026-12-23, against the documents in `sources`, read directly
// (goethe.de pages in a browser, the PDFs as text):
//   - NEW FOR 2027: the Modellsatz (9. Auflage, October 2026) announces a new
//     design for the cards in Sprechen Teil 2 and Teil 3 — both designs from
//     01.01. to 31.03.2027, only the new one from 01.04.2027. Added to the
//     structure section and the FAQ.
//   - Study time: the exam page says 80 to 200 Unterrichtsstunden à 45
//     minutes to A1. The guide attributed "60–80 Lernstunden" to the
//     Goethe-Institut, which it does not say.
//   - The written part normally comes before the oral one; when they are not
//     on the same day, at most 14 days lie between them (Durchführungs-
//     bestimmungen § 1.4). The guide said "an einem Termin nacheinander".
//   - Sprechen Teil 1: spell something (name, Wohnort) and give a number
//     (phone, mobile or house number) — not "a name and a phone number".
//   - The 2023/2024 exam counts in Drucksache 21/175 are Goethe-Institut
//     exams; the guide now says so.
//   - "Only Goethe/telc/ÖSD count" was stronger than the official wording
//     (the BAMF leaflet also lists TestDaF and says the Auslandsvertretung
//     alone decides); softened below. The leaflet is not in `sources` because
//     its address carries a version number and the plain address answers 400.
//   Settled on 2026-12-24: "identical in content and format" had no source and
//   is gone (Goethe's Prüfungsziele say the two bodies developed the exam
//   together and both carry it); the au-pair and Chancenkarte sentence now
//   quotes § 12 BeschV and § 20a AufenthG.
//
// WHAT IS DELIBERATELY NOT STATED: exam fees (set per country/centre and
// change without notice — CLAUDE.md and tests/guides.test.mjs both ban a fee
// figure here), pass-rate promises for an individual reader, and any claim
// that our own certificate is accepted for the visa. A recognised standardised
// exam is what counts for immigration purposes, and the guide says so twice
// (overview + FAQ) rather than leaving it implied.

export const startDeutsch1 = {
  slug: 'start-deutsch-1',
  title: 'Start Deutsch 1 (Goethe-Zertifikat A1): Leitfaden 2027',
  h1: 'Start Deutsch 1 / Goethe-Zertifikat A1: Ablauf, Punkte und Vorbereitung',
  description:
    'Start Deutsch 1 (Goethe-Zertifikat A1) verstehen: Prüfungsformat, 60 von 100 Punkten zum Bestehen, Anmeldung und ein realistischer 8–12-Wochen-Lernplan.',
  keywords:
    'Start Deutsch 1, Goethe Zertifikat A1, Goethe A1 Prüfung, A1 Ehegattennachzug, Start Deutsch 1 Vorbereitung, Goethe A1 Modelltest',
  badge: 'Leitfaden',
  lead:
    'Für die meisten, die diese Seite lesen, ist <strong>Start Deutsch 1</strong> keine akademische Übung, sondern ein Termin mit einem festen Datum davor — meist der <strong>Ehegattennachzug</strong>. Diese Prüfung unterscheidet sich von B1-Prüfungen in einem wichtigen Punkt: Es gibt <strong>keine Module und keine Mindestpunktzahl pro Teil</strong> — wer insgesamt durchfällt, wiederholt alles. Dieser Leitfaden zeigt Ihnen den genauen Ablauf, die Punkteregel, wie Sie sich anmelden und einen ehrlichen Lernplan.',
  datePublished: '2026-09-04',
  answer:
    'Start Deutsch 1 ist die A1-Prüfung von Goethe-Institut und telc und besteht aus vier Teilen: Hören (ca. 20 Min.), Lesen (25 Min.), Schreiben (20 Min.) und Sprechen (15 Min., in der Gruppe). Insgesamt sind 100 Punkte erreichbar, bestanden ist die Prüfung ab 60 Punkten. Es gibt keine Mindestpunktzahl pro Teil, aber auch keine Module: Wer insgesamt unter 60 bleibt, muss die komplette Prüfung wiederholen. Für den Ehegattennachzug ist dieses A1-Zeugnis eines Goethe-Instituts, von telc oder ÖSD die anerkannte Nachweisform — nicht ein Kursabschluss oder eine App.',
  factsCheckedOn: '2026-12-23',
  sources: [
    { label: 'Goethe-Institut — Start Deutsch 1', url: 'https://www.goethe.de/ins/de/de/prf/gzsd1.cfm' },
    { label: 'Goethe-Institut — Durchführungsbestimmungen A1', url: 'https://www.goethe.de/pro/relaunch/prf/de/Durchfuehrungsbestimmungen_A1_Start_Deutsch_1.pdf' },
    { label: 'Goethe-Institut — Prüfungsziele/Testbeschreibung A1', url: 'https://www.goethe.de/pro/relaunch/prf/de/Pruefungsziele_Testbeschreibung_A1_SD1.pdf' },
    { label: 'Goethe-Institut — Wortliste A1', url: 'https://www.goethe.de/pro/relaunch/prf/de/A1_SD1_Wortliste_02.pdf' },
    { label: 'Goethe-Institut — Modellsätze und Übungsmaterial', url: 'https://www.goethe.de/ins/de/de/prf/gzsd1/ueb.html' },
    { label: 'Goethe-Institut — Modellsatz Start Deutsch 1, 9. Auflage Oktober 2026 (PDF)', url: 'https://www.goethe.de/pro/relaunch/prf/materialien/A1_sd1/sd_1_modellsatz.pdf' },
    { label: 'Bundestag — Drucksache 21/175 (Ehegattennachzug, SD1-Zahlen)', url: 'https://dserver.bundestag.de/btd/21/001/2100175.pdf' },
    { label: '§ 12 Beschäftigungsverordnung (Au-pair), gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/beschv_2013/__12.html' },
    { label: '§ 20a Aufenthaltsgesetz (Chancenkarte), gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/aufenthg_2004/__20a.html' },
    { label: '§ 2 Aufenthaltsgesetz (Absatz 9: einfache Deutschkenntnisse = A1), gesetze-im-internet.de', url: 'https://www.gesetze-im-internet.de/aufenthg_2004/__2.html' },
  ],

  sections: [
    {
      id: 'ueberblick',
      heading: 'Was ist Start Deutsch 1 — und wer braucht es?',
      blocks: [
        {
          type: 'p',
          text: 'Start Deutsch 1 ist die A1-Prüfung, die das Goethe-Institut und telc gemeinsam entwickelt haben; beide sind Träger der Prüfung. Beim Goethe-Institut heißt sie offiziell <strong>Goethe-Zertifikat A1: Start Deutsch 1</strong>. Sie weist die erste Stufe des Gemeinsamen Europäischen Referenzrahmens (GER) nach: einfache, unmittelbar relevante Alltagssprache.',
        },
        {
          type: 'p',
          text: 'Der mit Abstand häufigste Grund, warum Menschen außerhalb Deutschlands diese Prüfung ablegen, ist der <strong>Ehegattennachzug</strong>: Wer als ausländischer Ehepartner eines deutschen Staatsangehörigen (oder unter bestimmten Bedingungen eines hier lebenden Ausländers) ein Visum zum Familiennachzug beantragt, muss nach dem Aufenthaltsgesetz (§ 28 bzw. § 30 AufenthG) vorher „einfache Deutschkenntnisse“ nachweisen — das entspricht Niveau A1, und die deutsche Auslandsvertretung akzeptiert dafür in der Praxis das Zeugnis von Start Deutsch 1. Nach Angaben der Bundesregierung wurden an den Goethe-Instituten 2023 rund 41.900 und 2024 rund 35.700 Start-Deutsch-1-Prüfungen im Rahmen des Ehegattennachzugs abgelegt, mit Bestehensquoten um 62–65 %.',
        },
        {
          type: 'p',
          text: 'Neben dem Ehegattennachzug legen die Prüfung ab: Au-pairs aus Staaten außerhalb der EU (§ 12 der Beschäftigungsverordnung verlangt Grundkenntnisse der deutschen Sprache), Menschen, die aus null Vorkenntnissen einen ersten offiziellen Nachweis brauchen, und Bewerberinnen und Bewerber für die Chancenkarte über das Punktesystem: § 20a des Aufenthaltsgesetzes verlangt dafür mindestens einfache Deutschkenntnisse, also A1, oder Englisch auf B2.',
        },
        {
          type: 'callout',
          text: 'Wichtig für die Visumstelle: Als A1-Nachweis für den Ehegattennachzug dient ein Zeugnis über eine anerkannte standardisierte Sprachprüfung — in der Praxis vor allem Start Deutsch 1 von Goethe-Institut oder telc oder die A1-Prüfung des ÖSD. Über die Anerkennung entscheidet die deutsche Auslandsvertretung. Ein Kursabschluss, eine App-Zertifizierung oder ein Zertifikat von DeutschMeister ersetzt das nicht — wir bereiten Sie auf genau diese Prüfung vor, stellen sie aber nicht aus.',
        },
      ],
    },
    {
      id: 'format',
      heading: 'Der Ablauf: vier Teile, keine Module',
      blocks: [
        {
          type: 'p',
          text: 'Start Deutsch 1 hat vier Teile — Hören, Lesen, Schreiben, Sprechen — die in der Regel an einem Tag geprüft werden: zuerst der schriftliche Teil, dann das Sprechen. Liegen beide nicht am selben Tag, dürfen höchstens 14 Tage dazwischen liegen. Anders als beim Goethe-Zertifikat B1 gibt es <strong>keine Module</strong>: Sie können die Teile nicht einzeln ablegen oder einzeln wiederholen.',
        },
        {
          type: 'table',
          head: ['Teil', 'Aufbau', 'Dauer'],
          rows: [
            ['Hören', '3 Teile, 15 Aufgaben. Teil 1 und 3 werden zweimal vorgespielt, Teil 2 nur einmal.', 'ca. 20 Min.'],
            ['Lesen', '3 Teile, 15 Aufgaben: kurze Mitteilungen, Anzeigen, Aushänge/Schilder verstehen.', '25 Min.'],
            ['Schreiben', 'Teil 1: ein Formular mit 5 Feldern ausfüllen. Teil 2: eine kurze Mitteilung (Anrede, 3 Leitpunkte, Gruß) schreiben.', '20 Min.'],
            ['Sprechen', 'In der Gruppe (bis zu 4 Personen), ohne Vorbereitungszeit: sich vorstellen (Name, Alter, Land, Wohnort, Sprachen, Beruf, Hobby), etwas buchstabieren und eine Nummer nennen, Informationen mit Wortkarten erfragen, Bitten mit Bildkarten formulieren.', 'ca. 15 Min.'],
          ],
        },
        {
          type: 'p',
          text: 'Beim Hören lohnt sich besonders, Teil 2 vorher zu kennen: Diese Durchsagen laufen nur <strong>einmal</strong>, im normalen Sprechtempo — genau dort berichten viele Kandidat:innen von Punktverlust, weil sie an einem unbekannten Wort hängen bleiben und den Rest der Ansage verpassen.',
        },
        {
          type: 'p',
          text: 'Im Sprechteil laufen die drei Aufgaben in fester Reihenfolge ab: Zuerst stellen Sie sich vor — Name, Alter, Land, Wohnort, Sprachen, Beruf, Hobby — und buchstabieren auf Nachfrage etwas, zum Beispiel Ihren Namen oder Wohnort, und nennen eine Nummer, etwa Ihre Telefon- oder Hausnummer — genau das üben Sie am besten separat und laut, bis es automatisch sitzt. Danach erfragen und geben Sie in der Gruppe Informationen anhand von Wortkarten, und zum Schluss formulieren Sie Bitten und reagieren auf Bitten, jeweils anhand von Bildkarten (zum Beispiel: „Kannst du bitte das Fenster schließen?“).',
        },
        {
          type: 'p',
          text: 'Neu ab 2027: Das Goethe-Institut ändert die Gestaltung der Karten in Sprechen Teil 2 und Teil 3. Vom 1. Januar bis 31. März 2027 können Ihnen noch beide Gestaltungen begegnen, ab dem 1. April 2027 nur noch die neue. Die Aufgaben bleiben dieselben: um Informationen bitten und Informationen geben in Teil 2, Bitten formulieren und darauf reagieren in Teil 3. Der aktuelle Modellsatz des Goethe-Instituts zeigt beide Varianten — üben Sie mit der neuen.',
        },
      ],
    },
    {
      id: 'bewertung',
      heading: 'Wie viele Punkte braucht man zum Bestehen?',
      blocks: [
        {
          type: 'p',
          text: 'Aus den vier Teilen ergeben sich zusammen <strong>100 Punkte</strong>. Bestanden ist die Prüfung ab <strong>60 Punkten</strong>, also 60 %.',
        },
        {
          type: 'p',
          text: 'Zwei Dinge, die häufig verwechselt werden: Es gibt <strong>keine Mindestpunktzahl pro Teil</strong> — eine Schwäche im Sprechen kann durch ein starkes Hören ausgeglichen werden. Aber es gibt auch <strong>keine Module</strong>: Wer insgesamt unter 60 Punkten bleibt, hat die Prüfung nicht bestanden und muss beim nächsten Versuch <strong>alle vier Teile erneut</strong> ablegen, nicht nur den schwächsten.',
        },
        {
          type: 'p',
          text: 'Die Prüfung kann beliebig oft wiederholt werden. Bei einer erneuten Anmeldung nach einem nicht bestandenen Versuch lohnt es sich, gezielt die Teile zu stärken, in denen die letzte Auswertung die wenigsten Punkte zeigte — die Auswertung, die Sie nach der Prüfung erhalten, zeigt das Ergebnis pro Teil, auch wenn am Ende nur die Gesamtsumme über Bestehen entscheidet.',
        },
        {
          type: 'callout',
          text: 'Planen Sie mit einem Sicherheitsabstand über 60 Punkten statt genau auf der Grenze. Nervosität am Prüfungstag kostet Punkte, besonders im Sprechen und Schreiben, wo mehr vom Gesamteindruck abhängt als beim Ankreuzen.',
        },
      ],
    },
    {
      id: 'anmeldung',
      heading: 'Anmeldung: wo, wie und mit welchem Material üben',
      blocks: [
        {
          type: 'p',
          text: 'Start Deutsch 1 wird über das nächstgelegene Goethe-Institut oder eine lizenzierte telc-Prüfungsstelle abgelegt. In vielen Ländern mit wenigen Prüfungszentren sind Termine Wochen im Voraus ausgebucht — wenn ein Visatermin feststeht, ist die Anmeldung zur Sprachprüfung eine der ersten Aufgaben, nicht eine der letzten.',
        },
        {
          type: 'p',
          text: 'Auf der Website Ihres zuständigen Goethe-Instituts finden Sie die genauen Termine, den Anmeldeweg und — kostenlos zum Download — offizielle <strong>Modellsätze</strong> mit Audiodateien und einem Beispielvideo zum Sprechteil. Diese Modellsätze sind das zuverlässigste Übungsmaterial, weil sie exakt Format und Schwierigkeitsgrad der echten Prüfung zeigen.',
        },
        {
          type: 'p',
          text: 'Ebenfalls offiziell verfügbar ist die <strong>A1-Wortliste</strong> mit rund 650 Einträgen — der Wortschatz, aus dem die Prüfung schöpft. Wer diese Liste vor der Vorbereitung nicht kennt, lernt oft am Bedarf vorbei; sie ist der sinnvollste erste Download, noch vor dem ersten Modelltest.',
        },
      ],
    },
    {
      id: 'lernplan',
      heading: 'Ein realistischer 8–12-Wochen-Lernplan',
      blocks: [
        {
          type: 'p',
          text: 'Das Goethe-Institut rechnet je nach Vorkenntnissen und Lernbedingungen mit <strong>80 bis 200 Unterrichtsstunden à 45 Minuten</strong> bis A1 — das sind rund 60 bis 150 Zeitstunden. Wer bei null anfängt und täglich 45–60 Minuten lernt, braucht am unteren Ende <strong>8 bis 12 Wochen</strong>, am oberen eher ein halbes Jahr. Von dieser Lernzeit fließen die letzten <strong>rund 25–30 Stunden</strong> in die reine Prüfungsphase: Modelltests, gezieltes Schließen von Lücken, Generalprobe (Woche 8–12 im Plan unten). Wenn Ihre Muttersprache nicht das lateinische Alphabet verwendet (zum Beispiel Arabisch, Urdu, Persisch oder Kyrillisch), planen Sie für dieselbe Stundenzahl <strong>etwa die doppelte Zeit</strong> ein — nicht weil Deutsch schwerer wird, sondern weil Lesen und Schreiben selbst noch automatisiert werden müssen.',
        },
        {
          type: 'p',
          text: 'Starten Sie mit dem <a href="/level-test/">kostenlosen Einstufungstest</a>, damit Sie wirklich bei null beginnen und keine Zeit mit bereits Bekanntem verlieren.',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Woche 1',
              title: 'Grundlagen, die sofort Prüfungspunkte sind',
              tasks: [
                'Alphabet und Buchstabieren laut üben — das ist wörtlich Sprechen Teil 1',
                'Zahlen, Telefonnummer und Adresse sicher sagen und schreiben können',
                'Die eigene Vorstellung (Name, Land, Wohnort, Sprachen, Beruf) formulieren',
                'Ein Anmeldeformular mit den eigenen Daten ausfüllen',
              ],
              tip: 'Diese vier Punkte sind keine Aufwärmübung, sondern direkte Prüfungsaufgaben in Sprechen Teil 1 und Schreiben Teil 1. Wer sie in Woche 1 sicher beherrscht, hat einen Teil der Prüfung im Grunde schon bestanden.',
            },
            {
              label: 'Woche 2–4',
              title: 'Grundwortschatz und einfache Sätze',
              tasks: [
                'Die offizielle A1-Wortliste thematisch lernen: Familie, Wohnen, Einkaufen, Zeit, Ämter',
                'W-Fragen und einfache Aussagesätze im Präsens sicher bilden',
                'Verneinung, Possessivartikel und die wichtigsten Präpositionen',
                'Täglich eine kurze Hörübung auf A1-Niveau, im normalen Sprechtempo',
              ],
              tip: 'Wortschatz, der aus der offiziellen Liste stammt, deckt die Prüfung ab. Wortschatz aus einer generischen App-Lektion tut das nicht zuverlässig.',
            },
            {
              label: 'Woche 5–7',
              title: 'Die vier Aufgabentypen einzeln trainieren',
              tasks: [
                'Formulare mit unterschiedlichen Feldtypen ausfüllen üben, unter Zeitdruck',
                'Kurze Mitteilungen schreiben: Anrede, alle 3 Leitpunkte, passender Gruß, ca. 30 Wörter',
                'Informationen mit Wortkarten erfragen und geben, laut, mit Partner oder KI',
                'Bitten formulieren und darauf reagieren anhand von Bildkarten',
              ],
              tip: 'Diese vier Aufgabentypen entscheiden über Bestehen — nicht allgemeines „Deutschkönnen“. Wer nur mit einer Lern-App übt, hat oft nie eine echte Mitteilung geschrieben oder eine Bitte mit Bildkarte geübt.',
            },
            {
              label: 'Woche 8',
              title: 'Erster kompletter Modelltest',
              tasks: [
                'Einen offiziellen Modellsatz komplett unter Zeitlimit durcharbeiten',
                'Ergebnis pro Teil notieren und mit der 60-Punkte-Grenze vergleichen',
                'Das schwächste Ergebnis identifizieren und in den Rest der Vorbereitung priorisieren',
              ],
              tip: 'Nach acht Wochen aus dem Nichts ist ein Ergebnis unter 60 normal, kein Grund zur Sorge. Die verbleibende Zeit ist genau dafür da.',
            },
            {
              label: 'Woche 9–11',
              title: 'Gezielt die Lücke schließen',
              tasks: [
                'Wöchentlich einen weiteren Modelltest, im Wechsel mit dem zweiten offiziellen Übungssatz',
                'Sprechen jeden Tag laut üben, nicht nur im Kopf formulieren',
                'Eigene Mitteilungen korrigieren lassen: Anrede, Leitpunkte, Verbstellung',
                'Hörverstehen: gezielt an Teil 2 (nur einmal vorgespielt) arbeiten',
              ],
              tip: 'Sprechen im Kopf trainiert nicht dasselbe wie lautes Sprechen — in der Gruppenprüfung fehlen sonst Tempo und Reaktionsfähigkeit.',
            },
            {
              label: 'Woche 12',
              title: 'Generalprobe und Prüfungslogistik',
              tasks: [
                'Einen letzten Modelltest komplett unter echten Zeitbedingungen',
                'Keine neuen Themen mehr — nur festigen, was schon sitzt',
                'Anmeldebestätigung, Ausweisdokument und Anfahrt zum Prüfungszentrum klären',
                'Am Vortag früh aufhören und schlafen statt bis spät zu pauken',
              ],
              tip: 'Wer den Ablauf am Prüfungstag schon kennt, verliert dort keine Konzentration an die Situation selbst.',
            },
          ],
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die häufigsten Fehler bei Start Deutsch 1',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: '„Deutsch lernen“ statt die Prüfung üben',
              body: 'Wer sich vorbereitet, als müsste er frei Deutsch sprechen können, übersieht, dass Start Deutsch 1 vier feste Aufgabentypen prüft. Wer diese Typen — Formular, Mitteilung, Wortkarten, Bildkarten — nie im Original geübt hat, verliert Punkte durch Überraschung, nicht durch fehlendes Deutsch.',
            },
            {
              title: 'Die offizielle Wortliste nicht kennen',
              body: 'Viele erfahren erst kurz vor dem Termin, dass es eine offizielle A1-Wortliste gibt. Wer stattdessen mit zufälligem Vokabular aus einer App lernt, deckt die Prüfung schlechter ab, obwohl die Lernzeit gleich groß war.',
            },
            {
              title: 'Sprechen ohne Partner nur im Kopf üben',
              body: 'Die Gruppenprüfung verlangt spontane Reaktion auf andere Personen. Wer nie laut mit jemandem gesprochen hat, wirkt in der Prüfung langsamer und unsicherer, als der eigene Wortschatz es eigentlich zulassen würde.',
            },
            {
              title: 'Schreiben als Nebensache behandeln',
              body: 'Die kurze Mitteilung wirkt einfach, verlangt aber alle drei Leitpunkte, eine passende Anrede und einen passenden Gruß. Wer einen Leitpunkt auslässt oder den Ton verfehlt, verliert dort mehr Punkte als durch mehrere kleine Grammatikfehler zusammen.',
            },
            {
              title: 'Zu spät mit der Anmeldung beginnen',
              body: 'Wenn ein Visatermin feststeht, ist die Prüfung der Flaschenhals, nicht das Lernen. Prüfungszentren sind in manchen Ländern über Wochen ausgebucht — die Anmeldung gehört an den Anfang der Vorbereitung, nicht ans Ende.',
            },
          ],
        },
      ],
    },
    {
      id: 'deutschmeister',
      heading: 'Wie DeutschMeister bei Start Deutsch 1 hilft',
      blocks: [
        {
          type: 'p',
          text: 'Start Deutsch 1 prüft vier konkrete Fertigkeiten mit festen Aufgabentypen. Genau dafür lässt sich gezielt üben — mit einer Plattform, die von einem Team von Ärzten in Deutschland gebaut wurde, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind:',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Sprechen',
              title: 'KI-Sprechtraining',
              body: 'Vorstellen und buchstabieren, Informationen erfragen, Bitten formulieren — jeden Tag laut üben, ohne Termin und ohne Partner, mit einer Auswertung nach jedem Gespräch.',
            },
            {
              eyebrow: 'Hören',
              title: 'Hörübungen ab A1',
              body: 'Kurze Dialoge und Durchsagen in ruhigem Tempo — genau die Textsorten, an denen Start Deutsch 1 Teil 2 sich orientiert.',
            },
            {
              eyebrow: 'Schreiben',
              title: 'KI-Schreibtraining',
              body: 'Formulare und kurze Mitteilungen schreiben und sofort korrigiert bekommen: Leitpunkte, Anrede, Verbstellung — an den eigenen Sätzen erklärt.',
            },
            {
              eyebrow: 'Grammatik',
              title: 'A1-Grammatik auf Englisch erklärt',
              body: 'Die Strukturen, die in allen vier Prüfungsteilen vorkommen, Schritt für Schritt aufgebaut — mit dem Sentence X-Ray, das eigene Sätze in Wortarten und Fälle zerlegt.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Startpunkt ist immer der <a href="/level-test/">Einstufungstest</a>, danach die <a href="/grammar/a1.1/">A1.1-Grammatik</a>. Wie sich das gegen andere A1-Angebote schlägt, steht im <a href="/vergleich/">Vergleich</a>.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Ist Start Deutsch 1 dasselbe wie das Goethe-Zertifikat A1?',
      a: 'Ja. Start Deutsch 1 wurde gemeinsam von Goethe-Institut und telc entwickelt, und beide sind Träger der Prüfung. Beim Goethe-Institut trägt das Zertifikat den Namen „Goethe-Zertifikat A1: Start Deutsch 1“, telc stellt sein eigenes Zertifikat aus. Für den Ehegattennachzug werden beide anerkannt.',
    },
    {
      q: 'Was ändert sich 2027 bei Start Deutsch 1?',
      a: 'Das Goethe-Institut ändert die Gestaltung der Karten im Prüfungsteil Sprechen, Teil 2 und Teil 3. Vom 1. Januar bis 31. März 2027 sind beide Gestaltungen im Einsatz, ab dem 1. April 2027 nur noch die neue. Die Aufgaben selbst bleiben gleich, und für Aufbau, Zeiten, Punkte und Bestehensgrenze ist keine Änderung angekündigt. Der kostenlose Modellsatz des Goethe-Instituts zeigt beide Varianten.',
    },
    {
      q: 'Wie viele Punkte braucht man bei Start Deutsch 1?',
      a: 'Insgesamt sind 100 Punkte erreichbar, bestanden ist die Prüfung ab 60 Punkten. Es gibt keine Mindestpunktzahl pro Teil, aber auch keine Module — wer unter 60 Punkten bleibt, muss bei der Wiederholung alle vier Teile erneut ablegen.',
    },
    {
      q: 'Reicht Start Deutsch 1 für den Ehegattennachzug?',
      a: 'Für den Sprachnachweis im Rahmen des Ehegattennachzugs verlangt das Aufenthaltsgesetz (§ 28 bzw. § 30 AufenthG) „einfache Deutschkenntnisse“ auf Niveau A1, und ein Zeugnis von Goethe-Institut, telc oder ÖSD wird dafür anerkannt. Ob im Einzelfall weitere Unterlagen nötig sind und welche Ausnahmen gelten, klärt die zuständige deutsche Auslandsvertretung — sie entscheidet über den konkreten Antrag, nicht diese Seite.',
    },
    {
      q: 'Wie lange dauert die Vorbereitung von null auf A1?',
      a: 'Das Goethe-Institut rechnet je nach Vorkenntnissen mit 80 bis 200 Unterrichtsstunden à 45 Minuten bis A1, also rund 60 bis 150 Zeitstunden; davon gehören rund 25–30 Stunden am Ende der reinen Prüfungsphase. Am unteren Ende sind das bei täglich 45–60 Minuten Lernzeit 8 bis 12 Wochen, am oberen eher ein halbes Jahr. Wer eine Sprache mit einem anderen Schriftsystem spricht, sollte für dieselbe Stundenzahl etwa die doppelte Zeit einplanen, weil Lesen und Schreiben im lateinischen Alphabet zusätzlich automatisiert werden müssen.',
    },
    {
      q: 'Kann man Start Deutsch 1 beliebig oft wiederholen?',
      a: 'Ja, es gibt keine Begrenzung der Versuche. Da die Prüfung nicht modular ist, wird bei jeder Wiederholung die komplette Prüfung erneut abgelegt, auch wenn beim letzten Mal nur ein Teil schwach war.',
    },
    {
      q: 'Wo finde ich offizielles Übungsmaterial für Start Deutsch 1?',
      a: 'Das Goethe-Institut stellt kostenlose Modellsätze mit Audiodateien, ein Beispielvideo zum Sprechteil sowie die offizielle A1-Wortliste zum Download bereit. Das ist das zuverlässigste Material, weil es exakt Format und Niveau der echten Prüfung zeigt.',
    },
    {
      q: 'Was wird im Sprechteil genau geprüft?',
      a: 'Der Sprechteil läuft in der Gruppe (bis zu 4 Personen) ohne Vorbereitungszeit und dauert etwa 15 Minuten: sich mit Name, Alter, Land, Wohnort, Sprachen, Beruf und Hobby vorstellen, auf Nachfrage etwas buchstabieren und eine Nummer nennen, Informationen mit Wortkarten erfragen und geben, und Bitten anhand von Bildkarten formulieren und darauf reagieren.',
    },
    {
      q: 'Zählt ein DeutschMeister-Zertifikat für die Botschaft?',
      a: 'Nein. Für Visumzwecke brauchen Sie ein Zeugnis über eine anerkannte standardisierte Sprachprüfung, zum Beispiel Start Deutsch 1 von Goethe-Institut oder telc; über die Anerkennung entscheidet die deutsche Auslandsvertretung. DeutschMeister bereitet gezielt auf genau diese Prüfung vor, ersetzt sie aber nicht — den offiziellen Termin buchen Sie direkt beim Prüfungszentrum.',
    },
  ],

  cta: {
    heading: 'Finden Sie heraus, wo Sie vor Start Deutsch 1 stehen',
    body: 'Der Einstufungstest zeigt Ihnen in etwa 20 Minuten Ihren Ausgangspunkt — danach wissen Sie, wie viel der 8–12 Wochen Sie wirklich brauchen.',
  },
};
