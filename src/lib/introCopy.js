import { FREE_LEVEL_LABEL, FREE_LEKTION_LABEL, PLACEMENT_TEST_MINUTES } from '../data/marketing.js';

export function introCopy(language = 'en') {
  return String(language).startsWith('de') ? {
    welcomeTitle: 'Schön, dass Sie da sind.',
    welcomeBody: 'Wählen Sie, was Sie als Nächstes üben möchten.',
    examTitle: 'Bereiten Sie sich auf eine Prüfung vor?',
    finalTitle: 'Wie viel Deutsch können Sie schon?',
    finalBody: `Neu im Deutschen? Beginnen Sie mit ${FREE_LEKTION_LABEL} von ${FREE_LEVEL_LABEL}. Wenn Sie schon Deutsch können, hilft Ihnen der Einstufungstest beim Einstieg.`,
    nextTitle: 'Ihr nächster Schritt',
    continueRequested: 'Weiter zur geöffneten Seite',
    placementBody: 'Der Einstufungstest hilft Ihnen, einen passenden Einstieg zu finden.',
    taskBody: 'Öffnen Sie Ihre Aufgabe direkt. Den Einstufungstest können Sie bei Bedarf später machen.',
    locked: 'Diese Aufgabe benötigt einen passenden Zugang. Beim Öffnen sehen Sie die Zugangssperre.',
    beginner: `${FREE_LEVEL_LABEL} ${FREE_LEKTION_LABEL} öffnen – ich beginne mit Deutsch`,
    placement: `Optional: Einstufungstest öffnen (etwa ${PLACEMENT_TEST_MINUTES} Minuten)`,
    dashboard: 'Dashboard öffnen →',
    noExam: 'Ich lerne Deutsch ohne Prüfung →',
    previous: 'Zurück',
    next: 'Weiter',
  } : {
    welcomeTitle: "Glad you're here.",
    welcomeBody: 'Choose what you want to practise next.',
    examTitle: 'Are you preparing for an exam?',
    finalTitle: 'How much German do you know?',
    finalBody: `New to German? Start with ${FREE_LEKTION_LABEL} of ${FREE_LEVEL_LABEL}. If you already know some German, the placement test can help you choose where to start.`,
    nextTitle: 'Your next step',
    continueRequested: 'Continue to the page you opened',
    placementBody: 'The placement test helps you find a place to start.',
    taskBody: 'Open your task now. You can take the placement test later.',
    locked: 'This task needs access. You can check the access options when you open it.',
    beginner: `Start ${FREE_LEVEL_LABEL} ${FREE_LEKTION_LABEL} — I am new to German`,
    placement: `Optional: take the placement test (about ${PLACEMENT_TEST_MINUTES} minutes)`,
    dashboard: 'Open dashboard →',
    noExam: 'I am learning German without an exam →',
    previous: 'Back',
    next: 'Next',
  };
}
