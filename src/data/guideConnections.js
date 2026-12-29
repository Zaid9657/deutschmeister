import { byGuide } from './guideDialogues.js';

// One public guide can exercise several skills. Each edge below describes a
// language task, never advice, an entitlement, or a claim about the guide.
// Keep the original dialogue's main chapter, then add guide-specific matches.
// The same records drive the practice, lesson finish and dashboard.
const specific = `
a2.2/7 abmeldung Fragen Sie beim Amt, welche Unterlagen Sie zur Abmeldung mitbringen sollen.
a2.2/5 mail-forwarding Fragen Sie nach einem Brief, der noch an die alte Adresse gegangen ist.
a2.2/7 skilled-worker-visa Lesen Sie die Einladung zum Visumtermin und notieren Sie die fehlenden Unterlagen.
b1.2/8 eu-blue-card Fassen Sie die Nachforderung der Behörde zur Gehaltsangabe in eigenen Worten zusammen.
b2.2/9 chancenkarte Antworten Sie der Behörde auf die Bitte um einen Nachweis zum Lebensunterhalt.
b2.2/9 freelance-visa Beschreiben Sie der Ausländerbehörde schriftlich Ihre geplante Tätigkeit.
b1.2/8 doctor-visa-germany Klären Sie anhand eines Schreibens, welchen Nachweis über die Berufszulassung die Behörde verlangt.
a2.2/7 student-visa Markieren Sie im Brief der Botschaft den Termin und die verlangten Belege.
a2.1/11 language-course-visa Fragen Sie die Sprachschule nach Kursdauer, Wochenstunden und einer Kursbestätigung.
b2.1/4 fast-track-81a Formulieren Sie dieselbe Rückfrage zum Verfahrensstand an den Arbeitgeber und an die Behörde.
b1.2/8 doctor-approbation-roadmap Lesen Sie den Bescheid und erklären Sie einer Kollegin den nächsten Schritt.
b2.2/9 approbation-choose-state Begründen Sie im Anschreiben an die Behörde, warum Sie in diesem Bundesland arbeiten möchten.
b1.2/8 approbation-dentists-pharmacists Erklären Sie, welche Nachweise die zuständige Stelle für Ihren Beruf noch anfordert.
b2.2/9 berufserlaubnis Fragen Sie schriftlich nach Zeitraum und Geltungsbereich der Erlaubnis.
b2.2/9 facharzt-recognition Schreiben Sie der Kammer, welche Weiterbildungsnachweise Sie nachreichen.
a2.2/7 biometric-photos Fragen Sie am Schalter, in welcher Form das Passfoto benötigt wird.
a2.2/11 kita-schools Hinterlassen Sie der Kita eine Nachricht mit dem gewünschten Starttermin und Ihrer Telefonnummer.
a1.1/5 school-system Fragen Sie am ersten Schultag, wo die Hefte und Stifte liegen.
a2.2/7 bank-account-newcomers Fragen Sie am Bankschalter nach den Unterlagen für ein neues Konto.
b2.2/11 bank-account-types Erklären Sie die Gebühren und Bedingungen zweier Kontomodelle in einfachen Worten.
b2.2/11 sperrkonto Erklären Sie, was im Angebot zu Gebühren und monatlicher Auszahlung steht.
b1.2/8 tax-return Ermitteln Sie im Schreiben des Finanzamts die Frist und die angeforderten Belege.
b1.1/8 tax-classes Zeigen Sie auf der Abrechnung, welche Angabe zur Steuerklasse Sie prüfen lassen möchten.
a2.2/11 tax-advisor-lohnsteuerhilfe Bitten Sie die Beratungsstelle um Rückruf wegen eines Termins und der nötigen Unterlagen.
b1.1/8 church-tax Benennen Sie auf einer Abrechnung den Abzug, den Sie nicht verstehen.
b1.2/6 side-income-tax Stellen Sie Ihre zusätzlichen Einnahmen nach Monaten geordnet vor.
b1.1/8 kleinunternehmer Fragen Sie sachlich nach einem unklaren Umsatzsteuerhinweis auf einer Rechnung.
b1.2/8 pension-system Fassen Sie die Angaben in Ihrer jährlichen Renteninformation zusammen.
a2.2/11 pension-refund-leaving Bitten Sie die Rentenversicherung aus dem Ausland um Rückruf zur Beitragserstattung.
b2.2/11 health-insurance-public-vs-private Vergleichen Sie zwei Tarifbeschreibungen und erklären Sie den Unterschied bei einer Leistung.
a1.2/6 health-insurance-card Sagen Sie an der Anmeldung, dass Sie Ihre Karte vergessen haben.
a2.2/6 switch-health-insurance Fragen Sie die Kasse nach dem Wechseltermin und der Frist.
a1.1/3 family-health-insurance Nennen Sie die Familienmitglieder, die Sie mitversichern möchten.
a2.2/7 student-health-insurance Fragen Sie nach dem Versicherungsnachweis für die Einschreibung.
b1.1/1 dtz-leben-in-deutschland Stellen Sie sich wie im mündlichen Prüfungsteil vor und fragen Sie Ihr Gegenüber nach seinem Beruf.
b1.1/6 german-language-exams Vergleichen Sie zwei Vorbereitungskurse nach Prüfungsziel, Dauer und Kosten.
a2.2/1 fachsprachpruefung-vs-feststellungspruefung Klären Sie ein Missverständnis über die Abkürzung FSP und erklären Sie Ihr Lernziel.
b1.1/5 fsp-vs-kp Üben Sie für den sprachlichen Teil, einen Patienten nach Beginn und Verlauf seiner Beschwerden zu fragen.
b2.2/10 kp-topics Stellen Sie ein Prüfungsthema gegliedert vor und beantworten Sie eine Rückfrage.
b1.2/8 uni-assist-aps Lesen Sie die Rückmeldung zur Bewerbung und notieren Sie, welche Dokumente bis wann fehlen.
b2.1/2 start-business Wägen Sie zwei Gründungsformen ab und begründen Sie Ihre Entscheidung.
a2.2/7 gewerbeanmeldung Erkundigen Sie sich beim Gewerbeamt nach Formular, Termin und Gebühr.
b2.2/5 freelancing-germany Verhandeln Sie als Selbstständige oder Selbstständiger über Honorar und Liefertermin.
a2.2/7 car-registration-zulassung Fragen Sie die Zulassungsstelle, welche Papiere Sie zum Termin mitbringen sollen.
b1.2/8 kfz-steuer Suchen Sie im Steuerbescheid den Betrag und das Datum der nächsten Zahlung.
a1.1/8 tuev-hauptuntersuchung Vereinbaren Sie einen Termin für die Hauptuntersuchung.
a2.2/7 driving-licence-conversion Fragen Sie bei der Führerscheinstelle nach den Unterlagen für die Umschreibung.
a1.2/9 international-driving-permit Fragen Sie, wo Sie mit Ihrem Führerschein fahren dürfen.
a2.1/11 driving-licence-from-scratch Erkundigen Sie sich bei der Fahrschule nach Kursbeginn, freien Plätzen und Kosten.
a1.2/9 driving-theory-test Erklären Sie zu einem Verkehrszeichen, was Sie tun müssen oder nicht dürfen.
`;

const additional = `
a1.2/1 buergeramt-appointment Fragen Sie nach dem Weg zum Bürgeramt und wiederholen Sie die Wegbeschreibung.
a1.2/1 anmeldung Sie haben einen Termin zur Anmeldung. Fragen Sie, wo das Rathaus ist.
a1.2/5 deutschlandticket-transport Verabreden Sie für Samstag eine Fahrt mit dem Regionalzug.
a1.2/5 long-distance-bus Fragen Sie, wann der Bus für Ihren Wochenendausflug abfährt.
a1.2/7 family-reunification-workers Stellen Sie die Personen auf Ihrem Familienfoto vor.
a1.2/8 housing-types-wg-flat Bitten Sie Ihre Mitbewohnerin, Ihnen beim Putzen der Küche zu helfen.
a1.2/8 trash-pfand-quiet-hours Sprechen Sie ab, wer den Müll hinunterbringt.
a1.2/10 weather-seasons Fragen Sie im Geschäft nach einer warmen Jacke in Ihrer Größe.
a1.2/10 consumer-rights-withdrawal Erklären Sie dem Händler, dass die bestellte Hose zu klein ist und Sie sie zurückgeben möchten.
a1.2/12 ramadan-in-germany Erzählen Sie, mit wem Sie das Zuckerfest gefeiert haben.
a1.2/12 sunday-public-holidays Erzählen Sie, was Sie am letzten Feiertag gemacht haben.
a2.1/5 tipping Fragen Sie beim Bezahlen im Restaurant nach getrennten Rechnungen und runden Sie Ihren Betrag auf.
a2.1/5 halal-food-mosques Fragen Sie beim Bestellen, welche Gerichte für Sie infrage kommen.
a2.1/6 making-friends-vereine Nehmen Sie die Einladung zum Vereinsfest an und fragen Sie, was Sie mitbringen können.
a2.1/8 german-for-work-phrases Stellen Sie sich im neuen Team vor und fragen Sie nach Ihrem ersten Dienst.
a2.1/8 sick-leave-krankmeldung Melden Sie sich im Betrieb krank und klären Sie die Vertretung.
a2.1/9 train-travel-db Erklären Sie nach der Durchsage, welchen Anschluss Sie verpassen und wann Sie ankommen.
a2.2/1 making-friends-vereine Beginnen Sie im Sprachcafé ein Gespräch und stellen Sie eine Rückfrage.
a2.2/1 german-levels-a1-c1 Erklären Sie im Sprachcafé, wofür Sie Deutsch lernen.
a2.2/2 temporary-housing-arrival Vergleichen Sie zwei Unterkünfte und prüfen Sie die Buchungsbestätigung.
a2.2/2 train-travel-db Vergleichen Sie zwei Zugverbindungen für eine Wochenendreise.
a2.2/3 german-apps-resources Empfehlen Sie ein Lernvideo oder einen Podcast und erklären Sie, was Ihnen daran gefällt.
a2.2/10 haftpflicht-insurance Melden Sie am Telefon, wie Sie versehentlich den Laptop einer Freundin beschädigt haben.
a2.2/12 culture-shock Erzählen Sie, was am Anfang in Deutschland schwierig war und was Ihnen heute leichter fällt.
a2.2/12 plan-b1-b2 Beschreiben Sie Ihre Fortschritte im letzten Jahr und nennen Sie Ihr nächstes Sprachziel.
b1.1/1 german-for-work-phrases Reagieren Sie auf das Angebot, sich im Team zu duzen, und fragen Sie nach einer Aufgabe.
b1.1/2 lost-documents Rekonstruieren Sie den Weg bis zum Verlust Ihrer Tasche und melden Sie, was fehlt.
b1.1/3 rent-reduction-defects Beschreiben Sie den Defekt, vereinbaren Sie einen Reparaturtermin und bestätigen Sie ihn schriftlich.
b1.1/6 integrationskurs Vergleichen Sie zwei Kursangebote nach Unterrichtszeit, Kosten und Beginn.
b1.1/7 train-travel-db Klären Sie nach einem Zugausfall die Ersatzverbindung und informieren Sie die wartende Person.
b1.1/10 german-apps-resources Hören Sie eine kurze Nachricht auf Deutsch und erklären Sie, was sich dadurch im Alltag ändert.
b1.1/11 noise-neighbours Planen Sie ein Hoffest und einigen Sie sich mit den Nachbarn auf eine Endzeit.
b1.1/11 making-friends-vereine Verteilen Sie die Aufgaben für ein Vereinsfest und fassen Sie die Zusagen zusammen.
b1.1/12 first-30-days-germany Berichten Sie rückblickend, welche Begegnung Ihnen den Start in Deutschland erleichtert hat.
b1.2/1 overtime Reagieren Sie auf eine neue Regel zur Wochenendarbeit und begründen Sie Ihren Einwand.
b1.2/2 invoices-vat Vergleichen Sie einen Kostenvoranschlag mit der Rechnung und beanstanden Sie die Abweichung.
b1.2/3 moving-within-germany Verhandeln Sie mit der Umzugsfirma über den geänderten Termin und bestätigen Sie die neue Absprache.
b1.2/4 learn-german-while-working Bitten Sie Ihren Arbeitgeber um einen Zuschuss für den berufsbegleitenden Sprachkurs.
b1.2/7 hausrat-insurance Schildern Sie der Versicherung schriftlich, wann der Wasserschaden entstanden ist und was beschädigt wurde.
b1.2/7 haftpflicht-insurance Schildern Sie den Ablauf des Wasserschadens in der Nachbarwohnung und beantworten Sie Rückfragen.
b1.2/8 official-letters Ermitteln Sie die Frist, erklären Sie die Aufforderung und schreiben Sie eine Rückfrage.
b1.2/9 housing-types-wg-flat Klären Sie im WG-Chat ein Missverständnis über den Zugang für eine Reparatur.
b1.2/10 buy-used-car-checklist Vergleichen Sie die Kosten einer Reparatur mit denen eines Gebrauchtwagens und begründen Sie Ihre Wahl.
b2.1/1 works-council-unions Fassen Sie für den Betriebsrat zwei Positionen zu einer Homeoffice-Regelung fair zusammen.
b2.1/2 choosing-a-city Wägen Sie bei einem Stellenangebot Miete, Pendelzeit und berufliche Chancen gegeneinander ab.
b2.1/3 noise-neighbours Reagieren Sie in der Mieterversammlung auf Einwände gegen die gemeinsame Nutzung des Hofs.
b2.1/4 german-for-work-phrases Melden Sie dieselbe Verzögerung einem Kollegen, der Leitung und einem Kunden in passendem Ton.
b2.1/5 german-for-university Stellen Sie im Seminar die Ergebnisse einer kleinen Umfrage vor und reagieren Sie auf Nachfragen.
b2.1/7 fsp-common-mistakes Besprechen Sie nach einer Probeprüfung, was schiefging und was Sie hätten anders machen können.
b2.1/8 learn-german-while-working Handeln Sie für die Kurstage einen Kompromiss zu Freistellung, Kosten und Vertretung aus.
b2.1/11 cost-of-living-budget Prüfen Sie, was ein Durchschnittswert über die Ausgaben einer einzelnen Familie aussagen kann.
b2.1/12 making-friends-vereine Vergleichen Sie zwei Projekte im Verein und begründen Sie, welches mit dem verfügbaren Geld umsetzbar ist.
b2.2/2 part-time-work Schränken Sie die Aussage ein, dass Teilzeit für alle Beschäftigten die beste Lösung sei.
b2.2/3 sunday-public-holidays Begründen Sie anhand mehrerer Quellen, ob eine Bibliothek auch sonntags öffnen sollte.
b2.2/4 works-council-unions Leiten Sie eine Sitzung zur Dienstplanung und fassen Sie die gemeinsamen Positionen zusammen.
b2.2/5 salary-negotiation Machen Sie bei der Gehaltsverhandlung klar, was feststeht und wo Sie Spielraum haben.
b2.2/6 german-apps-resources Vergleichen Sie zwei Meinungen zu einem deutschsprachigen Lernfilm und formulieren Sie eine differenzierte Empfehlung.
b2.2/7 overtime Berichten Sie anhand der erfassten Überstunden, wie sich ein neues Arbeitszeitmodell ausgewirkt hat.
b2.2/8 anschreiben Überarbeiten Sie Ihr Anschreiben in drei Schritten für die Zielgruppe, den Zusammenhang und die Genauigkeit.
b2.2/8 fsp-arztbrief Prüfen Sie den Arztbrief auf Leserbezug, nachvollziehbare Reihenfolge und präzise Angaben.
b2.2/10 german-for-university Wählen Sie aus mehreren Quellen die Kernpunkte für ein Referat und beantworten Sie kritische Fragen.
b2.2/12 making-friends-vereine Handeln Sie im Verein aus, wie mehrere Gruppen die knappen Räume während eines Umbaus nutzen können.
`;

const forward = new Map();
const inverse = new Map();
function connect(slug, level, nr, task, primary) {
  const guide = byGuide.get(slug);
  const links = forward.get(slug) ?? [];
  if (!guide || guide.quiet || primary !== !links.length || links.some(l => l.level === level && l.nr === nr)) {
    throw Error('Invalid guide connection ' + slug + ' ' + level + '/' + nr);
  }
  links.push({ level, nr, task });
  forward.set(slug, links);
  const chapter = level + '/' + nr;
  const topics = inverse.get(chapter) ?? [];
  topics.push(slug);
  inverse.set(chapter, topics);
}
for (const [slug, d] of byGuide) {
  if (d.level) connect(slug, d.level, d.nr, null, true);
}
for (const [text, primary] of [[specific, true], [additional, false]]) {
  for (const row of text.trim().split('\n')) {
    const [chapter, slug, ...words] = row.split(' ');
    const [level, number] = chapter.split('/');
    connect(slug, level, Number(number), words.join(' '), primary);
  }
}

// The strongest guide for a chapter can differ from a guide's first lesson.
for (const [chapter, first] of Object.entries({
  'a2.2/1': 'making-friends-vereine',
  'b1.1/1': 'german-for-work-phrases',
  'b1.1/6': 'integrationskurs',
  'b1.2/8': 'official-letters',
  'b2.1/2': 'choosing-a-city',
  'b2.1/4': 'german-for-work-phrases',
  'b2.2/10': 'german-for-university',
})) {
  const topics = inverse.get(chapter);
  if (!topics?.includes(first)) throw Error('Missing featured guide for ' + chapter);
  inverse.set(chapter, [first, ...topics.filter(slug => slug !== first)]);
}

export const lessonsFor = slug => forward.get(slug) ?? [];
export const guidesFor = (level, nr) => inverse.get(level + '/' + nr) ?? [];
export const skillFor = (slug, level, nr) => lessonsFor(slug).find(c => c.level === level && c.nr === nr)?.task;
