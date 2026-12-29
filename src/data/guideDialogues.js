// Public German dialogues. Each block specifies the task, an optional *related*
// course chapter (never a claim that the chapter covers the guide), and exact slugs.
// Three turns: communicative cue | question | model answer | contrasting answer.
// The first slug leads the dialogue. '-' leaves chapter selection to the school.
// 'quiet' groups share a neutral practice link without a source topic or campaign.
const scenarios = `
adresse a2.1/10 anmeldung wohnungsgeberbestaetigung moving-within-germany change-of-address first-30-days-germany
where|Wie lautet Ihre neue Adresse?|Ich wohne in der Gartenstraße 8.|Ich ziehe im April um.
when|Wann sind Sie eingezogen?|Am ersten April.|In die Gartenstraße.
what|Haben Sie die Wohnungsgeberbestätigung dabei?|Ja, hier ist die Bestätigung meines Vermieters.|Ich wohne im zweiten Stock.

abmelden - abmeldung mail-forwarding
when|Ab wann wohnen Sie nicht mehr hier?|Ab dem 1. Juni.|In der Lindenstraße.
where|Wohin sollen wir Ihre Post schicken?|An meine neue Adresse in Wien.|Ab nächster Woche.
what|Was möchten Sie schriftlich bestätigen lassen?|Meine Abmeldung, bitte.|Am Dienstag, bitte.

termin a1.1/8 buergeramt-appointment embassy-visa-appointment auslaenderbehoerde passport-renewal-embassy
what|Was möchten Sie vereinbaren?|Ich hätte gern einen Termin.|Ich wohne in Köln.
when|Wann können Sie kommen?|Am Mittwochvormittag.|Zum Bürgeramt.
when|Um wie viel Uhr passt es Ihnen?|Um halb zehn, bitte.|Im ersten Stock.

verschieben a2.1/1 german-at-authorities
what|Wie kann ich Ihnen helfen?|Ich möchte meinen Termin verschieben.|Der Eingang ist links.
why|Warum können Sie am Freitag nicht kommen?|Weil ich arbeiten muss.|Um neun Uhr.
when|Welcher Tag passt Ihnen besser?|Nächsten Montag hätte ich Zeit.|Im Rathaus wäre es gut.

telefon a2.2/11 german-phone-calls
who|Guten Tag, mit wem spreche ich?|Hier spricht Lina Weber.|Es ist halb zehn.
repeat|Die Verbindung ist schlecht. Wie bitten Sie um Wiederholung?|Könnten Sie das bitte noch einmal sagen?|Vielen Dank, ich habe alles verstanden.
when|Wann darf ich Sie zurückrufen?|Ab 14 Uhr erreichen Sie mich.|Bei Frau Weber.

schreiben a2.2/7 official-letters rundfunkbeitrag fuehrungszeugnis steuer-id social-security-number eid-elster
what|Was haben Sie mitgebracht?|Das Schreiben vom Amt.|Am Montagmorgen.
when|Bis wann sollen Sie antworten?|Bis zum 15. Mai.|An das Amt.
where|Wohin schicken Sie die Antwort?|An die Adresse im Briefkopf.|Morgen früh.

antrag b2.2/9 niederlassungserlaubnis german-citizenship residence-card-eat fiktionsbescheinigung job-change-residence-permit graduate-job-seeker-permit
what|Worum geht es in Ihrem Schreiben?|Um den Stand meines Antrags.|Im Juni.
when|Wann haben Sie den Antrag gestellt?|Vor drei Wochen.|Bei der zuständigen Stelle.
which|Welche Angabe fehlt noch?|Das Aktenzeichen fehlt.|Ich war gestern da.

visum - skilled-worker-visa eu-blue-card chancenkarte freelance-visa doctor-visa-germany student-visa language-course-visa fast-track-81a
why|Weshalb rufen Sie an?|Ich habe eine Frage zu meinem Visumantrag.|Morgen um acht.
where|Wo haben Sie den Antrag eingereicht?|Bei der Botschaft.|Vor zwei Monaten.
what|Was möchten Sie wissen?|Ob meine Unterlagen vollständig sind.|Ich wohne in Bonn.

besuch a2.1/12 bringing-parents-visit family-reunification-workers travel-schengen-residence
who|Wer kommt zu Ihnen nach Deutschland?|Meine Familie.|Nächste Woche.
where|Wo wird Ihre Familie wohnen?|Bei mir in Essen.|Ende August.
when|Wann reist Ihre Familie an?|Am Samstag.|Mit dem Zug.

nachweise b2.2/9 approbation-documents sworn-translation notary-certification recognition-vocational foreign-degree-recognition nursing-recognition
which|Welche Unterlagen fehlen noch?|Die übersetzten Zeugnisse.|Seit letztem Monat.
who|Wer hat das Zeugnis übersetzt?|Eine vereidigte Übersetzerin.|Vor einer Woche.
when|Wann können Sie die Kopie nachreichen?|Spätestens am Freitag.|Per Post.

anerkennung - doctor-approbation-roadmap approbation-choose-state approbation-dentists-pharmacists berufserlaubnis facharzt-recognition
what|Worüber möchten Sie Auskunft?|Zur Anerkennung meiner Ausbildung.|Im Wartezimmer.
where|Wo möchten Sie Ihren Beruf ausüben?|In Bayern.|Nächstes Jahr.
who|Wer bearbeitet Ihren Antrag?|Die zuständige Behörde in München.|Am ersten März.

ausweis a2.1/2 lost-documents
what|Was haben Sie verloren?|Meinen Reisepass.|Gestern Abend.
where|Wo haben Sie ihn zuletzt gesehen?|Am Fahrkartenschalter.|Am Nachmittag.
which|Welche Farbe hat die Hülle?|Sie ist dunkelblau.|Sie gehört mir.

foto - biometric-photos
what|Was für ein Foto brauchen Sie?|Ein biometrisches Passbild.|Morgen um zehn.
why|Wofür brauchen Sie das Bild?|Für meinen neuen Pass.|Im Fotostudio.
cost|Wie viel kostet das Foto?|Es kostet zwölf Euro.|Es dauert zehn Minuten.

wohnung a1.2/2 find-apartment-avoid-scams housing-types-wg-flat kaltmiete-warmmiete-nebenkosten wohnberechtigungsschein
which|Welche Wohnung interessiert Sie?|Die Wohnung mit zwei Zimmern.|Am Freitag.
cost|Wie hoch ist die Warmmiete?|Sie beträgt 850 Euro.|Die Wohnung ist 60 Quadratmeter groß.
when|Wann möchten Sie die Wohnung besichtigen?|Am Mittwoch nach der Arbeit.|Mit meiner Schwester.

mietvertrag b2.2/11 rental-contract-deposit buying-property
what|Was möchten Sie vor der Unterschrift klären?|Die Bedingungen im Vertrag.|Im Erdgeschoss.
which|Welchen Abschnitt meinen Sie?|Den Absatz über die Zahlung.|Zusammen mit der Eigentümerin.
repeat|Sie verstehen eine Klausel nicht. Was sagen Sie?|Könnten Sie mir diesen Satz bitte erklären?|Ich habe keine Fragen mehr.

uebergabe a2.1/10 moving-in-handover
when|Wann findet die Schlüsselübergabe statt?|Am Freitag um zehn.|In der Wohnung.
what|Was sollen wir im Protokoll festhalten?|Den Kratzer im Boden.|Gestern Nachmittag.
who|Wer bekommt eine Kopie?|Die neue Mieterin.|Nächsten Monat.

reparatur a2.1/3 rent-reduction-defects
what|Was funktioniert in Ihrer Wohnung nicht?|Die Heizung bleibt kalt.|Ich bin seit Montag hier.
when|Seit wann ist die Heizung kaputt?|Seit gestern Abend.|Im Wohnzimmer.
when|Wann kann jemand zur Reparatur kommen?|Heute ab 16 Uhr.|Durch die Hintertür.

haus a2.2/9 noise-neighbours trash-pfand-quiet-hours dogs-pets
where|Wo hängt die Hausordnung?|Unten neben der Haustür.|Am Montag.
which|Welche Regel möchten Sie besprechen?|Die Regel zum Lärm im Haus.|Im Treppenhaus.
who|Wer ist für das Haus zuständig?|Unsere Hausverwaltung.|Seit einem Jahr.

unterkunft a1.2/4 temporary-housing-arrival
long|Wie lange möchten Sie bleiben?|Für zwei Nächte.|Im Einzelzimmer.
what|Was stimmt mit dem Zimmer nicht?|Die Dusche funktioniert nicht.|Heute Abend.
which|Welches Zimmer möchten Sie stattdessen?|Ein ruhiges Zimmer zum Hof.|Bis Freitag.

ort a1.2/3 choosing-a-city federal-states
where|Wo möchten Sie wohnen?|In einer Stadt am Rhein.|Im Sommer.
why|Warum gefällt Ihnen die Stadt?|Weil ich dort Freunde habe.|Im Zentrum.
how|Wie kommen Sie zur Arbeit?|Mit der Straßenbahn.|Um acht Uhr.

einkauf a1.1/4 supermarkets-shopping halal-food-mosques
where|Wo finde ich die Lebensmittel?|Hinten rechts im Laden.|Drei Euro.
what|Was möchten Sie kaufen?|Ein Kilo Tomaten, bitte.|Am Samstag.
cost|Wie viel kostet das zusammen?|Das macht vier Euro.|Ein halbes Kilo.

cafe a1.1/9 tipping
what|Was möchten Sie bestellen?|Einen Kaffee, bitte.|Um vier Uhr.
how|Wie möchten Sie bezahlen?|Mit Karte, bitte.|Am Fenster.
cost|Wie viel Trinkgeld möchten Sie geben?|Zwei Euro, bitte.|Zwei Tassen, bitte.

freizeit a1.1/7 making-friends-vereine culture-shock
what|Was machen Sie gern in Ihrer Freizeit?|Ich spiele gern Fußball.|Am Mittwoch.
where|Wo trifft sich der Verein?|Im Park neben der Schule.|Jeden Sonntag.
when|Wann kommen Sie zum ersten Mal mit?|Nächsten Samstag.|Mit meiner Freundin.

fest a1.1/12 ramadan-in-germany sunday-public-holidays
when|Wann feiern Sie mit Ihrer Familie?|Am Sonntag.|Bei meinen Eltern.
who|Wer kommt zum Essen?|Meine Nachbarn.|Gegen acht Uhr.
what|Was soll ich mitbringen?|Einen Salat, bitte.|Am Abend.

wetter a1.2/11 weather-seasons
how|Wie ist das Wetter heute?|Es ist kalt und windig.|In Berlin.
when|Wann soll es regnen?|Heute Nachmittag.|Im Süden.
what|Was nehmen Sie mit?|Einen Regenschirm.|Mit dem Bus.

familie a1.1/3 birth-registration marriage-germany
who|Wer gehört zu Ihrer Familie?|Meine Frau und mein Sohn.|Im September.
what|Wie heißt Ihr Sohn?|Er heißt David.|Er ist drei Jahre alt.
when|Wann wurde er geboren?|Am 3. März.|In Hamburg.

kinder - kita-schools school-system
who|Für wen suchen Sie einen Platz?|Für meine Tochter.|In der Nähe.
when|Wann soll Ihre Tochter anfangen?|Nach den Ferien.|In der Schule.
which|Welche Unterlagen sollen wir mitbringen?|Das Anmeldeformular und eine Kopie.|Vor den Ferien.

leistung b2.2/9 kindergeld elterngeld wohngeld bafoeg-foreigners scholarships-germany
what|Was möchten Sie beantragen?|Eine finanzielle Unterstützung.|Ab September.
which|Welcher Beleg fehlt noch?|Ein Nachweis über mein Einkommen.|Am Monatsende.
where|Wo laden Sie die Unterlagen hoch?|Im Portal der Behörde.|Morgen früh.

eltern b1.1/4 maternity-protection parental-leave
when|Ab wann sind Sie nicht im Büro?|Ab Anfang Mai.|Mit meiner Kollegin.
who|Wer übernimmt Ihre Aufgaben?|Mein Kollege Herr Klein.|Bis April.
what|Was müssen wir vor der Übergabe klären?|Die Verteilung der Aufgaben.|Am Donnerstag.

konto - bank-account-newcomers bank-account-types sperrkonto
what|Was möchten Sie bei uns eröffnen?|Ein Konto, bitte.|Am Dienstag.
which|Welche Gebühren möchten Sie vergleichen?|Die monatlichen Kontogebühren.|Mit meinem Bruder.
when|Wann brauchen Sie die Kontobestätigung?|Bis nächste Woche.|Per E-Mail.

zahlen b2.1/9 cash-card-payment credit-cards-germany send-money-abroad
how|Wie möchten Sie bezahlen?|Ich würde gern mit Karte zahlen.|Im Geschäft.
cost|Wie hoch ist der Betrag?|Er beträgt 45 Euro.|Morgen früh.
which|Welche Zahlungsart bevorzugen Sie?|Ich zahle lieber bar.|In der Innenstadt.

budget b1.2/6 cost-of-living-budget saving-investing-basics loans-credit schufa
cost|Wie hoch sind Ihre monatlichen Ausgaben?|Etwa 900 Euro.|Jeden Monat.
which|Welcher Posten ist am größten?|Die Miete.|Am Monatsanfang.
how|Wie prüfen Sie die Zahlen?|Ich vergleiche die Monatsbeträge.|Am Wochenende.

abrechnung b1.1/8 nebenkostenabrechnung invoices-vat payslip-gross-to-net
what|Was stimmt an der Abrechnung nicht?|Der Betrag ist zu hoch.|Sie kam am Dienstag.
which|Welche Zeile meinen Sie?|Die letzte Zeile auf Seite zwei.|An die Buchhaltung.
what|Was soll ich für Sie tun?|Bitte prüfen Sie die Summe noch einmal.|Morgen im Büro.

steuer - tax-return tax-classes tax-advisor-lohnsteuerhilfe church-tax side-income-tax kleinunternehmer
which|Welche Unterlagen bringen Sie zur Steuerberatung mit?|Meine Bescheinigungen und Belege.|Am Freitagnachmittag.
when|Für welches Jahr sind die Belege?|Für das letzte Kalenderjahr.|Von meiner Firma.
what|Was möchten Sie mit der Beraterin besprechen?|Eine Frage zur Steuererklärung.|In ihrem Büro.

rente - pension-system pension-refund-leaving
what|Worum geht es bei Ihrer Frage zur Rente?|Um meine bisherigen Beiträge.|Nächste Woche.
long|Wie lange haben Sie Beiträge gezahlt?|Vier Jahre lang.|Bei meiner letzten Firma.
what|Was möchten Sie zugeschickt bekommen?|Eine Übersicht über meine Versicherungszeiten.|Im Mai.

vertrag a2.2/6 sim-internet home-internet-contract electricity-gas-contract contracts-subscriptions
long|Wie lange läuft der Vertrag?|Zwölf Monate.|Ab dem ersten Mai.
cost|Wie viel zahlen Sie monatlich?|Dreißig Euro.|Am Monatsende.
when|Bis wann kann ich kündigen?|Bis Ende März.|Per Brief.

widerruf a2.1/4 consumer-rights-withdrawal
what|Was möchten Sie zurückgeben?|Diese Jacke hier.|Vor einer Woche.
why|Warum geben Sie sie zurück?|Weil sie zu klein ist.|Im Geschäft.
which|Welche Bestätigung brauchen Sie?|Eine Bestätigung der Rückgabe.|Noch heute.

paket a2.2/5 post-packages
what|Was ist mit Ihrem Paket passiert?|Es kam die falsche Ware an.|Morgen Mittag.
when|Wann wurde das Paket zugestellt?|Gestern gegen Mittag.|Bei den Nachbarn.
which|Welche Nummer steht auf dem Paket?|Die Sendungsnummer 245.|Am Montag.

schutz b2.2/11 insurance-overview haftpflicht-insurance hausrat-insurance disability-insurance car-insurance-types travel-health-insurance dental-supplementary-insurance
which|Welchen Teil der Versicherung möchten Sie besprechen?|Den Abschnitt über die Leistungen.|Nächsten Freitag.
cost|Wie hoch ist der monatliche Beitrag?|Er beträgt 18 Euro.|Er wird monatlich abgebucht.
what|Was ist Ihnen noch unklar?|Welche Schäden ausgeschlossen sind.|Im Kundenzentrum.

kasse - health-insurance-public-vs-private health-insurance-card switch-health-insurance family-health-insurance student-health-insurance
what|Was brauchen Sie von der Krankenkasse?|Eine Versicherungsbestätigung, bitte.|Nächste Woche.
who|Für wen ist die Bestätigung?|Für meine Tochter.|Ab September.
how|Wie sollen wir Ihnen die Bestätigung schicken?|Bitte schicken Sie sie mir per Post.|Heute Nachmittag.

praxis a1.2/6 dentist-germany arabic-speaking-doctors specialist-referral vaccinations
what|Wie kann ich Ihnen in der Praxis helfen?|Ich möchte einen Termin vereinbaren.|Ich wohne in der Nähe.
when|Wann waren Sie zuletzt bei uns?|Im letzten Jahr.|Mit meinem Sohn.
which|Welchen Termin möchten Sie nehmen?|Den am Donnerstag, bitte.|Im zweiten Stock.

apotheke a2.1/7 prescriptions-pharmacy
what|Was möchten Sie in der Apotheke abholen?|Ein Medikament auf Rezept.|Gestern Morgen.
who|Für wen ist das Rezept?|Für mich.|Von gestern.
repeat|Sie haben den letzten Satz nicht verstanden. Was sagen Sie?|Könnten Sie das bitte langsamer wiederholen?|Danke, jetzt ist alles klar.

fehlen a2.1/7 sick-leave-krankmeldung
why|Warum können Sie heute nicht arbeiten?|Ich bin krank.|Seit heute Morgen.
long|Wie lange fallen Sie voraussichtlich aus?|Wahrscheinlich zwei Tage.|Im Büro.
who|Wen informieren Sie im Betrieb?|Meine Teamleiterin.|Vor Arbeitsbeginn.

gespraech b1.1/5 german-for-doctors-patients german-for-doctors-medical-vocabulary fsp-exam-structure fsp-common-mistakes aufklaerungsgespraech
when|Seit wann haben Sie diese Beschwerden?|Seit gestern Abend.|Im rechten Bein.
where|Wo genau tut es weh?|Hier am rechten Knie.|Seit gestern.
repeat|Ein Ausdruck ist unklar. Wie fragen Sie nach?|Was bedeutet dieses Wort genau?|Ich habe alles verstanden.

bericht b2.1/6 fsp-arztbrief
who|Von wem stammt diese Information?|Von der Patientin selbst.|Seit Montag.
what|Was hat die Patientin berichtet?|Sie habe schlecht geschlafen.|Im Gespräch mit uns.
when|Wann haben Sie das Gespräch dokumentiert?|Direkt nach dem Gespräch.|Im Arztzimmer.

lernen a2.1/11 german-apps-resources integrationskurs plan-b1-b2 german-for-university doctors-language-requirements
which|Welchen Deutschkurs suchen Sie?|Einen Kurs für Anfänger.|In meiner Stadt.
what|Was möchten Sie besonders üben?|Das freie Sprechen.|Zweimal pro Woche.
when|Wann können Sie am Kurs teilnehmen?|Am besten abends.|In einer kleinen Gruppe.

pruefung - dtz-leben-in-deutschland german-language-exams fachsprachpruefung-vs-feststellungspruefung fsp-vs-kp kp-topics
which|Für welche Prüfung interessieren Sie sich?|Für die Sprachprüfung.|Im Prüfungszentrum.
what|Was möchten Sie über die Prüfung wissen?|Wie die mündliche Prüfung abläuft.|Am Freitag.
where|Wo finden Sie die Beispielaufgaben?|Auf der Seite des Prüfungszentrums.|Nächsten Monat.

lernplan a1.1/11 learn-german-while-working fsp-12-week-plan
when|Wann lernen Sie Deutsch?|Morgens vor der Arbeit.|Mit einer Kollegin.
long|Wie lange üben Sie morgens?|Eine halbe Stunde.|Um sieben Uhr.
what|Was wiederholen Sie heute?|Die Wörter von gestern.|Nach dem Frühstück.

studium a1.1/2 study-in-germany-steps study-medicine-germany studienkolleg change-university-program
what|Was möchten Sie studieren?|Ich möchte Medizin studieren.|In Leipzig.
where|Wo studieren Sie zurzeit?|An der Universität in Leipzig.|Seit Oktober.
when|Wann beginnt das Semester?|Im April.|An der Universität.

hochschule - uni-assist-aps
where|Wo reichen Sie Ihre Bewerbung ein?|Im Bewerbungsportal.|Anfang Juli.
which|Welches Dokument fehlt noch?|Mein Abschlusszeugnis.|Morgen früh.
what|Was möchten Sie von der Hochschule wissen?|Ob meine Bewerbung angekommen ist.|Bei der Studienberatung.

vorstellen a1.1/1 german-levels-a1-c1 work-without-german
who|Guten Morgen! Wie heißen Sie?|Ich heiße Samira.|Ich komme aus Bonn.
where|Woher kommen Sie?|Ich komme aus Jordanien.|Ich lerne Deutsch.
which|Welche Sprache lernen Sie gerade?|Ich lerne Deutsch.|Ich wohne in Bremen.

arbeit a1.1/6 german-for-work-phrases hospitation
who|Wer zeigt Ihnen heute den Arbeitsplatz?|Meine neue Kollegin.|Im Büro.
where|Wo treffen wir uns?|Am Empfang.|Um neun.
repeat|Sie möchten die Aufgabe noch einmal hören. Was sagen Sie?|Können Sie das bitte wiederholen?|Vielen Dank, ich bin fertig.

bewerbung a2.2/8 anschreiben german-cv-lebenslauf job-search-germany assistenzarzt-bewerbung ausbildung
which|Für welche Stelle bewerben Sie sich?|Für die ausgeschriebene Stelle in Köln.|Über das Onlineportal.
what|Was schicken Sie mit Ihrer Bewerbung?|Meinen Lebenslauf und meine Zeugnisse.|Am Montag.
when|Ab wann können Sie bei uns anfangen?|Ab September.|In Ihrer Filiale.

interview b2.1/10 job-interview-germany hospital-job-interview
why|Warum möchten Sie bei uns arbeiten?|Weil ich mich fachlich weiterentwickeln möchte.|Ab dem ersten Juni.
which|Welche Erfahrung bringen Sie mit?|Ich habe drei Jahre in einem Team gearbeitet.|In sechs Wochen kann ich anfangen.
how|Wie gehen Sie mit Rückfragen um?|Ich höre zu und erkläre meinen Vorschlag.|Nach der Mittagspause.

gehalt b1.2/12 salary-negotiation assistenzarzt-salary
what|Was möchten Sie im Jahresgespräch besprechen?|Mein Gehalt und meine neuen Aufgaben.|Nächsten Dienstag.
why|Warum wünschen Sie sich eine Gehaltserhöhung?|Weil ich mehr Verantwortung übernommen habe.|Seit dem Sommer.
when|Wann können wir darüber weiterreden?|Am Ende der Woche.|Im Besprechungsraum.

zeit b2.2/1 part-time-work working-while-studying werkstudent minijob minimum-wage-working-hours overtime
long|Wie viele Stunden arbeiten Sie pro Woche?|Zwanzig Stunden.|Ab Montag.
when|An welchen Tagen arbeiten Sie?|Montags und mittwochs.|Im Büro.
how|Wie erfassen Sie Ihre Arbeitszeit?|Mit einer digitalen Stempeluhr.|Seit Januar.

bedingungen b2.2/11 employment-contract-probezeit arbeitszeugnis resignation
which|Welches Dokument haben Sie vom Arbeitgeber bekommen?|Ein Schreiben der Personalabteilung.|Am Freitag.
what|Was möchten Sie daran klären?|Die Formulierung im zweiten Absatz.|Vor dem nächsten Gespräch.
who|Mit wem möchten Sie darüber sprechen?|Mit der Personalabteilung.|Am Vormittag.

urlaub b1.2/11 vacation-days
when|Wann möchten Sie Urlaub nehmen?|In der ersten Juliwoche.|Mit meiner Familie.
who|Wer kann Sie vertreten?|Meine Kollegin.|Zwei Wochen.
which|Welcher Zeitraum wäre auch möglich?|Die zweite Augustwoche.|In den Bergen.

betrieb b1.1/9 works-council-unions
who|Mit wem möchten Sie vertraulich sprechen?|Mit einem Mitglied des Betriebsrats.|Im Besprechungsraum.
what|Worum geht es bei Ihrer Frage?|Um die neue Arbeitszeitregelung.|Am Donnerstag.
when|Wann können wir uns treffen?|Nach meiner Schicht.|Im Büro.

gewerbe - start-business gewerbeanmeldung freelancing-germany
what|Welche Tätigkeit möchten Sie ausüben?|Ich möchte als Grafiker arbeiten.|Ab dem Sommer.
where|Wo haben Sie Ihr Büro?|In Berlin.|Seit Juni.
when|Wann nehmen Sie die Tätigkeit auf?|Am ersten August.|Von zu Hause aus.

bahn a1.1/10 train-travel-db long-distance-bus
where|Wohin möchten Sie fahren?|Nach Dresden.|Um halb vier.
when|Wann fährt die nächste Verbindung ab?|Um 14 Uhr.|Von Gleis drei.
cost|Wie viel kostet eine einfache Fahrt?|Sie kostet 24 Euro.|Sie dauert zwei Stunden.

ticket b1.2/5 deutschlandticket-transport semester-ticket-student-life
which|Welches Ticket nutzen Sie für den Nahverkehr?|Eine Monatskarte.|Jeden Morgen.
how|Wie kommen Sie zur Haltestelle?|Zu Fuß.|In zehn Minuten.
why|Warum nehmen Sie den Bus?|Weil er direkt zur Uni fährt.|Jeden Dienstag.

regeln a1.2/9 cycling-rules traffic-fines-points winter-tyres-umweltplakette
which|Welches Schild meinen Sie?|Das runde Schild an der Ecke.|Am Samstag.
where|Wo haben Sie das Schild gesehen?|An der nächsten Kreuzung.|Gestern Abend.
repeat|Die Regel ist unklar. Wie fragen Sie nach?|Was bedeutet dieses Schild genau?|Danke, das wusste ich schon.

auto a2.2/4 buy-first-car buy-used-car-checklist sell-car-germany
what|Was möchten Sie vor dem Kauf sehen?|Das Serviceheft des Autos.|Am Wochenende.
long|Wie lange haben Sie das Auto schon?|Seit drei Jahren.|In der Garage.
when|Wann wäre eine Probefahrt möglich?|Am Samstagnachmittag.|Auf der Landstraße.

zulassung - car-registration-zulassung kfz-steuer tuev-hauptuntersuchung
which|Für welches Fahrzeug gilt das Schreiben?|Für meinen Wagen mit dem Kennzeichen B AB 123.|Seit letztem Monat.
what|Welche Angabe möchten Sie prüfen?|Das Datum im Schreiben.|In der Werkstatt.
when|Wann ist der nächste Termin?|Im September.|Bei der Prüfstelle.

fahren - driving-licence-conversion international-driving-permit driving-licence-from-scratch driving-theory-test
what|Wozu haben Sie eine Frage?|Zu meinem Führerschein.|Am Dienstag.
where|Wo können Sie sich nach der Prüfung erkundigen?|Bei der Fahrschule.|Vor zwei Jahren.
which|Welche Prüfung meinen Sie?|Die theoretische Prüfung.|Am Nachmittag.

beratung - quiet debt-counselling legal-aid legal-insurance abmahnung-downloads dismissal-rights divorce-germany data-privacy
what|Worum möchten Sie bitten?|Um ein vertrauliches Gespräch.|Am Dienstag.
who|Mit wem möchten Sie sprechen?|Mit einer Beraterin.|Unter vier Augen.
where|Wo können wir in Ruhe sprechen?|Im Nebenraum.|Nach der Pause.

hilfe - quiet unemployment-benefit buergergeld unterhaltsvorschuss
what|Was möchten Sie hier beantragen?|Eine finanzielle Unterstützung.|Ab nächsten Montag.
where|Wo haben Sie das Formular gefunden?|Auf der Webseite der Behörde.|Vor einer Woche.
which|Welche Frage im Formular ist noch offen?|Die Frage zum Einkommen.|Morgen Nachmittag.

fragen - quiet mental-health-therapy pregnancy-birth family-doctor-emergencies hospital-stay
what|Was möchten Sie in der Praxis fragen?|Ob ich kurz mit jemandem sprechen kann.|Im zweiten Stock.
who|Wen möchten Sie sprechen?|Die Ärztin, bitte.|Im Wartezimmer.
repeat|Wie bitten Sie um eine einfachere Erklärung?|Können Sie das in einfachen Worten erklären?|Das habe ich schon verstanden.

ablauf - quiet car-accident-what-to-do police-reporting discrimination-agg
when|Wann ist das passiert?|Gestern Nachmittag.|An der Kreuzung.
where|Wo genau war das?|Vor dem Eingang.|Vor einer Stunde.
who|Wer hat das gesehen?|Eine Passantin.|Gegen drei Uhr.
`;

export const dialogues = scenarios.trim().split(/\n\s*\n/).map(block => {
  const [header, ...lines] = block.split('\n');
  const [key, chapter, ...topics] = header.split(' ');
  const quiet = topics[0] === 'quiet';
  const [level, number] = chapter.split('/');
  const turns = lines.map(line => {
    const [cue, question, answer, contrast] = line.split('|');
    return { cue, question, answer, contrast };
  });
  return { key, level: number ? level : null, nr: Number(number) || null, quiet,
    topics: quiet ? topics.slice(1) : topics, turns };
});

export const byGuide = new Map(dialogues.flatMap(d => d.topics.map(slug => [slug, d])));

// Some guides share the follow-up skill but call for a different opening question.
// These are language examples, never procedural or medical instructions.
const openings = `
wohnungsgeberbestaetigung|what|Was brauchen Sie von Ihrem Vermieter?|Eine Wohnungsgeberbestätigung.|Am Dienstag.
moving-within-germany|where|Wohin sind Sie umgezogen?|In die Gartenstraße in Bremen.|Vor drei Wochen.
change-of-address|what|Was möchten Sie uns mitteilen?|Meine neue Anschrift.|Im letzten Monat.
first-30-days-germany|what|Was möchten Sie nach dem Umzug zuerst erledigen?|Ich möchte meinen Wohnsitz anmelden.|Vor zwei Wochen.
mail-forwarding|what|Was soll mit Ihrer Post passieren?|Bitte leiten Sie sie weiter.|Am Montagmorgen.
buergeramt-appointment|what|Wie kann ich Ihnen im Bürgeramt helfen?|Ich möchte einen Termin buchen.|Ich komme aus Bremen.
embassy-visa-appointment|where|Wo brauchen Sie einen Termin für Ihr Visum?|Bei der Botschaft.|Um zehn Uhr.
auslaenderbehoerde|who|Mit wem möchten Sie einen Termin vereinbaren?|Mit der Sachbearbeiterin der Ausländerbehörde.|Am Freitag.
passport-renewal-embassy|what|Wofür brauchen Sie einen Termin?|Ich möchte meinen Pass verlängern lassen.|Nächste Woche.
rundfunkbeitrag|what|Worum geht es in diesem Brief?|Um den Rundfunkbeitrag.|Er kam am Freitag.
fuehrungszeugnis|what|Welches Dokument sollen Sie nachreichen?|Ein Führungszeugnis.|Vor zehn Tagen.
steuer-id|which|Welche Nummer wird im Brief verlangt?|Die Steueridentifikationsnummer.|Im letzten Absatz.
social-security-number|which|Welche Angabe fehlt im Schreiben?|Meine Sozialversicherungsnummer.|Seit gestern.
eid-elster|what|Wozu brauchen Sie den Brief?|Zur Aktivierung meines Zugangs.|In zwei Wochen.
german-citizenship|what|Zu welchem Antrag haben Sie eine Frage?|Zu meinem Einbürgerungsantrag.|Seit Februar.
residence-card-eat|what|Was haben Sie online beantragt?|Einen neuen elektronischen Aufenthaltstitel.|Am Morgen.
fiktionsbescheinigung|which|Welche Bescheinigung haben Sie beantragt?|Eine Fiktionsbescheinigung.|Im Amt.
job-change-residence-permit|why|Warum haben Sie den Antrag gestellt?|Weil ich den Arbeitgeber wechseln möchte.|Vergangenen Donnerstag.
graduate-job-seeker-permit|what|Was möchten Sie nach Ihrem Abschluss machen?|Ich möchte eine Stelle suchen.|Im Oktober.
eu-blue-card|which|Zu welchem Aufenthaltstitel haben Sie eine Frage?|Zum Antrag auf die Blaue Karte EU.|Am Dienstag.
chancenkarte|what|Wozu möchten Sie Auskunft?|Zu meiner Bewerbung um die Chancenkarte.|Am Vormittag.
freelance-visa|how|Wie möchten Sie in Deutschland arbeiten?|Als freiberufliche Übersetzerin.|In Köln.
doctor-visa-germany|what|In welchem Beruf möchten Sie arbeiten?|Als Ärztin in einer Klinik.|Im nächsten Jahr.
student-visa|why|Warum möchten Sie nach Deutschland kommen?|Weil ich dort studieren möchte.|Im September.
language-course-visa|why|Wozu reisen Sie nach Deutschland?|Für einen Sprachkurs.|Vier Monate lang.
fast-track-81a|who|Wer unterstützt Sie beim beschleunigten Verfahren?|Mein zukünftiger Arbeitgeber.|Seit gestern.
family-reunification-workers|who|Wer möchte zu Ihnen nachziehen?|Meine Frau und mein Sohn.|Im September.
travel-schengen-residence|who|Wer reist mit Ihnen nach Deutschland?|Meine Familie.|Nächsten Samstag.
sworn-translation|what|Was möchten Sie übersetzen lassen?|Mein Abschlusszeugnis.|Bis nächste Woche.
notary-certification|what|Was möchten Sie beglaubigen lassen?|Eine Kopie der Übersetzung.|Heute Nachmittag.
recognition-vocational|which|Welchen Abschluss möchten Sie anerkennen lassen?|Meine Berufsausbildung.|In Berlin.
foreign-degree-recognition|where|Wo haben Sie Ihren Abschluss gemacht?|An einer Universität im Ausland.|Vor zwei Jahren.
nursing-recognition|what|Für welchen Beruf beantragen Sie die Anerkennung?|Für den Pflegeberuf.|Im September.
approbation-choose-state|what|Was möchten Sie zur Approbation wissen?|Welche Behörde für mich zuständig ist.|Seit Januar.
approbation-dentists-pharmacists|which|Für welchen Beruf beantragen Sie die Approbation?|Für den Beruf der Apothekerin.|In Bayern.
berufserlaubnis|which|Welche Erlaubnis möchten Sie beantragen?|Eine befristete Berufserlaubnis.|Im Bürgerbüro.
facharzt-recognition|what|Was möchten Sie anerkennen lassen?|Meine Facharztqualifikation.|Nächstes Jahr.
housing-types-wg-flat|which|Suchen Sie ein WG-Zimmer oder eine eigene Wohnung?|Ein Zimmer in einer WG.|Ab nächstem Monat.
kaltmiete-warmmiete-nebenkosten|what|Was ist in der Miete enthalten?|Die Heizkosten sind enthalten.|Ab dem ersten Mai.
wohnberechtigungsschein|which|Welchen Nachweis haben Sie für die Wohnung?|Einen Wohnberechtigungsschein.|Am Donnerstag.
buying-property|what|Welchen Vertrag möchten Sie prüfen?|Den Kaufvertrag für die Wohnung.|Im Notariat.
trash-pfand-quiet-hours|where|Wo stehen die Mülltonnen?|Im Hof hinter dem Haus.|Am Dienstag.
dogs-pets|what|Was steht in der Hausordnung zu Haustieren?|Hunde müssen im Hof an die Leine.|Ich bin gestern eingezogen.
federal-states|where|In welchem Bundesland liegt Ihr neuer Wohnort?|In Niedersachsen.|Seit dem Sommer.
halal-food-mosques|where|Wo finde ich Halal-Produkte?|Im Laden neben der Moschee.|Zweimal pro Woche.
culture-shock|what|Was hilft Ihnen, sich einzuleben?|Neue Leute kennenlernen.|Ende April.
sunday-public-holidays|when|Wann haben Sie wegen des Feiertags frei?|Am Donnerstag.|Mit meiner Familie.
marriage-germany|when|Wann haben Sie geheiratet?|Letzten Sommer.|Im Standesamt.
school-system|which|Welche Klasse besucht Ihre Tochter?|Die vierte Klasse.|Seit dem Sommer.
kindergeld|what|Welchen Antrag möchten Sie abgeben?|Den Antrag auf Kindergeld.|Am Schalter.
elterngeld|what|Worum geht es bei Ihrer Frage?|Um meinen Antrag auf Elterngeld.|Seit Mai.
wohngeld|why|Warum rufen Sie bei der Wohngeldstelle an?|Weil ich eine Frage zu meinem Antrag habe.|Gestern Morgen.
bafoeg-foreigners|what|Welche Förderung möchten Sie beantragen?|Ich möchte BAföG beantragen.|Zum Wintersemester.
scholarships-germany|what|Wofür bewerben Sie sich?|Für ein Stipendium.|Im nächsten Jahr.
parental-leave|when|Wann beginnt Ihre Elternzeit?|Anfang Februar.|Mit meiner Familie.
bank-account-types|which|Was für ein Konto suchen Sie?|Ein Girokonto.|Ab Montag.
sperrkonto|which|Welches Konto möchten Sie eröffnen?|Ein Sperrkonto für mein Studium.|Im August.
credit-cards-germany|which|Welche Karte möchten Sie benutzen?|Meine Kreditkarte.|An der Kasse.
send-money-abroad|where|Wohin soll das Geld überwiesen werden?|Auf ein Konto im Ausland.|Vor dem Wochenende.
saving-investing-basics|cost|Wie viel möchten Sie jeden Monat sparen?|Hundert Euro.|Zum Monatsende.
loans-credit|cost|Wie hoch ist die monatliche Kreditrate?|Sie liegt bei 160 Euro.|Zwei Jahre lang.
schufa|what|Was möchten Sie anfordern?|Eine Kopie meiner gespeicherten Daten.|Ende August.
invoices-vat|what|Was fehlt auf der Rechnung?|Die Angabe zur Umsatzsteuer.|Seit Montag.
payslip-gross-to-net|what|Welche Zahl möchten Sie auf der Lohnabrechnung prüfen?|Den Nettobetrag.|Im Personalbüro.
tax-classes|what|Welche Angabe hat sich geändert?|Meine Steuerklasse.|Im März.
tax-advisor-lohnsteuerhilfe|who|Wer hilft Ihnen bei der Steuererklärung?|Mein Steuerberater.|Einmal im Jahr.
church-tax|which|Zu welchem Abzug haben Sie eine Frage?|Zur Kirchensteuer.|Im Januar.
side-income-tax|what|Was möchten Sie zusätzlich angeben?|Die Einnahmen aus meinem Nebenjob.|Jeden Monat.
kleinunternehmer|what|Zu welcher Regelung haben Sie eine Frage?|Zur Kleinunternehmerregelung.|Zum Jahresende.
pension-refund-leaving|what|Was möchten Sie nach Ihrer Ausreise prüfen lassen?|Ob ich Beiträge zurückbekommen kann.|Vor meiner Abreise.
home-internet-contract|when|Wann soll der Internetanschluss freigeschaltet werden?|Ab dem ersten Juni.|In der Küche.
electricity-gas-contract|what|Was möchten Sie ummelden?|Meinen Stromvertrag.|Nächste Woche.
contracts-subscriptions|which|Welches Abo wollen Sie kündigen?|Mein Zeitschriftenabo.|Zum Jahresende.
haftpflicht-insurance|what|Was möchten Sie Ihrer Haftpflichtversicherung melden?|Einen Schaden an einem fremden Fahrrad.|Letzten Samstag.
hausrat-insurance|which|Welche Gegenstände möchten Sie versichern?|Die Möbel in meiner Wohnung.|Ab Januar.
disability-insurance|what|Wogegen möchten Sie sich absichern?|Gegen den Verlust meiner Arbeitskraft.|Ab nächsten Monat.
car-insurance-types|which|Welche Tarife möchten Sie vergleichen?|Die Tarife für Teilkasko und Vollkasko.|Im Autohaus.
travel-health-insurance|where|Wo brauchen Sie Versicherungsschutz?|Auf einer Reise im Ausland.|Drei Wochen lang.
dental-supplementary-insurance|what|Welche Kosten interessieren Sie besonders?|Die Kosten für Zahnersatz.|Beim nächsten Termin.
health-insurance-card|what|Was ist mit Ihrer Gesundheitskarte passiert?|Ich habe sie verloren.|Letzten Monat.
switch-health-insurance|why|Warum rufen Sie an?|Ich möchte die Krankenkasse wechseln.|Seit Januar.
family-health-insurance|who|Wen möchten Sie mitversichern?|Meinen Sohn.|Ab Oktober.
student-health-insurance|what|Was brauchen Sie für Ihre Einschreibung?|Eine Bestätigung der Krankenversicherung.|An der Universität.
arabic-speaking-doctors|which|Welche Sprache möchten Sie in der Praxis sprechen?|Arabisch, wenn möglich.|Am Vormittag.
specialist-referral|what|Was haben Sie zum Facharzttermin mitgebracht?|Eine Überweisung.|Nächste Woche.
vaccinations|what|Was möchten Sie beim Termin besprechen?|Eine Frage zu meinem Impfpass.|Am Donnerstag.
german-for-doctors-medical-vocabulary|repeat|Wie fragen Sie nach einem Fachbegriff?|Was heißt das in einfachen Worten?|Vielen Dank, ich habe keine Fragen.
fsp-exam-structure|who|Mit wem sprechen Sie in diesem Rollenspiel?|Mit der Patientin.|Im Prüfungsraum.
fsp-common-mistakes|repeat|Wie sichern Sie sich ab, wenn Sie etwas nicht verstanden haben?|Darf ich noch einmal nachfragen?|Ich notiere einfach meine Vermutung.
aufklaerungsgespraech|what|Was möchten Sie vor dem Gespräch klären?|Welche Fragen der Patient noch hat.|Im Behandlungszimmer.
integrationskurs|which|Für welchen Kurs möchten Sie sich anmelden?|Für einen Integrationskurs.|Am Vormittag.
plan-b1-b2|what|Was ist Ihr nächstes Lernziel nach B1?|Ich möchte B2 erreichen.|Im Kursraum.
german-for-university|why|Wozu lernen Sie Deutsch?|Für mein Studium.|Dreimal pro Woche.
doctors-language-requirements|what|Was möchten Sie vor dem Sprachkurs wissen?|Welchen Nachweis die Ärztekammer verlangt.|In sechs Monaten.
dtz-leben-in-deutschland|which|Für welche Prüfung üben Sie?|Für den Deutsch-Test für Zuwanderer.|Am Ende des Kurses.
fachsprachpruefung-vs-feststellungspruefung|which|Welche Prüfung meinen Sie mit FSP?|Die Fachsprachprüfung für Ärzte.|Im nächsten Semester.
fsp-vs-kp|which|Welche zwei Prüfungen vergleichen Sie?|Die Fachsprachprüfung und die Kenntnisprüfung.|In der Bibliothek.
kp-topics|what|Was möchten Sie zur Kenntnisprüfung wissen?|Welche Themen geprüft werden.|Am Freitag.
fsp-12-week-plan|long|Wie viel Zeit haben Sie bis zur Fachsprachprüfung?|Noch zwölf Wochen.|Jeden Abend.
study-medicine-germany|why|Warum lernen Sie Deutsch?|Weil ich Medizin studieren möchte.|In Heidelberg.
studienkolleg|what|Was möchten Sie vor dem Studium besuchen?|Ein Studienkolleg.|Im Herbst.
change-university-program|what|Was möchten Sie an der Universität ändern?|Ich möchte das Studienfach wechseln.|Im zweiten Semester.
work-without-german|repeat|Sie sprechen erst wenig Deutsch. Wie bitten Sie um Hilfe?|Könnten Sie bitte langsamer sprechen?|Ich verstehe jedes Wort.
hospitation|where|Wo möchten Sie hospitieren?|Auf der Station für Innere Medizin.|Zwei Wochen lang.
anschreiben|why|Warum schreiben Sie uns?|Ich möchte mich auf Ihre Anzeige bewerben.|Am Freitag.
german-cv-lebenslauf|what|Was tragen Sie in den Lebenslauf ein?|Meine bisherigen Arbeitsstellen.|Bis morgen.
assistenzarzt-bewerbung|which|Für welche Stelle interessieren Sie sich?|Für die Stelle als Assistenzarzt.|Ab September.
ausbildung|which|Welche Ausbildung interessiert Sie?|Die Ausbildung zur Pflegefachkraft.|Im August.
hospital-job-interview|why|Warum möchten Sie an unserer Klinik arbeiten?|Weil mich Ihre Weiterbildung interessiert.|In der Notaufnahme.
assistenzarzt-salary|what|Was möchten Sie vor dem Stellenantritt klären?|Die Vergütung der Dienste.|In der Klinik.
working-while-studying|when|Wann können Sie neben dem Studium arbeiten?|Nach meinen Vorlesungen.|Im Café.
werkstudent|what|Welche Stelle suchen Sie neben dem Studium?|Eine Stelle als Werkstudentin.|Zweimal pro Woche.
minijob|what|Welche Beschäftigung suchen Sie?|Einen Minijob.|Ab April.
minimum-wage-working-hours|cost|Wie hoch ist der Stundenlohn in diesem Beispiel?|Sechzehn Euro.|Acht Stunden.
overtime|long|Wie viele Überstunden haben Sie gemacht?|Diese Woche drei Stunden.|Gestern Abend.
arbeitszeugnis|which|Welches Dokument möchten Sie von Ihrer Firma?|Ein qualifiziertes Arbeitszeugnis.|Vor dem Monatsende.
resignation|what|Was möchten Sie der Personalabteilung übergeben?|Meine schriftliche Kündigung.|Am Montag.
gewerbeanmeldung|what|Was möchten Sie anmelden?|Ein Gewerbe.|Im September.
freelancing-germany|how|Wie arbeiten Sie zurzeit?|Als selbstständige Designerin.|Ab nächster Woche.
long-distance-bus|where|Wo fährt der Fernbus ab?|Am zentralen Busbahnhof.|Um Mitternacht.
semester-ticket-student-life|which|Mit welchem Ticket fahren Sie zur Uni?|Mit meinem Semesterticket.|Jeden Morgen.
traffic-fines-points|what|Was haben Sie per Post bekommen?|Einen Bußgeldbescheid.|Gestern Vormittag.
winter-tyres-umweltplakette|which|Welches Schild steht an der Einfahrt?|Das Schild für die Umweltzone.|Im Winter.
buy-used-car-checklist|what|Was möchten Sie am Gebrauchtwagen prüfen?|Den Kilometerstand.|Morgen früh.
sell-car-germany|cost|Wie viel möchten Sie für den Wagen haben?|Ich hätte gern 4.500 Euro.|Seit drei Jahren.
kfz-steuer|what|Was möchten Sie im Steuerbescheid prüfen?|Die Angaben zu meinem Auto.|Am Monatsende.
tuev-hauptuntersuchung|when|Wann ist die nächste Hauptuntersuchung fällig?|Im kommenden März.|In der Werkstatt.
international-driving-permit|where|Wo möchten Sie Auto fahren?|Außerhalb Europas.|Drei Wochen lang.
driving-licence-from-scratch|where|Wo möchten Sie sich anmelden?|Bei einer Fahrschule.|Nächsten Dienstag.
driving-theory-test|what|Was üben Sie gerade in der Fahrschule?|Die Fragen für die Theorieprüfung.|Abends nach der Arbeit.
`;
const customized = new Set();
for (const line of openings.trim().split('\n')) {
  const [slug, cue, question, answer, contrast] = line.split('|');
  const group = byGuide.get(slug);
  if (!group || group.quiet || customized.has(slug)) throw Error('Invalid opening ' + slug);
  customized.add(slug);
  byGuide.set(slug, { ...group, turns: [{ cue, question, answer, contrast }, ...group.turns.slice(1)] });
}
