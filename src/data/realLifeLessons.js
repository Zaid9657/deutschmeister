const pair = (de, en) => ({ de, en });

export const REAL_LIFE_LESSONS = {
  job: {
    easy: {
      title: 'Describe your last job',
      words: [
        pair('das Geschäft', 'shop'),
        pair('die Kasse', 'till'),
        pair('die Erfahrung', 'experience'),
      ],
      phrases: [
        pair('Ich habe in einem Geschäft gearbeitet.', 'I worked in a shop.'),
        pair('Ich war oft an der Kasse.', 'I was often on the till.'),
        pair('Ich arbeite gern mit Menschen.', 'I enjoy working with people.'),
      ],
      dialogue: [
        pair('Wo haben Sie zuletzt gearbeitet?', 'Where did you last work?'),
        pair('In einem kleinen Geschäft in Bonn.', 'In a small shop in Bonn.'),
        pair('Haben Sie Erfahrung an der Kasse?', 'Do you have experience working on the till?'),
        pair('Ja, ich war jeden Vormittag an der Kasse.', 'Yes, I worked on the till every morning.'),
      ],
      grammar: { explanation: 'Use habe with gearbeitet at the end to talk about past work.', example: 'Ich habe in Bonn gearbeitet.' },
      question: {
        prompt: 'How often did the applicant work on the till?',
        options: ['Every afternoon', 'Every morning', 'Only on Saturdays'],
        correct: 1, explanation: 'Jeden Vormittag means every morning before noon.',
      },
      speaking: {
        task: 'Sie sind im Vorstellungsgespräch. Sagen Sie, wo Sie gearbeitet haben und was Ihre Aufgabe war.',
        hints: ['im Geschäft', 'gearbeitet', 'an der Kasse'], register: 'Sie',
      },
    },
    stretch: {
      title: 'Show how you solved a problem at work',
      words: [
        pair('die Lieferung', 'delivery'),
        pair('die Verzögerung', 'delay'),
        pair('der Ersatztermin', 'alternative date'),
      ],
      phrases: [
        pair('Ich war für die Lieferungen zuständig.', 'I was responsible for deliveries.'),
        pair('Ich habe die Kunden sofort informiert.', 'I informed the customers immediately.'),
        pair('Wir haben einen Ersatztermin vereinbart.', 'We agreed on an alternative date.'),
      ],
      dialogue: [
        pair('Erzählen Sie mir von einem Problem in Ihrer letzten Stelle.', 'Tell me about a problem in your last job.'),
        pair('Eine Lieferung kam zu spät, weil ein Fahrzeug ausgefallen war.', 'A delivery was late because a vehicle had broken down.'),
        pair('Wie sind Sie mit der Verzögerung umgegangen?', 'How did you handle the delay?'),
        pair('Ich habe die Kunden angerufen und ihnen zwei Ersatztermine angeboten.', 'I called the customers and offered them two alternative dates.'),
      ],
      grammar: { explanation: 'In a clause beginning with weil, the conjugated verb comes last. Here war places the breakdown before the delay.', example: 'Die Lieferung kam zu spät, weil ein Fahrzeug ausgefallen war.' },
      question: {
        prompt: 'What choice did the applicant give customers?',
        options: ['Two types of vehicle', 'A refund or a discount', 'Two new delivery dates'],
        correct: 2, explanation: 'Zwei Ersatztermine refers to two alternative dates for the delivery.',
      },
      speaking: {
        task: 'Beschreiben Sie im Vorstellungsgespräch eine Verzögerung bei der Arbeit. Erklären Sie die Ursache und Ihre Lösung.',
        hints: ['zuständig für', 'weil', 'einen Ersatztermin anbieten'], register: 'Sie',
      },
    },
  },
  doctor: {
    easy: {
      title: 'Book a time at the doctor’s office',
      words: [
        pair('die Praxis', 'doctor’s office'),
        pair('der Termin', 'appointment'),
        pair('der Nachmittag', 'afternoon'),
      ],
      phrases: [
        pair('Ich hätte gern einen Termin.', 'I’d like an appointment.'),
        pair('Haben Sie am Nachmittag etwas frei?', 'Do you have anything available in the afternoon?'),
        pair('Das passt mir gut.', 'That works well for me.'),
      ],
      dialogue: [
        pair('Praxis Weber, guten Tag.', 'Dr Weber’s office, hello.'),
        pair('Guten Tag. Haben Sie am Montag einen Termin frei?', 'Hello. Do you have an appointment available on Monday?'),
        pair('Ja, um neun oder um fünfzehn Uhr.', 'Yes, at nine or at three in the afternoon.'),
        pair('Dann nehme ich den Termin am Nachmittag, bitte.', 'I’ll take the afternoon appointment, please.'),
      ],
      grammar: { explanation: 'Use am with a day and um with a clock time.', example: 'Der Termin ist am Montag um fünfzehn Uhr.' },
      question: {
        prompt: 'Which appointment does the caller choose?',
        options: ['Monday at 3 pm', 'Monday at 9 am', 'Tuesday at 3 pm'],
        correct: 0, explanation: 'The caller chooses the afternoon slot. Fünfzehn Uhr is 3 pm.',
      },
      speaking: {
        task: 'Rufen Sie in einer Arztpraxis an. Fragen Sie nach einem Termin am Montag und wählen Sie eine Uhrzeit.',
        hints: ['einen Termin', 'am Montag', 'am Nachmittag'], register: 'Sie',
      },
    },
    stretch: {
      title: 'Reschedule an appointment around work',
      words: [
        pair('die Schicht', 'work shift'),
        pair('der Vormittag', 'morning'),
        pair('die Bestätigung', 'confirmation'),
      ],
      phrases: [
        pair('Ich muss meinen Termin verschieben.', 'I need to reschedule my appointment.'),
        pair('Wäre auch ein späterer Termin möglich?', 'Would a later appointment also be possible?'),
        pair('Könnten Sie mir die Uhrzeit bestätigen?', 'Could you confirm the time for me?'),
      ],
      dialogue: [
        pair('Praxis Koch, wie kann ich Ihnen helfen?', 'Dr Koch’s office, how can I help you?'),
        pair('Ich muss meinen Termin am Dienstag verschieben, weil sich meine Schicht geändert hat.', 'I need to move my Tuesday appointment because my shift has changed.'),
        pair('Am Mittwoch wäre um zehn Uhr etwas frei.', 'There’s an opening at ten on Wednesday.'),
        pair('Vormittags arbeite ich. Ginge es auch nach vierzehn Uhr?', 'I work mornings. Would any time after two be possible?'),
        pair('Dann kann ich Ihnen Donnerstag um halb vier anbieten.', 'In that case I can offer you Thursday at half past three.'),
        pair('Das passt. Könnten Sie mir den Termin per E-Mail bestätigen?', 'That works. Could you confirm the appointment by email?'),
      ],
      grammar: { explanation: 'Ginge is a polite way to ask whether an alternative would work. The verb comes first in this yes-or-no question.', example: 'Ginge es auch am Donnerstag?' },
      question: {
        prompt: 'Which new time does the caller accept?',
        options: ['Wednesday at 10 am', 'Thursday at 3:30 pm', 'Thursday at 4:30 pm'],
        correct: 1, explanation: 'Halb vier is halfway to four. The caller needs an afternoon appointment, so that means 3:30 pm.',
      },
      speaking: {
        task: 'Verschieben Sie Ihren Arzttermin wegen Ihrer neuen Schicht. Schlagen Sie einen Nachmittag vor und bitten Sie um eine Bestätigung.',
        hints: ['verschieben', 'ginge es auch', 'per E-Mail bestätigen'], register: 'Sie',
      },
    },
  },
  flat: {
    easy: {
      title: 'Ask what the rent includes',
      words: [
        pair('die Wohnung', 'flat'),
        pair('die Miete', 'rent'),
        pair('der Strom', 'electricity'),
      ],
      phrases: [
        pair('Wie hoch ist die Miete?', 'How much is the rent?'),
        pair('Ist die Heizung dabei?', 'Is heating included?'),
        pair('Was zahle ich extra?', 'What do I pay for separately?'),
      ],
      dialogue: [
        pair('Das ist die Wohnung. Haben Sie Fragen?', 'Here’s the flat. Do you have any questions?'),
        pair('Ja, wie hoch ist die Miete?', 'Yes, how much is the rent?'),
        pair('Sie zahlen 800 Euro im Monat. Die Heizung ist dabei. Strom zahlen Sie extra.', 'You pay 800 euros a month. Heating is included. You pay for electricity separately.'),
        pair('Danke. Und ab wann ist die Wohnung frei?', 'Thanks. And when is the flat available?'),
      ],
      grammar: { explanation: 'Put the verb first to ask a yes-or-no question. The subject follows the verb.', example: 'Ist die Heizung dabei?' },
      question: {
        prompt: 'What costs extra in this flat?',
        options: ['Heating', 'A viewing', 'Electricity'],
        correct: 2, explanation: 'Strom zahlen Sie extra means you pay separately for electricity.',
      },
      speaking: {
        task: 'Sie besichtigen eine Wohnung. Fragen Sie nach der Miete und danach, was Sie extra zahlen.',
        hints: ['wie hoch', 'im Monat', 'Strom'], register: 'Sie',
      },
    },
    stretch: {
      title: 'Clarify costs before renting a flat',
      words: [
        pair('die Kaltmiete', 'base rent before additional costs'),
        pair('die Nebenkosten', 'additional running costs'),
        pair('die Übersicht', 'breakdown'),
      ],
      phrases: [
        pair('Was ist in den Nebenkosten enthalten?', 'What is included in the running costs?'),
        pair('Wie viel käme noch dazu?', 'How much would that add?'),
        pair('Könnten Sie mir eine Übersicht schicken?', 'Could you send me a breakdown?'),
      ],
      dialogue: [
        pair('Die Kaltmiete beträgt 750 Euro.', 'The base rent is 750 euros.'),
        pair('In der Anzeige stehen 950 Euro. Sind die Heizkosten darin enthalten?', 'The listing says 950 euros. Does that include heating?'),
        pair('Ja, die 200 Euro Nebenkosten enthalten auch die Heizung. Strom kommt noch dazu.', 'Yes, the 200 euros in running costs include heating. Electricity is extra.'),
        pair('Könnten Sie mir vor der Entscheidung eine Übersicht schicken?', 'Could you send me a breakdown before I decide?'),
      ],
      grammar: { explanation: 'Darin points back to something already mentioned. Here it means in the amount listed in the advert.', example: 'Sind die Heizkosten darin enthalten?' },
      question: {
        prompt: 'What does the advertised amount of 950 euros cover?',
        options: ['Base rent and running costs including heating', 'Base rent alone', 'Base rent, heating and electricity'],
        correct: 0, explanation: 'The 200 euros in Nebenkosten include heating. Strom kommt noch dazu means electricity is extra.',
      },
      speaking: {
        task: 'Fragen Sie bei der Besichtigung, welche Kosten in der Miete enthalten sind. Bitten Sie um eine schriftliche Übersicht.',
        hints: ['Nebenkosten', 'darin enthalten', 'eine Übersicht schicken'], register: 'Sie',
      },
    },
  },
  office: {
    easy: {
      title: 'Ask which documents to bring',
      words: [
        pair('die Ausländerbehörde', 'immigration office'),
        pair('die Unterlagen', 'documents'),
        pair('die Liste', 'list'),
      ],
      phrases: [
        pair('Ich habe am Freitag einen Termin.', 'I have an appointment on Friday.'),
        pair('Welche Unterlagen soll ich mitbringen?', 'Which documents should I bring?'),
        pair('Können Sie mir die Liste schicken?', 'Can you send me the list?'),
      ],
      dialogue: [
        pair('Ausländerbehörde, guten Tag.', 'Immigration office, hello.'),
        pair('Guten Tag. Welche Unterlagen brauche ich für meinen Termin am Freitag?', 'Hello. Which documents do I need for my appointment on Friday?'),
        pair('Die Liste steht in Ihrer E-Mail mit der Terminbestätigung.', 'The list is in your appointment confirmation email.'),
        pair('Danke. Können Sie mir die E-Mail noch einmal schicken?', 'Thank you. Can you send me the email again?'),
      ],
      grammar: { explanation: 'With soll, put the full verb mitbringen at the end of the question.', example: 'Welche Unterlagen soll ich mitbringen?' },
      question: {
        prompt: 'Where does the staff member say the list is?',
        options: ['On a noticeboard', 'In the confirmation email', 'In a letter sent by post'],
        correct: 1, explanation: 'The staff member mentions the E-Mail mit der Terminbestätigung, the appointment confirmation email.',
      },
      speaking: {
        task: 'Rufen Sie bei der Ausländerbehörde an. Fragen Sie nach der Liste der Unterlagen für Ihren Termin am Freitag.',
        hints: ['am Freitag', 'welche Unterlagen', 'mitbringen'], register: 'Sie',
      },
    },
    stretch: {
      title: 'Request a missing attachment',
      words: [
        pair('der Anhang', 'attachment'),
        pair('die Terminbestätigung', 'appointment confirmation'),
        pair('die Datei', 'file'),
      ],
      phrases: [
        pair('Ich habe die Bestätigung erhalten.', 'I received the confirmation.'),
        pair('Der angekündigte Anhang fehlt.', 'The attachment mentioned is missing.'),
        pair('Könnten Sie die Datei erneut senden?', 'Could you send the file again?'),
      ],
      dialogue: [
        pair('Ausländerbehörde, was kann ich für Sie tun?', 'Immigration office, what can I do for you?'),
        pair('In meiner Terminbestätigung wird eine Liste erwähnt, aber der Anhang fehlt.', 'My appointment confirmation mentions a list, but the attachment is missing.'),
        pair('Soll ich Ihnen die Liste noch einmal als PDF schicken?', 'Shall I send you the list again as a PDF?'),
        pair('Ja, bitte. Könnten Sie mir auch sagen, ob der Termin morgen noch steht?', 'Yes, please. Could you also tell me whether tomorrow’s appointment is still on?'),
      ],
      grammar: { explanation: 'Use ob to introduce an indirect yes-or-no question. The conjugated verb goes at the end of that clause.', example: 'Könnten Sie mir sagen, ob der Termin noch steht?' },
      question: {
        prompt: 'What does the caller want to check after asking for the file?',
        options: ['Whether there is an earlier appointment', 'Whether the office accepts photos', 'Whether tomorrow’s appointment is still on'],
        correct: 2, explanation: 'Ob der Termin morgen noch steht asks whether tomorrow’s appointment is still going ahead.',
      },
      speaking: {
        task: 'Rufen Sie bei der Ausländerbehörde an. Erklären Sie, dass der Anhang fehlt, und fragen Sie, ob Ihr Termin noch steht.',
        hints: ['der Anhang fehlt', 'erneut schicken', 'ob der Termin noch steht'], register: 'Sie',
      },
    },
  },
  university: {
    easy: {
      title: 'Find the university enrolment desk',
      words: [
        pair('die Einschreibung', 'enrolment'),
        pair('das Gebäude', 'building'),
        pair('der Schalter', 'service desk'),
      ],
      phrases: [
        pair('Ich möchte mich einschreiben.', 'I’d like to enrol.'),
        pair('Wo finde ich das Studierendenbüro?', 'Where can I find the student office?'),
        pair('Wann öffnet der Schalter?', 'When does the desk open?'),
      ],
      dialogue: [
        pair('Willkommen an der Uni! Wie kann ich Ihnen helfen?', 'Welcome to the university! How can I help you?'),
        pair('Ich möchte mich einschreiben. Bin ich hier richtig?', 'I’d like to enrol. Am I in the right place?'),
        pair('Für die Einschreibung gehen Sie bitte zu Schalter drei in Gebäude B.', 'For enrolment, please go to desk three in building B.'),
        pair('Schalter drei in Gebäude B. Vielen Dank!', 'Desk three in building B. Thank you very much!'),
      ],
      grammar: { explanation: 'Use mich with ich when you say you want to enrol yourself. After möchte, the verb einschreiben goes at the end.', example: 'Ich möchte mich einschreiben.' },
      question: {
        prompt: 'Where should the student go?',
        options: ['Desk three in building B', 'Desk two in building B', 'Desk three in building A'],
        correct: 0, explanation: 'Schalter drei gives the desk number. Gebäude B tells you which building to look for.',
      },
      speaking: {
        task: 'Sie sind neu an der Universität. Fragen Sie, wo Sie sich einschreiben können und wann der Schalter öffnet.',
        hints: ['mich einschreiben', 'welches Gebäude', 'wann öffnet'], register: 'Sie',
      },
    },
    stretch: {
      title: 'Clarify a deadline with the student office',
      words: [
        pair('die Frist', 'deadline'),
        pair('der Nachweis', 'supporting document'),
        pair('das Portal', 'online portal'),
      ],
      phrases: [
        pair('Mir fehlt noch ein Nachweis.', 'I’m still missing one supporting document.'),
        pair('Bis wann kann ich ihn nachreichen?', 'What’s the deadline for submitting it later?'),
        pair('Wo soll ich die Datei hochladen?', 'Where should I upload the file?'),
      ],
      dialogue: [
        pair('Studierendenbüro, was kann ich für Sie tun?', 'Student office, what can I do for you?'),
        pair('Für die Einschreibung fehlt mir noch ein Nachweis. Ich bekomme ihn erst am Mittwoch.', 'I’m missing one document for enrolment. I won’t get it until Wednesday.'),
        pair('Sie können ihn in Ihrem Fall noch bis Freitag im Portal hochladen.', 'In your case, you have until Friday to upload it to the portal.'),
        pair('Vielen Dank. Bekomme ich eine Bestätigung, sobald die Datei eingegangen ist?', 'Thank you. Will I get confirmation as soon as the file has been received?'),
      ],
      grammar: { explanation: 'Use erst to show that something happens later than expected. Here the student has to wait until Wednesday.', example: 'Ich bekomme den Nachweis erst am Mittwoch.' },
      question: {
        prompt: 'What is the deadline the student office gives this caller?',
        options: ['Wednesday', 'Friday', 'Monday'],
        correct: 1, explanation: 'The student expects the document on Wednesday. Bis Freitag gives the deadline for uploading it.',
      },
      speaking: {
        task: 'Erklären Sie dem Studierendenbüro, dass Ihnen noch ein Nachweis fehlt. Fragen Sie, bis wann und wie Sie ihn nachreichen können.',
        hints: ['mir fehlt', 'bis wann', 'nachreichen'], register: 'Sie',
      },
    },
  },
};
