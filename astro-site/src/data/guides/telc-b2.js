// telc Deutsch B2 — written 2026-08-22. Companion to the B1 guide.
//
// FACT SOURCING (re-checked 2026-12-23). Every exam fact below was read in
// telc's own documents, all listed in `sources`: the exam page, Übungstest 1
// (points, pass rule, timings, task types), the Handbuch (test specification)
// and the Prüfungsregularien valid from 15.04.2025 (repeating one part,
// validity). The first version of this guide was written without access to
// telc.net and got two things wrong: the writing task (it is a semi-formal
// e-mail, not an argued essay) and who sets the deadline for repeating one
// part (telc does, twelve months; not the exam centre). Where the 2021
// Übungstest and the 2025 Prüfungsregularien disagree on that deadline, the
// Prüfungsregularien win: they are newer and they are the regulation.
// Fees are not stated — each centre sets its own.

export const telcB2 = {
  slug: 'telc-b2',
  title: 'telc B2 Vorbereitung: Leitfaden 2027 | DeutschMeister',
  h1: 'telc Deutsch B2: Aufbau, Punkte und Vorbereitung',
  description:
    'telc Deutsch B2: Prüfungsaufbau, Punkteverteilung, 10-Wochen-Lernplan und was den Sprung von B1 auf B2 wirklich ausmacht.',
  keywords:
    'telc B2 Prüfung, telc Deutsch B2, telc B2 Vorbereitung, telc B2 bestehen, telc B2 Sprachbausteine, Deutsch B2 Prüfung',
  badge: 'Leitfaden',
  lead:
    'B2 ist kein größeres B1. Auf B1 zeigen Sie, dass Sie sich verständigen können; auf B2 sollen Sie <strong>argumentieren, abwägen und zusammenhängend darstellen</strong> — und das unter deutlich mehr Zeitdruck. Dieser Leitfaden zeigt den Aufbau der telc Deutsch B2 Prüfung, wo die Punkte liegen und wie sich der Sprung von B1 planen lässt.',
  datePublished: '2026-08-22',
  answer:
    'Die telc Deutsch B2 Prüfung besteht aus einem schriftlichen Teil (maximal 225 Punkte) und einer mündlichen Paarprüfung (maximal 75 Punkte). Zum Bestehen brauchen Sie mindestens 60 % in beiden Teilen getrennt: 135 der 225 Punkte schriftlich und 45 der 75 mündlich. Lesen und Hören bringen zusammen 150 der 225 schriftlichen Punkte, die Sprachbausteine nur 30 — der kleinste Posten der Prüfung.',
  factsCheckedOn: '2026-12-23',
  sources: [
    { label: 'telc — telc Deutsch B2', url: 'https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/telc-deutsch-b2/' },
    { label: 'telc — Übungstest 1 telc Deutsch B2 (PDF)', url: 'https://shop.telc.net/media/catalog/product/file/2/0/20201223_5023-b00-010201_web.pdf' },
    { label: 'telc — Handbuch telc Deutsch B2 (PDF)', url: 'https://www.telc.net/fileadmin/user_upload/pdfs/Handbuch_und_Tipps_fuer_Pruefungsvorbereitung/Deutsch_B2_Handbuch.pdf' },
    { label: 'telc — Prüfungsregularien, gültig ab 15.04.2025 (PDF)', url: 'https://www.telc.net/fileadmin/user_upload/pdfs/AGB_Pruefungsordnung/9994-P00-150010.pdf' },
    { label: 'Anerkennung in Deutschland — Deutschkenntnisse für die Anerkennung', url: 'https://www.anerkennung-in-deutschland.de/html/de/pro/deutschkenntnisse.php' },
  ],

  sections: [
    {
      id: 'was-ist-b2',
      heading: 'Was bedeutet B2 — und was ändert sich gegenüber B1?',
      blocks: [
        {
          type: 'p',
          text: 'B2 ist die vierte Stufe des Gemeinsamen Europäischen Referenzrahmens. Sie verstehen die Hauptinhalte komplexer Texte, können sich spontan und fließend verständigen und einen Standpunkt zu einer aktuellen Frage erklären — mit Vor- und Nachteilen.',
        },
        {
          type: 'p',
          text: 'Der praktische Unterschied zu <a href="/leitfaden/telc-b1/">B1</a> ist weniger der Wortschatz als die <strong>Textsorte im Kopf</strong>. Auf B1 reicht es, zu berichten: was passiert ist, was Sie wollen. Auf B2 müssen Sie eine Position aufbauen, sie begründen, Gegenargumente einräumen und zu einem Schluss kommen. Genau daran scheitern Kandidaten, deren Grammatik längst gut genug ist.',
        },
        {
          type: 'p',
          text: 'telc Deutsch B2 wird von Arbeitgebern und Hochschulen häufig verlangt. Für viele reglementierte Berufe — zum Beispiel Ärztin oder Pflegefachmann — sind bestimmte Deutschkenntnisse Voraussetzung für die Berufszulassung und damit für die Anerkennung. Welches Niveau für Ihren Beruf gilt, zeigt der Anerkennungs-Finder des Portals „Anerkennung in Deutschland"; verbindlich entscheidet die zuständige Stelle.',
        },
      ],
    },
    {
      id: 'aufbau',
      heading: 'Der Aufbau der telc B2 Prüfung',
      blocks: [
        {
          type: 'p',
          text: 'Wie auf B1 besteht die Prüfung aus einem schriftlichen und einem mündlichen Teil. Der schriftliche Teil läuft am Stück und dauert 140 Minuten: 90 Minuten für Leseverstehen und Sprachbausteine, etwa 20 Minuten Hörverstehen und 30 Minuten Schriftlicher Ausdruck.',
        },
        {
          type: 'table',
          head: ['Prüfungsteil', 'Was wird geprüft?', 'Punkte'],
          rows: [
            ['Leseverstehen', 'Überschriften zuordnen, einen längeren Artikel im Detail verstehen, passende Anzeigen finden', 'max. 75'],
            ['Sprachbausteine', 'Zwei Lückentexte: Grammatik mit Auswahlantworten, Wortschatz aus einer Wortliste', 'max. 30'],
            ['Hörverstehen', 'Radionachrichten, ein Interview und kurze Durchsagen — jeweils richtig oder falsch', 'max. 75'],
            ['Schriftlicher Ausdruck', 'Eine halbformelle E-Mail: Bitte um Informationen oder Beschwerde, mindestens 150 Wörter', 'max. 45'],
            ['Mündliche Prüfung', 'Paarprüfung: über Erfahrungen sprechen, diskutieren, gemeinsam etwas planen', 'max. 75'],
          ],
        },
        {
          type: 'p',
          text: 'Die mündliche Prüfung findet in der Regel als Paarprüfung statt und dauert etwa 15 Minuten pro Paar; davor haben Sie 20 Minuten Vorbereitungszeit für die Diskussion und die gemeinsame Planung. Den ersten Teil, „Über Erfahrungen sprechen“, bereiten Sie in der Regel schon zu Hause vor. Meldet sich nur eine Person an, ist eine Einzelprüfung möglich.',
        },
        { type: 'h3', text: 'Wo die Punkte wirklich liegen' },
        {
          type: 'p',
          text: 'Lesen und Hören bringen zusammen 150 der 225 schriftlichen Punkte — zwei Drittel. Die Sprachbausteine bringen 30. Wer seine Lernzeit überwiegend in Grammatikdrills steckt, optimiert damit den kleinsten Posten der schriftlichen Prüfung.',
        },
        {
          type: 'callout',
          text: 'Das heißt nicht, Grammatik zu vernachlässigen: Sie trägt indirekt Schreiben und Sprechen. Es heißt, dass Lese- und Hörtraining unter Zeitdruck der Hebel mit dem besten Verhältnis von Aufwand zu Punkten ist.',
        },
      ],
    },
    {
      id: 'bestehen',
      heading: 'Wie viele Punkte braucht man zum Bestehen?',
      blocks: [
        {
          type: 'p',
          text: 'Sie brauchen mindestens <strong>60 % in beiden Teilen getrennt</strong>: 135 der 225 Punkte im schriftlichen Teil und 45 der 75 Punkte im mündlichen. Ein sehr gutes Ergebnis in einem Teil gleicht ein schwaches im anderen nicht aus.',
        },
        {
          type: 'p',
          text: 'Wie auf B1 müssen Sie nach einem nicht bestandenen Versuch nicht alles wiederholen: Den schriftlichen oder den mündlichen Teil können Sie einzeln nachholen. Die Frist setzt telc selbst — innerhalb von zwölf Monaten nach der ersten Prüfung. Dass der bestandene Teil angerechnet werden soll, teilen Sie dem Prüfungszentrum bei der Anmeldung mit; einzelne Aufgaben lassen sich nicht wiederholen.',
        },
        {
          type: 'callout',
          text: 'Die 45 Punkte im Mündlichen sind die Hürde, die am häufigsten unterschätzt wird — weil sie sich nicht durch Ankreuzen erreichen lässt. Wer erst in der letzten Woche zu sprechen anfängt, merkt zu spät, dass Flüssigkeit Übung braucht, nicht Wissen.',
        },
      ],
    },
    {
      id: 'lernplan',
      heading: 'Ein 10-Wochen-Lernplan von B1 auf B2',
      blocks: [
        {
          type: 'p',
          text: 'Der Sprung von B1 auf B2 dauert erfahrungsgemäß länger als der von A2 auf B1 — der Wortschatz wächst, und die verlangte Textsorte ist neu. Dieser Plan setzt ein bestandenes oder sicheres B1 voraus und rechnet mit 45–60 Minuten täglich.',
        },
        {
          type: 'p',
          text: 'Wenn Sie nicht sicher sind, ob Ihr B1 wirklich sitzt: <a href="/level-test/">Einstufungstest</a> zuerst.',
        },
        {
          type: 'steps',
          items: [
            {
              label: 'Woche 1–2',
              title: 'B1 absichern, Lücken schließen',
              tasks: [
                'Konjunktiv II, Passiv und Relativsätze aktiv wiederholen, nicht nur erkennen',
                'Nebensatzstrukturen sicher machen — sie tragen den ganzen B2-Ausdruck',
                'Täglich ein längerer Hörtext, auch wenn nicht alles verstanden wird',
                'Wortschatz nach Themenfeldern statt alphabetisch aufbauen',
              ],
              tip: 'B2-Übungen mit wackeligem B1 zu machen ist der häufigste Zeitverlust. Zwei Wochen Absicherung sparen später vier.',
            },
            {
              label: 'Woche 3–4',
              title: 'Argumentieren lernen',
              tasks: [
                'Pro-und-Contra-Struktur üben: These, Begründung, Gegenargument, Fazit',
                'Redemittel sammeln: einerseits/andererseits, dagegen spricht, letztlich halte ich',
                'Zu einer Frage täglich fünf Minuten frei sprechen — mit Position, nicht nur Beschreibung',
                'Zwei halbformelle E-Mails pro Woche schreiben: eine Anfrage, eine Beschwerde',
              ],
              tip: 'Das ist der eigentliche B2-Inhalt. Wer nur Vokabeln erweitert, bleibt sprachlich auf B1 und klingt nur belesener.',
            },
            {
              label: 'Woche 5–6',
              title: 'Lesen und Hören unter Zeitdruck',
              tasks: [
                'Leseaufgaben immer mit Stoppuhr — Tempo ist auf B2 Teil der Aufgabe',
                'Hörtexte mit mehreren Sprechern, Interviews, Diskussionen',
                'Üben, an unbekannten Wörtern vorbeizuhören statt hängen zu bleiben',
                'Unbekannte Wörter aus dem Kontext erschließen statt nachzuschlagen',
              ],
              tip: 'Hier liegen zwei Drittel der schriftlichen Punkte. Diese zwei Wochen sind die produktivsten des Plans.',
            },
            {
              label: 'Woche 7–8',
              title: 'Prüfungsformat und Sprachbausteine',
              tasks: [
                'Sprachbausteine gezielt üben: Konnektoren, Präpositionen, feste Wendungen',
                'Vollständige schriftliche Übungssätze in einem Durchgang',
                'Schreiben mit Zeitlimit und fester Struktur',
                'Mündliche Prüfung simulieren: darstellen, diskutieren, planen',
              ],
              tip: 'Das Sentence X-Ray hilft bei den Sprachbausteinen: Es zeigt an Ihren eigenen Sätzen, welcher Fall und welche Struktur verlangt ist.',
            },
            {
              label: 'Woche 9',
              title: 'Eigene Fehler abarbeiten',
              tasks: [
                'Alle korrigierten Texte durchgehen und Fehler nach Typ sortieren',
                'Die drei häufigsten Fehlertypen gezielt üben',
                'Sprechen täglich, jetzt mit Fokus auf Flüssigkeit statt Korrektheit',
                'Keine neuen Themen mehr anfangen',
              ],
              tip: 'Fehler nach Typ zu sortieren zeigt fast immer, dass drei Muster den Großteil ausmachen. Die lassen sich in einer Woche angehen.',
            },
            {
              label: 'Woche 10',
              title: 'Generalprobe',
              tasks: [
                'Kompletter schriftlicher Teil unter echten Prüfungsbedingungen',
                'Mündliche Prüfung mit Partner oder KI durchspielen',
                'Nur noch wiederholen und festigen',
                'Am Vortag früh aufhören',
              ],
              tip: 'Am Prüfungstag entscheidet Konzentration mehr als das letzte Grammatikkapitel.',
            },
          ],
        },
      ],
    },
    {
      id: 'fehler',
      heading: 'Die häufigsten Fehler bei telc B2',
      blocks: [
        {
          type: 'warnings',
          items: [
            {
              title: 'B2 als „mehr Vokabeln" verstehen',
              body: 'Der Sprung von B1 auf B2 ist ein Sprung in der Textsorte, nicht im Wortschatzumfang. Wer nur Vokabeln nachlädt, aber weiter beschreibt statt zu argumentieren, bleibt in der Bewertung auf B1 — mit anspruchsvolleren Wörtern.',
            },
            {
              title: 'Die Sprachbausteine überbewerten',
              body: 'Sie sind der sichtbarste Grammatikteil und bringen 30 von 225 schriftlichen Punkten. Lesen und Hören bringen zusammen 150. Die Lernzeit sollte diesem Verhältnis ungefähr folgen.',
            },
            {
              title: 'Lesen ohne Zeitlimit üben',
              body: 'Die B2-Texte sind länger und dichter als auf B1. Wer sie in Ruhe liest, versteht sie — und scheitert in der Prüfung an der Uhr. Tempo ist Teil der Aufgabe und muss unter Druck geübt werden.',
            },
            {
              title: 'Im Mündlichen nur den eigenen Beitrag vorbereiten',
              body: 'Im Diskussionsteil wird bewertet, ob Sie auf Argumente eingehen — zustimmen, einschränken, widersprechen. Ein auswendig gelernter Vortrag neben einem zweiten Vortrag erfüllt die Aufgabe nicht.',
            },
            {
              title: 'Beim Schreiben keine Struktur setzen',
              body: 'Die Schreibaufgabe ist eine halbformelle E-Mail mit vier Leitpunkten. Sie braucht einen erkennbaren Aufbau: Anrede, Anlass, alle vier Punkte in sinnvoller Reihenfolge, Schluss mit Gruß. Fehlt ein Leitpunkt oder passt der Ton nicht zum Empfänger, kostet das Punkte — auch wenn die Sprache stimmt.',
            },
          ],
        },
      ],
    },
    {
      id: 'deutschmeister',
      heading: 'Wie DeutschMeister auf B2 vorbereitet',
      blocks: [
        {
          type: 'p',
          text: 'B2 verlangt Menge und Regelmäßigkeit — vor allem beim Hören und Sprechen. DeutschMeister wurde von einem Team von Ärzten in Deutschland gebaut, die den Weg durch die deutschen Sprachprüfungen selbst gegangen sind — und dafür ist die Plattform gebaut:',
        },
        {
          type: 'cards',
          items: [
            {
              eyebrow: 'Mündliche Prüfung',
              title: 'KI-Sprechtraining',
              body: 'Üben Sie Position beziehen und begründen im freien Gespräch, danach mit einer Auswertung zu Grammatik und Ausdruck — täglich, ohne Termin.',
            },
            {
              eyebrow: 'Hörverstehen',
              title: 'Hörübungen bis B2',
              body: 'Dialoge und Monologe, nach Niveau sortiert, für das tägliche Training, das dieser Prüfungsteil verlangt.',
            },
            {
              eyebrow: 'Sprachbausteine',
              title: 'Grammatik + Sentence X-Ray',
              body: 'Jeder Satz wird in Fälle, Wortarten und Satzglieder zerlegt — genau die Strukturen, die in den Sprachbausteinen abgefragt werden.',
            },
            {
              eyebrow: 'Leseverstehen',
              title: 'Lesetexte bis B2',
              body: 'Texte mit steigender Länge und Dichte, damit Lesen unter Zeitdruck geübt ist, bevor es zählt.',
            },
          ],
        },
        {
          type: 'p',
          text: 'Die <a href="/grammar/b2.1/">B2-Grammatik</a> deckt die Strukturen ab, die den Unterschied zwischen B1- und B2-Ausdruck ausmachen. Wenn Sie noch nicht sicher auf B1 sind, fangen Sie beim <a href="/leitfaden/telc-b1/">telc-B1-Leitfaden</a> an.',
        },
      ],
    },
  ],

  faq: [
    {
      q: 'Wie unterscheidet sich telc B2 von telc B1?',
      a: 'Der Aufbau ist ähnlich — schriftlicher und mündlicher Teil, Sprachbausteine als eigener Bereich — aber die Anforderung ist eine andere. Auf B1 berichten Sie, auf B2 argumentieren Sie: Position beziehen, begründen, Gegenargumente einräumen. Texte und Hörbeiträge sind außerdem länger und dichter.',
    },
    {
      q: 'Wie viele Punkte braucht man für telc B2?',
      a: 'Mindestens 60 % in beiden Teilen getrennt: 135 der 225 Punkte im schriftlichen Teil und 45 der 75 Punkte im mündlichen. Zwischen den Teilen wird nicht verrechnet.',
    },
    {
      q: 'Wie lange dauert der Weg von B1 auf B2?',
      a: 'Von sicherem B1 aus rechnen viele mit etwa zehn Wochen bei täglich 45–60 Minuten. Der Sprung dauert meist länger als der von A2 auf B1, weil neben dem Wortschatz eine neue Art zu formulieren dazukommt.',
    },
    {
      q: 'Was sind Sprachbausteine bei telc B2?',
      a: 'Zwei Lückentexte, in denen Grammatik und Wortschatz im Kontext geprüft werden — Konnektoren, Präpositionen, feste Wendungen. Im ersten wählen Sie aus vorgegebenen Antworten, im zweiten aus einer Wortliste. Zusammen bringen sie maximal 30 Punkte von 225 im schriftlichen Teil.',
    },
    {
      q: 'Kann ich einen Teil der telc B2 Prüfung wiederholen?',
      a: 'Ja. Wer nur den schriftlichen oder nur den mündlichen Teil nicht besteht, kann diesen Teil innerhalb von zwölf Monaten nach der ersten Prüfung einzeln wiederholen. Das bestandene Teilergebnis wird angerechnet, wenn Sie das bei der Anmeldung angeben. Die ganze Prüfung können Sie beliebig oft wiederholen.',
    },
    {
      q: 'Brauche ich B2 für die Arbeit in Deutschland?',
      a: 'Das hängt vom Beruf ab. Für viele reglementierte Berufe wie Ärztin oder Pflegefachmann sind bestimmte Deutschkenntnisse für die Berufszulassung nötig; das verlangte Niveau richtet sich in der Regel nach dem Gemeinsamen Europäischen Referenzrahmen und steht für jeden Beruf im Anerkennungs-Finder. Welcher Nachweis in Ihrem Fall verlangt wird, entscheidet die zuständige Anerkennungsstelle.',
    },
    {
      q: 'Was kostet die telc B2 Prüfung?',
      a: 'Die Gebühren setzt jedes Prüfungszentrum selbst fest und sie ändern sich regelmäßig. Fragen Sie bei einer Volkshochschule oder einem telc-Prüfungszentrum in Ihrer Nähe nach dem aktuellen Preis.',
    },
    {
      q: 'Ist telc B2 oder Goethe B2 leichter?',
      a: 'Beide prüfen dasselbe GER-Niveau. telc hat Sprachbausteine als eigenen Teil und bewertet schriftlich und mündlich als Blöcke; das Goethe-Zertifikat ist modular aufgebaut. Welche Prüfung besser passt, hängt davon ab, ob Sie gleichmäßig stark sind oder einen Bereich einzeln angehen wollen.',
    },
  ],

  cta: {
    heading: 'Bereit für den Sprung auf B2?',
    body: 'Prüfen Sie zuerst, ob Ihr B1 wirklich sitzt — danach wissen Sie, ob Sie absichern oder schon argumentieren üben sollten.',
  },
};
