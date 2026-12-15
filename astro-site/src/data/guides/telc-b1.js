// telc Deutsch B1 — migrated 2026-08-22 from the hardcoded page that proved the
// pattern (Lighthouse SEO 100). Copy is unchanged except where it was wrong:
//   - `/grammar/b1.2` had no trailing slash and 301-hopped on every click
//   - absolute https://deutsch-meister.de/... links became relative
//   - "Zuletzt aktualisiert: Mai 2026" and "Stand: Mai 2026" were hardcoded and
//     already stale; both now derive (BUILD_DATE / factsCheckedOn)
//
// Exam facts were checked on 2026-12-11 against two documents read in full: the telc
// Übungstest 1 Zertifikat Deutsch B1 (Überarbeitete Auflage 2019, 14. Auflage 2021)
// and the telc exam page for Zertifikat Deutsch / telc Deutsch B1 (no date on the page).
// Not verified: whether the written and the oral part can fall on different days (the
// copy defers to the exam centre) and whether a newer Übungstest exists.
//
// The URL /leitfaden/telc-b1/ is unchanged, so nothing that ranks is lost.

export const telcB1 = {
  slug: 'telc-b1',
  offer: 'telc',
  title: 'telc B1 Vorbereitung: Leitfaden 2026 | DeutschMeister',
  h1: 'telc Deutsch B1: Der komplette Leitfaden zur Vorbereitung',
  description:
    'telc Deutsch B1 Vorbereitung: 8-Wochen-Lernplan, Prüfungsaufbau, häufige Fehler und Tipps. Alles, was du zum Bestehen brauchst.',
  keywords:
    'telc Deutsch B1 Vorbereitung, telc B1 bestehen, telc B1 Prüfung Ablauf, telc B1 Lernplan, Deutsch B1 Prüfung',
  badge: 'Leitfaden',
  lead:
    'Du bereitest dich auf die <strong>telc Deutsch B1 Prüfung</strong> vor? Egal ob für den Aufenthaltstitel, die Einbürgerung oder den Beruf — dieser Leitfaden gibt dir alles, was du brauchst. Du erfährst, wie die Prüfung aufgebaut ist, was du Woche für Woche lernen solltest, und welche Fehler du vermeiden musst. Keine Theorie, keine Umwege.',
  datePublished: '2026-05-28',
  answer:
    'Die telc Deutsch B1 Prüfung besteht aus einem schriftlichen Teil (maximal 225 Punkte) und einer mündlichen Paarprüfung (maximal 75 Punkte), zusammen 300. Bestanden ist sie mit mindestens 60 % in beiden Teilen getrennt — also 135 der 225 Punkte schriftlich und 45 der 75 mündlich. Zwischen den Teilen wird nicht verrechnet, und einen nicht bestandenen Teil kann man nach den telc Prüfungsregularien innerhalb von zwölf Monaten nach dem Datum des Ergebnisbogens allein wiederholen. Dann zählt nur das Ergebnis der Wiederholung.',
  factsCheckedOn: '2026-12-11',
  sources: [
    {
      label: 'telc gGmbH: Übungstest 1 Zertifikat Deutsch B1 (Überarbeitete Auflage 2019, 14. Auflage 2021)',
      url: 'https://shop.telc.net/media/catalog/product/file//2/0/20201225_5061-b00-010301_web.pdf',
    },
    {
      label: 'telc gGmbH: Prüfungsseite „Zertifikat Deutsch / telc Deutsch B1“',
      url: 'https://www.telc.net/sprachpruefungen/deutsch/zertifikat-deutsch-telc-deutsch-b1/',
    },
  ],

  sections: [
    {
      id: 'was-ist-telc',
      heading: 'Was ist die telc B1 Prüfung?',
      blocks: [
        {
          type: 'p',
          text: 'telc steht für „The European Language Certificates". Die telc Deutsch B1 Prüfung ist eine der anerkanntesten Sprachprüfungen für Deutsch als Fremdsprache. Sie prüft, ob du das Niveau B1 des Gemeinsamen Europäischen Referenzrahmens (GER) erreicht hast.',
        },
        {
          type: 'p',
          text: 'B1 bedeutet: Du kannst dich in den meisten Alltagssituationen verständigen. Du verstehst die Hauptpunkte eines Gesprächs, wenn Standarddeutsch gesprochen wird. Du kannst über Erfahrungen berichten, Pläne erklären und kurze Texte zu vertrauten Themen schreiben.',
        },
        {
          type: 'p',
          text: 'telc Deutsch B1 wird in Deutschland von Behörden, Arbeitgebern und Bildungseinrichtungen anerkannt. Für den Aufenthaltstitel und die Einbürgerung ist B1 die Mindestanforderung.',
        },
        { type: 'h3', text: 'telc B1 vs. Goethe B1: Was ist der Unterschied?' },
        {
          type: 'p',
          text: 'Beide Prüfungen testen dasselbe Sprachniveau und werden für Aufenthalt und Einbürgerung anerkannt. Der wichtigste Unterschied liegt im Aufbau: telc hat einen eigenen Prüfungsteil „Sprachbausteine" (Grammatik und Wortschatz im Kontext), während das <a href="/leitfaden/goethe-b1/">Goethe-Zertifikat B1</a> aus vier einzeln ablegbaren Modulen besteht. Wähle die Prüfung, die in deiner Stadt leichter verfügbar ist — oder die, deren Format dir mehr liegt.',
        },
        {
          type: 'p',
          text: 'Auch der <a href="/leitfaden/dtz/">DTZ (Deutsch-Test für Zuwanderer)</a> kann B1 nachweisen. Er ist die Abschlussprüfung der Integrationskurse und testet auf A2–B1 gleichzeitig. Wenn du gezielt B1 brauchst, ist telc oder Goethe die sicherere Wahl.',
        },
      ],
    },
    {
      id: 'aufbau',
      heading: 'Der Aufbau der telc B1 Prüfung',
      blocks: [
        {
          type: 'p',
          text: 'Die telc Deutsch B1 Prüfung besteht aus zwei Teilen: einer schriftlichen und einer mündlichen Prüfung. Das Prüfungszentrum legt fest, wann der schriftliche und wann der mündliche Teil stattfindet.',
        },
        {
          type: 'table',
          head: ['Prüfungsteil', 'Was wird geprüft?', 'Dauer'],
          rows: [
            ['Leseverstehen', 'Texte verstehen: Anzeigen, E-Mails, Zeitungsartikel, Aushänge', 'ca. 90 Min. (mit Sprachbausteinen)'],
            ['Sprachbausteine', 'Grammatik und Wortschatz im Kontext: Lückentext mit Auswahlmöglichkeiten', '(in den 90 Min. enthalten)'],
            ['Hörverstehen', 'Gespräche, Durchsagen, Radiosendungen verstehen', 'ca. 30 Min.'],
            ['Schriftlicher Ausdruck', 'Eine informelle oder halbformelle E-Mail beantworten (vier Leitpunkte)', '30 Min.'],
            ['Mündliche Prüfung', 'Gespräch mit Partner: sich vorstellen, über ein Thema sprechen, gemeinsam planen', 'ca. 15 Min. (Paarprüfung), davor 20 Min. Vorbereitung'],
          ],
        },
        { type: 'h3', text: 'Der schriftliche Teil im Detail' },
        {
          type: 'p',
          text: '<strong>Leseverstehen:</strong> Du liest verschiedene Texte — von kurzen Anzeigen bis hin zu längeren Zeitungsartikeln. Die Aufgaben testen, ob du die Hauptaussagen verstehst und Details zuordnen kannst. Tipp: Lies zuerst die Aufgaben, dann den Text. So weißt du, wonach du suchst.',
        },
        {
          type: 'p',
          text: '<strong>Sprachbausteine:</strong> Dieser Teil ist typisch für telc. Du bekommst einen Lückentext und musst die richtige Grammatikform oder das richtige Wort aus mehreren Optionen wählen. Hier zeigt sich, ob du <a href="/grammar/b1.1/">Grammatik auf B1-Niveau</a> wirklich verstehst — nicht nur auswendig gelernt hast.',
        },
        {
          type: 'p',
          text: '<strong>Hörverstehen:</strong> Du hörst Dialoge und Monologe — Alltagsgespräche, Durchsagen am Bahnhof, kurze Radioberichte. Die Aufgabe: Hauptaussagen erfassen und Detailinformationen zuordnen. Regelmäßiges <a href="/listening/">Hörtraining</a> ist hier der Schlüssel.',
        },
        {
          type: 'p',
          text: '<strong>Schriftlicher Ausdruck:</strong> Du beantwortest eine E-Mail, die du bekommen hast. Die Aufgabe nennt vier Leitpunkte; zu allen vier schreibst du etwas. Wähle selbst eine passende Reihenfolge der Punkte und schreibe einen Betreff, eine Anrede, eine Einleitung und einen Schluss. Eine Wortzahl gibt telc nicht vor.',
        },
        { type: 'h3', text: 'Die mündliche Prüfung' },
        {
          type: 'p',
          text: 'Die mündliche Prüfung findet normalerweise als Paarprüfung statt — du sprichst mit einem anderen Kandidaten, zwei Prüfer bewerten euch.',
        },
        {
          type: 'p',
          text: 'Vor der Prüfung hast du 20 Minuten Vorbereitungszeit. Die Prüfung hat drei Teile: Einander kennenlernen (ca. 3 Minuten), Über ein Thema sprechen (ca. 6 Minuten) und Gemeinsam etwas planen (ca. 6 Minuten). Hier geht es nicht um perfekte Grammatik, sondern darum, dass du kommunizierst, auf deinen Partner eingehst und das Gespräch am Laufen hältst.',
        },
        {
          type: 'p',
          text: 'Das <a href="/speaking/">KI-Sprechtraining von DeutschMeister</a> simuliert genau solche Gesprächssituationen. Du übst, frei zu sprechen, und bekommst nach dem Gespräch eine Auswertung zu Grammatik und Ausdruck.',
        },
      ],
    },
    {
      id: 'bestehen',
      heading: 'Wie viele Punkte braucht man zum Bestehen?',
      blocks: [
        {
          type: 'p',
          text: 'Um die telc Deutsch B1 Prüfung zu bestehen, brauchst du mindestens <strong>60 % der Punkte</strong> — und zwar in beiden Teilen getrennt. Du musst also sowohl den schriftlichen als auch den mündlichen Teil jeweils mit mindestens 60 % bestehen.',
        },
        {
          type: 'p',
          text: 'Die schriftliche Prüfung bringt maximal 225 Punkte, die mündliche maximal 75 Punkte — zusammen 300. Du brauchst damit 135 Punkte im schriftlichen und 45 Punkte im mündlichen Teil.',
        },
        {
          type: 'p',
          text: 'Hast du den schriftlichen oder den mündlichen Teil nicht bestanden, kannst du nach den telc Prüfungsregularien nur diesen Teil wiederholen — innerhalb von zwölf Monaten nach dem Datum deines Ergebnisbogens. Dann zählt nur das Ergebnis der Wiederholung. Dass der bestandene Teil angerechnet werden soll, teilst du dem Prüfungszentrum bei der Anmeldung mit.',
        },
        {
          type: 'callout',
          text: 'Ziel nicht auf 60 % — ziel auf 70–75 %. Das gibt dir einen Sicherheitspuffer, besonders beim Schreiben und Sprechen, wo die Bewertung stärker vom Eindruck abhängt.',
        },
      ],
    },
    {
      id: 'lernplan',
      heading: 'Dein 8-Wochen-Lernplan für telc B1',
      blocks: [
        {
          type: 'p',
          text: 'Dieser Plan geht davon aus, dass du bereits auf A2-Niveau bist und täglich 30–60 Minuten lernst. Wenn du weniger Zeit hast, streck den Plan. Wenn du mehr Zeit hast, mach die Übungen gründlicher — aber überspring keine Woche.',
        },
        {
          type: 'p',
          text: 'Bevor du loslegst: Mach den <a href="/level-test/">kostenlosen Einstufungstest</a>. In wenigen Minuten weißt du, wo du wirklich stehst — nicht, wo du glaubst zu stehen.',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Woche 1–2',
              title: 'Grundlagen auffrischen',
              tasks: [
                'Grammatik A2 wiederholen: Perfekt, Modalverben, Nebensätze mit weil/dass/wenn',
                'Wortschatz Alltag: rund 200 Wörter pro Woche aktiv üben',
                'Täglich eine Hörübung auf A2-Niveau — das Ohr einstellen',
                'Einstufungstest machen und Schwächen identifizieren',
              ],
              tip: 'Nutze die Grammatik-Lektionen auf DeutschMeister — jedes Thema wird auf Englisch erklärt, damit du das WARUM verstehst, nicht nur das WAS.',
            },
            {
              label: 'Woche 3–4',
              title: 'B1-Grammatik aufbauen',
              tasks: [
                'Konjunktiv II (würde + Infinitiv, hätte, wäre)',
                'Relativsätze (der, die, das als Relativpronomen)',
                'Passiv Präsens und Präteritum',
                'Konnektoren: obwohl, trotzdem, deshalb, deswegen',
                'Tägliches Hörtraining auf B1-Niveau',
              ],
              tip: 'Bei den Sprachbausteinen kommt genau diese Grammatik. Das Sentence X-Ray zeigt dir bei jedem Satz, welcher Fall und welche Struktur verwendet wird.',
            },
            {
              label: 'Woche 5–6',
              title: 'Prüfungsformat trainieren',
              tasks: [
                'Leseverstehen: Übungstexte mit Zeitlimit lesen',
                'Sprachbausteine: Lückentext-Übungen mit Grammatikfokus',
                'Schreiben: zwei E-Mail-Antworten pro Woche, jeweils mit vier Leitpunkten',
                'Hörverstehen: B1-Dialoge, Durchsagen, kurze Berichte',
                'Sprechen: täglich 10 Minuten freies Sprechen üben',
              ],
              tip: 'Starte jetzt mit dem KI-Sprechtraining. Themen: Reisen, Gesundheit, Arbeit, Wohnen — genau die Themen, die in der Prüfung drankommen.',
            },
            {
              label: 'Woche 7',
              title: 'Schwächen gezielt angehen',
              tasks: [
                'Analysiere deine bisherigen Fehler: Wo verlierst du Punkte?',
                'Grammatik-Lücken schließen: noch einmal die schwierigen Themen',
                'Zeitmanagement: schriftliche Übungen mit Stoppuhr',
                'Mündliche Prüfung simulieren: Vorstellen, Thema, gemeinsame Planung',
              ],
              tip: 'Nutze das Sentence X-Ray für Sätze, die du falsch geschrieben hast. Es zeigt dir, wo der Fehler liegt — Kasus, Wortstellung, Verbform.',
            },
            {
              label: 'Woche 8',
              title: 'Generalprobe',
              tasks: [
                'Komplette schriftliche Prüfung unter Prüfungsbedingungen simulieren',
                'Mündliche Prüfung mit Sprechpartner oder KI üben',
                'Keine neuen Themen — nur wiederholen und festigen',
                'Ausreichend schlafen, kein Last-Minute-Pauken am Prüfungstag',
              ],
              tip: 'Letzte Woche: Qualität vor Quantität. Lieber drei gute Sprechübungen als zehn hastige.',
            },
          ],
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die 5 häufigsten Fehler bei der telc B1 Prüfung',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: 'Sprechen nicht genug geübt',
              body: 'Der größte Fehler. Viele lernen monatelang Grammatik und Vokabeln, sprechen aber kaum. In der mündlichen Prüfung merkt man das sofort: lange Pausen, unsichere Satzstellung, kein natürlicher Gesprächsfluss. Übe jeden Tag mindestens 10 Minuten freies Sprechen — mit einem Partner, im Tandem oder mit dem KI-Sprechtraining.',
            },
            {
              title: 'Zeitmanagement im schriftlichen Teil',
              body: 'Der schriftliche Teil ist lang. Wenn du beim Leseverstehen zu viel Zeit verbrauchst, fehlt sie beim Schreiben. Lösung: vorab mit Stoppuhr üben. Lies zuerst die Aufgaben, dann den Text. Nicht jedes Wort muss verstanden werden — du suchst spezifische Informationen.',
            },
            {
              title: 'Beim Schreiben: falsche Textsorte',
              body: 'Du sollst eine halbformelle E-Mail schreiben und schreibst wie eine WhatsApp-Nachricht — oder umgekehrt. Lerne die Unterschiede: „Sehr geehrte Damen und Herren" vs. „Liebe Frau Müller" vs. „Hallo Maria". Anrede, Schlussformel und Ton müssen zum Anlass passen; das passende Register wird mitbewertet.',
            },
            {
              title: 'Sprachbausteine unterschätzen',
              body: 'Die Sprachbausteine sehen einfach aus — mehrere Optionen, eine ist richtig. Aber hier werden genau die Grammatikfallen getestet, die Lernende am häufigsten machen: Dativ vs. Akkusativ, Adjektivendungen, Präpositionen. Regelmäßiges Training mit dem Sentence X-Ray hilft: Du lernst, jeden Satz zu analysieren.',
            },
            {
              title: 'Nicht auf den Partner eingehen',
              body: 'In der Paarprüfung wirst du nicht nur danach bewertet, was du sagst — sondern auch, wie du auf deinen Partner reagierst. Hör zu, stell Rückfragen, greif seine Ideen auf. Die Prüfer wollen echte Kommunikation sehen, nicht zwei Monologe nebeneinander.',
            },
          ],
        },
      ],
    },
    {
      id: 'deutschmeister',
      heading: 'Wie DeutschMeister dich auf telc B1 vorbereitet',
      blocks: [
        {
          type: 'p',
          text: 'DeutschMeister wurde von einem Team von Ärzten in Deutschland gebaut, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind. Die Plattform ist kein Spiel — sie ist ein Werkzeug für Leute, die eine Prüfung bestehen müssen. So passt sie zur telc B1 Vorbereitung:',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Mündliche Prüfung',
              title: 'KI-Sprechtraining',
              body: 'Übe Prüfungsthemen (Reisen, Wohnen, Gesundheit) im freien Gespräch. Danach wertet die KI Grammatik, Wortschatz und Ausdruck aus.',
            },
            {
              eyebrow: 'Hörverstehen',
              title: 'Hörübungen A1–B2',
              body: 'Authentische Dialoge und Monologe auf jedem Niveau. Trainiere dein Ohr für Alltagssprache, Durchsagen und Berichte.',
            },
            {
              eyebrow: 'Sprachbausteine',
              title: 'Grammatik + Sentence X-Ray',
              body: 'Verstehe Grammatik nicht nur als Regel, sondern im Kontext. Das Sentence X-Ray zerlegt jeden Satz — Fälle, Wortarten, Satzglieder.',
            },
            {
              eyebrow: 'Leseverstehen',
              title: 'Lesetexte A1–B2',
              body: 'Übe mit steigender Textlänge und Komplexität. Von kurzen Anzeigen bis zu längeren Texten — genau wie in der Prüfung.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Dazu kommt ein <a href="/level-test/">kostenloser Einstufungstest</a>, der dir zeigt, wo du stehst, sowie <a href="/grammar/b1.2/">Grammatik-Lektionen bis B2</a> mit Erklärungen auf Englisch. Neugierig, wie DeutschMeister im Vergleich zu anderen Plattformen abschneidet? Schau dir den <a href="/vergleich/">ehrlichen Vergleich</a> an.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Wie lange sollte ich mich auf telc B1 vorbereiten?',
      a: 'Mindestens 8 Wochen bei täglichem Lernen von 30–60 Minuten. Wenn du schon auf A2-Niveau bist und regelmäßig Deutsch sprichst, kann es schneller gehen. Wenn du von A1 startest, plane eher 4–6 Monate ein.',
    },
    {
      q: 'Was ist der Unterschied zwischen telc B1 und Goethe B1?',
      a: 'Beide Prüfungen testen dasselbe CEFR-Niveau (B1). Der Aufbau unterscheidet sich: telc hat Sprachbausteine als eigenen Teil, das Goethe-Zertifikat besteht aus vier einzeln ablegbaren Modulen. Beide werden für Aufenthalt und Einbürgerung anerkannt.',
    },
    {
      q: 'Kann man telc B1 ohne Sprachkurs bestehen?',
      a: 'Viele bereiten sich im Selbststudium vor. Entscheidend ist, dass du regelmäßig übst und besonders das Sprechen nicht vernachlässigst. KI-Sprechtraining hilft dir, die mündliche Prüfung vorzubereiten, auch ohne Lehrer.',
    },
    {
      q: 'Was passiert, wenn ich einen Teil der Prüfung nicht bestehe?',
      a: 'Bei telc kannst du den nicht bestandenen Teil, schriftlich oder mündlich, nach den telc Prüfungsregularien innerhalb von zwölf Monaten nach dem Datum deines Ergebnisbogens allein wiederholen. Du musst nicht die gesamte Prüfung noch einmal machen. Es zählt nur das Ergebnis der Wiederholung.',
    },
    {
      q: 'Was kostet die telc B1 Prüfung?',
      a: 'Die Gebühren setzt jedes Prüfungszentrum selbst fest und sie ändern sich regelmäßig. Frag direkt bei deiner Volkshochschule oder einem telc-Prüfungszentrum in deiner Nähe nach dem aktuellen Preis.',
    },
    {
      q: 'Brauche ich telc B1 für die Einbürgerung?',
      a: 'Für die Einbürgerung in Deutschland sind Deutschkenntnisse auf B1-Niveau nachzuweisen. Sowohl telc Deutsch B1 als auch das Goethe-Zertifikat B1 und der DTZ kommen dafür in Frage. Welcher Nachweis in deinem Fall verlangt wird, sagt dir die zuständige Behörde.',
    },
    {
      q: 'Ist telc B1 schwer?',
      a: 'Mit guter Vorbereitung ist telc B1 machbar. Die größte Hürde für die meisten Kandidaten ist die mündliche Prüfung — weil sie im Alltag zu wenig sprechen üben. Regelmäßiges Sprechtraining ist der Schlüssel.',
    },
    {
      q: 'Wo kann ich telc B1 ablegen?',
      a: 'telc-Prüfungen werden an Prüfungszentren weltweit angeboten. In Deutschland findest du sie über die telc-Website oder bei deiner lokalen Volkshochschule (VHS).',
    },
  ],

  cta: {
    heading: 'Ihre nächste telc-B1-Übung steht',
    body: 'Sehen Sie sich den Übungsplan mit Briefen, Überarbeitungen und Sprechproben an. Der Kurs ist derzeit nicht buchbar; auf der Kursseite finden Sie auch den kostenlosen AI Practice-Test.',
  },
};
